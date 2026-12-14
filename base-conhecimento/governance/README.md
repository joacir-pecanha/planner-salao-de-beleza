# Governança & Base de Conhecimento — Aura Planner

Bem-vindo à base de governança e conhecimento do projeto **Aura Planner (`planner-salao-de-beleza`)**. Este repositório adota a metodologia **Spec-Driven Development (SDD)** para coordenar o desenvolvimento assistido por agentes de inteligência artificial em conjunto com a supervisão humana.

---

## 1. Estrutura de Governança e Papéis

- **Responsável Humano / Tech Lead:** Joacir Peçanha
- **Regra Central de Governança:** Qualquer alteração no schema SQLite (`expo-sqlite`), contratos de sincronização (`sync_queue` / Google Calendar), tokens do Design System ou avanço de épicos exige **aprovação explícita de Joacir Peçanha**.
- **Agentes de IA:** Atuam como executores especializados (Planejamento, Implementação, Testes e Verificação), operando estritamente dentro dos limites definidos nas especificações (`specs/`) e tarefas (`base-conhecimento/governance/tasks/`).

---

## 2. Estrutura de Diretórios da Governança

```text
base-conhecimento/governance/
├── README.md                          # Este documento (visão geral)
├── templates/                         # Templates padronizados
│   └── task-template.md               # Modelo de 7 seções para tarefas executáveis
└── tasks/                             # Ciclo de vida das tarefas
    ├── backlog/                       # Tarefas planejadas aprovadas (TASK-001 a TASK-012)
    ├── in-progress/                   # Tarefa ativa em desenvolvimento
    └── completed/                     # Tarefas finalizadas, testadas e aprovadas
```

---

## 3. Ciclo de Vida de uma Tarefa (SDD Workflow)

```text
[ Requisito em specs/ ]
         ↓
1. PLANNER AGENT elabora SPEC / TASK-XXX em tasks/backlog/
         ↓
2. JOACIR PEÇANHA analisa e prioriza no Board (Move TASK para tasks/in-progress/)
         ↓
3. CODER AGENT implementa seguindo estritamente as especificações e Design System
         ↓
4. TESTER/AUDITOR AGENT valida tipos (tsc --noEmit), testes unitários e critérios (CA)
         ↓
5. JOACIR PEÇANHA realiza a revisão final e move a tarefa para tasks/completed/
```

---

## 4. Documentação de Domínio e Backlog de Referência

- [docs/project-backlog-cards.md](../../../docs/project-backlog-cards.md): Catálogo completo de Épicos, Cards (`TASK-001` a `TASK-012`) e guia do GitHub Project Kanban.
- [specs/00-overview-e-arquitetura-offline.md](../../../specs/00-overview-e-arquitetura-offline.md): Arquitetura Expo Offline-First, stack, modelo SQLite (6 tabelas) e rotas Expo Router.
- [specs/01-design-system.md](../../../specs/01-design-system.md): Tokens Pantone/Pastel, tipografia (`Alata`, `Instrument Sans`, `Spline Sans Mono`) e componentes React Native.
- [specs/features/01-agenda-calendario-timeline.md](../../../specs/features/01-agenda-calendario-timeline.md): Calendário mensal e timeline diária.
- [specs/features/02-novo-agendamento.md](../../../specs/features/02-novo-agendamento.md): Novo atendimento multi-serviço e bloqueio de horário.
- [specs/features/03-detalhes-e-ciclo-de-vida-agendamento.md](../../../specs/features/03-detalhes-e-ciclo-de-vida-agendamento.md): Detalhes, WhatsApp, notas técnicas e ciclo de vida.
- [specs/features/04-perfil-preferencias-e-notificacoes.md](../../../specs/features/04-perfil-preferencias-e-notificacoes.md): Perfil do estúdio solo, expediente e notificações locais.
- [specs/features/05-sincronizacao-e-integracoes.md](../../../specs/features/05-sincronizacao-e-integracoes.md): Sincronização Google Calendar e Calendário Nativo (`expo-calendar`).
- [specs/features/06-catalogo-de-servicos.md](../../../specs/features/06-catalogo-de-servicos.md): Catálogo offline de serviços (duração, preço e categorias).
- [specs/features/07-cadastro-rapido-de-clientes.md](../../../specs/features/07-cadastro-rapido-de-clientes.md): Cadastro rápido inline e ficha completa da cliente.
