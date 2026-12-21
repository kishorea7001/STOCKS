# Requirements: TalkStock

**Defined:** 2026-12-15
**Core Value:** Shopkeepers can check and update inventory counts by natural voice or typed commands in seconds without touching spreadsheets.

## v1 Requirements

### Editorial UI & Voice Workspace

- [x] **UI-01**: Landing page (`/`) renders dark obsidian + orange editorial layout with dotted 3D globe, interactive parser tabs, benchmark chart, testimonials, use cases, pricing, FAQ, and pixel mosaic footer
- [x] **UI-02**: Dashboard (`/dashboard`) renders matching obsidian + orange theme with `Aurora` backdrop, `Dock` navigation, `SpotlightCard` + `CountUp` KPI cards, `ClickSpark` quick actions, and `AnimatedList` live activity feed
- [x] **UI-03**: User can execute inventory updates via Web Speech API mic, sample command chips, or typed command input with immediate visual and spoken feedback
- [x] **UI-04**: User can browse/filter/add/adjust stock in `Products` (`/dashboard` & `/products`), inspect valuations in `Leftover Stock`, and restock low-inventory items in `Alerts`

### API & Persistence Integration

- [ ] **DATA-01**: Dashboard and `/products` hydrate initial inventory from `GET /api/inventory` and share one canonical baseline catalog with `prisma/seed.ts` and `/api/inventory/reset`
- [ ] **DATA-02**: Voice and typed commands route through `POST /api/process-voice` with an AI Review confirmation flow before committing via `POST /api/inventory/confirm`
- [ ] **DATA-03**: Manual stock adjustments, new product creation, edits, and deletions persist to SQLite via `/api/inventory` and `/api/inventory/[id]`
- [ ] **DATA-04**: `Live Activity` and transaction history display real `TransactionLog` records from SQLite

### Code Quality & Testing

- [ ] **QUAL-01**: `npm run lint` passes with zero errors across the entire repository (`ThemeContext.tsx`, `app/dashboard/page.tsx`, `lib/ai.ts`, `app/layout.tsx`)
- [ ] **QUAL-02**: Automated tests cover `POST /api/inventory/confirm` atomic transactions/stock guards and `lib/ai.ts` command parsing/fallbacks
- [ ] **QUAL-03**: Cross-page navigation (`/products` → `/dashboard?tab=...`) honors the `tab` query parameter and `ProductsView` handles empty catalogs cleanly

### Production Hardening

- [ ] **PROD-01**: `SettingsView` preferences (`dialect`, `soundEffects`, low-stock `threshold`) persist and actively drive voice recognition and alert thresholds
- [ ] **PROD-02**: `DashboardOverviewCard` renders real 7-day inventory movement aggregated from `TransactionLog`
- [ ] **PROD-03**: API routes validate inputs with structured schemas, sanitize 500 error responses, and guard destructive/AI endpoints

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| UI-01 | Phase 1 | Complete |
| UI-02 | Phase 1 | Complete |
| UI-03 | Phase 1 | Complete |
| UI-04 | Phase 1 | Complete |
| DATA-01 | Phase 2 | Pending |
| DATA-02 | Phase 2 | Pending |
| DATA-03 | Phase 2 | Pending |
| DATA-04 | Phase 2 | Pending |
| QUAL-01 | Phase 3 | Pending |
| QUAL-02 | Phase 3 | Pending |
| QUAL-03 | Phase 3 | Pending |
| PROD-01 | Phase 4 | Pending |
| PROD-02 | Phase 4 | Pending |
| PROD-03 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 14 total
- Mapped to phases: 14
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-15*
*Last updated: 2026-12-15 after GSD onboarding*
