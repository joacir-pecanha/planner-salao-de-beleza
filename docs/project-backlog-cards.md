# Aura Planner (Salão de Beleza) — Catálogo de Cards e Tarefas do GitHub Project

Este documento consolida todos os **Cards de Tarefas e Histórias** mapeados a partir das especificações SDD em `specs/` (`00-overview-e-arquitetura-offline.md`, `01-design-system.md` e `features/01` a `07`) para o aplicativo mobile offline-first **Aura Planner** (estúdio solo de salão de beleza e estética).

Eles foram estruturados no mesmo padrão do projeto `field-ops` para inserção direta nas **Issues** e no **GitHub Project (Kanban)** do repositório [`joacir-pecanha/planner-salao-de-beleza`](https://github.com/joacir-pecanha/planner-salao-de-beleza).

---

## 1. Estrutura de Épicos do MVP

| Épico | Nome do Épico | Módulos / Labels | Qtd Cards | Specs Principais |
| :--- | :--- | :--- | :---: | :--- |
| **EP-01** | **Fundação Expo, Design System e Navegação** | `module:mobile`, `epic:foundation` | 1 | `00-overview`, `01-design-system` |
| **EP-02** | **Persistência SQLite Offline-First e Repositórios** | `module:infra`, `epic:database` | 1 | `00-overview` (Seção 4) |
| **EP-03** | **Catálogo de Serviços e Cadastro Rápido de Clientes** | `module:mobile`, `epic:catalog-clients` | 2 | `features/06`, `features/07` |
| **EP-04** | **Agenda, Calendário Mensal, Timeline e Novo Agendamento** | `module:mobile`, `epic:agenda-booking` | 2 | `features/01`, `features/02` |
| **EP-05** | **Ciclo de Vida do Atendimento, Perfil e Notificações Locais** | `module:mobile`, `epic:lifecycle-profile` | 2 | `features/03`, `features/04` |
| **EP-06** | **Outbox, Calendário Nativo e Google Calendar** | `module:sync`, `epic:offline-sync` | 3 | `00-overview`, `features/05` |
| **EP-07** | **Seed Data, Testes Offline e Validação E2E do MVP** | `module:infra`, `epic:e2e-release` | 1 | Todas (`00` a `07`) |

---

## 2. Matriz de Rastreabilidade e Mapeamento de Cards

| Card ID | Título do Card / Issue | Módulo | Prioridade | Spec de Referência | Tarefa no SDD |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **TASK-001** | Bootstrap Expo, Design System Aura Planner e Navegação Base | `module:mobile` | P0 | `00-overview`, `01-design-system` | [TASK-001](../base-conhecimento/governance/tasks/backlog/TASK-001-expo-bootstrap-design-system-navigation.md) |
| **TASK-002** | Camada de Persistência SQLite Real, Migrações e Repositórios Offline | `module:infra` | P0 | `00-overview` | [TASK-002](../base-conhecimento/governance/tasks/backlog/TASK-002-sqlite-persistence-migrations-repositories.md) |
| **TASK-003** | Catálogo de Serviços Offline com Categorias, Duração, Preço e Arquivamento | `module:mobile` | P0 | `features/06` | [TASK-003](../base-conhecimento/governance/tasks/backlog/TASK-003-offline-service-catalog-crud.md) |
| **TASK-004** | Cadastro Rápido de Clientes Inline, Busca Instantânea e Ficha Técnica | `module:mobile` | P0 | `features/07` | [TASK-004](../base-conhecimento/governance/tasks/backlog/TASK-004-quick-client-registration-and-profile.md) |
| **TASK-005** | Tela de Agenda: Calendário Mensal, Previsão Diária Ocultável e Timeline Offline | `module:mobile` | P0 | `features/01` | [TASK-005](../base-conhecimento/governance/tasks/backlog/TASK-005-agenda-monthly-calendar-and-timeline.md) |
| **TASK-006** | Novo Atendimento Multi-Serviço com Snapshots, Bloqueios e Detecção de Conflitos | `module:mobile` | P0 | `features/02` | [TASK-006](../base-conhecimento/governance/tasks/backlog/TASK-006-new-appointment-multi-service-and-blocks.md) |
| **TASK-007** | Detalhes do Atendimento, Atalho WhatsApp, Ficha Técnica e Ciclo de Vida | `module:mobile` | P0 | `features/03` | [TASK-007](../base-conhecimento/governance/tasks/backlog/TASK-007-appointment-details-and-lifecycle.md) |
| **TASK-008** | Perfil do Estúdio Solo, Preferências de Expediente e Notificações Locais | `module:mobile` | P0 | `features/04` | [TASK-008](../base-conhecimento/governance/tasks/backlog/TASK-008-studio-profile-preferences-notifications.md) |
| **TASK-009** | Motor Outbox (`sync_queue`) com Idempotência, Backoff Exponencial e Rede | `module:sync` | P1 | `00-overview`, `features/05` | [TASK-009](../base-conhecimento/governance/tasks/backlog/TASK-009-outbox-sync-queue-engine-and-connectivity.md) |
| **TASK-010** | Espelhamento Offline no Calendário Nativo do Dispositivo (`expo-calendar`) | `module:sync` | P1 | `features/05` | [TASK-010](../base-conhecimento/governance/tasks/backlog/TASK-010-native-device-calendar-mirroring.md) |
| **TASK-011** | Sincronização Bidirecional com Google Calendar (OAuth2, SecureStore e Privacidade) | `module:sync` | P1 | `features/05` | [TASK-011](../base-conhecimento/governance/tasks/backlog/TASK-011-google-calendar-bidirectional-sync.md) |
| **TASK-012** | Massa de Dados (Seed Data), Roteiro E2E Offline e Validação de Release do MVP | `module:infra` | P0 | `00` a `07` | [TASK-012](../base-conhecimento/governance/tasks/backlog/TASK-012-seed-data-and-e2e-mvp-validation.md) |

---

## 3. Configuração Recomendada no GitHub Project (v2)

Ao criar o board no **GitHub Projects** vinculado ao repositório `joacir-pecanha/planner-salao-de-beleza`, utilize a mesma estrutura adotada no `field-ops`:

### 3.1 Colunas do Quadro Kanban
1. **Backlog Geral:** Tarefas aprovadas aguardando início (`tasks/backlog/`).
2. **Sprint Backlog / Ready:** Tarefas priorizadas para a sprint atual.
3. **In Progress:** Tarefa em desenvolvimento ativo (`tasks/in-progress/`).
4. **In Review / Audit:** Código concluído aguardando validação de `tsc`, testes unitários e critérios de aceitação.
5. **Done:** Tarefas testadas, integradas e aprovadas por Joacir Peçanha (`tasks/completed/`).

### 3.2 Campos Customizados (Custom Fields)
- **Module:** Single select (`Mobile`, `Infra`, `Sync`).
- **Epic:** Single select (`EP-01 Foundation`, `EP-02 Database`, `EP-03 Catalog & Clients`, `EP-04 Agenda & Booking`, `EP-05 Lifecycle & Profile`, `EP-06 Offline Sync`, `EP-07 E2E Release`).
- **Priority:** Single select (`P0 - Core Offline`, `P1 - Sync & Integrations`).
- **Tech Lead:** Assignee (`joacir-pecanha`).
- **SDD Task ID:** Text (`TASK-001` até `TASK-012`).
