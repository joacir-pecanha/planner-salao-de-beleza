# Feature 04 — Perfil do Estúdio, Preferências de Agenda e Notificações Locais

> **Telas de Referência Stitch:**  
> - `Aura Planner — Mobile` (`screens/node_2098245397996519593`, aba `Perfil`)  
> - `Configurações do Perfil — Mobile` (`screens/node_5459966342583290851`)  
> **Rotas Expo Router:** `app/(tabs)/profile.tsx` e `app/profile/edit.tsx`  
> **Prioridade:** P1 (Core Offline)

---

## 1. Visão Geral

Centraliza a identidade do **estúdio solo de beleza e estética**, os atalhos de gestão do negócio (**Catálogo de Serviços** e **Clientes**), as preferências de expediente/duração padrão e os controles de **notificações 100% locais** via `expo-notifications`, funcionando sem dependência de internet.

---

## 2. User Stories

- **US-01:** Como profissional, quero visualizar o resumo do meu estúdio e acessar rapidamente meu catálogo de serviços e lista de clientes na aba `Perfil`.
- **US-02:** Como profissional, quero editar o nome do estúdio, meu nome profissional, especialidade (ex.: *Cabelo, Unhas e Estética*), e-mail, foto/iniciais, expediente e dias ativos offline.
- **US-03:** Como profissional, quero ativar ou desativar lembretes automáticos (15 min antes) e o resumo diário matinal (07:30) diretamente no dispositivo.

---

## 3. Estrutura das Telas (Baseada no Stitch)

### 3.1 Aba `Perfil` (Hub do Estúdio Solo)
- **Card do Estúdio/Profissional:** Avatar/iniciais (`CS`), Nome do Estúdio (`Clara Studio`), E-mail (`clara.studio@gmail.com`), badge `Ativo`. Botão para abrir `Configurações do perfil`.
- **Card `Gestão do estúdio` (Novo bloco alinhado ao salão):**
  - Item `Catálogo de serviços` -> navega para `services/index.tsx` (mostra contagem de serviços ativos, ex.: `12 procedimentos`).
  - Item `Clientes` -> navega para `clients/index.tsx` (mostra contagem de clientes cadastradas, ex.: `48 clientes`).
- **Card `Preferências de agenda`:**
  - Duração padrão (`50 min`)
  - `Expediente` (`08:30 – 18:00`)
  - `Dias ativos` (ex.: `Ter a Sáb` ou `Seg a Sex`)
  - Resumo de notificação (`Lembretes 15 min antes`)
- **Seção `Agendas conectadas`:** Especificada na [Feature 05](file:///C:/Users/Joacir/Desktop/planner/specs/features/05-sincronizacao-e-integracoes.md).

### 3.2 Tela `Configurações do Perfil`
- **Top Bar:** Botão `arrow_back`, título `Configurações do perfil`, badge `Conta ativa`.
- **Banner de Feedback:** `Preferências salvas com sucesso.` (exibido ao salvar).
- **Seção Dados do Estúdio:**
  - Avatar (`CS`) + botão `Alterar foto ou iniciais` (`expo-image-picker` local ou geração automática de iniciais).
  - `Nome do estúdio` (ex.: `Clara Studio`)
  - `Nome profissional` (ex.: `Clara Mendes`)
  - `Especialidade` (ex.: `Cabelo, Unhas e Estética`)
  - `E-mail de contato` (com ícone `mail`)
- **Seção `Jornada e duração padrão`:**
  - `Início` (`08:30`) e `Término` (`18:00`)
  - `Dias de atendimento` (chips `Dom`, `Seg`, `Ter`, `Qua`, `Qui`, `Sex`, `Sáb`)
  - `Duração padrão dos atendimentos` (usada em encaixes ou bloqueios rápidos): `30 minutos`, `50 minutos`, `60 minutos`, `90 minutos`.
- **Seção `Notificações e privacidade`:**
  - Toggle `Lembrete automático` — *"Avisar 15 min antes de cada atendimento"*
  - Toggle `Resumo diário matinal` — *"Enviar agenda do dia às 07:30"*
- **Ação Principal:** Botão `Salvar alterações`.

---

## 4. Regras de Negócio Offline (Expo)

1. **Persistência Local:**
   - Todos os campos são salvos na tabela `profile_preferences` (`id = 1`) no SQLite.
   - Se a usuária escolher uma foto via `expo-image-picker`, copiar o arquivo para `FileSystem.documentDirectory` (`expo-file-system`) para garantir disponibilidade offline permanente.
2. **Orquestração de Notificações Locais (`expo-notifications`):**
   - Solicitar permissão `Notifications.requestPermissionsAsync()` ao ativar qualquer toggle pela primeira vez.
   - **Lembrete automático:** Ao ativar/desativar, recalcular atendimentos futuros no SQLite (`is_block = 0 AND status IN ('SCHEDULED', 'CONFIRMED')`), agendando ou cancelando notificações locais com nome da cliente e procedimento.
   - **Resumo diário matinal:** Agendar trigger recorrente diário às `07:30` informando a abertura do dia e quantos atendimentos estão previstos no SQLite.
3. **Propagação para Agenda e Novo Atendimento:**
   - `workday_start`, `workday_end` e `active_days` servem como referência visual na agenda (destacando dias de folga fora do expediente).

---

## 5. Critérios de Aceite (Given / When / Then)

- **CA-01 (Edição Offline):**  
  **Dado** que o dispositivo está sem internet na tela `Configurações do perfil`,  
  **Quando** a profissional altera os dias ativos para `Ter a Sáb`, ajusta o expediente para `09:00 – 19:00` e toca em `Salvar alterações`,  
  **Então** os dados são gravados no SQLite, o banner `Preferências salvas com sucesso.` é exibido e a aba `Perfil` reflete imediatamente as novas preferências.

- **CA-02 (Acesso Rápido à Gestão do Estúdio):**  
  **Dado** que a profissional está na aba `Perfil`,  
  **Quando** toca em `Catálogo de serviços` ou `Clientes`,  
  **Então** o app navega offline para `services/index.tsx` ou `clients/index.tsx` com as contagens atualizadas do SQLite.

- **CA-03 (Toggle de Notificações):**  
  **Dado** que `Lembrete automático` estava desativado,  
  **Quando** a profissional o ativa e salva,  
  **Então** o app agenda notificações locais para todos os atendimentos futuros (`SCHEDULED` / `CONFIRMED`) no SQLite.

---

## 6. Plano de Testes

- **Unitário:** Validação de `workday_start < workday_end`, formatação resumida de `active_days` (ex.: `Ter a Sáb`) e geração de iniciais.
- **Integração:** Persistência em `profile_preferences` e verificação de chamadas a `expo-notifications` ao alternar os switches.
