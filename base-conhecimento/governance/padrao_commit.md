# Padrão Oficial de Commits — Aura Planner (`planner-salao-de-beleza`)

Este documento registra o padrão obrigatório de mensagens de commit adotado pelo projeto **Aura Planner**, combinando **Conventional Commits** com escrita em **Português (PT-BR)** e verbos no **infinitivo**.

---

## 1. Formato Padrão

```text
<tipo>(<escopo>): <descrição no infinitivo em português> [(TASK-XXX)]
```

- **`<tipo>`**: categoria semântica da alteração (em inglês, conforme especificação Conventional Commits).
- **`(<escopo>)`**: módulo ou camada afetada (obrigatório sempre que houver escopo claro).
- **`<descrição>`**: frase curta e objetiva em **português**, iniciando com **verbo no infinitivo** em letra minúscula e **sem ponto final**.
- **`(TASK-XXX)`**: sufixo de rastreabilidade SDD recomendado quando o commit implementa ou atualiza uma tarefa de `base-conhecimento/governance/tasks/`.

---

## 2. Tipos Permitidos

| Tipo | Quando usar | Exemplo |
| :--- | :--- | :--- |
| `feat` | Nova funcionalidade ou capacidade de negócio | `feat(database): implementar persistência SQLite, migrações e repositórios offline (TASK-002)` |
| `fix` | Correção de bug ou comportamento incorreto | `fix(agenda): corrigir ordenação de horários sobrepostos na timeline` |
| `docs` | Documentação, especificações SDD ou governança | `docs(governance): criar padrão de commits em português no infinitivo` |
| `refactor` | Refatoração sem alterar comportamento externo | `refactor(sync): extrair sanitização de payload para helper dedicado` |
| `test` | Adição ou ajuste de testes automatizados | `test(database): adicionar testes de rollback transacional e FIFO` |
| `chore` | Tarefas de manutenção, scripts, dependências ou build auxiliar | `chore(agents): adicionar skills pr-draft e pr-prepare adaptadas ao Aura Planner` |
| `style` | Formatação, lint ou ajustes visuais sem mudança de lógica | `style(ui): ajustar espaçamento do card de atendimento` |
| `perf` | Otimização de desempenho ou consultas locais | `perf(database): adicionar índice composto por data e horário em appointments` |
| `ci` | Configuração de pipelines de integração contínua | `ci(github): configurar execução de typecheck e jest no pull request` |
| `build` | Alterações no processo de build ou configuração Expo/Metro | `build(mobile): configurar plugin expo-sqlite no app.json` |

---

## 3. Escopos Recomendados

- **Mobile / Infra:** `mobile`, `database`, `sync`, `notifications`, `calendar`, `ui`, `theme`, `navigation`
- **Features / Domínio:** `agenda`, `appointments`, `services`, `clients`, `profile`
- **Governança / Ferramentas:** `governance`, `specs`, `agents`, `docs`

---

## 4. Regras de Redação (Checklist Rápido)

1. **Sempre usar Português (PT-BR)** na descrição após os dois-pontos (`:`).
2. **Sempre iniciar a descrição com verbo no infinitivo**:
   - Preferir: `implementar`, `adicionar`, `criar`, `corrigir`, `atualizar`, `remover`, `refatorar`, `configurar`, `validar`, `documentar`.
   - Evitar conjugações no passado ou terceira pessoa (ex.: ~~`adicionou`~~, ~~`adiciona`~~, ~~`corrigido`~~) e evitar inglês (ex.: ~~`implement`~~, ~~`add`~~, ~~`fix`~~).
3. **Letra minúscula** logo após `: ` (exceto siglas como `SQLite`, `SDD`, `OAuth`, `JWT`, `TASK-XXX`).
4. **Sem ponto final** ao término da linha de assunto.
5. **Manter a primeira linha concisa** (idealmente até 72–85 caracteres).
6. **Rastreabilidade SDD:** referenciar `(TASK-XXX)` ao final da mensagem sempre que o commit pertencer a uma task do board (`TASK-001` a `TASK-012`), facilitando a auditoria automática do `run_quality_gate.py`.

---

## 5. Exemplos

### ✅ Válidos
- `feat(database): implementar persistência SQLite, migrações e repositórios offline (TASK-002)`
- `docs(governance): criar estrutura SDD, catalogo de cards e 12 tasks do MVP`
- `chore(agents): adicionar skills pr-draft e pr-prepare adaptadas ao Aura Planner`
- `fix(clients): impedir duplicidade de cliente pelo número de WhatsApp (TASK-004)`

### ❌ Inválidos
- `feat(database): implement SQLite persistence` *(descrição em inglês)*
- `feat(database): Implementando persistência SQLite.` *(gerúndio, inicial maiúscula e ponto final)*
- `docs: criou padrão de commit` *(verbo no pretérito em vez de infinitivo e sem escopo)*
