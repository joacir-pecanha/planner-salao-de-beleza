# Feature 07 — Cadastro Rápido de Clientes

> **Telas / Fluxos Expo Router:**  
> - **Modal/Bottom Sheet Inline:** Disparado a partir da aba `Adicionar` (`app/(tabs)/add.tsx`) via botão `+ Nova cliente`  
> - **Lista de Clientes:** `app/clients/index.tsx`  
> - **Ficha da Cliente:** `app/clients/[id].tsx`  
> **Prioridade:** P0 (Core Offline)  
> **Tela de Referência Stitch:** `Aura Planner — Mobile` (`screens/node_2098245397996519593`, sub-tela acessível via `Perfil → Gestão do estúdio`)

---

## 1. Visão Geral

Permite cadastrar novas clientes em poucos segundos durante um agendamento (exigindo apenas nome e telefone/WhatsApp) ou consultar/editar a ficha completa offline no estúdio, incluindo **observações técnicas** (alergias, fórmulas de coloração, preferências) e **histórico de atendimentos e faltas**.

---

## 2. User Stories

- **US-01:** Como profissional atendendo no WhatsApp ou telefone, quero cadastrar uma nova cliente em menos de 10 segundos sem sair da tela de `Novo atendimento`.
- **US-02:** Como profissional, quero buscar uma cliente pelo nome ou pelos últimos dígitos do telefone instantaneamente, mesmo sem internet.
- **US-03:** Como profissional, quero registrar observações técnicas permanentes da cliente (ex.: *"Alergia a látex"*, *"Coloração 8.1 + 7.0 partes iguais"*) para consultar sempre que ela voltar ao estúdio.
- **US-04:** Como profissional, quero visualizar o histórico de procedimentos realizados e se a cliente possui histórico de faltas (`Não compareceu`).

---

## 3. Pontos de Entrada e Estrutura de UI

### 3.1 Cadastro Rápido Inline (Bottom Sheet em `Adicionar`)
Projetado para velocidade máxima (`surface-container-lowest`, cantos `xl`):
- **Título:** `Nova cliente`
- **Campos:**
  1. `Nome completo` (`input-field-text`, obrigatório, foco automático ao abrir o modal)
  2. `WhatsApp / Telefone` (`input-field-icon`, teclado numérico com máscara `(DD) 9XXXX-XXXX`, opcional porém recomendado)
  3. `Observação técnica (opcional)` (`TextInput` compacto, ex.: alergias ou preferências)
- **Ação Principal:** `Salvar e selecionar` (`button-primary`) — grava no SQLite e retorna à tela de `Novo atendimento` com a cliente já selecionada.

### 3.2 Lista de Clientes (`app/clients/index.tsx`)
- **Top Bar:** Botão `arrow_back`, título `Clientes`, botão `+ Nova` (`button-with-icon`).
- **Busca Instantânea:** Campo `input-field-icon` (ícone `search`) filtrando por `full_name` (case-insensitive) ou `phone` (dígitos).
- **Card da Cliente (`card-interactive`):**
  - Avatar circular com iniciais em tom pastel (`pastel-lavender-soft` / `pastel-rose-soft`).
  - Nome completo (`title-md`) e telefone formatado (`mono-md`).
  - Indicador discreto caso haja `technical_notes` (ex.: ícone `clinical_notes` / etiqueta `Ficha técnica`).

### 3.3 Ficha da Cliente (`app/clients/[id].tsx`)
- **Cabeçalho:** Iniciais, Nome completo, Telefone + botão rápido `Abrir WhatsApp` (ou `Copiar telefone` se offline) e botão `Editar dados`.
- **Bloco `Observações técnicas e alergias`:** Campo editável persistido em `clients.technical_notes`.
- **Resumo rápido:** Total de atendimentos concluídos e contador de faltas (`NO_SHOW`), se maior que zero.
- **Histórico de Atendimentos:** Lista cronológica decrescente (mais recentes primeiro) consultada em `appointments WHERE client_id = ?`, permitindo tocar em qualquer item para abrir `appointment/[id]`.
- **Botão Flutuante / Rodapé:** `Novo atendimento para esta cliente` -> abre `Adicionar` já com `client_id` preenchido.

---

## 4. Regras de Negócio Offline (Expo / SQLite)

1. **Normalização de Telefone e Prevenção de Duplicidade:**
   - Armazenar `clients.phone` apenas com dígitos (`replace(/\D/g, '')`).
   - Antes de concluir um cadastro rápido, se o `phone` informado já existir em outro registro ativo (`deleted_at IS NULL`), alertar a profissional: *"Já existe uma cliente com este número: [Nome]. Deseja selecioná-la?"* evitando cadastros duplicados.
2. **Privacidade Local:**
   - `clients.technical_notes` é estritamente local no SQLite e **nunca** é incluído em eventos sincronizados para Google Calendar ou `expo-calendar`.
3. **Exclusão Segura:**
   - Se a cliente tiver atendimentos vinculados, realizar soft-delete (`deleted_at = UTC_NOW`) mantendo intacto o `client_name_snapshot` nos atendimentos históricos.

---

## 5. Critérios de Aceite (Given / When / Then)

- **CA-01 (Cadastro Rápido Sem Perder Contexto):**  
  **Dado** que a profissional já selecionou o serviço `Limpeza de Pele` e o horário `16:00` na aba `Adicionar`,  
  **Quando** toca em `+ Nova cliente`, informa `Nome = "Juliana Paes"`, `WhatsApp = "(11) 98888-7777"` offline e toca em `Salvar e selecionar`,  
  **Então** a cliente é criada em `clients` com `phone = "11988887777"`, o modal fecha e o formulário `Adicionar` mantém o serviço e horário escolhidos com `Juliana Paes` selecionada.

- **CA-02 (Detecção de Telefone Duplicado):**  
  **Dado** que já existe uma cliente cadastrada com `phone = "11988887777"`,  
  **Quando** a profissional tenta cadastrar outra cliente com o mesmo número,  
  **Então** o sistema identifica a duplicidade localmente no SQLite e oferece selecionar o cadastro existente.

- **CA-03 (Histórico e Ficha Técnica Offline):**  
  **Dado** que o aparelho está sem internet,  
  **Quando** a profissional busca `"Juliana"` em `Clientes` e abre sua ficha,  
  **Então** visualiza as observações técnicas, a lista de atendimentos passados/futuros e o contador de faltas em menos de 100 ms.

---

## 6. Plano de Testes

- **Unitário:** Normalização/máscara de telefone brasileiro (`10` e `11` dígitos), geração de iniciais e busca por nome/telefone.
- **Integração (SQLite):** Fluxo completo de cadastro rápido, detecção de telefone duplicado, atualização de `technical_notes` e consulta de histórico com `NO_SHOW`.
