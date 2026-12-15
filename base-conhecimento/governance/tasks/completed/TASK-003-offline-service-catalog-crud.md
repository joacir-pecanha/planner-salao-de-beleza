# TASK-003: Catálogo de Serviços Offline com Categorias, Duração, Preço e Arquivamento

## 1. Metadados
- **ID:** TASK-003
- **Épico / Módulo:** EP-03 — Catálogo e Clientes | Mobile
- **Status:** COMPLETED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [06-catalogo-de-servicos.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/features/06-catalogo-de-servicos.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** 2026-12-15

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
- `mobile/metro.config.js` (Novo — suporte a assets `.wasm` e cabeçalhos `COEP`/`COOP` para `expo-sqlite` Web)
- `mobile/src/infrastructure/database/db.ts` (Ajuste — `DATABASE_OPEN_TIMEOUT_MS` e timeout na abertura do SQLite)
- `mobile/__tests__/features/services/servicesCatalog.test.ts` (Testes unitários e de integração SQLite para `currency.ts`, `serviceSchema.ts`, `useServicesCatalog`, timeout e isolamento de snapshots)
- `mobile/__tests__/features/services/servicesScreens.test.tsx` (Testes de UI e fluxos CRUD/arquivamento em `app/services/index.tsx` e `app/services/[id].tsx`)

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
- [x] **Passo 1:** Implementar `currency.ts` e `serviceSchema.ts` cobrindo conversão para centavos e validações.
- [x] **Passo 2:** Criar `useServicesCatalog.ts` integrado ao `servicesRepository` do SQLite.
- [x] **Passo 3:** Implementar tela `app/services/index.tsx` (busca, chips de categoria, cards e seção colapsável de arquivados).
- [x] **Passo 4:** Implementar tela/modal `app/services/[id].tsx` para criar, editar e arquivar/reativar procedimento.
- [x] **Passo 5:** Escrever testes unitários para CRUD, máscara de centavos e isolamento de snapshots; validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [x] **CA-01:** Profissional cria, filtra, edita, arquiva e reativa procedimentos 100% offline sem perda de dados.
- [x] **CA-02:** Preço alterado no catálogo preserva exatamente os valores de atendimentos passados/agendados.
- [x] **CA-03:** Ausência total de erros em `npx tsc --noEmit` e testes unitários passando.
- [x] **CA-04:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 2026-12-14
- **Decisões Arquiteturais:** 
  - Implementada conversão monetária inteira determinística em `mobile/src/domain/utils/currency.ts` (`formatCentsToBrl`, `formatCentsToInput`, `parseSignedBrlToCents`, `parseBrlToCents`, `maskBrlDigitsToInput`, `sanitizePriceInput`, `formatDurationMinutes`), evitando imprecisão de ponto flutuante e espaço não separável (`\u00A0`) de `Intl.NumberFormat`.
  - Implementadas validações puras de domínio e formulário em `mobile/src/domain/services/serviceSchema.ts` (presets `30..240 min`, duração livre inteira `> 0`, preço `>= 0` e mensagens inline acessíveis).
  - Criado `mobile/src/features/services/useServicesCatalog.ts` integrado ao `servicesRepository` com barramento reativo em memória (`notifyServicesCatalogChanged` / `subscribeServicesCatalogChanges`) e consultas sequenciais compatíveis com `wa-sqlite` Web.
  - Construídas as telas `mobile/src/app/services/index.tsx` e `mobile/src/app/services/[id].tsx` com Top Bar própria (`headerShown: false`), tipografia `Spline Sans Mono` + `tabular-nums`, chips de categoria, seção colapsável `Serviços arquivados` e erros inline com `accessibilityRole="alert"`.
  - Adicionado `mobile/metro.config.js` (suporte a `.wasm` e cabeçalhos `COEP: credentialless` / `COOP: same-origin`) e timeout `DATABASE_OPEN_TIMEOUT_MS = 10_000` em `mobile/src/infrastructure/database/db.ts` para evitar carregamento infinito no Expo Web.
- **Desafios Encontrados:** 
  - No `@testing-library/react-native` v14 com React 19, `renderHook` e `act` assíncronos precisam de `await` explícito para sincronizar efeitos do SQLite em memória; também ajustado `sanitizePriceInput` para remover o prefixo `R$` antes de detectar o sinal `-`.
  - No Expo Web, `expo-sqlite` exige `.wasm` em `resolver.assetExts` e isolamento cross-origin (`COEP`/`COOP`) no `metro.config.js` para inicializar o Web Worker `wa-sqlite.wasm`.
- **Evidências de Teste:** 
  - `npx tsc --noEmit` em `mobile/`: **0 erros** (exit code `0`).
  - `npm test -- --watchAll=false` em `mobile/`: **5/5 suítes aprovadas, 44/44 testes aprovados** (`tokens.test.ts`, `ui.test.tsx`, `migrations.test.ts`, `servicesCatalog.test.ts`, `servicesScreens.test.tsx`).
  - `npx expo export --platform web`: bundle Web gerado com `wa-sqlite.5e61fe84c4a4f49e0b1a33661b45c791.wasm` e worker empacotados sem erros.
  - `python .agents/skills/pr-prepare/scripts/run_quality_gate.py --strict`: **`STATUS FINAL DO QUALITY GATE: [APROVADO]`** (exit code `0`).
- **Aprovação e Conclusão:** Validado, testado e aprovado por Joacir Peçanha em 2026-12-15; tarefa movida para `base-conhecimento/governance/tasks/completed/`.
