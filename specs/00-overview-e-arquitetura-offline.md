# 00 — Visão Geral e Arquitetura Mobile Offline-First (Expo)

> **Projeto:** Agenda Planner (Marca visual: **Aura Planner**)  
> **Público-alvo (MVP):** Estúdio solo de salão de beleza e estética (1 profissional / 1 agenda)  
> **Origem Stitch:** `projects/15238557305223237853`  
> **Metodologia:** Spec-Driven Development (SDD)  
> **Foco:** Aplicativo Mobile Offline-First em **React Native + Expo**

---

## 1. Propósito do Produto

O **Aura Planner** é um aplicativo mobile minimalista desenvolvido para **profissionais autônomas e estúdios solo de beleza e estética** (cabelo, unhas, sobrancelhas, maquiagem, estética facial/corporal, depilação) organizarem sua agenda diária, catálogo de serviços e cadastro rápido de clientes com clareza e serenidade.

O app opera **100% offline** como fonte primária de verdade no dispositivo — ideal para atendimentos sem dependência de Wi-Fi ou 4G — e sincroniza em segundo plano com o **Google Calendar** e com o **Calendário Nativo (iOS / Android)** quando houver conectividade ou permissão.

---

## 2. Princípios de Arquitetura Offline-First (Expo)

1. **Local-First / Single Source of Truth (SSOT):**
   - Toda leitura e escrita da UI ocorre diretamente no banco local **SQLite** (`expo-sqlite`), garantindo resposta imediata (< 16 ms) mesmo em modo avião.
2. **Snapshots Históricos em Atendimentos:**
   - Alterar o preço ou a duração de um procedimento no **Catálogo de Serviços** nunca altera retroativamente os atendimentos passados ou já agendados, pois `appointment_services` e `appointments` guardam *snapshots* dos valores vigentes no momento da reserva.
3. **Valores Monetários em Centavos Inteiros:**
   - Todos os preços são armazenados como `INTEGER` (`price_cents` / `total_price_cents`) para evitar erros de precisão de ponto flutuante.
4. **Fila de Sincronização (Outbox Pattern):**
   - Mutações (`CREATE`, `UPDATE`, `DELETE`) gravam primeiro no SQLite e registram um item pendente na tabela `sync_queue`.
   - Quando a rede estiver disponível (`expo-network`), o worker de sincronização processa a fila em ordem FIFO com *backoff* exponencial.
5. **Notificações 100% Locais:**
   - Lembretes de atendimento (ex.: 15 min antes) e resumo matinal (ex.: 07:30) são agendados localmente via `expo-notifications`, sem servidor push remoto.
6. **Espelhamento Nativo Offline:**
   - A integração com o calendário do aparelho usa `expo-calendar` diretamente nas APIs nativas (EventKit no iOS / Calendar Provider no Android), funcionando mesmo sem internet.
7. **Segurança e Privacidade:**
   - Tokens OAuth do Google Calendar são armazenados exclusivamente no `expo-secure-store`.
   - Dados técnicos sensíveis da cliente (alergias, fórmulas de coloração) e valores financeiros não são enviados para calendários externos por padrão.

---

## 3. Stack Recomendada (Expo SDK)

| Camada | Tecnologia / Pacote Expo | Finalidade |
| :--- | :--- | :--- |
| **Navegação** | `expo-router` | Tabs principais (`Agenda`, `Adicionar`, `Perfil`) + rotas Stack (`appointment/[id]`, `services`, `clients`, `profile/edit`) |
| **Banco Local** | `expo-sqlite` (+ Drizzle ORM opcional) | Persistência relacional offline de clientes, serviços, atendimentos, perfil e fila de sync |
| **Estilização** | `nativewind` ou `StyleSheet` com tokens | Aplicação fiel dos tokens Pantone/Pastel do Design System |
| **Fontes** | `expo-font` (`@expo-google-fonts/instrument-sans`, `alata`, `spline-sans-mono`) | Tipografia oficial com suporte a `tabular-nums` para horários e valores `R$` |
| **Calendário Nativo** | `expo-calendar` | Espelhamento no app de calendário nativo do iOS/Android |
| **Notificações** | `expo-notifications` | Lembrete automático pré-atendimento e resumo diário matinal |
| **Conectividade** | `expo-network` | Detecção de estado online/offline para disparar fila de sincronização |
| **Auth & Segredos** | `expo-auth-session` + `expo-secure-store` | Fluxo OAuth2 Google Calendar e guarda segura de `refresh_token` |
| **Mídia & Identidade** | `expo-image-picker` + `expo-file-system` + `expo-crypto` | Foto local do estúdio e geração de UUID v4 offline |

