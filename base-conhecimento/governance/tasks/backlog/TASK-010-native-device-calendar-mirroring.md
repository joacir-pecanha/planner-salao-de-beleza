# TASK-010: Espelhamento Offline no Calendário Nativo do Dispositivo (expo-calendar)

## 1. Metadados
- **ID:** TASK-010
- **Épico / Módulo:** EP-06 — Sincronização Offline | Sync
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [05-sincronizacao-e-integracoes.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/05-sincronizacao-e-integracoes.md#4-espelhamento-no-calend%C3%A1rio-do-dispositivo-expo-calendar)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Permite espelhar os atendimentos e bloqueios criados no **Aura Planner** diretamente no aplicativo de calendário nativo do celular (Apple Calendar no iOS / Agenda local no Android) usando `expo-calendar`, inclusive **sem internet**. Ajuda a profissional a visualizar seus compromissos do estúdio na agenda padrão do sistema ou smartwatch sem expor valores nem notas técnicas.

---

## 3. Arquivos Impactados
- `mobile/src/services/sync/deviceCalendarAdapter.ts` (Novo — adaptador `expo-calendar` com criação de calendário dedicado `Aura Planner`)
- `mobile/src/features/sync/useConnectedCalendars.ts` (Novo — controle dos switches e botão `Atualizar dispositivo` no Perfil)
- `mobile/src/app/(tabs)/profile.tsx` (Modificação — conectar switches reais e feedback da seção `Agendas conectadas`)
- `mobile/__tests__/services/sync/deviceCalendarAdapter.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Ao ativar `Calendário do dispositivo` na aba `Perfil`, solicitar permissão nativa de calendário e criar/localizar calendário local dedicado chamado `Aura Planner` (cor `#8D31A8`).
- **RF-02:** Espelhar operações `CREATE`, `UPDATE` e `DELETE` da `sync_queue` (`target = 'DEVICE_CALENDAR'`) salvando o `native_event_id` na tabela `appointments`.
- **RF-03:** Permitir disparo manual pelo botão `Atualizar dispositivo` na seção `Agendas conectadas`.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Operar 100% via APIs nativas (`expo-calendar`: `requestCalendarPermissionsAsync`, `getCalendarsAsync`, `createCalendarAsync`, `createEventAsync`, `updateEventAsync`, `deleteEventAsync`), sem exigir rede.
- **RT-02:** Usar títulos e descrições sanitizadas via `payloadSanitizer.ts` (sem valores `R$` e sem `technical_notes`).

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Permissão de calendário negada: reverter switch para `false` e exibir orientação para liberar nas Configurações do aparelho.
- **EX-02:** Evento nativo deletado manualmente pelo usuário fora do app (`updateEventAsync` falha): recriar evento e atualizar `native_event_id` no SQLite ou tratar remoção limpa no `DELETE`.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `deviceCalendarAdapter.ts` abstraindo diferenças entre iOS (`source`) e Android (`isLocalAccount`) para criar o calendário `Aura Planner`.
- [ ] **Passo 2:** Registrar o adaptador no `outboxEngine.ts` para `target = 'DEVICE_CALENDAR'`.
- [ ] **Passo 3:** Criar `useConnectedCalendars.ts` e conectar os controles de `Calendário do dispositivo` em `app/(tabs)/profile.tsx`.
- [ ] **Passo 4:** Escrever testes unitários com mock de `expo-calendar` (criação, atualização, evento órfão e permissão negada); validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Atendimentos criados em modo avião são espelhados no calendário nativo com título sanitizado e sem valores financeiros.
- [ ] **CA-02:** Reagendamentos e cancelamentos atualizam/removem o `native_event_id` correspondente.
- [ ] **CA-03:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-04:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
