# TASK-007: Detalhes do Atendimento, Atalho WhatsApp, Ficha Técnica e Ciclo de Vida

## 1. Metadados
- **ID:** TASK-007
- **Épico / Módulo:** EP-05 — Ciclo de Vida e Perfil | Mobile
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [03-detalhes-e-ciclo-de-vida-agendamento.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/03-detalhes-e-ciclo-de-vida-agendamento.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Implementa a tela de detalhes e gestão do ciclo de vida do atendimento (`Detalhes do Agendamento — Mobile`, `screens/node_6071732229275527630`). No dia a dia do salão, a profissional precisa consultar rapidamente alergias/fórmulas técnicas da cliente antes de começar o procedimento, enviar confirmação em um toque no WhatsApp e registrar transições como `Confirmado`, `Concluído`, `Não compareceu` (falta), reagendamento ou cancelamento — tudo 100% offline-first.

---

## 3. Arquivos Impactados
- `mobile/src/domain/appointments/lifecycleStateMachine.ts` (Novo — regras de transição de status e efeitos colaterais)
- `mobile/src/features/appointments/useAppointmentDetails.ts` (Novo — leitura offline + cliente + serviços + mutações)
- `mobile/src/features/appointments/RescheduleModal.tsx` (Novo — modal de reagendamento com checagem de conflito)
- `mobile/src/app/appointment/[id].tsx` (Novo — tela de detalhes, notas técnicas, WhatsApp e barra de ações)
- `mobile/__tests__/features/appointments/lifecycle.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Exibir cabeçalho com status (`Confirmado`, `Agendado`, `Concluído`, `Não compareceu`, `Cancelado`), data, horário, duração, local (`No estúdio` / `A domicílio`), cliente, telefone e serviços contratados (`appointment_services`) com valor total `R$`.
- **RF-02:** Exibir destaque visual para `Observações técnicas da cliente` (`clients.technical_notes`) e `Observações do atendimento`.
- **RF-03:** Disponibilizar botão de WhatsApp (`Enviar confirmação`) que abre deep-link com mensagem pré-preenchida em português (data, hora e serviço).
- **RF-04:** Permitir transições offline: `Confirmar`, `Concluir Atendimento`, `Não compareceu`, `Reagendar` (nova data/hora) e `Cancelar atendimento` com confirmação explícita.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Reagendar ou alterar status deve atualizar `appointments.updated_at`, cancelar/reagendar `local_notification_id` (`expo-notifications`) e enfileirar `UPDATE`/`DELETE` em `sync_queue`.
- **RT-02:** `CANCELLED` e `NO_SHOW` preservam o registro para histórico da cliente e deixam o horário livre para novos agendamentos sem acusar falso conflito.
- **RT-03:** Seguir fielmente o layout de `Detalhes do Agendamento — Mobile` (`screens/node_6071732229275527630`).

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Registro não encontrado ou excluído: exibir fallback amigável com botão de retorno seguro para a `Agenda`.
- **EX-02:** Atendimento sem telefone cadastrado na cliente: desabilitar botão de WhatsApp com texto explicativo.
- **EX-03:** Falha ao abrir app externo do WhatsApp: mostrar toast informando que não foi possível abrir o aplicativo.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `lifecycleStateMachine.ts` definindo transições válidas e limpeza de notificações/agenda.
- [ ] **Passo 2:** Criar `useAppointmentDetails.ts` integrando `appointmentsRepository`, `clientsRepository` e `syncQueueRepository`.
- [ ] **Passo 3:** Construir `RescheduleModal.tsx` reutilizando `conflictDetector.ts`.
- [ ] **Passo 4:** Implementar `app/appointment/[id].tsx` seguindo tokens e layout do Stitch.
- [ ] **Passo 5:** Escrever testes unitários da máquina de estados e reagendamento; validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Todas as 5 ações de ciclo de vida atualizam o SQLite instantaneamente offline e refletem na timeline.
- [ ] **CA-02:** Notas técnicas da cliente ficam visíveis antes do início do procedimento mesmo em modo avião.
- [ ] **CA-03:** Reagendamento remove notificação antiga e cria nova notificação + operação outbox.
- [ ] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
