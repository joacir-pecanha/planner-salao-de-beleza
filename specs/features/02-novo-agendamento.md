# Feature 02 — Criação de Novo Atendimento e Bloqueio de Horário (Offline-First)

> **Tela de Referência Stitch:** `Aura Planner — Mobile` (`screens/node_2098245397996519593`, aba `Adicionar`)  
> **Rota Expo Router:** `app/(tabs)/add.tsx`  
> **Prioridade:** P0 (Core Offline)

---

## 1. Visão Geral

Permite cadastrar um novo atendimento de salão de beleza/estética (vinculado a uma cliente e a um ou mais serviços do catálogo) ou criar um **bloqueio de horário** (almoço, folga, curso) diretamente no **SQLite local**, funcionando 100% offline. Após salvar, agenda o lembrete local (`expo-notifications`), espelha no calendário nativo (`expo-calendar`) e enfileira na `sync_queue` para o Google Calendar.

---

## 2. User Stories

- **US-01:** Como profissional, quero selecionar uma cliente já cadastrada ou cadastrá-la na hora em poucos segundos (`+ Nova cliente`) sem perder o preenchimento do agendamento.
- **US-02:** Como profissional, quero escolher um ou mais serviços do meu catálogo (ex.: Coloração + Escova) para que a duração total e o valor sejam calculados automaticamente.
- **US-03:** Como profissional, quero poder ajustar manualmente a duração (para cabelos mais longos ou procedimentos de até 240+ min) ou o preço final (desconto/acréscimo) antes de salvar.
- **US-04:** Como profissional, quero poder bloquear um horário na agenda (almoço, compromisso pessoal) sem precisar cadastrar cliente nem serviço.
- **US-05:** Como profissional, quero ser alertada imediatamente caso já exista outro atendimento ou bloqueio no mesmo horário.

---

## 3. Modos e Campos do Formulário

No topo da tela, um seletor segmentado (`tabs-horizontal`) permite alternar entre:
- **Atendimento** (padrão)
- **Bloquear horário**

