# TASK-002: Camada de Persistência SQLite Real, Migrações e Repositórios Offline

## 1. Metadados
- **ID:** TASK-002
- **Épico / Módulo:** EP-02 — Banco de Dados Local | Infra
- **Status:** COMPLETED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [00-overview-e-arquitetura-offline.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/00-overview-e-arquitetura-offline.md#4-modelo-de-dados-local-sqlite)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** 2026-12-14

---

## 2. Contexto e Valor de Negócio
Implementa o núcleo de persistência local-first utilizando `expo-sqlite` como Single Source of Truth (SSOT) operacional do **Aura Planner**. Garante que clientes, catálogo de serviços, atendimentos, snapshots de serviços contratados, preferências do estúdio e a fila transacional `sync_queue` funcionem em disco com resposta imediata (< 16 ms) mesmo sem conectividade no salão.

---

## 3. Arquivos Impactados
- `mobile/src/infrastructure/database/db.ts` (Novo — singleton `openDatabaseAsync('aura_planner.db')`, `PRAGMA foreign_keys = ON`, `journal_mode = WAL`)
- `mobile/src/infrastructure/database/migrations.ts` (Novo — DDL versionado via `PRAGMA user_version` para as 6 tabelas)
- `mobile/src/infrastructure/database/types.ts` (Novo — tipos TypeScript alinhados às 6 tabelas e enums de status)
- `mobile/src/infrastructure/database/repositories/clientsRepository.ts` (Novo)
- `mobile/src/infrastructure/database/repositories/servicesRepository.ts` (Novo)
- `mobile/src/infrastructure/database/repositories/appointmentsRepository.ts` (Novo)
- `mobile/src/infrastructure/database/repositories/profileRepository.ts` (Novo)
- `mobile/src/infrastructure/database/repositories/syncQueueRepository.ts` (Novo)
- `mobile/__tests__/database/migrations.test.ts` (Testes — DDL, foreign keys, snapshots e FIFO outbox)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Criar e migrar automaticamente na inicialização as 6 tabelas definidas na Spec 00: `clients`, `services`, `appointments`, `appointment_services`, `profile_preferences` e `sync_queue`.
- **RF-02:** Garantir que cada criação/edição/remoção de atendimento gere registro atômico em `appointments` + `appointment_services` (snapshots) + `sync_queue` quando aplicável.
- **RF-03:** Inicializar `profile_preferences` (`id = 1`) com defaults seguros (`08:30`–`18:00`, `default_duration_minutes = 50`, `reminder_minutes_before = 15`, `morning_summary_time = '07:30'`).

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Uso estrito de `expo-sqlite` (`openDatabaseAsync`, `execAsync`, `runAsync`, `getAllAsync`, `getFirstAsync`, `withTransactionAsync`).
- **RT-02:** Valores monetários armazenados sempre como inteiros (`price_cents`, `total_price_cents`) e IDs em UUID v4 (`expo-crypto`).
- **RT-03:** `PRAGMA foreign_keys = ON;` habilitado em toda abertura de conexão, com `ON DELETE CASCADE` em `appointment_services`.
- **RT-04:** Suporte a injeção de instância de banco (`setDatabaseInstance`) para execução determinística de testes unitários offline.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Reexecução idempotente do executor de migrações sem perder dados em atualizações do app (`PRAGMA user_version`).
- **EX-02:** Rollback automático em caso de falha parcial durante gravação transacional de atendimento + serviços + fila de sync.
- **EX-03:** Recuperação limpa caso o app seja encerrado abruptamente no meio de uma escrita (`WAL mode`).

---

## 5. Plano de Execução Passo a Passo
- [x] **Passo 1:** Definir `types.ts` com todas as entidades, enums (`AppointmentStatus`, `LocationType`, `ServiceCategory`, `SyncStatus`) e DTOs.
- [x] **Passo 2:** Implementar `migrations.ts` com o DDL completo das 6 tabelas, índices de busca/data e controle por `PRAGMA user_version`.
- [x] **Passo 3:** Criar `db.ts` com inicialização segura, pragmas e injeção para testes.
- [x] **Passo 4:** Implementar os 5 repositórios tipados (`clients`, `services`, `appointments`, `profile`, `syncQueue`) respeitando snapshots históricos.
- [x] **Passo 5:** Criar testes de integração SQLite em `__tests__/database/migrations.test.ts` e rodar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [x] **CA-01:** Migração inicial cria as 6 tabelas com `user_version = 1` e `foreign_keys = ON` sem erros.
- [x] **CA-02:** Testes comprovam que alterar preço/duração em `services` não altera `appointment_services` de atendimentos existentes.
- [x] **CA-03:** Fila `sync_queue` preserva ordenação FIFO por `created_at ASC` e controle de `attempts`.
- [x] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e 100% dos testes passando.
- [x] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 2026-12-14
- **Decisões Arquiteturais:** 
  - Instalados `expo-sqlite` (`~58.0.19`) e `expo-crypto` (`~58.0.9`) via `npx expo install`, com plugin `expo-sqlite` registrado em `mobile/app.json`.
  - Definido o contrato estrutural `AuraSQLiteDatabase` em `mobile/src/infrastructure/database/types.ts` compatível com `SQLiteDatabase` do `expo-sqlite` SDK 58, permitindo injeção determinística via `setDatabaseInstance` em `db.ts`.
  - Configurados `PRAGMA journal_mode = WAL;` e `PRAGMA foreign_keys = ON;` fora de transações em `configureConnection`, e controle transacional de migrações via `PRAGMA user_version` (`LATEST_SCHEMA_VERSION = 1`) com seed idempotente de `profile_preferences (id = 1)` em `migrations.ts`.
  - Implementado `buildSanitizedSyncPayload` em `utils.ts` e operações atômicas (`withTransactionAsync`) em `appointmentsRepository.ts` gravando `appointments` + `appointment_services` (snapshots) + `sync_queue` (sem `total_price_cents`, `price_cents_snapshot` ou `technical_notes`).
  - Criado adaptador SQLite real para testes (`mobile/__tests__/database/sqliteTestAdapter.ts`) utilizando `node:sqlite` (`DatabaseSync` em memória e em disco para validar WAL mode, FK/CASCADE e rollback real de transações).
- **Desafios Encontrados:** 
  - Como `tsconfig.json` mantém `"strict": true` sem `@types/node` (apenas `"types": ["jest"]`), os módulos nativos Node (`node:sqlite`, `node:crypto`, `node:fs`, `node:path`, `node:os`) utilizados apenas no adaptador e na suíte de testes foram tipados com interfaces locais estritas sem uso de `any`.
- **Evidências de Teste:** 
  - `npx tsc --noEmit` em `mobile/`: **0 erros** (exit code `0`).
  - `npm test -- --watchAll=false` em `mobile/`: **3/3 suítes aprovadas, 31/31 testes aprovados** (`__tests__/theme/tokens.test.ts`, `__tests__/components/ui.test.tsx`, `__tests__/database/migrations.test.ts`).
  - `python .agents/skills/pr-prepare/scripts/run_quality_gate.py --strict`: **`STATUS FINAL DO QUALITY GATE: [APROVADO]`** (exit code `0`).
- **Aprovação e Conclusão:** Validado, testado e aprovado por Joacir Peçanha em 2026-12-14; tarefa movida para `base-conhecimento/governance/tasks/completed/`.
