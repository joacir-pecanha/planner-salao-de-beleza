# TASK-003: Catálogo de Serviços Offline com Categorias, Duração, Preço e Arquivamento

## 1. Metadados
- **ID:** TASK-003
- **Épico / Módulo:** EP-03 — Catálogo e Clientes | Mobile
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [06-catalogo-de-servicos.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/06-catalogo-de-servicos.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Permite à profissional do estúdio solo manter seu catálogo próprio de procedimentos de beleza e estética (`Cabelo`, `Estética`, `Unhas`, `Sobrancelhas`, `Depilação`, `Outros`) com nome, duração padrão em minutos e preço em reais (`INTEGER price_cents`), operando 100% offline no SQLite. Esse catálogo alimenta os seletores multi-serviço de `Novo Atendimento` e preserva o histórico financeiro via soft-archive (`active = 0`).

---

## 3. Arquivos Impactados
- `mobile/src/domain/services/serviceSchema.ts` (Novo — validação de nome, categoria, duração > 0 e preço >= 0)
- `mobile/src/domain/utils/currency.ts` (Novo — máscara e conversão segura `R$ <-> centavos inteiros`)
- `mobile/src/features/services/useServicesCatalog.ts` (Novo — hook offline para listagem, filtro, criação, edição e arquivamento)
- `mobile/src/app/services/index.tsx` (Novo — lista de serviços, busca local, chips de categoria e seção de arquivados)
- `mobile/src/app/services/[id].tsx` (Novo — criação/edição de procedimento com atalhos de duração `30m..240m` e arquivamento)
- `mobile/__tests__/features/services/servicesCatalog.test.ts` (Testes)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Listar serviços ativos (`active = 1`) ordenados por categoria e nome, com busca instantânea em SQLite e filtro por chips (`Todas`, `Cabelo`, `Estética`, `Unhas`, `Sobrancelhas`, `Depilação`, `Outros`).
- **RF-02:** Permitir criar e editar serviço informando Nome (obrigatório), Categoria, Duração padrão (presets `30`, `45`, `60`, `90`, `120`, `180`, `240` min + livre `> 0`) e Preço (`R$` convertido para centavos).
- **RF-03:** Permitir arquivar (`active = 0`) e reativar (`active = 1`) serviços na seção colapsável `Serviços arquivados`, sem exclusão física quando houver histórico.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Todo preço persistido em `services.price_cents` como `INTEGER`; formatação sempre com `Spline Sans Mono` + `tabular-nums`.
- **RT-02:** Edição de preço/duração no catálogo não propaga alterações retroativas para `appointment_services` já gravados.
- **RT-03:** Fidelidade visual aos tokens de `Aura Planner — Mobile` (`screens/node_2098245397996519593`, sub-tela `Catálogo de serviços`).

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Impedir salvamento com nome vazio, duração `<= 0` ou valor negativo exibindo erro inline acessível.
- **EX-02:** Estado vazio amigável quando busca/categoria não retornar serviços ou quando o catálogo inicial ainda não tiver itens (`+ Cadastrar primeiro serviço`).

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `currency.ts` e `serviceSchema.ts` cobrindo conversão para centavos e validações.
- [ ] **Passo 2:** Criar `useServicesCatalog.ts` integrado ao `servicesRepository` do SQLite.
- [ ] **Passo 3:** Implementar tela `app/services/index.tsx` (busca, chips de categoria, cards e seção colapsável de arquivados).
- [ ] **Passo 4:** Implementar tela/modal `app/services/[id].tsx` para criar, editar e arquivar/reativar procedimento.
- [ ] **Passo 5:** Escrever testes unitários para CRUD, máscara de centavos e isolamento de snapshots; validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Profissional cria, filtra, edita, arquiva e reativa procedimentos 100% offline sem perda de dados.
- [ ] **CA-02:** Preço alterado no catálogo preserva exatamente os valores de atendimentos passados/agendados.
- [ ] **CA-03:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [ ] **CA-04:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
