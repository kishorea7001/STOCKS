# TalkStock
**Smart Inventory, Powered by Voice**

An AI-powered voice inventory management system for vendors and shopkeepers, supporting multilingual and colloquial speech (English, Hindi, Hinglish).

---

## Tech Stack
- **Framework**: Next.js 16 (App Router) with TypeScript & `proxy.ts`
- **Styling**: Tailwind CSS v4 (dark obsidian + warm orange editorial UI)
- **Database & ORM**: PostgreSQL with Prisma ORM
- **AI Integration**: Multimodal Gemini 2.5 Flash (with `gemini-2.5-flash-lite` fallback) & strict Zod output validation

---

## Security Architecture
- **Authentication & Sessions**: Database-backed sessions using SHA-256 hashed tokens stored in PostgreSQL, delivered via `HttpOnly`, `Secure` (production), `SameSite=Lax` cookies with expiration & logout revocation. Passwords are hashed using Node.js `crypto.scrypt` with per-user random salt and verified with `crypto.timingSafeEqual`.
- **Multi-Tenant Authorization**: Every inventory and voice API route enforces `requireAuth()`, `verifySameOrigin()`, and strict `ownerId` + `deletedAt: null` query scoping.
- **Data Protection & Audit Retention**:
  - Soft-delete (`Product.deletedAt`) preserves immutable `TransactionLog` history (`onDelete: Restrict`).
  - Row-level locking (`SELECT ... FOR UPDATE`) inside `db.$transaction` prevents concurrent lost updates and reconciles `TransactionLog.quantityChanged` accurately.
  - Append-only `AuditLog` records security-critical events (register, login success/failure, logout, product CRUD, batch confirm, demo reset, voice previews) with salted IP hashes and no secrets/raw PII.
  - `POST /api/inventory/reset` is disabled in production unless `ENABLE_DEMO_RESET=true`, requires `OWNER`/`ADMIN` role + `x-confirm-reset: RESET_DEMO_DATA`, and preserves custom user products.
- **Input, Upload & AI Defenses**:
  - Strict `.strict()` Zod validation on every JSON request and LLM output.
  - `/api/process-voice` enforces 5 MB max audio size, 1,000-character text limit, MIME allowlist, and audio **magic-byte verification** (`WebM`, `OGG`, `WAV`, `MP3`, `MP4/M4A`).
  - Prompt-injection delimiting (`<user_utterance>`), catalog sanitization, and deterministic preview-only handling.
- **Network & Error Hardening**:
  - Per-request CSP **nonce** + security headers (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`) in `proxy.ts` and `next.config.ts` (`poweredByHeader: false`).
  - Sliding-window rate limiting across auth, inventory, reset, and voice endpoints (pair with Upstash Redis / Vercel Firewall WAF for multi-instance production deployments).
  - Generic client error responses with correlation `requestId`; raw Prisma SQL logging disabled unless `PRISMA_LOG_QUERIES=true`.

---

## SQLite → PostgreSQL Transition
Existing local SQLite files (`prisma/dev.db`) are **not** automatically read after switching to PostgreSQL.
- **Fresh setup (recommended)**: Point `DATABASE_URL` to your PostgreSQL instance (`?sslmode=require`), run `npx prisma db push`, and seed with `SEED_DEMO_EMAIL` + `SEED_DEMO_PASSWORD`.
- **Migrating existing SQLite data**: Export `Product` and `TransactionLog` rows from `dev.db` (e.g., via `sqlite3 prisma/dev.db ".mode json" "SELECT * FROM Product;"`), create your owner account via `/login`, insert exported rows with that user's `ownerId`, and verify row counts before retiring `dev.db`.

---

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env.local
   # Set DATABASE_URL (PostgreSQL with ?sslmode=require), GEMINI_API_KEY,
   # IP_HASH_SALT, SEED_DEMO_EMAIL, and SEED_DEMO_PASSWORD (min 10 chars).
   ```

3. **Push schema and seed demo owner**:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) and sign in at `/login`.

---

## Operational Security Checklist (Hosting)
- Enable **automated encrypted daily backups & Point-in-Time Recovery (PITR)** on your PostgreSQL provider (Prisma Postgres / Neon / Supabase).
- Configure **Vercel Firewall / WAF** or **Upstash Redis** rate limiting for globally distributed traffic.
- Define a data retention schedule for `TransactionLog.rawTranscript` and `AuditLog` entries.
- GitHub Actions workflow `.github/workflows/security.yml` runs `prisma generate`, `tsc --noEmit`, ESLint, `npm audit --omit=dev`, and production builds on every push/PR.
