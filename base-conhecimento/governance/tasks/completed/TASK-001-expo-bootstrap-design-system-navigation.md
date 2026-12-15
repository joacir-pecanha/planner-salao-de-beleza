# TASK-001: Bootstrap Expo, Design System Aura Planner e Navegação Base

## 1. Metadados
- **ID:** TASK-001
- **Épico / Módulo:** EP-01 — Fundação | Mobile
- **Status:** IN_REVIEW
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Coder Agent
- **Especificação de Referência:** [00-overview-e-arquitetura-offline.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/00-overview-e-arquitetura-offline.md) · [01-design-system.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/01-design-system.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** 2026-12-14

---

## 2. Contexto e Valor de Negócio
Estabelece a base técnica do aplicativo **Aura Planner** em React Native + Expo Router para o estúdio solo de salão de beleza e estética, garantindo que todas as telas seguintes consumam tokens fiéis de cor (paleta Pantone/Pastel lavanda, rosa e orquídea), tipografia oficial (`Instrument Sans`, `Alata`, `Spline Sans Mono` com `tabular-nums`) e estrutura de navegação com Bottom Tab Bar fixa (`Agenda`, `Adicionar`, `Perfil`) e rotas Stack secundárias.

---

## 3. Arquivos Impactados
- `mobile/package.json` (Novo — dependências Expo SDK, `expo-router`, fontes Google e ícones)
- `mobile/app.json` (Novo — configuração de bundle, esquema de deep-link e permissões base)
- `mobile/tsconfig.json` (Novo — configuração TypeScript estrita)
- `mobile/src/theme/tokens.ts` (Novo — tokens de cores, raios, espaçamentos e tipografia do Design System)
- `mobile/src/components/ui/AuraCard.tsx` (Novo — componente base de card 16px `#FFFFFF` com borda `#D3C1D2`)
- `mobile/src/components/ui/StatusBadge.tsx` (Novo — pílulas de status e categoria)
- `mobile/src/components/ui/AuraButton.tsx` (Novo — botões primário, secundário e chip)
- `mobile/src/app/_layout.tsx` (Novo — carregamento de fontes, SafeAreaProvider e Stack raiz)
- `mobile/src/app/(tabs)/_layout.tsx` (Novo — Bottom Tab Bar fixa com 3 abas: `Agenda`, `Adicionar`, `Perfil`)
- `mobile/__tests__/theme/tokens.test.ts` (Testes — validação dos tokens e contraste)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** O aplicativo deve inicializar exibindo a Bottom Tab Bar fixa com exatamente 3 abas em português: `Agenda`, `Adicionar` e `Perfil`.
- **RF-02:** O layout raiz deve carregar as fontes `Alata`, `Instrument Sans` e `Spline Sans Mono` antes de liberar a interface principal, exibindo Splash Screen coerente com `#FFF7FC`.
- **RF-03:** Rotas secundárias em Stack (`appointment/[id]`, `services/index`, `services/[id]`, `clients/index`, `clients/[id]`, `profile/edit`) devem estar registradas no navegador raiz sem quebrar o retorno para as abas.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** Seguir rigorosamente todos os hexadecimais de `specs/01-design-system.md` (`#FFF7FC` background, `#8D31A8` primary, `#FDF0FD` surface-1, `#D3C1D2` outline, `#201922` ink).
- **RT-02:** Garantir `fontVariant: ['tabular-nums']` em horários e valores monetários exibidos com `Spline Sans Mono`.
- **RT-03:** Áreas de toque mínimas de `48dp` nos itens da Bottom Tab Bar e `44dp` nos botões de ação.
- **RT-04:** TypeScript configurado com `"strict": true`.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Caso o carregamento de alguma fonte falhe em ambiente de teste/headless, aplicar fallback seguro de sistema sem travar na Splash Screen.
- **EX-02:** Adaptação correta de Safe Area em aparelhos iOS com notch e Android com barra de gestos (bottom inset).

---

## 5. Plano de Execução Passo a Passo
- [x] **Passo 1:** Inicializar projeto Expo com TypeScript estrito, `expo-router`, `@expo-google-fonts/*` e `@expo/vector-icons`.
- [x] **Passo 2:** Implementar `src/theme/tokens.ts` mapeando cores, tipografia, bordas e espaçamentos de `specs/01-design-system.md`.
- [x] **Passo 3:** Criar componentes base reutilizáveis (`AuraCard`, `StatusBadge`, `AuraButton`) com suporte a acessibilidade (`accessibilityRole`, `accessibilityLabel`).
- [x] **Passo 4:** Configurar `app/_layout.tsx` (fontes + Stack global) e `app/(tabs)/_layout.tsx` (Bottom Tab Bar com 3 abas).
- [x] **Passo 5:** Escrever testes unitários dos tokens/componentes base e validar `npx tsc --noEmit`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [x] **CA-01:** App inicializa offline exibindo as 3 abas (`Agenda`, `Adicionar`, `Perfil`) com visual idêntico ao Design System Aura Planner.
- [x] **CA-02:** Componentes UI base aceitam todos os estados de status (`SCHEDULED`, `CONFIRMED`, `COMPLETED`, `NO_SHOW`, `CANCELLED`, `BLOCK`).
- [x] **CA-03:** Ausência total de erros em `npx tsc --noEmit` e testes unitários aprovados.
- [x] **CA-04:** Nenhum termo legado de consultoria presente na UI ou tokens.
- [x] **CA-05:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 2026-12-14
- **Decisões Arquiteturais:** 
  - Projeto inicializado em `mobile/` com Expo SDK 58 (`expo ~58.1.3`, `expo-router ~58.1.0`, `react 19.3.0`, `react-native 0.88.2`, `typescript ~6.0.3` com `"strict": true`).
  - Estrutura `mobile/src/app/` adotada para o Expo Router (com remoção de `App.tsx`/`index.ts` do template e `"main": "expo-router/entry"`), registrando as 3 abas (`Agenda`, `Adicionar`, `Perfil`) e as 6 rotas Stack secundárias (`appointment/[id]`, `services/index`, `services/[id]`, `clients/index`, `clients/[id]`, `profile/edit`) com contratos centralizados em `mobile/src/navigation/routes.ts`.
  - Tokens fiéis a `specs/01-design-system.md` implementados em `mobile/src/theme/tokens.ts` (incluindo `tabular-nums` em `Spline Sans Mono`, alvos de toque mínimos de `44dp` e `48dp`, e todos os 6 estados de `statusBadgeTokens`), integrados a `FontContext.tsx` para fallback seguro de fontes do sistema com timeout de 3000ms (EX-01) sem travar a Splash Screen (`#FFF7FC`).
  - Safe Area aplicada via `SafeAreaProvider` no layout raiz e `useSafeAreaInsets()` / `SafeAreaView` nas abas e telas secundárias (EX-02).
  - Componentes base (`AuraCard`, `StatusBadge`, `AuraButton`) criados em `mobile/src/components/ui/` com `accessibilityRole`, `accessibilityLabel`, `accessibilityState` e respeito a `AccessibilityInfo.isReduceMotionEnabled()`.
  - Suporte Web habilitado com `react-dom` (`19.3.0`), `react-native-web` (`^0.21.4`) e `"bundler": "metro"` em `mobile/app.json` (`expo.web`) para visualização via `npm run web` (`http://localhost:8081`).
- **Desafios Encontrados:** 
  - Conflito de peer dependency de `react-dom@19.3.1` vs `react@19.3.0` ao instalar `@testing-library/react-native` v14 via `npm`/`expo install`, resolvido com `--legacy-peer-deps` e `react-test-renderer@19.3.0`.
  - `jest-expo` SDK 58 requer `@react-native/jest-preset` explicitamente como devDependency, instalado em `mobile/package.json`.
  - TypeScript 6.0 exigiu `"types": ["jest"]` em `tsconfig.json` e `@testing-library/react-native` v14 utiliza API assíncrona (`await render(...)` / `await fireEvent.press(...)`).
- **Evidências de Teste:** 
  - `npx tsc --noEmit` em `mobile/`: **0 erros** (exit code `0`).
  - `npm test -- --watchAll=false` em `mobile/`: **2/2 suítes aprovadas, 19/19 testes aprovados** (`__tests__/theme/tokens.test.ts` e `__tests__/components/ui.test.tsx`).
  - `python .agents/skills/pr-prepare/scripts/run_quality_gate.py --strict`: **`STATUS FINAL DO QUALITY GATE: [APROVADO]`** (exit code `0`).