---

## 4. Modelo de Dados Local (SQLite)

### 4.1 Tabela `clients`
```sql
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY NOT NULL,              -- UUID v4 gerado no dispositivo
  full_name TEXT NOT NULL,
  phone TEXT,                                -- Somente dígitos normalizados (DDD + número)
  technical_notes TEXT,                      -- Alergias, fórmula de tintura, preferências
  created_at TEXT NOT NULL,                  -- ISO 8601 UTC
  updated_at TEXT NOT NULL,                  -- ISO 8601 UTC
  deleted_at TEXT
);
```

### 4.2 Tabela `services`
```sql
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY NOT NULL,              -- UUID v4 gerado no dispositivo
  name TEXT NOT NULL,                        -- Ex.: 'Corte Feminino', 'Design de Sobrancelhas'
  category TEXT NOT NULL,                    -- 'Cabelo' | 'Estética' | 'Unhas' | 'Sobrancelhas' | 'Depilação' | 'Outros'
  duration_minutes INTEGER NOT NULL,         -- Ex.: 30, 50, 90, 120, 180, 240
  price_cents INTEGER NOT NULL DEFAULT 0,    -- Valor em centavos (ex.: 12000 = R$ 120,00)
  active INTEGER NOT NULL DEFAULT 1,         -- 1 = ativo no catálogo, 0 = arquivado
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### 4.3 Tabela `appointments`
```sql
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY NOT NULL,              -- UUID v4 gerado no dispositivo
  client_id TEXT REFERENCES clients(id),     -- NULL quando is_block = 1 ou importado sem vínculo
  client_name_snapshot TEXT NOT NULL,        -- Nome da cliente ou título do bloqueio (ex.: 'Almoço')
  is_block INTEGER NOT NULL DEFAULT 0,       -- 0 = atendimento, 1 = bloqueio de horário
  service_summary TEXT NOT NULL,             -- Ex.: 'Corte Feminino + Escova Modelada'
  duration_minutes INTEGER NOT NULL,         -- Duração total em minutos
  total_price_cents INTEGER NOT NULL DEFAULT 0, -- Soma ou valor ajustado em centavos
  date_iso TEXT NOT NULL,                    -- 'YYYY-MM-DD'
  start_time TEXT NOT NULL,                  -- 'HH:mm' (24h)
  location_type TEXT NOT NULL DEFAULT 'STUDIO', -- 'STUDIO' | 'HOME_SERVICE'
  location_detail TEXT,                      -- Ex.: 'Cabine 01', 'Endereço da cliente'
  notes TEXT,                                -- Observações pontuais do atendimento
  status TEXT NOT NULL DEFAULT 'SCHEDULED',  -- 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED'
  origin TEXT NOT NULL DEFAULT 'LOCAL',      -- 'LOCAL' | 'GOOGLE' | 'MERGED'
  google_event_id TEXT,
  native_event_id TEXT,
  local_notification_id TEXT,
  sync_status TEXT NOT NULL DEFAULT 'PENDING', -- 'SYNCED' | 'PENDING' | 'ERROR'
  updated_at TEXT NOT NULL,                  -- ISO 8601 UTC
  deleted_at TEXT                            -- Soft delete para propagação de remoção
);
```

### 4.4 Tabela `appointment_services`
```sql
CREATE TABLE IF NOT EXISTS appointment_services (
  id TEXT PRIMARY KEY NOT NULL,
  appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  service_id TEXT REFERENCES services(id),
  service_name_snapshot TEXT NOT NULL,
  duration_minutes_snapshot INTEGER NOT NULL,
  price_cents_snapshot INTEGER NOT NULL
);
```

### 4.5 Tabela `profile_preferences`
```sql
CREATE TABLE IF NOT EXISTS profile_preferences (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  studio_name TEXT NOT NULL,                 -- Ex.: 'Clara Studio'
  professional_name TEXT NOT NULL,           -- Ex.: 'Clara Mendes'
  specialty TEXT,                            -- Ex.: 'Cabelo, Unhas e Estética'
  contact_email TEXT,
  avatar_uri TEXT,
  initials TEXT NOT NULL,
  workday_start TEXT NOT NULL DEFAULT '08:30',
  workday_end TEXT NOT NULL DEFAULT '18:00',
  active_days TEXT NOT NULL DEFAULT '2,3,4,5,6', -- Ex.: Terça a Sábado (ou Seg a Sex)
  default_duration_minutes INTEGER NOT NULL DEFAULT 50,
  auto_reminder_enabled INTEGER NOT NULL DEFAULT 1,
  reminder_minutes_before INTEGER NOT NULL DEFAULT 15,
  morning_summary_enabled INTEGER NOT NULL DEFAULT 1,
  morning_summary_time TEXT NOT NULL DEFAULT '07:30',
  google_sync_enabled INTEGER NOT NULL DEFAULT 0,
  device_calendar_sync_enabled INTEGER NOT NULL DEFAULT 0,
  last_google_sync_at TEXT,
  updated_at TEXT NOT NULL
);
```

### 4.6 Tabela `sync_queue`
```sql
CREATE TABLE IF NOT EXISTS sync_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,                 -- 'APPOINTMENT'
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,                   -- 'CREATE' | 'UPDATE' | 'DELETE'
  target TEXT NOT NULL,                      -- 'GOOGLE_CALENDAR' | 'DEVICE_CALENDAR'
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL
);
```

---

## 5. Mapa de Navegação (Expo Router)

```text
app/
├── (tabs)/
│   ├── _layout.tsx        # Bottom Tab Bar fixa (Agenda | Adicionar | Perfil)
│   ├── index.tsx          # Aba Agenda (Calendário mensal + Timeline do dia)
│   ├── add.tsx            # Aba Adicionar (Novo Atendimento / Bloqueio + Cadastro rápido inline)
│   └── profile.tsx        # Aba Perfil (Estúdio, Catálogo, Clientes e Agendas conectadas)
├── appointment/
│   └── [id].tsx           # Stack: Detalhes e ciclo de vida do atendimento
├── services/
│   ├── index.tsx          # Stack: Catálogo de Serviços (lista, busca, categorias)
│   └── [id].tsx           # Stack/Modal: Criar ou editar serviço (duração e preço)
├── clients/
│   ├── index.tsx          # Stack: Lista e busca rápida de clientes
│   └── [id].tsx           # Stack: Ficha da cliente (WhatsApp, notas técnicas e histórico)
└── profile/
    └── edit.tsx           # Stack: Configurações do Perfil e Expediente
