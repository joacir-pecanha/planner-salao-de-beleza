# TASK-009: Motor Outbox (sync_queue) com Idempotência, Backoff Exponencial e Rede

## 1. Metadados
- **ID:** TASK-009
- **Épico / Módulo:** EP-06 — Sincronização Offline | Sync
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [00-overview-e-arquitetura-offline.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/00-overview-e-arquitetura-offline.md#2-princ%C3%ADpios-de-arquitetura-offline-first-expo) · [05-sincronizacao-e-integracoes.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/05-sincronizacao-e-integracoes.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Garante confiabilidade total na sincronização entre o SQLite local e as agendas externas (`DEVICE_CALENDAR` e `GOOGLE_CALENDAR`). Toda mutação realizada sem internet no salão entra em ordem FIFO na tabela `sync_queue`, evitando perda de alterações e impedindo eventos duplicados ou loops infinitos quando o aparelho alterna entre modo avião, Wi-Fi e 4G.

---

## 3. Arquivos Impactados
- `mobile/src/services/sync/outboxEngine.ts` (Novo — worker FIFO, lock de concorrência, backoff exponencial e limpeza)
- `mobile/src/services/sync/networkMonitor.ts` (Novo — listener `expo-network` para disparo automático ao reconectar)
- `mobile/src/services/sync/payloadSanitizer.ts` (Novo — filtro estrito que remove valores `R$` e notas técnicas sensíveis)
- `mobile/__tests__/services/sync/outboxEngine.test.ts` (Testes — FIFO, idempotência, backoff e sanitização)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Processar itens pendentes da `sync_queue` em ordem FIFO (`created_at ASC`) roteando para adaptadores `DEVICE_CALENDAR` e `GOOGLE_CALENDAR`.
- **RF-02:** Monitorar conectividade via `expo-network` para disparar automaticamente a fila `GOOGLE_CALENDAR` ao recuperar internet (quando habilitado no perfil), mantendo `DEVICE_CALENDAR` executando mesmo offline.
- **RF-03:** Atualizar `appointments.sync_status` (`PENDING` -> `SYNCED` ou `ERROR`) e `last_google_sync_at` em `profile_preferences`.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Garantir idempotência por `entity_id` + `operation` + `target` e lock em memória evitando duas execuções simultâneas do worker.
- **RT-02:** Aplicar backoff exponencial em falhas temporárias (`attempts` e `last_error` persistidos no SQLite) sem bloquear o uso da UI.
- **RT-03:** `payloadSanitizer.ts` deve garantir por contrato que `total_price_cents` e `clients.technical_notes` nunca sejam incluídos no payload externo padrão.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Falha de rede durante lote: interromper somente target `GOOGLE_CALENDAR` mantendo itens restantes na fila sem perda de estado.
- **EX-02:** `DELETE` antes de o `CREATE` correspondente ter sido sincronizado: cancelar ambos localmente na fila sem chamar API externa.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `payloadSanitizer.ts` com bloqueio explícito de dados sensíveis/financeiros.
- [ ] **Passo 2:** Implementar `outboxEngine.ts` com processamento FIFO, compactação `CREATE+DELETE` offline, backoff e atualização de `sync_status`.
- [ ] **Passo 3:** Criar `networkMonitor.ts` integrado ao ciclo de vida do app (`AppState` + `expo-network`).
- [ ] **Passo 4:** Escrever testes unitários cobrindo FIFO, backoff, cancelamento de fila pré-sync e sanitização; validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Mutações offline permanecem preservadas na fila após fechar e reabrir o app e são drenadas em ordem FIFO ao reconectar.
- [ ] **CA-02:** Testes comprovam que nenhum valor monetário nem alergia/nota técnica vaza pelo sanitizador.
- [ ] **CA-03:** Ausência total de erros em `npx tsc --noEmit` e testes unitários aprovados.
- [ ] **CA-04:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
