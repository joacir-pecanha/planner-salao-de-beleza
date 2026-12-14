# TASK-011: Sincronização Bidirecional com Google Calendar (OAuth2, SecureStore e Privacidade)

## 1. Metadados
- **ID:** TASK-011
- **Épico / Módulo:** EP-06 — Sincronização Offline | Sync
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [05-sincronizacao-e-integracoes.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/05-sincronizacao-e-integracoes.md#3-fluxo-oauth2-e-sincroniza%C3%A7%C3%A3o-google-calendar)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Conecta o estúdio solo ao **Google Calendar** com sincronização bidirecional offline-first. Eventos criados no salão sem internet são enviados ao Google Calendar quando houver rede, e compromissos externos do Google Calendar são importados para a timeline (`origin = 'GOOGLE'`, bolinha `#B87BA1`) para evitar choques com compromissos pessoais da profissional, preservando privacidade estrita de valores e fichas técnicas.

---

## 3. Arquivos Impactados
- `mobile/src/services/sync/googleAuthService.ts` (Novo — OAuth2 + PKCE via `expo-auth-session` e tokens no `expo-secure-store`)
- `mobile/src/services/sync/googleCalendarAdapter.ts` (Novo — Push Outbox + Pull por `syncToken` e resolução Last-Write-Wins)
- `mobile/src/features/sync/useConnectedCalendars.ts` (Modificação — fluxo OAuth, botão `Sincronizar agora` e horário `last_google_sync_at`)
- `mobile/src/app/(tabs)/profile.tsx` (Modificação — conectar toggle `Google Calendar`, estado conectado e feedback de sync)
- `mobile/__tests__/services/sync/googleCalendarAdapter.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Autenticar via OAuth2 + PKCE (`https://www.googleapis.com/auth/calendar.events`) armazenando `access_token` e `refresh_token` exclusivamente no `expo-secure-store`.
- **RF-02:** **Push:** Processar itens `GOOGLE_CALENDAR` da `sync_queue` gravando `google_event_id` no SQLite e marcando `sync_status = 'SYNCED'`.
- **RF-03:** **Pull:** Buscar janela `[-7 dias, +60 dias]` / `syncToken` incremental no Google Calendar salvando eventos externos no SQLite (`origin = 'GOOGLE'`, sem valor financeiro) e permitindo botão manual `Sincronizar agora`.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Resolução de conflitos determinística por `updated_at` (Last-Write-Wins).
- **RT-02:** Renovação automática de `access_token` via `refresh_token` ao receber HTTP `401`.
- **RT-03:** Todos os eventos enviados passam por `payloadSanitizer.ts` garantindo zero exposição de preços (`R$`) ou `technical_notes`.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** `401` mesmo após tentativa de refresh (sessão revogada): desconectar flag de sync com alerta discreto pedindo reconexão sem apagar dados locais.
- **EX-02:** `410 Gone` (`syncToken` expirado no Google): limpar token incremental e executar full sync seguro da janela padrão.
- **EX-03:** Chamada manual `Sincronizar agora` sem internet: informar que os dados estão salvos offline e aguardam conexão.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `googleAuthService.ts` com OAuth2 + PKCE e `expo-secure-store`.
- [ ] **Passo 2:** Implementar `googleCalendarAdapter.ts` cobrindo Push (`CREATE`/`UPDATE`/`DELETE`), Pull incremental (`syncToken` + fallback `410`) e LWW.
- [ ] **Passo 3:** Integrar adaptador no `outboxEngine.ts` e conectar `useConnectedCalendars.ts` em `app/(tabs)/profile.tsx`.
- [ ] **Passo 4:** Escrever testes unitários com mocks HTTP (refresh `401`, `410 Gone`, LWW, sanitização e fallback offline); validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Eventos criados offline sobem para o Google Calendar ao reconectar e recebem `google_event_id`.
- [ ] **CA-02:** Eventos vindos do Google Calendar aparecem na timeline com indicador `#B87BA1` sem duplicar eventos já locais.
- [ ] **CA-03:** Tokens ficam apenas em `expo-secure-store` e nenhum dado sensível/financeiro é enviado.
- [ ] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
