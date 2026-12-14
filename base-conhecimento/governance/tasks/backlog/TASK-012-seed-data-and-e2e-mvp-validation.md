# TASK-012: Massa de Dados (Seed Data), Roteiro E2E Offline e Validação de Release do MVP

## 1. Metadados
- **ID:** TASK-012
- **Épico / Módulo:** EP-07 — Qualidade e Release E2E | Infra
- **Status:** APPROVED
- **Responsável Humano / Aprovador:** Joacir Peçanha
- **Agente Executor:** Tester/Auditor Agent
- **Especificação de Referência:** [00-overview-e-arquitetura-offline.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/specs/00-overview-e-arquitetura-offline.md) · [project-backlog-cards.md](https://github.com/joacir-pecanha/planner-salao-de-beleza/blob/main/docs/project-backlog-cards.md)
- **Data de Criação:** 2026-12-14
- **Data de Conclusão:** Pendente

---

## 2. Contexto e Valor de Negócio
Consolida a massa realista de demonstração para um **estúdio solo de salão de beleza e estética** (serviços de cabelo, sobrancelhas, estética e unhas, clientes com fichas técnicas e agenda de demonstração coerente com o protótipo Stitch) e valida o roteiro completo End-to-End 100% offline antes da liberação do MVP.

---

## 3. Arquivos Impactados
- `mobile/src/infrastructure/database/seed.ts` (Novo — seed opcional/idempotente de estúdio solo para dev e demo)
- `mobile/__tests__/e2e/offlineSalonMvpFlow.test.ts` (Novo — teste integrado E2E offline dos fluxos P0)
- `docs/roteiro-demonstracao-e2e.md` (Novo — passo a passo de validação offline/online para release MVP)
- `docs/evidencias-release-mvp.md` (Novo — relatório de evidências de testes, `tsc` e checklist final)

---

## 4. Requisitos Funcionais e Técnicos

### 4.1 Requisitos Funcionais (RF)
- **RF-01:** Seed idempotente deve popular perfil `Clara Studio`, 6 procedimentos do catálogo (`Corte Feminino`, `Escova Modelada`, `Coloração`, `Mechas Loiras`, `Design de Sobrancelhas`, `Limpeza de Pele`), 4 clientes com fichas técnicas e atendimentos/bloqueios de exemplo.
- **RF-02:** Roteiro E2E deve validar de ponta a ponta em modo avião: cadastrar cliente rápido -> selecionar múltiplos serviços -> detectar conflito -> salvar atendimento -> confirmar -> concluir/registrar falta -> atualizar catálogo sem quebrar snapshots.

### 4.2 Requisitos Técnicos e Arquiteturais (RT)
- **RT-01:** `seed.ts` não deve duplicar dados em inicializações subsequentes nem sobrescrever alterações já feitas pela usuária.
- **RT-02:** Suíte de testes completa (`npm test`) e verificação estática (`npx tsc --noEmit`) devem executar com código de saída `0`.

### 4.3 Tratamento de Exceções e Casos de Borda
- **EX-01:** Garantir que em produção (instalação limpa sem flag de demo), o app inicie vazio com onboarding leve ao invés de injetar clientes fictícias automaticamente.
- **EX-02:** Validar ausência de termos legados fora do domínio de salão de beleza e estética em todo o código-fonte.

---

## 5. Plano de Execução Passo a Passo
- [ ] **Passo 1:** Implementar `seed.ts` idempotente e controlado por flag de ambiente/demo.
- [ ] **Passo 2:** Criar suíte integrada `__tests__/e2e/offlineSalonMvpFlow.test.ts` cobrindo toda a jornada offline P0.
- [ ] **Passo 3:** Documentar `docs/roteiro-demonstracao-e2e.md` com casos de teste manuais para Expo Go / Dev Client em modo avião.
- [ ] **Passo 4:** Executar `npx tsc --noEmit` e toda a suíte de testes unitários/E2E, registrando evidências em `docs/evidencias-release-mvp.md`.

---

## 6. Critérios de Aceitação (Definition of Done)
- [ ] **CA-01:** Jornada completa do MVP executa 100% offline com persistência real em SQLite validada após reinício simulado.
- [ ] **CA-02:** Zero erros de TypeScript (`npx tsc --noEmit`) e 100% das suítes aprovadas.
- [ ] **CA-03:** Roteiro de demonstração e evidências documentados no repositório.
- [ ] **CA-04:** Validação e aprovação final de Joacir Peçanha.

---

## 7. Registro de Execução & Decisões Técnicas
*(Preenchido pelo Agente durante o desenvolvimento)*
- **Data de Início:** 
- **Decisões Arquiteturais:** 
- **Desafios Encontrados:** 
- **Evidências de Teste:** 
