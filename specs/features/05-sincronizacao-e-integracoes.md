# Feature 05 — Sincronização Offline-First (Google Calendar & Calendário Nativo)

> **Tela de Referência Stitch:** `Aura Planner — Mobile` (`screens/node_2098245397996519593`, seção `Agendas conectadas` na aba `Perfil`)  
> **Rota Expo Router:** `app/(tabs)/profile.tsx` (seção `Agendas conectadas`) + `services/sync/`  
> **Prioridade:** P1 (Sync & Integrações)

---

## 1. Visão Geral

Gerencia a integração do aplicativo offline-first do estúdio com duas agendas externas:
1. **Google Calendar:** Sincronização bidirecional automática via fila (`sync_queue`) quando houver internet.
2. **Calendário do dispositivo (iOS / Android):** Espelhamento direto na agenda nativa do aparelho via `expo-calendar`, funcionando inclusive **sem internet**.

---

## 2. User Stories

- **US-01:** Como profissional, quero conectar meu Google Calendar para que atendimentos e bloqueios criados offline no salão sejam enviados automaticamente quando o celular recuperar conexão.
- **US-02:** Como profissional, quero receber na minha timeline do Aura Planner compromissos vindos do Google Calendar para evitar choques de horário com minha agenda pessoal.
- **US-03:** Como profissional, quero espelhar meus atendimentos no calendário nativo do iOS/Android mesmo quando estiver sem internet.
- **US-04:** Como profissional, quero que informações sensíveis das clientes (alergias, fórmulas químicas e valores cobrados) permaneçam privadas no app e não sejam expostas em calendários externos.

---

## 3. Elementos de UI (Baseados no Stitch)

Seção **`Agendas conectadas`** na aba `Perfil`:
- Indicador de status no cabeçalho: `Atualizado às 08:40` (ou `Pendente (offline)` quando houver itens na `sync_queue` sem rede).
- **Card 1 — `Google Calendar`:**
  - Subtítulo: `Sincronização bidirecional ativa` (quando conectado/ligado)
  - Toggle (`toggle-standard`)
  - Botão de ação: `Sincronizar agora` (`button-secondary`)
- **Card 2 — `Calendário do dispositivo`:**
  - Subtítulo: `Espelhar na agenda nativa (iOS / Android)`
  - Toggle (`toggle-standard`)
  - Botão de ação: `Atualizar dispositivo` (`button-secondary`)

---

## 4. Arquitetura Técnica de Sincronização e Privacidade (Expo)

### 4.1 Formato e Privacidade do Evento Exportado
Para proteger dados sensíveis do estúdio de beleza e estética:
- **Título do evento externo:**
  - Atendimento (`is_block = 0`): `"[Nome da Cliente] — [Resumo dos Serviços]"` (ex.: `"Clara Mendes — Corte Feminino + Escova"`).
  - Bloqueio (`is_block = 1`): `"[Bloqueio] [Motivo]"` (ex.: `"[Bloqueio] Almoço"`).
- **Descrição do evento externo:** Contém apenas local (`No estúdio` / `A domicílio`) e observações pontuais do atendimento (`appointments.notes`), **nunca** incluindo `clients.technical_notes` (alergias/fórmulas) nem `total_price_cents`.

### 4.2 Calendário Nativo (`expo-calendar`) — 100% Offline
- Ao ativar o toggle `Calendário do dispositivo`:
  1. Solicitar `Calendar.requestCalendarPermissionsAsync()`.
  2. Criar ou localizar um calendário dedicado chamado `"Aura Planner"` com a cor primária `#8D31A8` (`light-primary`).
  3. Percorrer atendimentos/bloqueios ativos (`status IN ('SCHEDULED', 'CONFIRMED')`) no SQLite que ainda não possuem `native_event_id` e criá-los localmente via `Calendar.createEventAsync`.
- O botão `Atualizar dispositivo` força uma varredura de reconciliação entre SQLite e `expo-calendar` mesmo em modo avião.

### 4.3 Google Calendar (`expo-auth-session` + `expo-secure-store` + `expo-network`)
- **Autenticação:** Fluxo OAuth2 PKCE via `expo-auth-session/providers/google` com escopo `https://www.googleapis.com/auth/calendar.events`. Tokens salvos exclusivamente em `expo-secure-store`.
- **Envio (Push / Outbox):**
  - Listener de rede (`expo-network` / `NetInfo`): ao detectar transição `offline -> online`, processar `sync_queue` em ordem cronológica.
  - Em caso de falha HTTP (5xx/timeout), incrementar `attempts` e aplicar *backoff* exponencial sem perder o dado local.
  - Após sucesso, atualizar `google_event_id` e marcar `sync_status = 'SYNCED'` em `appointments`.
- **Recebimento (Pull):**
  - Buscar eventos da janela `[hoje - 7 dias, hoje + 60 dias]` usando `syncToken` incremental quando disponível.
  - Eventos externos desconhecidos são salvos no SQLite com `origin = 'GOOGLE'`, `client_id = NULL`, `total_price_cents = 0` e `status = 'CONFIRMED'`.
- **Resolução de Conflitos:** Estratégia *Last-Write-Wins* comparando `updated_at` (UTC) do registro local com o `updated` do evento no Google Calendar.
- **Feedback:** Atualizar `last_google_sync_at` em `profile_preferences` e exibir toast `Google Calendar sincronizado com sucesso.` (ou `Sem conexão — alterações salvas na fila local.` se offline).

---

## 5. Critérios de Aceite (Given / When / Then)

- **CA-01 (Espelhamento Nativo Offline):**  
  **Dado** que o dispositivo está em modo avião e a profissional concedeu permissão de calendário,  
  **Quando** ativa `Calendário do dispositivo` e toca em `Atualizar dispositivo`,  
  **Então** os atendimentos locais são espelhados no calendário nativo `"Aura Planner"` sem incluir preços ou notas técnicas, e o toast `Calendário do dispositivo atualizado.` é exibido.

- **CA-02 (Sincronização Diferida Google Calendar):**  
  **Dado** que a profissional criou 2 atendimentos offline com `Google Calendar` ativo,  
  **Quando** o dispositivo recupera conexão com a internet,  
  **Então** o worker processa os 2 itens da `sync_queue`, cria os eventos no Google Calendar, atualiza `sync_status` para `SYNCED` e atualiza o horário em `Atualizado às HH:mm`.

- **CA-03 (Privacidade de Dados na Exportação):**  
  **Dado** que um atendimento tem `total_price_cents = 25000` e a cliente possui `technical_notes = "Alergia a formol"`,  
  **Quando** o payload de sincronização é montado para Google Calendar ou `expo-calendar`,  
  **Então** nem o valor financeiro nem as notas técnicas estão presentes no payload enviado.

---

## 6. Plano de Testes

- **Unitário:** Serialização do payload externo validando ausência de `price_cents` e `technical_notes`, processamento da `sync_queue` e *Last-Write-Wins*.
- **Integração (Mocks Expo):**
  - Simular modo offline -> criação de atendimento -> retorno online -> consumo completo da `sync_queue`.
  - Mock de `expo-calendar` validando criação, atualização e exclusão de eventos no calendário `"Aura Planner"`.
