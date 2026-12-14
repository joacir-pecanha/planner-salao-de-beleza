# Aura Planner — Planner para Salão de Beleza e Estética

> **Aplicativo Mobile Offline-First (React Native + Expo)** para gestão de agenda diária, catálogo de serviços (duração e preço) e cadastro rápido de clientes de um **estúdio solo de salão de beleza e estética**.

---

## Visão Geral do Projeto

O **Aura Planner** segue a metodologia **Spec-Driven Development (SDD)** e foi projetado para operar **100% offline** como fonte primária de verdade no dispositivo (`expo-sqlite`), sincronizando em segundo plano via fila transacional (`sync_queue` / Outbox Pattern) com o **Google Calendar** e espelhando no **Calendário Nativo (iOS / Android)** via `expo-calendar`.

- **Público-alvo (MVP):** Estúdio solo de beleza e estética (1 profissional / 1 agenda).
- **Stack Mobile:** React Native, Expo Router, TypeScript, `expo-sqlite`, `expo-notifications`, `expo-calendar`, `expo-secure-store`, `expo-network`.
- **Origem Visual (Stitch):** Projeto *Agenda Planner* (`projects/15238557305223237853`).

---

## Estrutura de Documentação e Governança

```text
planner-salao-de-beleza/
├── specs/                                  # Especificações Técnicas e de Features (SSOT)
│   ├── 00-overview-e-arquitetura-offline.md
│   ├── 01-design-system.md
│   └── features/
│       ├── 01-agenda-calendario-timeline.md
│       ├── 02-novo-agendamento.md
│       ├── 03-detalhes-e-ciclo-de-vida-agendamento.md
│       ├── 04-perfil-preferencias-e-notificacoes.md
│       ├── 05-sincronizacao-e-integracoes.md
│       ├── 06-catalogo-de-servicos.md
│       └── 07-cadastro-rapido-de-clientes.md
├── docs/
│   └── project-backlog-cards.md            # Catálogo de Épicos, Cards e Kanban GitHub Project
└── base-conhecimento/
    └── governance/                         # Governança SDD, Templates e Backlog de Tasks
        ├── README.md
        ├── templates/task-template.md
        └── tasks/
            ├── backlog/                    # TASK-001 a TASK-012 aprovadas para execução
            ├── in-progress/
            └── completed/
```

---

## Especificações (SDD)

- [Visão Geral e Arquitetura Offline-First (Expo)](specs/00-overview-e-arquitetura-offline.md)
- [Design System Aura Planner](specs/01-design-system.md)
- [Feature 01 — Agenda, Calendário Mensal e Timeline Diária](specs/features/01-agenda-calendario-timeline.md)
- [Feature 02 — Novo Atendimento e Bloqueio de Horário](specs/features/02-novo-agendamento.md)
- [Feature 03 — Detalhes e Ciclo de Vida do Atendimento](specs/features/03-detalhes-e-ciclo-de-vida-agendamento.md)
- [Feature 04 — Perfil, Preferências e Notificações Locais](specs/features/04-perfil-preferencias-e-notificacoes.md)
- [Feature 05 — Sincronização Google Calendar e Calendário Nativo](specs/features/05-sincronizacao-e-integracoes.md)
- [Feature 06 — Catálogo de Serviços (Duração e Preço)](specs/features/06-catalogo-de-servicos.md)
- [Feature 07 — Cadastro Rápido de Clientes](specs/features/07-cadastro-rapido-de-clientes.md)
