# [TASK-ID]: [Título Conciso da Tarefa]

## 1. Metadados
- **ID:** TASK-XXX
- **Épico / Módulo:** [EP-XX — Nome | Mobile / Infra / Sync]
- **Status:** [DRAFT | APPROVED | IN_PROGRESS | IN_REVIEW | DONE]
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [specs/...](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/...)
- **Data de Criação:** AAAA-MM-DD
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Contextualização da tarefa no fluxo de valor do **Aura Planner** (estúdio solo de salão de beleza e estética) conforme documentado em `specs/`. Explique o problema resolvido e o impacto prático no atendimento offline-first.

---

## 3. Arquivos Impactados
Liste todos os arquivos que serão criados, modificados ou excluídos (agentes não devem alterar arquivos fora desta lista sem autorização explícita):
- `mobile/src/...` (Novo / Modificação)
- `mobile/__tests__/...` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** O sistema deve...
- **RF-02:** A profissional deve ser capaz de...

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Uso estrito do SQLite local (`expo-sqlite`) como SSOT operacional offline.
- **RT-02:** Valores monetários armazenados em centavos inteiros (`INTEGER`) e durações em minutos inteiros.
- **RT-03:** Validação rigorosa de entradas e schemas com TypeScript estrito (e Zod onde aplicável).
- **RT-04:** Fidelidade aos tokens do Design System (`specs/01-design-system.md`) e compatibilidade com Expo Router.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Comportamento em modo avião / ausência de internet.
- **EX-02:** Comportamento em caso de permissão de sistema negada (notificações, calendário nativo).
- **EX-03:** Integridade após encerramento inesperado ou reabertura do aplicativo.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Modelagem de tipos, constantes e validações em `src/domain/`.
- [ ] **Passo 2:** Implementação da camada de persistência / repositório / serviço em `src/infrastructure/` ou `src/services/`.
- [ ] **Passo 3:** Implementação de hooks/casos de uso e estado reativo offline.
- [ ] **Passo 4:** Implementação dos componentes de UI e integração nas rotas `src/app/`.
- [ ] **Passo 5:** Criação e execução de testes unitários e validação estática (`npx tsc --noEmit`).

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Critério funcional mensurável 1.
- [ ] **CA-02:** Critério funcional mensurável 2.
- [ ] **CA-03:** Ausência total de erros em `npx tsc --noEmit` e testes automatizados passando.
- [ ] **CA-04:** Privacidade local garantida (sem exposição de notas técnicas/valores em integrações externas).
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
