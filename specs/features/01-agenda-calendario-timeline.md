# Feature 01 — Agenda, Calendário Mensal e Timeline Diária

> **Tela de Referência Stitch:** `Aura Planner — Mobile` (`screens/node_2098245397996519593`, aba `Agenda`)  
> **Rota Expo Router:** `app/(tabs)/index.tsx`  
> **Prioridade:** P0 (Core Offline)

---

## 1. Visão Geral

Permite à profissional de beleza e estética visualizar o calendário mensal, identificar rapidamente dias com atendimentos agendados ou bloqueios, acompanhar a previsão de faturamento do dia e consultar a linha do tempo vertical dos procedimentos — tudo com leitura instantânea via **SQLite local**, sem depender de internet no salão.

---

## 2. User Stories

- **US-01:** Como profissional do estúdio, quero visualizar o mês atual com marcações nos dias que possuem atendimentos para planejar minha semana mesmo sem internet.
- **US-02:** Como profissional, quero tocar em qualquer dia do calendário para ver a lista cronológica de clientes, serviços, valores e status daquele dia.
- **US-03:** Como profissional, quero ocultar/exibir rapidamente a previsão de faturamento do dia no topo da timeline caso uma cliente esteja olhando a tela comigo no balcão.
- **US-04:** Como profissional, quero usar o atalho `Hoje, DD Mês` para retornar imediatamente à data atual e tocar em um card para abrir os detalhes do atendimento.

---

## 3. Requisitos Funcionais e Comportamento Offline (Expo)

### 3.1 Cabeçalho & Ação Rápida
- Exibe marca **Aura** com subtítulo `Planner do estúdio` (ou `Planner de atendimentos`).
- Botão pill à direita com a data atual (`Hoje, 14 Dez`) que reseta o mês e o `selectedDay` para a data corrente do dispositivo.
- Banner/toast discreto no topo quando uma ação ocorre (ex.: `Atendimento agendado com sucesso.`).

### 3.2 Calendário Mensal Offline
- Cabeçalho com mês/ano (`Dezembro 2026`), subtítulo `Toque em um dia para ver os horários` e botões `chevron_left` / `chevron_right` (`44x44dp`).
- Grade de 7 colunas com abreviações `Dom`, `Seg`, `Ter`, `Qua`, `Qui`, `Sex`, `Sáb`.
- **Consulta SQLite:** Ao mudar de mês, executar query agregada local ignorando cancelados e faltas na contagem ativa:
  ```sql
  SELECT date_iso,
         SUM(CASE WHEN is_block = 0 AND status NOT IN ('CANCELLED', 'NO_SHOW') THEN 1 ELSE 0 END) as active_appointments,
         SUM(CASE WHEN is_block = 1 AND status != 'CANCELLED' THEN 1 ELSE 0 END) as block_count,
         SUM(CASE WHEN origin IN ('GOOGLE', 'MERGED') AND status NOT IN ('CANCELLED', 'NO_SHOW') THEN 1 ELSE 0 END) as google_count
  FROM appointments
  WHERE date_iso BETWEEN ? AND ? AND deleted_at IS NULL
  GROUP BY date_iso;
  ```
- **Legenda visual abaixo da grade:**
  - Indicador `Com atendimentos` (ponto `primary` para dias com `active_appointments > 0`).
  - Indicador `Google Sync` (ponto secundário quando `google_count > 0`).
  - Botão `+ Novo` à direita que navega para a aba `Adicionar` já pré-preenchendo o dia selecionado.

### 3.3 Timeline Diária (Continuidade Gestalt)
- Cabeçalho da seção:
  - Data por extenso (`Segunda, 14 de Dezembro`)
  - Contador e previsão do dia em `tabular-nums`: ex. `4 atendimentos · R$ 540,00` (soma de `total_price_cents` dos registros com `is_block = 0` e `status NOT IN ('CANCELLED', 'NO_SHOW')`), com botão ícone de olho para mascarar o valor (`R$ •••••`) por privacidade no estúdio.
- Lista ordenada por `start_time ASC` usando `FlatList`.
- **Card de Atendimento (`is_block = 0`, componente `card-interactive`):**
  - Horário inicial e duração (`09:00 · 90 min`) em `Spline Sans Mono` (`mono-md`, `tabular-nums`).
  - Badge de status semântico (`Agendado`, `Confirmado`, `Concluído`, `Não compareceu` ou `Cancelado`).
  - Nome da cliente (`title-md`, ex.: `Clara Mendes`).
  - Resumo dos serviços (`body-md`, ex.: `Corte Feminino + Escova Modelada`).
  - Rodapé discreto: local (`No estúdio` / `A domicílio`) + valor (`R$ 180,00` em `tabular-nums`) + indicador sutil se `sync_status = 'PENDING'`.
- **Card de Bloqueio de Horário (`is_block = 1`):**
  - Superfície `pastel-blush-soft` (`#FFECED`) com borda `outline-variant`, exibindo horário, duração e motivo do bloqueio (ex.: `12:00 · 60 min — Horário de almoço`).
- **Estado Vazio:** Quando o dia não tem atendimentos nem bloqueios, exibir mensagem acolhedora e botão `Agendar atendimento` direcionando para a aba `Adicionar`.

---

## 4. Critérios de Aceite (Given / When / Then)

- **CA-01 (Leitura Offline):**  
  **Dado** que o aparelho está em modo avião e existem 4 atendimentos ativos e 1 bloqueio de almoço salvos no SQLite para `2026-12-14`,  
  **Quando** a profissional abre a aba `Agenda`,  
  **Então** o calendário marca o dia `14`, o cabeçalho exibe `4 atendimentos` com a soma correta de `total_price_cents` e a timeline exibe os 5 itens ordenados por `start_time ASC` em menos de 100 ms.

- **CA-02 (Privacidade de Faturamento):**  
  **Dado** que a timeline exibe a previsão diária `R$ 540,00`,  
  **Quando** a profissional toca no ícone de privacidade ao lado do valor,  
  **Então** o montante é substituído por `R$ •••••` na interface sem alterar os dados no SQLite.

- **CA-03 (Seleção de Dia e Atalho `+ Novo`):**  
  **Dado** que a profissional selecionou o dia `18` na grade do calendário,  
  **Quando** toca em `+ Novo`,  
  **Então** o app abre a aba `Adicionar` com a data `2026-12-18` já selecionada.

- **CA-04 (Navegação para Detalhes):**  
  **Dado** que há um atendimento na timeline,  
  **Quando** a profissional toca no card do atendimento,  
  **Então** o app navega para `appointment/[id]` passando o `id` local do SQLite.

---

## 5. Plano de Testes

- **Unitário:** Geração da matriz mensal, cálculo da soma de `total_price_cents` ignorando `CANCELLED`/`NO_SHOW`/`is_block = 1`, e formatação BRL em `tabular-nums`.
- **Integração (SQLite):** Seed com atendimentos multi-serviços, bloqueios e faltas; validação da query de contagem mensal e ordenação por `start_time`.
- **UI/E2E:** Troca de mês (`<` / `>`), clique em `Hoje`, toggle de privacidade de valor e clique em `+ Novo`.
