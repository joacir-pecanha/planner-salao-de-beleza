# Feature 03 — Detalhes e Ciclo de Vida do Atendimento

> **Tela de Referência Stitch:** `Detalhes do Agendamento — Mobile` (`screens/node_6071732229275527630`)  
> **Rota Expo Router:** `app/appointment/[id].tsx`  
> **Prioridade:** P0 (Core Offline)

---

## 1. Visão Geral

Exibe todos os dados do atendimento (cliente, WhatsApp, notas técnicas/alergias, procedimentos contratados, valor e local) e permite gerenciar seu ciclo de vida offline no salão: **confirmar**, **marcar como concluído**, **reagendar**, **registrar falta (`Não compareceu`)** ou **cancelar**.

---

## 2. User Stories

- **US-01:** Como profissional, quero ver rapidamente as observações técnicas da cliente (ex.: alergias ou fórmula de tintura) antes de iniciar o procedimento, mesmo sem internet.
- **US-02:** Como profissional, quero enviar uma confirmação rápida pelo WhatsApp da cliente com um toque quando estiver conectada.
- **US-03:** Como profissional, quero registrar se a cliente confirmou, compareceu/concluiu ou faltou (`Não compareceu`) para manter o histórico fiel da agenda.
- **US-04:** Como profissional, quero reagendar ou cancelar um atendimento removendo lembretes antigos e propagando a alteração quando voltar a ficar online.

---

## 3. Estrutura da Tela (Baseada no Stitch)

1. **Top App Bar:** Botão `arrow_back`, título `Detalhes do agendamento` e badge de status semântico (`Agendado`, `Confirmado`, `Concluído`, `Não compareceu` ou `Cancelado`).
2. **Banner de Feedback (Condicional):** Exibido após mudança de status (`Status atualizado.`).
3. **Card de Identificação da Cliente:**
   - Avatar circular com iniciais (ex.: `CM`) em tom pastel.
   - Nome da cliente (`Clara Mendes`) — toque navega para `clients/[id]` quando houver `client_id`.
   - Subtítulo com telefone formatado (ex.: `(11) 99876-5432`) e local (`No estúdio`).
   - Botão de ação rápida: `Confirmar via WhatsApp` (deep-link `https://wa.me/55...` com texto pré-formatado; se offline, exibe aviso e oferece copiar número/mensagem).
4. **Alerta Técnico da Cliente (Condicional):**
   - Exibido automaticamente em destaque suave (`warning-container` ou `pastel-blush-soft`) quando `clients.technical_notes` não for vazio (ex.: *"Sensibilidade a amônia · Tonalizante 7.1 + OX 10 vol"*).
5. **Procedimentos e Valores (`appointment_services`):**
   - Lista discriminada de cada serviço com duração e preço individual (`Corte Feminino · 60 min · R$ 110,00`, `Escova Modelada · 30 min · R$ 70,00`).
   - Totalizador: Duração total (`90 min`) e Valor total (`R$ 180,00` em `tabular-nums`).
6. **Grid de Metadados (Proximidade Gestalt):**
   - `Data`: `14 Dez 2026`
   - `Horário`: `09:00 – 10:30` (`tabular-nums`)
   - `Local`: `No estúdio` (ou `location_detail`, ex.: `Cabine 01` / endereço a domicílio)
   - `Origem`: `Local`, `Google` ou `Aura + Google`
7. **Seção `Observações do atendimento`:** Notas pontuais daquela sessão.
8. **Barra de Ações (conforme status atual):**
   - Se `SCHEDULED`: botão `Confirmar presença` -> muda para `CONFIRMED`.
   - Primária (para `SCHEDULED`/`CONFIRMED`): `Marcar como concluído` (ícone `check_circle`).
   - Secundárias: `Reagendar` (altera data/horário/duração/local) e `Não compareceu` (registra `NO_SHOW`).
   - Destrutiva suave: `Cancelar` (solicita confirmação antes de alterar para `CANCELLED`).

---

## 4. Regras de Negócio Offline (Expo)

1. **Transições de Status:**
   - `SCHEDULED` → `CONFIRMED` | `COMPLETED` | `NO_SHOW` | `CANCELLED`
   - `CONFIRMED` → `COMPLETED` | `NO_SHOW` | `CANCELLED`
   - Todas as transições atualizam `status` e `updated_at` imediatamente no SQLite e definem `sync_status = 'PENDING'`.
2. **Limpeza de Notificação e Agenda Externa:**
   - Ao mudar para `COMPLETED`, `NO_SHOW` ou `CANCELLED`: cancelar `local_notification_id` via `Notifications.cancelScheduledNotificationAsync`.
   - Ao mudar para `NO_SHOW` ou `CANCELLED`: remover evento nativo via `Calendar.deleteEventAsync` (se `native_event_id` existir) e enfileirar `DELETE` na `sync_queue` para o Google Calendar (se `google_event_id` existir).
3. **Reagendamento:**
   - Permite alterar `date_iso`, `start_time`, `duration_minutes` e `location_type` / `location_detail`, checando conflito local no SQLite.
   - Reagenda a notificação local e atualiza o evento nativo (`Calendar.updateEventAsync`), além de enfileirar `UPDATE` na `sync_queue`.
4. **Deep-link WhatsApp:**
   - Monta URL `https://wa.me/55${phone}?text=${encodeURIComponent(...)}` contendo nome da cliente, data, horário e serviços. Caso o aparelho esteja sem rede (`expo-network`), avisa a usuária e copia a mensagem para a área de transferência (`expo-clipboard`).

---

## 5. Critérios de Aceite (Given / When / Then)

- **CA-01 (Visualização Offline com Ficha Técnica):**  
  **Dado** que a cliente possui `technical_notes` preenchido e o aparelho está offline,  
  **Quando** a profissional abre os detalhes do atendimento,  
  **Então** a tela exibe o bloco de alerta técnico da cliente, os serviços discriminados em `appointment_services` e o valor total em `R$`.

- **CA-02 (Registro de Falta / No-Show):**  
  **Dado** que o atendimento está `Confirmado`,  
  **Quando** a profissional toca em `Não compareceu` e confirma,  
  **Então** o status passa para `NO_SHOW`, a notificação pendente é cancelada, o evento deixa de somar na previsão de faturamento do dia e a entrada permanece registrada no histórico da cliente.

- **CA-03 (Cancelamento com Limpeza Local):**  
  **Dado** que o atendimento possui notificação local e evento no calendário nativo,  
  **Quando** a profissional confirma `Cancelar`,  
  **Então** o status muda para `CANCELLED`, a notificação é cancelada, o evento nativo é excluído e um item `DELETE` entra na `sync_queue`.

---

## 6. Plano de Testes

- **Unitário:** Máquina de estados de status, geração da URL WhatsApp com encoding PT-BR e cálculo de totalizador de serviços.
- **Integração:** Verificar limpeza de `local_notification_id`, atualização de `native_event_id` e geração de item na `sync_queue` em cancelamento e reagendamento offline.
