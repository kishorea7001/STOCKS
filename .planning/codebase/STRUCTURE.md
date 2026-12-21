---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
# Codebase Structure

**Analysis Date:** 2026-12-15

## Directory Layout

```text
STOCKS/
├── app/                          # Next.js App Router pages, styles, and API route handlers
│   ├── api/                      # Backend REST endpoints (inventory CRUD, confirm, reset, voice)
│   │   ├── inventory/            # Product & stock ledger endpoints
│   │   │   ├── [id]/             # Single-product GET/PATCH/DELETE endpoint
│   │   │   ├── confirm/          # Atomic $transaction commit endpoint
│   │   │   └── reset/            # Demo baseline database reset endpoint
│   │   └── process-voice/        # Non-mutating AI/heuristic voice & text preview endpoint
│   ├── dashboard/                # Main TalkStock workspace SPA route (`/dashboard`)
│   ├── products/                 # Standalone product catalog route (`/products`)
│   ├── globals.css               # Tailwind v4 source CSS + ReactBits keyframe animations
│   ├── tailwind.css              # Precompiled Tailwind output consumed by `app/layout.tsx`
│   ├── layout.tsx                # Root HTML shell, font preloads, ThemeProvider wrapper
│   └── page.tsx                  # Editorial landing page (`/`)
├── components/                   # Reusable client UI components (no direct DB imports)
│   ├── dashboard/                # Overview Bento widgets, chart card, voice interaction card
│   ├── landing/                  # Landing-specific canvas globe, pixel SVG icons, mosaic footer
│   ├── layout/                   # WindowBar, Sidebar, AppHeader, AppLayout shell
│   ├── reactbits/                # Custom motion & canvas effects (Aurora, Dock, SpotlightCard, etc.)
│   ├── ui/                       # Core UI primitives (Badge, Button, Card, StatCard, QuickActionTile)
│   ├── views/                    # Workspace tab views (Products, LeftoverStock, Alerts, Settings, About)
│   ├── voice/                    # Interactive VoiceCommandModal dialog
│   ├── index.ts                  # Partial barrel export for ui, layout, and dashboard modules
│   └── README.md                 # Component layer boundary guidelines
├── context/                      # React Context providers (`ThemeContext.tsx`)
├── data/                         # Static JSON datasets (`landdots.json` for globe coordinates)
├── lib/                          # Server-side singletons and AI parsing services (`db.ts`, `ai.ts`)
├── prisma/                       # SQLite schema, migrations, seed script, and `dev.db`
│   └── migrations/               # Prisma SQL migration history
├── public/                       # Static public assets & legacy HTML prototype (`kv-landing.html`)
├── .planning/                    # GSD planning & codebase analysis documents
│   └── codebase/                 # Generated codebase architecture & structure maps
├── .env / .env.example / .env.local  # Environment variable files (secrets not inspected)
├── AGENTS.md                     # Next.js agent compatibility notice
├── eslint.config.mjs             # ESLint v9 flat config extending `eslint-config-next`
├── next.config.ts                # Next.js configuration
├── package.json                  # Scripts (`dev`, `build`, `css`, `db:*`) and dependencies
├── README.md                     # Project overview and local setup guide
└── tsconfig.json                 # TypeScript configuration (`@/*` -> `./*`)
```

## Directory Purposes

**`app/`:**
- Purpose: Hosts Next.js 16 App Router pages, global styles, and server API route handlers.
- Contains: `page.tsx` files for routes (`/`, `/dashboard`, `/products`), `route.ts` files for `/api/*`, `layout.tsx`, and CSS stylesheets (`globals.css`, `tailwind.css`).
- Key files: `app/layout.tsx`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/products/page.tsx`, `app/globals.css`, `app/tailwind.css`.

**`app/api/`:**
- Purpose: REST endpoints bridging HTTP requests to Prisma (`lib/db.ts`) and Gemini (`lib/ai.ts`).
- Contains: `route.ts` handlers exporting `GET`, `POST`, `PATCH`, and `DELETE`.
- Key files: `app/api/process-voice/route.ts`, `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`.

**`components/layout/`:**
- Purpose: Persistent application window chrome, navigation sidebar, mobile drawer, floating dock, and page headers.
- Contains: Layout wrapper and navigation components.
- Key files: `components/layout/AppLayout.tsx`, `components/layout/Sidebar.tsx`, `components/layout/AppHeader.tsx`, `components/layout/WindowBar.tsx`.

**`components/views/`:**
- Purpose: Full-pane workspace screens rendered inside `app/dashboard/page.tsx` (and `app/products/page.tsx` for `ProductsView`).
- Contains: Feature view components and shared `ProductItem` type definition.
- Key files: `components/views/ProductsView.tsx`, `components/views/LeftoverStockView.tsx`, `components/views/AlertsView.tsx`, `components/views/SettingsView.tsx`, `components/views/AboutView.tsx`.

**`components/dashboard/`:**
- Purpose: Cards and interactive widgets composed on the main `home` dashboard tab.
- Contains: Overview Bento grid, SVG trend chart, and inline microphone card.
- Key files: `components/dashboard/OverviewPlaceholder.tsx`, `components/dashboard/VoiceInteractionCard.tsx`, `components/dashboard/DashboardOverviewCard.tsx`.

**`components/voice/`:**
- Purpose: Modal voice assistant interface with animated waveform, transcript preview, sample chips, and manual command input.
- Contains: `components/voice/VoiceCommandModal.tsx`.

**`components/landing/`:**
- Purpose: Editorial landing-page visuals including the 3D-projected dot-matrix globe and pixel-art SVG marks.
- Contains: `components/landing/OrangeGlobe.tsx`, `components/landing/PixelIcons.tsx`, `components/landing/PixelMosaicFooter.tsx`.

**`components/reactbits/`:**
- Purpose: Custom interactive/animated UI effects (canvas aurora, spotlight hover cards, macOS-style dock, animated list, count-up numbers, text reveals).
- Contains: `AnimatedList.tsx`, `Aurora.tsx`, `BlurText.tsx`, `ClickSpark.tsx`, `CountUp.tsx`, `Dock.tsx`, `ShinyText.tsx`, `SpotlightCard.tsx`, `Squares.tsx`, `StarBorder.tsx`, `TiltedCard.tsx`.

**`components/ui/`:**
- Purpose: Low-level reusable design primitives styled in the Obsidian (`#0a0a0a`/`#111111`) & Orange (`#ff6b1a`) palette.
- Contains: `Badge.tsx`, `Button.tsx`, `Card.tsx`, `QuickActionTile.tsx`, `StatCard.tsx`, `VoiceStatusWidget.tsx`.
- Note: `components/ui/VoiceStatusWidget.tsx` retains legacy light-mode (`blue-100`, `slate-800`) Tailwind classes and is unused by `AppLayout` / `Sidebar`.

**`context/`:**
- Purpose: Client-side React Context providers.
- Contains: `context/ThemeContext.tsx`.

**`data/`:**
- Purpose: Static data bundled into client components via TypeScript JSON imports.
- Contains: `data/landdots.json` (imported by `components/landing/OrangeGlobe.tsx`).

**`lib/`:**
- Purpose: Server-side singletons and core business/AI logic.
- Contains: `lib/db.ts` (Prisma singleton), `lib/ai.ts` (Gemini multimodal & Hinglish fallback parser).

**`prisma/`:**
- Purpose: Database schema, SQL migrations, seed script, and local SQLite database file.
- Contains: `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/dev.db`, `prisma/migrations/20261114082321_init_shopkeeper_inventory/migration.sql`.

**`public/`:**
- Purpose: Static files served at `/` by Next.js, plus reference HTML/CSS prototypes.
- Contains: Default Next.js/Vercel SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`), `public/kv-landing.html` (duplicate of root `kv-landing.html`), `public/landdots.json` (duplicate of `data/landdots.json`), `public/styles.css`.

## Key File Locations

**Entry Points:**
- `app/layout.tsx`: Root Next.js layout (`<html>`, font preloads, `ThemeProvider`, `./tailwind.css` import)
- `app/page.tsx`: Landing page route (`/`)
- `app/dashboard/page.tsx`: Interactive dashboard workspace (`/dashboard`)
- `app/products/page.tsx`: Standalone catalog route (`/products`)

**Configuration:**
- `package.json`: npm scripts (`dev`, `build`, `css`, `db:generate`, `db:push`, `db:migrate`, `db:seed`, `db:studio`)
- `tsconfig.json`: TypeScript compiler settings and `@/*` path alias
- `next.config.ts`: Next.js configuration
- `eslint.config.mjs`: ESLint v9 flat config
- `prisma/schema.prisma`: SQLite datasource and `Product` / `TransactionLog` models
- `.env` / `.env.example` / `.env.local`: Environment variables (`DATABASE_URL`, `GEMINI_API_KEY` — existence only)

**Core Logic:**
- `lib/db.ts`: Global `PrismaClient` singleton (`db`)
- `lib/ai.ts`: `processVoiceOrText` and `parseTextFallback`
- `app/api/process-voice/route.ts`: Voice/text preview endpoint
- `app/api/inventory/confirm/route.ts`: Atomic stock update & audit log endpoint
- `app/api/inventory/reset/route.ts`: Database demo reset endpoint
- `app/api/inventory/route.ts` & `app/api/inventory/[id]/route.ts`: Product CRUD endpoints
- `app/dashboard/page.tsx`: Client-side voice recognition (`SpeechRecognition`) and in-memory NLP command executor

**Testing:**
- Not detected (no `*.test.*`, `*.spec.*`, Jest, Vitest, or Playwright configuration present)

## Naming Conventions

**Files:**
- React components: `PascalCase.tsx` (`components/ui/StatCard.tsx`, `components/views/ProductsView.tsx`, `components/landing/OrangeGlobe.tsx`)
- Next.js App Router conventions: lowercase `page.tsx`, `layout.tsx`, `route.ts`, `globals.css`
- Server utilities & contexts: `camelCase.ts` / `PascalCase.tsx` (`lib/db.ts`, `lib/ai.ts`, `context/ThemeContext.tsx`)
- Dynamic route segments: bracketed lowercase (`app/api/inventory/[id]/route.ts`)

**Directories:**
- Lowercase, domain-grouped plural or role nouns: `app/`, `components/`, `views/`, `layout/`, `dashboard/`, `landing/`, `reactbits/`, `voice/`, `ui/`, `context/`, `data/`, `lib/`, `prisma/`, `public/`

**Imports:**
- Use `@/*` alias (configured in `tsconfig.json:21-23`) from route pages and deep imports (`@/components/layout/AppLayout`, `@/lib/db`, `@/data/landdots.json`).
- Use relative imports (`../ui/Card`, `./Sidebar`) between sibling/adjacent modules inside `components/` and `app/layout.tsx`.

## Where to Add New Code

**New Route Page:**
- Page file: `app/<route-name>/page.tsx` (add `'use client'` if interactive, wrap with `AppLayout` from `@/components/layout/AppLayout` for workspace pages)

**New Dashboard Tab View:**
- View component: `components/views/<FeatureName>View.tsx`
- Tab registration: Add key to `NavItemKey` and `navItems` in `components/layout/Sidebar.tsx`, add item in `components/layout/AppLayout.tsx` (`Dock` items), and render conditionally in `app/dashboard/page.tsx`

**New API Endpoint:**
- Handler file: `app/api/<resource>/route.ts` (or `app/api/<resource>/[id]/route.ts`)
- Import Prisma via `import { db } from '@/lib/db';` and keep business/AI logic in `lib/`

**New UI Primitive or Effect:**
- Reusable primitive: `components/ui/<ComponentName>.tsx` (optionally re-export from `components/index.ts`)
- Animation/canvas effect: `components/reactbits/<EffectName>.tsx` (add keyframes in `app/globals.css`, then regenerate `app/tailwind.css` via `npm run css`)

**New Database Model or Migration:**
- Schema & seed: `prisma/schema.prisma` and `prisma/seed.ts`
- Apply changes: `npm run db:migrate` (or `npm run db:push`) and `npm run db:generate`

**Shared Server Utilities:**
- Server helpers & external SDK wrappers: `lib/<module>.ts` (never import `lib/db.ts` into `'use client'` files)

## Special Directories

**`.next/`:**
- Purpose: Next.js build and dev compilation output
- Generated: Yes (`next dev` / `next build`)
- Committed: No (gitignored)

**`node_modules/`:**
- Purpose: Installed npm dependencies and generated Prisma client
- Generated: Yes (`npm install` / `prisma generate`)
- Committed: No (gitignored)

**`app/tailwind.css`:**
- Purpose: Compiled CSS generated from `app/globals.css` via `@tailwindcss/cli`
- Generated: Yes (`npm run css` runs automatically in `dev` and `build`)
- Committed: Present in repository

**`prisma/dev.db`:**
- Purpose: Local SQLite database file populated by `prisma/seed.ts` and `/api/inventory/*`
- Generated: Yes (`prisma db push` / `prisma db seed`)
- Committed: Present in repository

**`.planning/codebase/`:**
- Purpose: GSD codebase analysis documentation (`ARCHITECTURE.md`, `STRUCTURE.md`, etc.)
- Generated: Yes (by GSD codebase mapper)
- Committed: Tracked for downstream planning phases

---

*Structure analysis: 2026-12-15*
