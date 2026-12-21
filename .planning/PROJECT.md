# TalkStock (STOCKS)

## What This Is

TalkStock is a voice-first inventory management web application built with Next.js 16, React 19, Tailwind CSS v4, Prisma (SQLite), and Google Gemini (`@google/genai`). It pairs an obsidian-and-orange editorial landing experience (`/`) with an interactive voice-powered inventory workspace (`/dashboard`, `/products`) designed for retail shopkeepers and warehouse teams.

## Core Value

Shopkeepers can check and update inventory counts by natural voice or typed commands in seconds without touching spreadsheets.

## Requirements

### Validated

- ✓ Obsidian & orange editorial landing page (`/`) with rotating dotted 3D globe, split interactive parser showcase, benchmark chart, testimonials, pricing, FAQ, and pixel-mosaic footer — Phase 1
- ✓ Obsidian & orange TalkStock dashboard (`/dashboard`) with `Aurora` backdrop, `Dock` navigation, `SpotlightCard` + `CountUp` KPIs, `ClickSpark` quick actions, `VoiceInteractionCard`, and `AnimatedList` live activity feed — Phase 1
- ✓ Client-side Web Speech API recognition, spoken `speechSynthesis` feedback, sample command chips, manual text fallback, and sub-views (`Products`, `Leftover Stock`, `Alerts`, `Settings`, `About`) — Phase 1
- ✓ Backend Prisma/SQLite schema (`Product`, `TransactionLog`, `ActionType`) and REST endpoints (`/api/inventory`, `/api/inventory/[id]`, `/api/inventory/confirm`, `/api/inventory/reset`, `/api/process-voice`) — existing codebase

### Active

- [ ] Wire `/dashboard` and `/products` client state to `/api/inventory`, `/api/process-voice`, `/api/inventory/confirm`, and `/api/inventory/reset` with a single canonical demo catalog
- [ ] Resolve pre-existing ESLint/TypeScript issues (`ThemeContext.tsx`, `app/dashboard/page.tsx`, `lib/ai.ts`, `app/layout.tsx`) and add automated test coverage for stock transactions and voice parsing
- [ ] Persist settings (`dialect`, `soundEffects`, `threshold`), drive `DashboardOverviewCard` from real `TransactionLog` data, and harden API validation/error responses

### Out of Scope

- Multi-tenant authentication & SSO/SAML — single-store mode is sufficient for v1
- Cloud PostgreSQL migration — defer until hosted persistence beyond local SQLite is needed

## Context

- Brownfield Next.js 16.4.6 App Router codebase mapped on 2026-12-15 in `.planning/codebase/`.
- CSS compiles via `npm run css` (`npx tailwindcss -i app/globals.css -o app/tailwind.css`) and production builds run via `npx next build --webpack` on Windows/OneDrive (Turbopack hits Windows junction `os error 5` in `.next/node_modules/@prisma/`).
- Frontend currently operates on ephemeral React state (`INITIAL_PRODUCTS` / `defaultExampleProducts`), while backend API routes and SQLite database operate independently.

## Constraints

- **Framework**: Next.js 16.4.6 App Router + React 19.3.0 + Tailwind CSS v4 (`npm run css` required after `app/globals.css` edits)
- **Database**: Prisma `6.19.3` on SQLite (`prisma/dev.db`) — keep schema migrations compatible until PostgreSQL migration
- **UI Boundary**: Presentation components under `components/` must remain decoupled from `@/lib/db`

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Adopt dark obsidian (`#0a0a0a`) + orange (`#ff6b1a`) editorial + dashboard theme | Unifies `/` landing experience and `/dashboard` workspace under one visual language | ✓ Good |
| Implement zero-dependency React Bits primitives in `components/reactbits/` | Avoids React 19 peer-dependency conflicts while delivering `Aurora`, `Dock`, `SpotlightCard`, `CountUp`, `ClickSpark`, and `AnimatedList` | ✓ Good |
| Map existing codebase before planning API persistence phases | Keeps frontend UAT cleanly decoupled from upcoming backend wiring work | ✓ Good |

---
*Last updated: 2026-12-15 after GSD onboarding*