```

---

## 6. Índice de Especificações (SDD)

1. [01-design-system.md](file:///C:/Users/Joacir/Desktop/planner/specs/01-design-system.md) — Tokens, cores Pantone/Pastel, tipografia, Gestalt e mapeamento de componentes para Expo.
2. [01-agenda-calendario-timeline.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/01-agenda-calendario-timeline.md) — Calendário mensal, seleção de dia, previsão diária e timeline offline.
3. [02-novo-agendamento.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/02-novo-agendamento.md) — Seleção de cliente, múltiplos serviços do catálogo, local/bloqueio e fila de sync.
4. [03-detalhes-e-ciclo-de-vida-agendamento.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/03-detalhes-e-ciclo-de-vida-agendamento.md) — Detalhes do atendimento, atalho WhatsApp, notas técnicas, conclusão, falta (`NO_SHOW`), reagendamento e cancelamento.
5. [04-perfil-preferencias-e-notificacoes.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/04-perfil-preferencias-e-notificacoes.md) — Perfil do estúdio solo, expediente, atalhos de gestão e notificações locais.
6. [05-sincronizacao-e-integracoes.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/05-sincronizacao-e-integracoes.md) — Sincronização bidirecional Google Calendar e espelhamento nativo (`expo-calendar`) com privacidade de dados.
7. [06-catalogo-de-servicos.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/06-catalogo-de-servicos.md) — CRUD offline de procedimentos com categoria, duração e preço em centavos.
8. [07-cadastro-rapido-de-clientes.md](file:///C:/Users/Joacir/Desktop/planner/specs/features/07-cadastro-rapido-de-clientes.md) — Cadastro rápido inline e ficha completa de clientes com WhatsApp, observações técnicas e histórico.
