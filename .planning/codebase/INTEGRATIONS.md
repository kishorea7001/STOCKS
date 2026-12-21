---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
# External Integrations

**Analysis Date:** 2026-12-15

## APIs & External Services

**AI & Natural Language Processing:**
- Google Gemini API - Multimodal audio transcription and bilingual (English, Hindi, Hinglish) inventory command extraction grounded against the live `Product` catalog
  - SDK/Client: `@google/genai` (`GoogleGenAI` initialized in `lib/ai.ts`)
  - Models: `gemini-2.5-flash` primary, automatic fallback to `gemini-1.5-flash` on error (`lib/ai.ts`)
  - Auth: `GEMINI_API_KEY` environment variable (read in `lib/ai.ts`)
  - Endpoint consumer: `app/api/process-voice/route.ts` (`POST /api/process-voice`), accepting `multipart/form-data` (`audio` file or `text`) or `application/json` (`audioBase64` or `text`)
  - Local fallback: When `GEMINI_API_KEY` is missing or set to the placeholder value, text payloads fall back to `parseTextFallback` in `lib/ai.ts`; audio payloads require a valid key

**Web Fonts & CDN:**
- Google Fonts (`https://fonts.gstatic.com`) - Preloads `Anton` and `Archivo` `.woff2` font files in `app/layout.tsx`

**Browser Voice & Speech APIs (Client-Side):**
- Web Speech API (`window.SpeechRecognition` / `window.webkitSpeechRecognition`) - Used in `app/dashboard/page.tsx` for live browser voice recognition (in Chrome/Edge this delegates speech-to-text to browser-vendor cloud services)
- Web Speech Synthesis (`window.speechSynthesis` / `SpeechSynthesisUtterance`) - Used in `app/dashboard/page.tsx` for spoken confirmation feedback
- Note on current wiring: `app/dashboard/page.tsx` and `app/products/page.tsx` currently operate on in-memory client state (`INITIAL_PRODUCTS`, `defaultExampleProducts`) and local keyword parsing (`executeCommand`), while the server-side API routes (`app/api/process-voice/route.ts`, `app/api/inventory/**`) implement the Prisma + Gemini backend pipeline independently

## Data Storage

**Databases:**
- SQLite (file-based relational database)
  - Connection: `DATABASE_URL` environment variable in `prisma/schema.prisma` (local database file `prisma/dev.db`; `prisma/migrations/migration_lock.toml` locks provider to `sqlite`)
  - Client: Prisma ORM (`@prisma/client` `6.19.3`) via global singleton `db` in `lib/db.ts`
  - Schema (`prisma/schema.prisma`): `Product` (unique `name`, `category`, `currentStock`, `unit`, `pricePerUnit`) and `TransactionLog` (`ActionType` enum: `SALE`, `RESTOCK`, `ADJUSTMENT`, `quantityChanged`, `rawTranscript`) with cascade delete
  - Atomic writes: `app/api/inventory/confirm/route.ts` and `app/api/inventory/reset/route.ts` execute multi-step stock updates and audit log writes inside `db.$transaction`

**File Storage:**
- Local filesystem only (`prisma/dev.db` for SQLite data, `public/` for static assets, `data/landdots.json` for globe coordinates). Incoming audio buffers in `app/api/process-voice/route.ts` are held transiently in memory (`Buffer`) and never written to disk or external object storage

**Client Storage:**
- Browser `localStorage` (`talkstock-theme` key) used in `context/ThemeContext.tsx` and the inline initialization script in `app/layout.tsx` to persist light/dark theme preference

**Caching:**
- None (no Redis, Memcached, or external cache layer configured)

## Authentication & Identity

**Auth Provider:**
- None (no authentication, user accounts, session tokens, or authorization middleware configured; all pages and `app/api/*` endpoints are publicly accessible)

## Monitoring & Observability

**Error Tracking:**
- None (no external error tracking or APM service integrated)

**Logs:**
- Standard `console.log`, `console.warn`, and `console.error` in `lib/ai.ts`, `prisma/seed.ts`, and API routes (`app/api/process-voice/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`)
- Prisma Client logs `['query', 'error', 'warn']` when `NODE_ENV === 'development'` and `['error']` otherwise (`lib/db.ts`)

## CI/CD & Deployment

**Hosting:**
- Vercel (`.vercel/anonymous.json`, `.vercel/output/config.json`, `.vercel/output/builds.json`, and `.vercel/output/diagnostics/cli_traces.json` present in repository; no `vercel.json` configuration file present)

**CI Pipeline:**
- None (no `.github/workflows/` or other CI configuration files detected)

## Environment Configuration

**Required env vars:**
- `DATABASE_URL` - SQLite connection string for Prisma (`prisma/schema.prisma`)
- `GEMINI_API_KEY` - Google Gemini API key for audio/LLM parsing (`lib/ai.ts`)
- `NODE_ENV` - Node runtime environment flag (`lib/db.ts`)

**Secrets location:**
- Local `.env` and `.env.local` files in the project root (excluded from git by `.gitignore`; `.env.example` tracked as a template)

## Webhooks & Callbacks

**Incoming:**
- None (internal application REST endpoints only: `POST /api/process-voice` in `app/api/process-voice/route.ts`, `GET`/`POST /api/inventory` in `app/api/inventory/route.ts`, `GET`/`PATCH`/`DELETE /api/inventory/[id]` in `app/api/inventory/[id]/route.ts`, `POST /api/inventory/confirm` in `app/api/inventory/confirm/route.ts`, and `POST /api/inventory/reset` in `app/api/inventory/reset/route.ts`)

**Outgoing:**
- None

---

*Integration audit: 2026-12-15*
