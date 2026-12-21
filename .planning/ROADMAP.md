# Roadmap: TalkStock

## Overview

TalkStock ships in four focused phases: Phase 1 (complete) delivers the unified dark obsidian & orange landing interface and React Bits-powered voice inventory dashboard; Phase 2 connects the UI to the Prisma/SQLite & Gemini API layer; Phase 3 resolves lint/type debt and adds automated tests; Phase 4 wires live settings, chart telemetry, and production API hardening.

## Phases

- [x] **Phase 1: Editorial UI & Voice Dashboard** - Unified obsidian-and-orange landing page, React Bits dashboard, and interactive client-side voice inventory workspace
- [ ] **Phase 2: API & SQLite Persistence Wiring** - Connect dashboard & products views to `/api/inventory/*` and `/api/process-voice` with confirmation guards
- [ ] **Phase 3: Quality, Lint & Automated Testing** - Fix repo-wide ESLint errors, `?tab=` routing, and add transaction/parser tests
- [ ] **Phase 4: Settings Telemetry & Hardening** - Persist user preferences, compute live chart telemetry, and harden API validation

## Phase Details

### Phase 1: Editorial UI & Voice Dashboard
**Goal**: Deliver the dark obsidian (`#0a0a0a`) + warm orange (`#ff6b1a`) editorial landing page (`/`) and matching React Bits-enhanced TalkStock dashboard (`/dashboard`, `/products`) with working voice/text stock updates.
**Depends on**: Nothing (baseline shipped feature)
**Requirements**: [UI-01, UI-02, UI-03, UI-04]
**Success Criteria** (what must be TRUE):
  1. User can visit `/` and interact with the rotating dotted orange globe, split parser preview tabs, benchmark metric switcher, testimonials, pricing, FAQ accordion, and pixel mosaic footer
  2. User can navigate to `/dashboard` and see the matching obsidian & orange layout with `Aurora`, `Dock`, `SpotlightCard` KPIs, `ClickSpark` quick actions, and `AnimatedList` live activity
  3. User can trigger voice or typed commands (`"5kg rice left"`, `"Sold 5 packets of milk"`, `"Restock all"`) and observe live KPI, product count, alert badge, and activity feed updates
  4. User can manage items across `Products`, `Leftover Stock`, `Alerts`, `Settings`, and `About` views without console or build errors
**Plans**: 1 plan

Plans:
- [x] 01-01: Implement obsidian/orange landing page, React Bits primitives, and unified dashboard theme

### Phase 2: API & SQLite Persistence Wiring
**Goal**: Connect `/dashboard` and `/products` to the Prisma/SQLite backend and Gemini `/api/process-voice` preview-then-confirm pipeline.
**Depends on**: Phase 1
**Requirements**: [DATA-01, DATA-02, DATA-03, DATA-04]
**Success Criteria** (what must be TRUE):
  1. Inventory changes made in `/dashboard` or `/products` persist in `prisma/dev.db` across full page reloads
  2. Voice/text commands display proposed changes from `POST /api/process-voice` and commit atomically via `POST /api/inventory/confirm`
  3. Canonical demo baseline matches across `/dashboard`, `/products`, and `/api/inventory/reset`
**Plans**: TBD

### Phase 3: Quality, Lint & Automated Testing
**Goal**: Achieve clean repo-wide `npm run lint`, fix cross-page `?tab=` routing and empty-state bugs, and establish automated tests.
**Depends on**: Phase 2
**Requirements**: [QUAL-01, QUAL-02, QUAL-03]
**Success Criteria** (what must be TRUE):
  1. `npm run lint` exits `0` with zero errors
  2. Navigating from `/products` to `/dashboard?tab=alerts` opens the Alerts tab directly
  3. Automated test suite verifies atomic stock confirmation and NLP command parsing
**Plans**: TBD

### Phase 4: Settings Telemetry & Hardening
**Goal**: Make settings persistent and functional, populate chart telemetry from `TransactionLog`, and harden API validation/security.
**Depends on**: Phase 3
**Requirements**: [PROD-01, PROD-02, PROD-03]
**Success Criteria** (what must be TRUE):
  1. Changing speech dialect or low-stock threshold in Settings immediately updates dashboard behavior
  2. `DashboardOverviewCard` renders real movement derived from `TransactionLog`
  3. Mutating and voice endpoints validate inputs and sanitize error payloads
**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Editorial UI & Voice Dashboard | 1/1 | Complete | 2026-12-15 |
| 2. API & SQLite Persistence Wiring | 0/0 | Not started | - |
| 3. Quality, Lint & Automated Testing | 0/0 | Not started | - |
| 4. Settings Telemetry & Hardening | 0/0 | Not started | - |
