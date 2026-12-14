# TASK-006: Novo Atendimento Multi-Serviço com Snapshots, Bloqueios e Detecção de Conflitos

## 1. Metadados
- **ID:** TASK-006
- **Épico / Módulo:** EP-04 — Agenda e Agendamento | Mobile
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [02-novo-agendamento.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/02-novo-agendamento.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Implementa o fluxo principal de criação de registros na aba `Adicionar` (`app/(tabs)/add.tsx`). Permite agendar múltiplos procedimentos de beleza/estética para uma cliente (com cálculo automático de duração e preço total a partir do catálogo e edição manual livre), acionar o cadastro rápido `+ Nova cliente` inline ou bloquear horários na agenda (almoço, folga, curso), tudo offline e com alerta de conflito de horário.

---

## 3. Arquivos Impactados
- `mobile/src/domain/appointments/conflictDetector.ts` (Novo — cálculo de sobreposição `[start, start + duration)` no SQLite)
- `mobile/src/features/appointments/useCreateAppointment.ts` (Novo — submissão atômica atendimento + snapshots + fila outbox)
- `mobile/src/features/appointments/ServiceChipsSelector.tsx` (Novo — chips multi-seleção com duração/preço do catálogo)
- `mobile/src/app/(tabs)/add.tsx` (Novo — tela `Novo registro na agenda` com modos `Atendimento` e `Bloquear horário`)
- `mobile/__tests__/features/appointments/createAppointment.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Alternar entre os modos `Atendimento` e `Bloquear horário`, ocultando seleção de cliente, serviços, preço e local no modo bloqueio.
- **RF-02:** Permitir buscar cliente ou abrir `QuickClientSheet` inline via `+ Nova cliente`, mantendo os demais campos preenchidos.
- **RF-03:** Permitir multi-seleção de serviços ativos do catálogo, recalculando automaticamente `Duração (min)` e `Valor total (R$)`, permitindo ajuste manual posterior (ex.: cabelo longo ou desconto).
- **RF-04:** Suportar escolha de local (`No estúdio` / `A domicílio` + complemento opcional), dia, hora de início e observações.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Gravação em transação única no SQLite: `appointments` + N linhas em `appointment_services` (snapshots) + item `CREATE` em `sync_queue`.
- **RT-02:** Detecção local de conflito de horário (`conflictDetector.ts`) comparando intervalos de registros não cancelados/não faltosos no mesmo `date_iso`.
- **RT-03:** Após salvar, agendar lembrete local (`expo-notifications`) e disparar espelhamento nativo caso ativo.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Em caso de conflito de horário, exibir modal/alerta claro listando o agendamento colidente com opções `Escolher outro horário` ou `Agendar mesmo assim`.
- **EX-02:** Validar obrigatoriedade de cliente (ou motivo no bloqueio) e pelo menos 1 serviço ou título customizado antes de persistir.
- **EX-03:** Limpar estado do formulário apenas após confirmação bem-sucedida da transação no SQLite.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `conflictDetector.ts` e testes de borda para horários contíguos vs sobrepostos (ex.: 09:00+60m e 10:00).
- [ ] **Passo 2:** Criar `ServiceChipsSelector.tsx` consumindo serviços ativos do catálogo com soma automática.
- [ ] **Passo 3:** Implementar `useCreateAppointment.ts` com persistência transacional de `appointments`, `appointment_services` e `sync_queue`.
- [ ] **Passo 4:** Construir `app/(tabs)/add.tsx` conectando modo Atendimento/Bloqueio e `QuickClientSheet`.
- [ ] **Passo 5:** Validar fluxo completo via testes unitários e `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Multi-seleção de serviços recalcula corretamente minutos e `R$` em tempo real e grava snapshots individuais.
- [ ] **CA-02:** Cadastro rápido inline de cliente funciona sem resetar horário/serviços selecionados.
- [ ] **CA-03:** Alerta de conflito detecta corretamente sobreposição com atendimentos e bloqueios existentes.
- [ ] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e testes aprovados.
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
