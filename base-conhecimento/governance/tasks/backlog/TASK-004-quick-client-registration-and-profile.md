# TASK-004: Cadastro Rápido de Clientes Inline, Busca Instantânea e Ficha Técnica

## 1. Metadados
- **ID:** TASK-004
- **Épico / Módulo:** EP-03 — Catálogo e Clientes | Mobile
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [07-cadastro-rapido-de-clientes.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/07-cadastro-rapido-de-clientes.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Atende à agilidade real de atendimento por WhatsApp/telefone em um estúdio solo: permite cadastrar uma nova cliente em menos de 10 segundos diretamente de dentro do formulário `Adicionar` (`+ Nova cliente`) sem perder o preenchimento em andamento, além de oferecer lista offline com busca por nome/telefone e ficha completa contendo observações técnicas permanentes (alergias, fórmulas de coloração) e contagem de atendimentos/faltas.

---

## 3. Arquivos Impactados
- `mobile/src/domain/clients/clientSchema.ts` (Novo — validação e normalização de telefone DDD + número)
- `mobile/src/features/clients/QuickClientSheet.tsx` (Novo — Bottom Sheet / caixa inline `+ Nova cliente`)
- `mobile/src/features/clients/useClients.ts` (Novo — hook offline para busca, criação rápida e ficha)
- `mobile/src/app/clients/index.tsx` (Novo — lista alfabética offline, busca por nome/últimos dígitos e badge `Ficha técnica`)
- `mobile/src/app/clients/[id].tsx` (Novo — ficha da cliente, edição, atalho WhatsApp e histórico de atendimentos/faltas)
- `mobile/__tests__/features/clients/clients.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Exibir formulário rápido `+ Nova cliente` com apenas `Nome completo` (obrigatório), `Telefone / WhatsApp` (opcional, máscara BR) e `Observação técnica` (opcional), selecionando automaticamente a cliente criada ao salvar.
- **RF-02:** Permitir busca instantânea offline por nome completo ou últimos dígitos do telefone (`LIKE %query%` em `full_name` e `phone`).
- **RF-03:** Exibir na ficha da cliente (`clients/[id].tsx`) suas notas técnicas permanentes (alergias, fórmulas), botão de contato via WhatsApp (`https://wa.me/55...`) e histórico completo de atendimentos e faltas (`NO_SHOW`).

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Gerar UUID v4 localmente (`expo-crypto`) sem dependência de rede.
- **RT-02:** Garantir privacidade local: `clients.technical_notes` nunca é sincronizada para Google Calendar ou Calendário Nativo.
- **RT-03:** Seguir layout e tokens da sub-tela `Clientes` de `Aura Planner — Mobile` (`screens/node_2098245397996519593`).

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Ao detectar telefone já cadastrado na tabela `clients`, exibir alerta inline oferecendo vincular a cliente existente em vez de duplicar registro.
- **EX-02:** Se a cliente possuir atendimentos vinculados, aplicar soft delete (`deleted_at`) preservando os snapshots históricos em `appointments`.
- **EX-03:** Se WhatsApp não estiver instalado no aparelho ao tocar no botão de contato, exibir fallback/aviso amigável.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `clientSchema.ts` com normalização de dígitos, geração de iniciais (ex.: `Clara Mendes` -> `CM`) e validação.
- [ ] **Passo 2:** Criar `useClients.ts` consumindo `clientsRepository` e `appointmentsRepository` (contagem de atendimentos/faltas).
- [ ] **Passo 3:** Construir `QuickClientSheet.tsx` reutilizável na aba `Adicionar` e na tela `Clientes`.
- [ ] **Passo 4:** Implementar rotas `app/clients/index.tsx` e `app/clients/[id].tsx`.
- [ ] **Passo 5:** Escrever testes unitários (busca por dígitos, detecção de telefone duplicado, soft delete) e rodar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Cadastro rápido cria cliente offline no SQLite e retorna à tela anterior com a cliente já selecionada.
- [ ] **CA-02:** Busca por últimos 4 dígitos do WhatsApp filtra instantaneamente sem internet.
- [ ] **CA-03:** Badge de ficha técnica e histórico de faltas aparecem corretamente na lista e na ficha.
- [ ] **CA-04:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
