---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
# Technology Stack

**Analysis Date:** 2026-12-15

## Languages

**Primary:**
- TypeScript `5.9.3` (`^5` in `package.json`) - Strict mode enabled (`"strict": true` in `tsconfig.json`), targeting `ES2017` with `esnext` modules and `bundler` resolution. Used across all Next.js App Router pages and API routes (`app/`), React components (`components/`), state context (`context/`), server utilities (`lib/`), and database seed script (`prisma/seed.ts`).

**Secondary:**
- CSS (Tailwind CSS v4) - Source stylesheet in `app/globals.css` compiled to `app/tailwind.css` and legacy static styles in `public/styles.css`.
- SQL (SQLite DDL) - Generated Prisma migration in `prisma/migrations/20261114082321_init_shopkeeper_inventory/migration.sql`.
- JavaScript (ESM) - ESLint flat configuration in `eslint.config.mjs`.
- HTML / JSON - Static landing prototype (`kv-landing.html`, `public/kv-landing.html`), globe coordinate dataset (`data/landdots.json`, `public/landdots.json`), and project configuration (`package.json`, `tsconfig.json`).

## Runtime

**Environment:**
- Node.js `v20.17.0` (`@types/node` `^20` in `package.json`)
- Browser runtime: Modern browser with ES2017+, `localStorage`, and optional Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `speechSynthesis`) for live voice commands in `app/dashboard/page.tsx`

**Package Manager:**
- npm `10.8.1`
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Next.js `16.4.6` - Full-stack App Router framework (`app/layout.tsx`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/products/page.tsx`) and REST API Route Handlers (`app/api/process-voice/route.ts`, `app/api/inventory/**`)
- React `19.3.0` & React DOM `19.3.0` - UI rendering with Client Components (`'use client'`) and React Context (`context/ThemeContext.tsx`)
- Tailwind CSS `4.3.3` - Utility-first styling with custom dark variant (`@variant dark (&:where(.dark, .dark *));`) and custom keyframe animations in `app/globals.css`

**Testing:**
- Not detected (no unit, integration, or E2E test runner configured in `package.json`)

**Build/Dev:**
- `@tailwindcss/cli` `4.3.5` - Compiles `app/globals.css` into `app/tailwind.css` via `npm run css` (`npx tailwindcss -i app/globals.css -o app/tailwind.css`) prior to `next dev` and `next build`
- `@tailwindcss/postcss` `4.3.5` & `postcss` `8.5.33` - PostCSS Tailwind CSS integration
- `@tailwindcss/turbopack` `4.3.3` - Turbopack Tailwind support for Next.js 16
- ESLint `9.39.5` & `eslint-config-next` `16.4.6` - Linting with `core-web-vitals` and `typescript` rulesets configured in `eslint.config.mjs`
- `tsx` `4.23.15` - TypeScript execution for running `prisma/seed.ts` via `npm run db:seed`

## Key Dependencies

**Critical:**
- `@google/genai` `3.3.0` (`^3.3.0`) - Official Google Gen AI SDK used in `lib/ai.ts` to call `gemini-2.5-flash` (with `gemini-1.5-flash` fallback) for multimodal audio transcription and structured Hinglish/English inventory command extraction
- `@prisma/client` `6.19.3` (`^6.19.3`) - Type-safe ORM client initialized as a global singleton in `lib/db.ts` and consumed by API routes under `app/api/`
- `lucide-react` `1.73.0` (`^1.73.0`) - SVG icon library used throughout `app/page.tsx`, `app/dashboard/page.tsx`, and `components/`

**Infrastructure:**
- `prisma` `6.19.3` (`^6.19.3`, devDependency) - Schema management (`prisma/schema.prisma`), SQLite migrations (`prisma/migrations/`), client generation (`postinstall` and `build` scripts), and Prisma Studio (`npm run db:studio`)

## Configuration

**Environment:**
- Configured via `.env`, `.env.local`, and `.env.example` (present in repository root; `.env` and `.env*.local` are gitignored in `.gitignore`)
- Key environment variables referenced in codebase:
  - `DATABASE_URL` in `prisma/schema.prisma` (`datasource db`) — SQLite database connection string
  - `GEMINI_API_KEY` in `lib/ai.ts` — Google Gemini API key (optional for text fallback, required for server-side audio processing)
  - `NODE_ENV` in `lib/db.ts` — Controls Prisma query logging (`['query', 'error', 'warn']` in development vs `['error']` in production) and global singleton caching

**Build:**
- `package.json` - Defines npm scripts (`dev`, `build`, `postinstall`, `css`, `start`, `lint`, `db:generate`, `db:push`, `db:migrate`, `db:seed`, `db:studio`) and Prisma seed command (`tsx prisma/seed.ts`)
- `next.config.ts` - Default `NextConfig` export (no custom rewrites, images, or experimental flags configured)
- `tsconfig.json` - Path alias `@/*` mapped to `./*`; includes `next-env.d.ts`, `**/*.ts`, `**/*.tsx`, `.next/types/**/*.ts`, `.next/dev/types/**/*.ts`, `**/*.mts`
- `eslint.config.mjs` - Flat ESLint config ignoring `.next/**`, `out/**`, `build/**`, `next-env.d.ts`
- `prisma/schema.prisma` - SQLite datasource, `ActionType` enum (`SALE`, `RESTOCK`, `ADJUSTMENT`), and `Product` / `TransactionLog` models
- `AGENTS.md` - Next.js 16 version-specific agent guidance pointing to `node_modules/next/dist/docs/`

## Platform Requirements

**Development:**
- Node.js `v20.17.0`+ and npm `10.8.1`+
- Local SQLite database (`prisma/dev.db`) initialized via `npm run db:push` and `npm run db:seed`
- Chromium-based browser (Google Chrome or Microsoft Edge) for live Web Speech API voice capture in `app/dashboard/page.tsx`
- Optional `GEMINI_API_KEY` in `.env.local` for Gemini multimodal audio/text processing via `POST /api/process-voice`

**Production:**
- Next.js Node.js server runtime (`npm run build && npm run start`)
- Vercel deployment output artifacts present in `.vercel/` (`.vercel/output/config.json` version `3`); note that SQLite (`prisma/dev.db`) requires persistent disk storage or migration to a hosted SQL database for stateless serverless deployments

---

*Stack analysis: 2026-12-15*
