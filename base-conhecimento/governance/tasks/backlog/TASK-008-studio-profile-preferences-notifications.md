# TASK-008: Perfil do Estúdio Solo, Preferências de Expediente e Notificações Locais

## 1. Metadados
- **ID:** TASK-008
- **Épico / Módulo:** EP-05 — Ciclo de Vida e Perfil | Mobile
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [04-perfil-preferencias-e-notificacoes.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/04-perfil-preferencias-e-notificacoes.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Implementa a aba `Perfil` (`app/(tabs)/profile.tsx`), a tela de edição do estúdio (`app/profile/edit.tsx`) e o serviço 100% local de notificações (`expo-notifications`). Centraliza a identidade do estúdio solo (ex.: *Clara Studio*), o hub `Gestão do estúdio` (atalhos diretos com contadores vivos para `Catálogo de serviços` e `Clientes`), as regras de expediente e os lembretes locais automáticos sem servidor remoto.

---

## 3. Arquivos Impactados
- `mobile/src/services/notifications/localNotifications.ts` (Novo — wrapper `expo-notifications` para lembretes e resumo matinal)
- `mobile/src/features/profile/useStudioProfile.ts` (Novo — leitura/escrita em `profile_preferences` + contadores vivos)
- `mobile/src/app/(tabs)/profile.tsx` (Novo — aba `Perfil` com card do estúdio, `Gestão do estúdio`, preferências e placeholder `Agendas conectadas`)
- `mobile/src/app/profile/edit.tsx` (Novo — edição de nome do estúdio, profissional, especialidade, foto local, expediente e dias ativos)
- `mobile/__tests__/services/localNotifications.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Exibir card do estúdio solo (`Clara Studio`, especialidade, iniciais ou foto local via `expo-image-picker` + badge `Ativo`) com acesso à edição.
- **RF-02:** Exibir seção `Gestão do estúdio` com atalhos diretos para `Catálogo de serviços` (`services/index`) e `Clientes` (`clients/index`) mostrando contadores atualizados em tempo real do SQLite.
- **RF-03:** Permitir configurar expediente (`08:30 – 18:00`), dias ativos (`Ter a Sáb`), duração padrão (`50 min`), lembrete pré-atendimento (`15 min` antes) e resumo matinal (`07:30`).

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Persistir imagem de avatar localmente via `expo-file-system` no diretório do app (sem dependência de cloud storage).
- **RT-02:** Agendar/cancelar notificações locais determinísticas por `appointment.id` usando `expo-notifications`.
- **RT-03:** Fidelidade visual às telas `Aura Planner — Mobile` (aba `Perfil`) e `Configurações do Perfil — Mobile` (`screens/node_5459966342583290851`).

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Caso permissão de notificações seja negada pelo usuário no iOS/Android, reverter toggle com orientação clara e botão para abrir Configurações do sistema.
- **EX-02:** Se `start_time - reminder_minutes` já estiver no passado no momento do agendamento, não disparar erro nem agendar notificação vencida.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `localNotifications.ts` com criação de canal Android, pedido de permissão e agendamento/cancelamento por `local_notification_id`.
- [ ] **Passo 2:** Criar `useStudioProfile.ts` lendo `profile_preferences` e contadores reais de `services` e `clients`.
- [ ] **Passo 3:** Implementar `app/(tabs)/profile.tsx` integrando os atalhos de `Gestão do estúdio`.
- [ ] **Passo 4:** Implementar `app/profile/edit.tsx` com seletor de dias ativos, horários e foto local.
- [ ] **Passo 5:** Escrever testes unitários de cálculo de horário de lembrete/resumo e validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Alterar expediente, dias ativos ou toggles de lembrete persiste offline e sobrevive ao reinício do app.
- [ ] **CA-02:** Contadores na seção `Gestão do estúdio` atualizam automaticamente ao cadastrar serviços ou clientes.
- [ ] **CA-03:** Permissão negada de notificações é tratada graciosamente sem crash.
- [ ] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
