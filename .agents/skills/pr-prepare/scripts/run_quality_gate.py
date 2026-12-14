#!/usr/bin/env python3
"""
Aura Planner (planner-salao-de-beleza) — Quality Gate Pré-PR
Executa a validação de conformidade técnica, tipos (TypeScript), testes automatizados,
auditoria de segredos (OAuth Google / .env), integridade Expo e rastreabilidade SDD.
"""
from __future__ import annotations

import os
import sys
import re
import json
import shutil
import argparse
import subprocess
from datetime import datetime
from pathlib import Path

# Configuração de encoding UTF-8 no console Windows
if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def run_cmd(cmd: list[str], cwd: str | None = None) -> tuple[int, str, str]:
    """Executa comando de subprocesso capturando stdout, stderr e código de retorno."""
    try:
        result = subprocess.run(
            cmd,
            cwd=cwd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        return result.returncode, result.stdout.strip(), result.stderr.strip()
    except Exception as e:
        return 1, "", str(e)


def get_git_root() -> Path:
    """Identifica a raiz do repositório Git."""
    code, stdout, _ = run_cmd(["git", "rev-parse", "--show-toplevel"])
    if code == 0 and stdout:
        return Path(stdout)
    current = Path(__file__).resolve()
    for parent in current.parents:
        if (parent / ".git").exists():
            return parent
    return Path.cwd()


def resolve_expo_dir(git_root: Path) -> Path | None:
    """
    Resolve o diretório do projeto Expo:
    prioriza `mobile/` (padrão SDD em specs/00 e TASK-001) e aceita a raiz caso
    `package.json`, `tsconfig.json` ou `app.json` residam diretamente em `git_root`.
    """
    mobile_dir = git_root / "mobile"
    if mobile_dir.exists() and any(
        (mobile_dir / f).exists() for f in ("package.json", "tsconfig.json", "app.json")
    ):
        return mobile_dir
    if any((git_root / f).exists() for f in ("package.json", "tsconfig.json", "app.json")):
        return git_root
    return None


def get_branch_info(git_root: Path) -> tuple[str, str]:
    """Identifica a branch atual e a branch de destino sugerida."""
    code, current, _ = run_cmd(["git", "branch", "--show-current"], cwd=str(git_root))
    current_branch = current if code == 0 else ""

    _, remotes, _ = run_cmd(["git", "branch", "-r"], cwd=str(git_root))
    dest_branch = "develop" if "origin/develop" in remotes else "main"

    return current_branch, dest_branch


# ==============================================================================
# 1. Verificação Estática de Tipos (TypeScript / Expo)
# ==============================================================================
def run_typecheck_suite(git_root: Path, strict: bool = False) -> dict:
    """Executa verificação estática de tipos via TypeScript (`tsc --noEmit`)."""
    expo_dir = resolve_expo_dir(git_root)
    if not expo_dir or not (expo_dir / "tsconfig.json").exists():
        return {
            "name": "Verificação Estática de Tipos (TypeScript)",
            "status": "SKIPPED",
            "message": "Nenhum módulo TypeScript com tsconfig.json encontrado.",
            "details": "",
            "passed": True,
        }

    node_modules = expo_dir / "node_modules"
    if not node_modules.exists():
        rel_dir = expo_dir.relative_to(git_root).as_posix() if expo_dir != git_root else "."
        msg = f"Dependências de '{rel_dir}/' não estão instaladas (execute 'npm install' em {rel_dir}/)."
        if strict:
            return {
                "name": "Verificação Estática de Tipos (TypeScript)",
                "status": "REPROVADO",
                "message": f"Modo estrito ativado: {msg}",
                "details": msg,
                "passed": False,
            }
        return {
            "name": "Verificação Estática de Tipos (TypeScript)",
            "status": "SKIPPED",
            "message": f"Ignorado: {msg}",
            "details": msg,
            "passed": True,
        }

    npx_cmd = shutil.which("npx.cmd") if sys.platform == "win32" else shutil.which("npx")
    if not npx_cmd:
        npx_cmd = "npx"

    code, stdout, stderr = run_cmd([npx_cmd, "tsc", "--noEmit"], cwd=str(expo_dir))
    passed = code == 0
    combined_out = stdout if stdout else stderr
    error_count = len(re.findall(r"error TS\d+:", combined_out))

    message = (
        "0 erros de tipagem encontrados. Verificação estática aprovada."
        if passed
        else f"{error_count} erro(s) de tipagem TypeScript detectado(s)."
    )

    return {
        "name": "Verificação Estática de Tipos (TypeScript)",
        "status": "APROVADO" if passed else "REPROVADO",
        "exit_code": code,
        "message": message,
        "details": combined_out,
        "passed": passed,
    }


# ==============================================================================
# 2. Suíte de Testes Automatizados (Expo / Jest / Node Test Runner)
# ==============================================================================
def run_automated_tests_suite(git_root: Path, strict: bool = False) -> dict:
    """Executa a suíte de testes automatizados configurada no projeto Expo."""
    expo_dir = resolve_expo_dir(git_root)
    package_json_path = (expo_dir / "package.json") if expo_dir else None

    has_test_script = False
    if package_json_path and package_json_path.exists():
        try:
            pkg = json.loads(package_json_path.read_text(encoding="utf-8"))
            test_script = pkg.get("scripts", {}).get("test", "")
            if test_script and "no test specified" not in test_script:
                has_test_script = True
        except Exception:
            pass

    if has_test_script and expo_dir:
        npm_cmd = shutil.which("npm.cmd") if sys.platform == "win32" else shutil.which("npm")
        if not npm_cmd:
            npm_cmd = "npm"
        code, stdout, stderr = run_cmd([npm_cmd, "test", "--", "--watchAll=false"], cwd=str(expo_dir))
        passed = code == 0
        return {
            "name": "Suíte de Testes Automatizados (Mobile)",
            "status": "APROVADO" if passed else "REPROVADO",
            "exit_code": code,
            "message": "Testes automatizados executados com sucesso." if passed else "Falhas na execução dos testes automatizados.",
            "details": stdout if stdout else stderr,
            "passed": passed,
        }

    msg = "Nenhum script de testes automatizados configurado atualmente no repositório."
    if strict:
        return {
            "name": "Suíte de Testes Automatizados",
            "status": "REPROVADO",
            "message": f"Modo estrito: {msg}",
            "details": msg,
            "passed": False,
        }

    return {
        "name": "Suíte de Testes Automatizados",
        "status": "SKIPPED",
        "message": msg,
        "details": "",
        "passed": True,
    }


# ==============================================================================
# 3. Auditoria de Segredos, Credenciais OAuth e Arquivos .env
# ==============================================================================
def run_secret_audit_suite(git_root: Path, dest_branch: str) -> dict:
    """
    Audita os arquivos modificados na branch de trabalho em busca de credenciais,
    tokens OAuth do Google Calendar, chaves de API ou arquivos .env comitados.
    """
    code, stdout, _ = run_cmd(["git", "diff", "--name-only", f"origin/{dest_branch}..HEAD"], cwd=str(git_root))
    changed_files = stdout.splitlines() if code == 0 and stdout else []

    code_s, stdout_s, _ = run_cmd(["git", "diff", "--name-only", "HEAD"], cwd=str(git_root))
    if code_s == 0 and stdout_s:
        changed_files.extend(stdout_s.splitlines())

    changed_files = list(dict.fromkeys([f.strip() for f in changed_files if f.strip()]))

    patterns = [
        ("Private Key", re.compile(r"-----BEGIN (?:RSA|EC|OPENSSH|PGP|PRIVATE) KEY-----")),
        ("GitHub Personal Access Token", re.compile(r"(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}")),
        ("Google OAuth Client Secret", re.compile(r"GOCSPX-[A-Za-z0-9\-_]{24,}")),
        ("Google API Key", re.compile(r"AIza[0-9A-Za-z\-_]{35}")),
        ("AWS Access Key ID", re.compile(r"(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}")),
        ("Generic Secret/OAuth Refresh Token hardcoded", re.compile(r"(?:api_key|secret_key|auth_token|client_secret|refresh_token)\s*[:=]\s*['\"][A-Za-z0-9\-_+=/]{16,}['\"]", re.IGNORECASE)),
    ]

    findings: list[dict] = []
    ignored_exts = {".png", ".jpg", ".jpeg", ".ico", ".pdf", ".lock", ".jsonl", ".db", ".sqlite", ".ttf", ".otf"}

    for f_path in changed_files:
        norm_path = f_path.replace("\\", "/")
        p = git_root / f_path
        if not p.is_file():
            continue

        base_name = p.name.lower()
        if (base_name == ".env" or base_name.endswith(".env")) and not base_name.endswith((".example", ".sample")):
            findings.append({
                "file": norm_path,
                "line": 1,
                "type": "Arquivo de ambiente com segredos (.env commitado)",
                "preview": f"Arquivo {p.name} potencialmente sensível comitado",
            })
            continue

        if p.suffix.lower() in ignored_exts:
            continue

        try:
            content = p.read_text(encoding="utf-8", errors="ignore")
            for line_idx, line in enumerate(content.splitlines(), start=1):
                low = line.lower()
                if "placeholder" in low or "example" in low or "your_" in low:
                    continue
                for label, pat in patterns:
                    if pat.search(line):
                        findings.append({
                            "file": norm_path,
                            "line": line_idx,
                            "type": label,
                            "preview": line.strip()[:60] + "...",
                        })
        except Exception:
            pass

    passed = len(findings) == 0
    message = (
        "Nenhum segredo ou credencial detectado nas alterações."
        if passed
        else f"ALERTA: {len(findings)} possível(is) credencial(is) ou segredo(s) detectado(s)!"
    )

    return {
        "name": "Auditoria de Segurança & Segredos",
        "status": "APROVADO" if passed else "REPROVADO",
        "message": message,
        "findings": findings,
        "passed": passed,
    }


# ==============================================================================
# 4. Integridade da Configuração do Mobile (Expo app.json)
# ==============================================================================
def run_mobile_config_suite(git_root: Path) -> dict:
    """Valida sintaxe e preenchimento dos metadados essenciais no app.json do Expo."""
    expo_dir = resolve_expo_dir(git_root)
    app_json_path = (expo_dir / "app.json") if expo_dir else (git_root / "mobile" / "app.json")
    if not app_json_path.exists():
        return {
            "name": "Configuração do Mobile (Expo app.json)",
            "status": "SKIPPED",
            "message": "app.json não encontrado.",
            "details": "",
            "passed": True,
        }

    try:
        data = json.loads(app_json_path.read_text(encoding="utf-8"))
        expo_cfg = data.get("expo", {})
        name = expo_cfg.get("name")
        slug = expo_cfg.get("slug")
        version = expo_cfg.get("version")

        missing = []
        if not name:
            missing.append("expo.name")
        if not slug:
            missing.append("expo.slug")
        if not version:
            missing.append("expo.version")

        if missing:
            return {
                "name": "Configuração do Mobile (Expo app.json)",
                "status": "REPROVADO",
                "message": f"Campos obrigatórios ausentes no app.json: {', '.join(missing)}",
                "details": str(missing),
                "passed": False,
            }

        return {
            "name": "Configuração do Mobile (Expo app.json)",
            "status": "APROVADO",
            "message": f"app.json íntegro: App '{name}' (slug: '{slug}', v{version}).",
            "details": "",
            "passed": True,
        }
    except Exception as e:
        return {
            "name": "Configuração do Mobile (Expo app.json)",
            "status": "REPROVADO",
            "message": f"Erro de sintaxe JSON em app.json: {e}",
            "details": str(e),
            "passed": False,
        }


# ==============================================================================
# 5. Rastreabilidade SDD & Governança (base-conhecimento/governance)
# ==============================================================================
def run_sdd_traceability_suite(git_root: Path, current_branch: str) -> dict:
    """
    Verifica se a branch ou os commits estão vinculados a uma Tarefa (TASK-XXX)
    registrada na governança do Aura Planner (`base-conhecimento/governance/tasks/`).
    """
    task_match = re.search(r"TASK-(\d+)", current_branch, re.IGNORECASE)
    task_id = f"TASK-{task_match.group(1).zfill(3)}" if task_match else None

    if not task_id:
        code, log_out, _ = run_cmd(["git", "log", "-n", "5", "--oneline"], cwd=str(git_root))
        if code == 0 and log_out:
            c_match = re.search(r"TASK-(\d+)", log_out, re.IGNORECASE)
            if c_match:
                task_id = f"TASK-{c_match.group(1).zfill(3)}"

    if not task_id:
        return {
            "name": "Rastreabilidade e Governança SDD",
            "status": "INFO",
            "message": "Nenhum identificador TASK-XXX detectado na branch (classificado como docs/manutenção).",
            "task_id": None,
            "task_file": None,
            "passed": True,
        }

    tasks_root = git_root / "base-conhecimento" / "governance" / "tasks"
    candidates = list(tasks_root.glob(f"**/*{task_id}*.md")) if tasks_root.exists() else []

    if candidates:
        rel_path = candidates[0].relative_to(git_root)
        status_folder = candidates[0].parent.name
        return {
            "name": "Rastreabilidade e Governança SDD",
            "status": "APROVADO",
            "message": f"Tarefa vinculada: {task_id} ({rel_path.as_posix()} - pasta: '{status_folder}')",
            "task_id": task_id,
            "task_file": str(rel_path.as_posix()),
            "passed": True,
        }

    return {
        "name": "Rastreabilidade e Governança SDD",
        "status": "AVISO",
        "message": f"Identificador {task_id} referenciado, mas arquivo correspondente não encontrado em base-conhecimento/governance/tasks/.",
        "task_id": task_id,
        "task_file": None,
        "passed": True,
    }


# ==============================================================================
# 6. Verificação de Evidências Extras
# ==============================================================================
def verify_evidence_files(git_root: Path, required_files: list[str]) -> dict:
    """Verifica existência e preenchimento de arquivos de evidência adicionais."""
    if not required_files:
        return {
            "name": "Verificação de Evidências",
            "status": "SKIPPED",
            "message": "Nenhuma evidência extra exigida.",
            "items": [],
            "passed": True,
        }

    items = []
    all_passed = True
    for rel_path in required_files:
        p = git_root / rel_path
        exists = p.exists()
        size = p.stat().st_size if exists else 0
        valid = exists and size > 0
        if not valid:
            all_passed = False
        items.append({
            "path": rel_path,
            "exists": exists,
            "size": size,
            "passed": valid,
            "status": "VÁLIDO" if valid else ("ARQUIVO VAZIO" if exists else "NÃO ENCONTRADO"),
        })

    return {
        "name": "Verificação de Evidências",
        "status": "APROVADO" if all_passed else "REPROVADO",
        "message": f"{sum(1 for i in items if i['passed'])}/{len(items)} arquivos de evidência válidos.",
        "items": items,
        "passed": all_passed,
    }


# ==============================================================================
# Geração do Resumo em Markdown
# ==============================================================================
def generate_markdown_summary(
    typecheck_res: dict,
    tests_res: dict,
    secrets_res: dict,
    mobile_cfg_res: dict,
    sdd_res: dict,
    evidence_res: dict,
) -> str:
    """Gera um bloco de resumo formatado em Markdown para inserção direta no Pull Request."""
    overall_ok = (
        typecheck_res["passed"]
        and tests_res["passed"]
        and secrets_res["passed"]
        and mobile_cfg_res["passed"]
        and evidence_res["passed"]
    )
    overall_badge = "✅ APROVADO" if overall_ok else "❌ REPROVADO"

    def badge(res: dict) -> str:
        st = res.get("status")
        if st == "APROVADO":
            return "✅ Aprovado"
        elif st == "SKIPPED":
            return "⏭️ Ignorado"
        elif st in ("INFO", "AVISO"):
            return "ℹ️ Info"
        return "❌ Reprovado"

    lines = [
        "### 🛡️ Quality Gate & Validações Técnicas (Aura Planner QA)",
        f"- **Status Geral:** `{overall_badge}`",
        f"- **Data de Execução:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        "",
        "| Validador | Status | Detalhes |",
        "| :--- | :---: | :--- |",
        f"| **TypeScript Typecheck** | {badge(typecheck_res)} | {typecheck_res['message']} |",
        f"| **Testes Automatizados** | {badge(tests_res)} | {tests_res['message']} |",
        f"| **Auditoria de Segredos** | {badge(secrets_res)} | {secrets_res['message']} |",
        f"| **Configuração Expo (app.json)** | {badge(mobile_cfg_res)} | {mobile_cfg_res['message']} |",
        f"| **Rastreabilidade SDD** | {badge(sdd_res)} | {sdd_res['message']} |",
    ]

    if evidence_res.get("items"):
        lines.append(f"| **Evidências Adicionais** | {badge(evidence_res)} | {evidence_res['message']} |")

    if secrets_res.get("findings"):
        lines.append("\n> ⚠️ **Atenção:** Segredos detectados:")
        for fd in secrets_res["findings"]:
            lines.append(f"> - `{fd['file']}:{fd['line']}` ({fd['type']})")

    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(
        description="Gate prévio de execução de testes e validação de qualidade antes da elaboração do PR no Aura Planner."
    )
    parser.add_argument("--skip-typecheck", action="store_true", help="Ignora a validação de tipos TypeScript.")
    parser.add_argument("--skip-tests", action="store_true", help="Ignora a suíte de testes automatizados.")
    parser.add_argument("--skip-secrets", action="store_true", help="Ignora a auditoria de segredos e credenciais.")
    parser.add_argument("--strict", action="store_true", help="Modo estrito: falha caso dependências não estejam instaladas ou avisos ocorram.")
    parser.add_argument("--require-evidence", nargs="*", default=[], help="Arquivos de evidência adicionais obrigatórios.")
    parser.add_argument("--export-summary", default=None, help="Caminho para salvar o resumo em Markdown do Quality Gate.")
    parser.add_argument("--json", action="store_true", help="Exibe a saída final no formato JSON.")
    args = parser.parse_args()

    git_root = get_git_root()
    current_branch, dest_branch = get_branch_info(git_root)

    print("=================================================================")
    print("🛡️  ORQUESTRADOR DO QUALITY GATE PRÉ-PR (Aura Planner)")
    print(f"📁 Raiz do Repositório: {git_root}")
    print(f"🌿 Branch: {current_branch} ➔ Base: {dest_branch}")
    print(f"🕒 Início: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=================================================================\n")

    if not args.skip_typecheck:
        print("▶️ [1/5] Verificação Estática de Tipos (TypeScript)...")
        typecheck_res = run_typecheck_suite(git_root, strict=args.strict)
        print(f"    Status: [{typecheck_res['status']}] — {typecheck_res['message']}")
    else:
        print("⏭️ [1/5] Verificação de Tipos ignorada via flag.")
        typecheck_res = {"name": "Typecheck", "status": "SKIPPED", "message": "Ignorado via flag.", "passed": True}

    if not args.skip_tests:
        print("\n▶️ [2/5] Suíte de Testes Automatizados...")
        tests_res = run_automated_tests_suite(git_root, strict=args.strict)
        print(f"    Status: [{tests_res['status']}] — {tests_res['message']}")
    else:
        print("\n⏭️ [2/5] Testes automatizados ignorados via flag.")
        tests_res = {"name": "Testes", "status": "SKIPPED", "message": "Ignorado via flag.", "passed": True}

    if not args.skip_secrets:
        print("\n▶️ [3/5] Auditoria de Segredos, OAuth e .env...")
        secrets_res = run_secret_audit_suite(git_root, dest_branch)
        print(f"    Status: [{secrets_res['status']}] — {secrets_res['message']}")
    else:
        print("\n⏭️ [3/5] Auditoria de segredos ignorada via flag.")
        secrets_res = {"name": "Segredos", "status": "SKIPPED", "message": "Ignorado via flag.", "passed": True}

    print("\n▶️ [4/5] Integridade da Configuração Mobile (app.json)...")
    mobile_cfg_res = run_mobile_config_suite(git_root)
    print(f"    Status: [{mobile_cfg_res['status']}] — {mobile_cfg_res['message']}")

    print("\n▶️ [5/5] Rastreabilidade e Governança SDD...")
    sdd_res = run_sdd_traceability_suite(git_root, current_branch)
    print(f"    Status: [{sdd_res['status']}] — {sdd_res['message']}")

    evidence_res = verify_evidence_files(git_root, args.require_evidence)

    overall_passed = (
        typecheck_res["passed"]
        and tests_res["passed"]
        and secrets_res["passed"]
        and mobile_cfg_res["passed"]
        and evidence_res["passed"]
    )
    summary_md = generate_markdown_summary(
        typecheck_res, tests_res, secrets_res, mobile_cfg_res, sdd_res, evidence_res
    )

    if args.export_summary:
        out_path = Path(args.export_summary)
        if not out_path.is_absolute():
            out_path = git_root / out_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(summary_md, encoding="utf-8")
        print(f"\n📄 Resumo do Quality Gate exportado para: {out_path}")

    print("\n=================================================================")
    if overall_passed:
        print("🎉 STATUS FINAL DO QUALITY GATE: [APROVADO]")
        print("✅ O repositório está em conformidade técnica para submissão do Pull Request.")
    else:
        print("🚨 STATUS FINAL DO QUALITY GATE: [REPROVADO]")
        print("❌ Existem pendências ou violações críticas. Corrija-as antes de abrir o PR.")
    print("=================================================================")

    if args.json:
        result_payload = {
            "timestamp": datetime.now().isoformat(),
            "overall_status": "APROVADO" if overall_passed else "REPROVADO",
            "passed": overall_passed,
            "typecheck": typecheck_res,
            "tests": tests_res,
            "secrets": secrets_res,
            "mobile_config": mobile_cfg_res,
            "sdd_traceability": sdd_res,
            "evidence": evidence_res,
            "summary_markdown": summary_md,
        }
        print("\n" + json.dumps(result_payload, indent=2, ensure_ascii=False))

    sys.exit(0 if overall_passed else 1)


if __name__ == "__main__":
    main()
