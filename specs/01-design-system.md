# 01 — Design System: Aura Planner

> **Fonte Stitch:** `assets/canvas_node_node_14570984111270588352` (`Aura Planner - Design System`)  
> **Descrição:** Design system minimalista moderno em tons pastéis Pantone roxo e rosa para agenda de atendimentos, estruturado pelas leis Gestalt.

---

## 1. Leis da Gestalt Aplicadas

- **Proximidade:** Blocos de horário, dados do cliente e metadados do atendimento são agrupados pelo espaço em branco antes de recorrer a divisórias.
- **Continuidade:** Uma linha do tempo vertical contínua guia o olhar pelos atendimentos do dia, enquanto a barra de navegação inferior mantém alinhamento fixo entre telas.
- **Simetria:** Grades de calendário, cabeçalhos e cards de integração mantêm eixos equilibrados.
- **Fechamento:** Superfícies tonais suaves (`surface-container-low`, `surface-container-lowest`) e cantos arredondados delimitam grupos lógicos sem caixas pesadas.

---

## 2. Tokens de Cores

### 2.1 Referências Pantone & Pastéis
| Token | Hex | Uso principal |
| :--- | :--- | :--- |
| `pantone-orchid` | `#AC4FC6` | Acento principal (PMS 2582 C) |
| `pantone-mauve` | `#B87BA1` | Acento secundário (PMS 2059 C) |
| `pantone-potpourri` | `#DEC4C6` | Acento terciário (13-2004 TCX Potpourri) |
| `pastel-lavender` | `#FCD7FF` | Anel de foco e destaque |
| `pastel-lavender-soft` | `#FFEBFE` | Fundo de aba ativa / hover / badge de horário |
| `pastel-rose` | `#FFD8ED` | Hover de botão secundário |
| `pastel-rose-soft` | `#FFECF4` | Fundo de chips e botão secundário |
| `pastel-blush` | `#F7DCDE` | Acento suave blush |
| `pastel-blush-soft` | `#FFECED` | Superfície blush suave |

### 2.2 Semânticas de Status
| Token | Hex | Container | On-Container |
| :--- | :--- | :--- | :--- |
| `success` | `#2E7D5B` (`on`: `#FFFFFF`) | `#D9F2E6` | `#134730` |
| `warning` | `#A15C07` (`on`: `#FFFFFF`) | `#FDE8CC` | `#5C3302` |

### 2.3 Tema Claro (`light`) — Padrão Mobile
| Token | Hex | Token | Hex |
| :--- | :--- | :--- | :--- |
| `primary` | `#8D31A8` | `on-primary` | `#FFFFFF` |
| `primary-container` | `#A94CC3` | `on-primary-container` | `#FFFBFF` |
| `secondary` | `#834D70` | `on-secondary` | `#FFFFFF` |
| `secondary-container` | `#FFBAE4` | `on-secondary-container` | `#7C4669` |
| `tertiary` | `#6B5759` | `on-tertiary` | `#FFFFFF` |
| `error` | `#BA1A1A` | `error-container` | `#FFDAD6` |
| `background` / `surface` | `#FFF7FC` | `on-background` / `on-surface` | `#201922` |
| `surface-container-lowest` | `#FFFFFF` | `surface-container-low` | `#FDF0FD` |
| `surface-container` | `#F7EAF7` | `surface-container-high` | `#F1E4F1` |
| `surface-container-highest` | `#EBDFEC` | `surface-variant` | `#EFDDEE` |
| `on-surface-variant` | `#4F4350` | `outline` | `#817381` |
| `outline-variant` | `#D3C1D2` | `inverse-surface` | `#352E38` |

### 2.4 Tema Escuro (`dark`)
| Token | Hex | Token | Hex |
| :--- | :--- | :--- | :--- |
| `primary` | `#F2AFFF` | `on-primary` | `#55006C` |
| `primary-container` | `#C96AE2` | `on-primary-container` | `#0F0016` |
| `secondary` | `#F6B2DB` | `on-secondary` | `#4E1F40` |
| `secondary-container` | `#683557` | `on-secondary-container` | `#E3A1C9` |
| `tertiary` | `#DAC0C2` | `on-tertiary` | `#3D2C2E` |
| `error` | `#FFB4AB` | `error-container` | `#93000A` |
| `background` / `surface` | `#17111A` | `on-background` / `on-surface` | `#EBDFEC` |
| `surface-container-lowest` | `#120C15` | `surface-container-low` | `#201922` |
| `surface-container` | `#241D26` | `surface-container-high` | `#2E2831` |
| `surface-container-highest` | `#3A323C` | `surface-variant` | `#4F4350` |
| `on-surface-variant` | `#D3C1D2` | `outline` | `#9B8C9B` |

---

## 3. Tipografia

Fontes oficiais carregadas via `expo-font`:
- **Títulos / Rótulos:** `Instrument Sans`
- **Corpo de texto:** `Alata`
- **Horários e contadores:** `Spline Sans Mono` (sempre com `fontVariant: ['tabular-nums']` no React Native)

