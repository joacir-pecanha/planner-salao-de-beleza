---

## 📌 Resumo
<!-- Resumo executivo de 2 a 3 frases explicando o propósito da mudança e o impacto no estúdio solo de beleza e estética -->

## 🎯 Rastreabilidade e Governança (SDD)
- **Tarefa (Task):** [TASK-XXX](base-conhecimento/governance/tasks/...) <!-- ou N/A se chore/infra/docs -->
- **Especificação (Spec):** [specs/...](specs/00-overview-e-arquitetura-offline.md) <!-- ou specs/features/XX-...md -->
- **Módulo / Escopo:** [Mobile Expo | Infra / SQLite | Sync (Google / Calendário Nativo) | Governança / Specs]
- **Tipo de Alteração:** [feat | fix | refactor | docs | test | chore]

## 🛠️ Alterações Realizadas
<!-- Bullet points técnicos e concisos das principais modificações implementadas -->
- ...
- ...

## 📜 Commits da Branch
<!-- Lista dos commits incluídos neste Pull Request -->
- ...

## 🛡️ Quality Gate & Validações Técnicas
<!-- Bloco gerado pelo script run_quality_gate.py com o status de QA -->

## 🧪 Como Testar e Validar
<!-- Instruções passo a passo para o revisor testar e reproduzir o comportamento localmente no Expo -->
1. ...
2. ...

## ✅ Checklist de Definition of Done (DoD)
- [ ] Código segue a arquitetura Offline-First (`specs/00-overview-e-arquitetura-offline.md`) e o Design System (`specs/01-design-system.md`)
- [ ] Valores monetários persistidos em centavos inteiros (`INTEGER`) e snapshots históricos em `appointment_services` preservados (quando aplicável)
- [ ] Privacidade local garantida (valores `R$` e fichas técnicas não são enviados para calendários externos)
- [ ] Tipagem estática TypeScript validada sem erros (`npx tsc --noEmit`)
- [ ] Testes automatizados executados e passando (se aplicável)
- [ ] Auditoria de segurança aprovada (nenhum segredo, token OAuth ou `.env` commitado)
- [ ] Especificações SDD e tarefas (`base-conhecimento/governance/`) atualizadas

---
