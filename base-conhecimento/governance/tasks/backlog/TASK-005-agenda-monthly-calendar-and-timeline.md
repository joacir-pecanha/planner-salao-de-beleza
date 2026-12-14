# TASK-005: Tela de Agenda: Calendário Mensal, Previsão Diária Ocultável e Timeline Offline

## 1. Metadados
- **ID:** TASK-005
- **Épico / Módulo:** EP-04 — Agenda e Agendamento | Mobile
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [01-agenda-calendario-timeline.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/01-agenda-calendario-timeline.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Implementa a tela principal do **Aura Planner** (`Agenda`), onde a profissional inicia o dia no estúdio. Combina o calendário mensal interativo com pontos indicadores de ocupação, o cabeçalho com atalho rápido `Hoje, DD Mês`, a previsão diária de atendimentos e faturamento com botão de privacidade (ocultar `R$` no balcão) e a timeline cronológica dos cards lidos diretamente do SQLite.

---

## 3. Arquivos Impactados
- `mobile/src/features/agenda/MonthlyCalendarCard.tsx` (Novo — grade 7 colunas, navegação `< >`, pontos indicadores e `+ Novo`)
- `mobile/src/features/agenda/TimelineAppointmentCard.tsx` (Novo — bloco de horário/duração, cliente, serviços, local e valor `R$`)
- `mobile/src/features/agenda/useAgendaDay.ts` (Novo — consultas SQLite de ocupação mensal e timeline ordenada por `start_time`)
- `mobile/src/app/(tabs)/index.tsx` (Novo — tela principal da aba `Agenda`)
- `mobile/__tests__/features/agenda/agendaTimeline.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Exibir cabeçalho `Aura / Planner do estúdio` e pill interativa `Hoje, DD Mês` que reseta seleção e scroll para o dia atual.
- **RF-02:** Renderizar calendário mensal com dias da semana em português (`Dom`..`Sáb`), bolinha `#AC4FC6` para dias com atendimentos ativos (excluindo cancelados/faltas) e `#B87BA1` para eventos vindos do Google Sync.
- **RF-03:** Exibir resumo do dia selecionado (`X atendimentos · R$ Y,YY`) com toggle de visibilidade (ícone olho) que mascara o valor (`R$ •••••`) para privacidade na frente de clientes.
- **RF-04:** Renderizar timeline cronológica diferenciando atendimentos normais, bloqueios de horário (`is_block = 1` em `#FFECED`/`#F7DCDE`) e permitindo tocar no card para navegar para `appointment/[id]`.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Leitura 100% offline via `appointmentsRepository` com resposta abaixo de 16 ms.
- **RT-02:** Soma de faturamento prevista desconsidera `is_block = 1` e status `CANCELLED` ou `NO_SHOW`.
- **RT-03:** Lista cronológica com `FlatList` e pull-to-refresh sem quebrar quando não há rede.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Estado vazio amigável (`"Nenhum atendimento agendado para este dia"` + CTA para abrir aba `Adicionar`) quando o dia estiver livre.
- **EX-02:** Mudança de mês preservando performance sem travar troca rápida entre dias.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Criar `useAgendaDay.ts` com queries mensais de dots e diária ordenada + cálculo de previsão financeira.
- [ ] **Passo 2:** Implementar `MonthlyCalendarCard.tsx` com tokens Pantone/Pastel e legenda (`Com atendimentos`, `Google Sync`, `+ Novo`).
- [ ] **Passo 3:** Implementar `TimelineAppointmentCard.tsx` suportando todos os status e modo bloqueio.
- [ ] **Passo 4:** Integrar tudo em `app/(tabs)/index.tsx` com header `Aura` e toggle de privacidade financeira.
- [ ] **Passo 5:** Escrever testes unitários de cálculo de previsão (excluindo bloqueios/cancelados/faltas) e ordenação; validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Selecionar dias no calendário atualiza instantaneamente timeline, contagem e receita do dia offline.
- [ ] **CA-02:** Botão olho oculta/exibe corretamente o total `R$` sem afetar o restante da tela.
- [ ] **CA-03:** Cards de bloqueio e status de atendimento respeitam cores definidas no Design System.
- [ ] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