| Token | Família | Tamanho | Peso | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg-mobile` | Instrument Sans | `28px` | `700` | `34px` | `-0.5px` |
| `headline-lg` | Instrument Sans | `28px` | `600` | `34px` | `-0.25px` |
| `headline-md` | Instrument Sans | `22px` | `600` | `28px` | `-0.15px` |
| `title-lg` | Instrument Sans | `18px` | `600` | `24px` | `0px` |
| `title-md` | Instrument Sans | `16px` | `600` | `22px` | `0px` |
| `body-lg` | Alata | `16px` | `400` | `24px` | `0px` |
| `body-md` | Alata | `14px` | `400` | `20px` | `0.1px` |
| `label-lg` | Instrument Sans | `14px` | `600` | `20px` | `0.1px` |
| `label-sm` | Instrument Sans | `12px` | `500` | `16px` | `0.2px` |
| `mono-md` | Spline Sans Mono | `13px` | `500` | `18px` | `0px` |

---

## 4. Espaçamento, Formas e Motion

### 4.1 Espaçamento
- `gutter-xs`: `4px` | `gutter-sm`: `8px` | `gutter-md`: `16px` | `gutter-lg`: `24px` | `gutter-xl`: `32px`
- `page-margin`: `16px` | `section`: `40px`

### 4.2 Border Radius
- `sm`: `8px` (tabs internas)
- `md` / `DEFAULT`: `12px` (botões e inputs)
- `lg`: `16px` (cards de atendimento e contêineres)
- `xl`: `24px`
- `full`: `9999px` (badges de status, chips, dias selecionados no calendário)

### 4.3 Motion (React Native `Animated` / `Reanimated`)
- `state-change`: `120ms` (`ease-out`) — troca de aba, seleção de dia, toggle
- `surface-enter`: `220ms` (`cubic-bezier(0.2, 0, 0, 1)`)
- `surface-exit`: `150ms` (`cubic-bezier(0.3, 0, 1, 1)`)
- Respeitar `AccessibilityInfo.isReduceMotionEnabled()` no React Native.

---

## 5. Voz, Tom, Terminologia e Semântica de Salão

- **Idioma:** Português brasileiro, tom sereno, objetivo e acolhedor.
- **Domínio (Salão de Beleza e Estética — Estúdio Solo):**
  - Usar sempre **cliente**, **serviço** / **procedimento**, **atendimento**, **agenda** e **sincronização** (evitar jargões corporativos como "ticket" ou termos de consultoria remota).
  - Rótulos de localização: **No estúdio** ou **A domicílio** (não usar "Online" como modalidade de atendimento).
- **Abreviações de dias:** `Dom`, `Seg`, `Ter`, `Qua`, `Qui`, `Sex`, `Sáb`.
- **Formato de horário e valores:**
  - Horários em formato 24h (`08:30`, `09:30`, `14:00`) com `Spline Sans Mono` (`tabular-nums`).
  - Valores monetários em Real Brasileiro (`R$ 120,00`) com `Spline Sans Mono` (`tabular-nums`), armazenados em centavos no banco local.
- **Badges de Status do Atendimento (Tokens Semânticos):**
  - `Agendado`: `pastel-lavender-soft` (`#FFEBFE`) / texto `primary` (`#8D31A8`)
  - `Confirmado`: `success-container` (`#D9F2E6`) / texto `on-success-container` (`#134730`)
  - `Concluído`: `surface-container-high` (`#F1E4F1`) / texto `on-surface-variant` (`#4F4350`)
  - `Não compareceu`: `warning-container` (`#FDE8CC`) / texto `on-warning-container` (`#5C3302`)
  - `Cancelado`: `error-container` (`#FFDAD6`) / texto `on-error-container` (`#93000A`)
  - `Bloqueio de horário`: `pastel-blush-soft` (`#FFECED`) / borda `outline-variant` (`#D3C1D2`)

---

## 6. Mapeamento de Componentes para Expo (React Native)

| Componente Stitch | Variantes | Equivalente React Native / Expo |
| :--- | :--- | :--- |
| **Button** | `button-primary`, `button-secondary`, `button-icon`, `button-with-icon` | `Pressable` com `minHeight: 44`, feedback `scale(0.98)` e `accessibilityRole="button"` |
| **Card** | `card-elevated`, `card-action`, `card-interactive` | `View` / `Pressable` com `borderRadius: 16`, `borderWidth: 1` (`outline-variant`), fundo `surface-container-lowest` ou `low` |
| **Input Field** | `input-field-text`, `input-field-icon` | `TextInput` com `minHeight: 44`, `borderRadius: 12`, ícone à esquerda (`@expo/vector-icons` MaterialSymbols/MaterialIcons) e hint abaixo |
| **Tabs** | `tabs-horizontal`, `tabs-with-icon` | Bottom Tab Bar (`expo-router` Tabs) com 3 abas (`Agenda`, `Adicionar`, `Perfil`) e seletor segmentado |
| **Toggle** | `toggle-standard`, `toggle-label`, `toggle-description` | `Switch` customizado ou `Pressable` animado (`w-12 h-7`, `rounded-full`) com `accessibilityRole="switch"` |