### 3.1 Modo `Atendimento`
| Campo | Tipo de Controle | Obrigatório | Regra / Default |
| :--- | :--- | :--- | :--- |
| **Cliente** | Campo de busca offline em `clients` + botão inline `+ Nova cliente` | Sim | Abre lista filtrada por nome/telefone ou Bottom Sheet de cadastro rápido ([Feature 07](file:///C:/Users/Joacir/Desktop/planner/specs/features/07-cadastro-rapido-de-clientes.md)) |
| **Serviços / Procedimentos** | Lista/chips filtráveis do catálogo (`services` com `active = 1`), multi-seleção + atalho `Gerenciar catálogo` | Sim (mín. 1) | Soma automática de `duration_minutes` e `price_cents` |
| **Dia** | Seletor com ícone `calendar_today` + atalhos rápidos | Sim | Default: dia selecionado na aba `Agenda` ou hoje |
| **Horário** | Seletor 24h com ícone `schedule` | Sim | Formato `HH:mm` (`tabular-nums`) |
| **Duração total** | Chips/input numérico (`30`, `50`, `60`, `90`, `120`, `180`, `240 min` ou custom) | Sim | Default: soma dos serviços selecionados (ou `default_duration_minutes` se ajustado) |
| **Valor total (`R$`)** | Input monetário BRL (`tabular-nums`) | Sim | Default: soma dos preços dos serviços selecionados; editável para desconto/ajuste |
| **Local do atendimento** | Seletor segmentado (`No estúdio` \| `A domicílio`) + campo opcional de detalhe | Sim | Default: `No estúdio` (`STUDIO`) |
| **Observações** | `TextInput` multiline | Não | Ex.: "Trazer referência de mechas", "Confirmado sinal" |
| **Ação Principal** | Botão `Agendar atendimento` (`button-primary` + `event_available`) | — | Altura mínima `44dp` |

### 3.2 Modo `Bloquear horário`
- **Motivo do bloqueio:** Texto curto ou chips rápidos (`Almoço`, `Folga`, `Curso / Evento`, `Manutenção`).
- **Dia, Horário e Duração:** Mesmos seletores de data/hora/duração.
- **Ação Principal:** `Salvar bloqueio` (grava em `appointments` com `is_block = 1`, `client_id = NULL`, `total_price_cents = 0`).

---

## 4. Regras de Negócio Offline (Expo)

1. **Validação Local de Conflito:**
   - Antes de inserir, verificar no SQLite se há sobreposição de intervalo `[start_time, start_time + duration_minutes]` no mesmo `date_iso` com `status NOT IN ('CANCELLED', 'NO_SHOW')` e `deleted_at IS NULL`.
   - Caso haja conflito, exibir confirmação explícita (*"Já existe um atendimento ou bloqueio nesse horário. Deseja salvar mesmo assim?"*) para permitir encaixes quando necessário.
2. **Persistência Transacional SQLite:**
   - Executar dentro de uma transação (`db.withTransactionAsync`):
     - Gerar `appointment_id` (UUID v4 offline via `expo-crypto`).
     - Inserir em `appointments` com `client_name_snapshot`, `service_summary` (nomes unidos por ` + `), `duration_minutes`, `total_price_cents`, `origin = 'LOCAL'`, `status = 'SCHEDULED'`, `sync_status = 'PENDING'`.
     - Inserir cada serviço selecionado em `appointment_services` preservando `service_name_snapshot`, `duration_minutes_snapshot` e `price_cents_snapshot`.
     - Se `google_sync_enabled = 1`, inserir item `CREATE` na `sync_queue` (`target = 'GOOGLE_CALENDAR'`).
3. **Efeitos Colaterais Locais (Sem Rede):**
   - Se `is_block = 0` e `auto_reminder_enabled = 1`, agendar notificação local via `expo-notifications` para `start_datetime - reminder_minutes_before` e salvar `local_notification_id`.
   - Se `device_calendar_sync_enabled = 1`, criar evento via `expo-calendar` e salvar `native_event_id`.
4. **Pós-submissão:**
   - Limpar o formulário, atualizar o `selectedDay` para a data agendada, navegar para a aba `Agenda` e exibir toast: `Atendimento agendado com sucesso.` (ou `Horário bloqueado com sucesso.`).

---

## 5. Critérios de Aceite (Given / When / Then)

- **CA-01 (Agendamento Multi-serviço Offline):**  
  **Dado** que o aparelho está sem internet e existem os serviços `Coloração` (`120 min`, `R$ 220,00`) e `Escova` (`40 min`, `R$ 70,00`),  
  **Quando** a profissional seleciona a cliente `Beatriz Almeida`, marca ambos os serviços, escolhe `15/12` às `14:00`, local `No estúdio` e toca em `Agendar atendimento`,  
  **Então** o app calcula automaticamente `160 min` e `R$ 290,00`, grava `appointments` + 2 linhas em `appointment_services` no SQLite, adiciona `CREATE` na `sync_queue` e exibe o card na timeline de `15/12`.

- **CA-02 (Cadastro Rápido Inline):**  
  **Dado** que a cliente ainda não está cadastrada durante o agendamento,  
  **Quando** a profissional toca em `+ Nova cliente`, preenche nome e WhatsApp e salva no Bottom Sheet,  
  **Então** a nova cliente é salva em `clients` e já volta selecionada no formulário sem apagar os serviços nem o horário escolhidos.

- **CA-03 (Bloqueio de Horário):**  
  **Dado** que a profissional seleciona o modo `Bloquear horário`, informa `Almoço`, `12:00`, `60 min` e salva,  
  **Então** um registro com `is_block = 1` é salvo no SQLite sem exigir cliente ou serviço e impede conflito silencioso caso tente agendar às `12:30`.

---

## 6. Plano de Testes

- **Unitário:** Soma de duração e preço de múltiplos serviços, cálculo de sobreposição de horários (incluindo procedimentos > 180 min) e validação de campos obrigatórios.
- **Integração (SQLite + Notifications):** Transação gravando `appointments` + `appointment_services` + `sync_queue`, além de mock de `Notifications.scheduleNotificationAsync`.
