---
name: pr-draft
description: >-
  Gera automaticamente o título e a descrição de um Pull Request (PR) no projeto
  Aura Planner (planner-salao-de-beleza) analisando o histórico de commits e as
  alterações (diffs) da branch atual em relação à branch base.
---

# PR Draft Generator — Aura Planner

Esta skill analisa os commits e as alterações feitas na branch atual do repositório **Aura Planner (`planner-salao-de-beleza`)** em relação à branch base (`main` ou `develop`) para criar um título padronizado (**Conventional Commits**) e uma descrição técnica clara, pronta para copiar e colar no Pull Request.

---

## Fluxo de Execução

### 1. Identificar a branch atual e a branch base
1. Verifique a branch atual:
   ```bash
   git branch --show-current
   ```
2. Identifique a branch base de integração (priorizando `origin/main`, com suporte a `origin/develop` ou `main` local; pergunte ao usuário caso haja ambiguidade):
   ```bash
   git rev-parse --verify origin/main 2>/dev/null || git rev-parse --verify origin/develop 2>/dev/null || git rev-parse --verify main
   ```

### 2. Coletar os commits e as alterações
1. Obtenha a lista resumida de commits exclusivos da branch atual:
   ```bash
   git log <branch_base>..HEAD --oneline
   ```
2. Obtenha detalhes dos commits (autor e mensagens completas):
   ```bash
   git log <branch_base>..HEAD --pretty=format:"- %h: %s (%an)"
   ```
3. Obtenha a lista dos arquivos alterados e volume de linhas:
   ```bash
   git diff --stat <branch_base>..HEAD
   ```
4. Se necessário para entender mudanças críticas de lógica (ex.: schema SQLite, snapshots históricos, Outbox `sync_queue`, Google Calendar/Calendário Nativo ou Design System), inspecione o diff dos arquivos-chave:
   ```bash
   git diff <branch_base>..HEAD -- <arquivo>
   ```

### 3. Gerar o Título do PR
* Aplique a convenção de **Conventional Commits**:
  - `feat(mobile): <descrição>` para novas funcionalidades do app Expo
  - `feat(sync): <descrição>` para integrações Google Calendar / `expo-calendar` / Outbox
  - `fix: <descrição>` para correção de bugs
  - `refactor: <descrição>` para refatoração de código sem alteração de comportamento
  - `docs: <descrição>` para documentação e especificações SDD (`specs/` ou `docs/`)
  - `test: <descrição>` para testes automatizados
  - `chore: <descrição>` para manutenção, dependências Expo ou governança
* Quando houver identificador de tarefa SDD na branch ou nos commits (ex.: `TASK-003`), inclua-o no título (ex.: `feat(mobile): TASK-003 catalogo de servicos offline`).
* O título deve ser direto, conciso (máximo 72 caracteres) e focar no impacto principal da entrega.

### 4. Gerar a Descrição do PR
Estrutura padronizada para a descrição do PR:

```markdown
## 📌 Resumo
<!-- Explicação concisa do objetivo do PR e contexto no Aura Planner (estúdio solo de beleza e estética) -->

## 🛠️ Alterações Realizadas
<!-- Lista em tópicos das principais modificações técnicas implementadas -->
- ...
- ...

## 📜 Commits da Branch
<!-- Lista dos commits incluídos neste PR -->
- `hash` Mensagem do commit

## 🧪 Como Testar e Validar
<!-- Passo a passo para reproduzir ou validar o comportamento offline-first e de UI localmente -->
1. ...
2. ...

## ✅ Checklist
- [ ] Operação offline-first (`expo-sqlite`) e snapshots históricos preservados (se aplicável)
- [ ] Código testado localmente (`npx tsc --noEmit` e testes unitários sem erros)
- [ ] Nenhum segredo, token OAuth ou dado sensível exposto
- [ ] Especificações SDD (`specs/`) e documentação atualizadas (se aplicável)
```

### 5. Apresentação ao Usuário
* Apresente o **Título sugerido** em destaque.
* Apresente a **Descrição** dentro de um bloco Markdown pronto para copiar e colar na plataforma (GitHub).
