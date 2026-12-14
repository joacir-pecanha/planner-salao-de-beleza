# Feature 06 — Catálogo de Serviços (Duração e Preço)

> **Telas / Rotas Expo Router:**  
> - `app/services/index.tsx` (Lista de serviços, filtro por categoria e busca offline)  
> - `app/services/[id].tsx` (Modal/Tela para criar, editar ou arquivar procedimento)  
> **Prioridade:** P0 (Core Offline)  
> **Tela de Referência Stitch:** `Aura Planner — Mobile` (`screens/node_2098245397996519593`, sub-tela acessível via `Perfil → Gestão do estúdio`)

---

## 1. Visão Geral

Permite à profissional do estúdio solo manter seu catálogo próprio de procedimentos de beleza e estética com **nome, categoria, duração padrão e preço**, operando **100% offline** via SQLite. Esse catálogo alimenta diretamente os seletores de procedimento na aba `Adicionar` ([Feature 02](file:///C:/Users/Joacir/Desktop/planner/specs/features/02-novo-agendamento.md)), calculando automaticamente duração total e previsão de valor.

---

## 2. User Stories

- **US-01:** Como profissional, quero cadastrar meus serviços com duração e preço para não precisar digitar tudo manualmente a cada novo atendimento.
- **US-02:** Como profissional, quero filtrar meus procedimentos por categoria (`Cabelo`, `Estética`, `Unhas`, `Sobrancelhas`, `Depilação`, `Outros`) para localizar rapidamente o que procuro.
- **US-03:** Como profissional, quero atualizar o preço ou a duração de um serviço sem alterar os valores dos atendimentos que já fiz no passado.
- **US-04:** Como profissional, quero arquivar um serviço que não realizo mais sem perder o histórico dos atendimentos antigos.

---

## 3. Estrutura de Interface e Componentes (Design System Aura Planner)

1. **Lista de Serviços (`app/services/index.tsx`):**
   - **Top Bar:** Botão `arrow_back`, título `Catálogo de serviços` e botão `+ Novo` (`button-with-icon`).
   - **Busca Offline:** Campo `input-field-icon` (ícone `search`, placeholder *"Buscar procedimento..."*) filtrando localmente em tempo real.
   - **Filtro por Categoria:** Chips horizontais roláveis (`Todas`, `Cabelo`, `Estética`, `Unhas`, `Sobrancelhas`, `Depilação`, `Outros`).
   - **Card do Serviço (`card-interactive`):**
     - Nome do serviço (`title-md`, ex.: `Design de Sobrancelhas com Henna`)
     - Badge discreto da categoria (`label-sm` em `pastel-lavender-soft`)
     - Duração e preço à direita em `Spline Sans Mono` (`tabular-nums`): ex. `45 min` · `R$ 65,00`
   - **Seção opcional `Arquivados`:** Recolhida por padrão no final da lista, permitindo reativar um procedimento.
2. **Formulário Criar/Editar (`app/services/[id].tsx`):**
   - `Nome do serviço` (`input-field-text`, obrigatório, mín. 2 caracteres)
   - `Categoria` (chips selecionáveis)
   - `Duração`: chips rápidos (`15`, `30`, `45`, `60`, `90`, `120`, `180`, `240 min`) + campo numérico livre (`> 0` min)
   - `Preço (R$)`: input monetário formatado em BRL salvo em centavos (`price_cents >= 0`)
   - Ações: `Salvar serviço` (`button-primary`) e, em edição, `Arquivar serviço` (`active = 0`).

---

## 4. Regras de Negócio Offline (Expo / SQLite)

1. **Armazenamento Monetário Seguro:**
   - Preços sempre convertidos e persistidos como inteiros em `services.price_cents` (ex.: `R$ 145,50` → `14550`).
2. **Imutabilidade Histórica (Snapshot):**
   - Editar `duration_minutes` ou `price_cents` em `services` atualiza apenas o catálogo para **novos** atendimentos.
   - Registros existentes em `appointment_services` mantêm `service_name_snapshot`, `duration_minutes_snapshot` e `price_cents_snapshot` inalterados.
3. **Arquivamento (Soft-Archive):**
   - Serviços vinculados a atendimentos nunca sofrem `DELETE` físico para preservar integridade referencial; apenas recebem `active = 0` e deixam de aparecer na aba `Adicionar`.
4. **Seed Inicial de Onboarding:**
   - Na primeira inicialização do banco (`services` vazio), opcionalmente popular 4 a 6 serviços de exemplo editáveis/arquiváveis (ex.: `Corte Feminino`, `Escova Modelada`, `Manicure Completa`, `Design de Sobrancelhas`, `Limpeza de Pele`) para que a profissional já consiga testar a agenda imediatamente offline.

---

## 5. Critérios de Aceite (Given / When / Then)

- **CA-01 (Cadastro Offline de Serviço Longo):**  
  **Dado** que o aparelho está em modo avião na tela `Catálogo de serviços`,  
  **Quando** a profissional toca em `+ Novo`, preenche `Nome = "Mechas Loiras"`, `Categoria = "Cabelo"`, `Duração = 240 min`, `Preço = R$ 480,00` e toca em `Salvar serviço`,  
  **Então** o serviço é gravado na tabela `services` com `price_cents = 48000` e `active = 1`, passando a aparecer imediatamente no catálogo e na aba `Adicionar`.

- **CA-02 (Preservação de Histórico ao Reajustar Preço):**  
  **Dado** que já existe um atendimento concluído de `Corte Feminino` registrado com `R$ 100,00` em `appointment_services`,  
  **Quando** a profissional edita `Corte Feminino` no catálogo para `R$ 120,00`,  
  **Então** o atendimento anterior continua exibindo `R$ 100,00`, enquanto novos atendimentos passam a sugerir `R$ 120,00`.

- **CA-03 (Arquivamento Seguro):**  
  **Dado** que um serviço possui atendimentos vinculados,  
  **Quando** a profissional toca em `Arquivar serviço`,  
  **Então** `active` passa para `0`, o serviço deixa de ser listado nos chips da aba `Adicionar`, mas todos os atendimentos passados continuam exibindo o nome e valor originais.

---

## 6. Plano de Testes

- **Unitário:** Parser/formatador BRL ↔ centavos inteiros, validação de `duration_minutes > 0` e filtro combinado por categoria + busca textual.
- **Integração (SQLite):** Testar criação, edição de preço verificando imutabilidade de `appointment_services` e arquivamento (`active = 0`).
