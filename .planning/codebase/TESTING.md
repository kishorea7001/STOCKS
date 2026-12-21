---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
# Testing Patterns

**Analysis Date:** 2026-12-15

## Test Framework

**Runner:**
- Not detected — no test runner (`jest`, `vitest`, `playwright`, `cypress`, or `node:test`) is installed in `package.json`.
- Config: None present.

**Assertion Library:**
- Not detected.

**Run Commands:**
```bash
# No test script exists in package.json
npm run lint           # Run ESLint (eslint-config-next/core-web-vitals + typescript)
npx tsc --noEmit       # Run strict TypeScript typecheck
npm run build          # Compile Tailwind CSS, generate Prisma client, and run Next.js production build
```

## Test File Organization

**Location:**
- Not detected — zero `*.test.*`, `*.spec.*`, `__tests__/`, or `tests/` directories exist in the repository.
- `.gitignore` pre-configures `/coverage` and `.env.test.local`, indicating future test support is anticipated but not yet implemented.

**Naming:**
- Not established. When adding tests, co-locate unit tests alongside modules (`lib/ai.test.ts`) or place route integration tests under a dedicated `__tests__/` tree (`__tests__/api/inventory.test.ts`).

**Structure:**
```text
Not detected (no test directories exist)
```

## Test Structure

**Suite Organization:**
- Not detected. Target modules with pure logic ready for immediate unit testing include:
  - `lib/ai.ts`: `processVoiceOrText` (text fallback heuristic parser `parseTextFallback`, Markdown code-fence stripping `cleanJsonOutput`, stock projection math, unrecognized item handling).
  - `app/dashboard/page.tsx`: `extractQuantity`, `findMatchingProduct`, and `executeCommand` state transitions (currently embedded inline inside the client page rather than extracted into `lib/`).
  - `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`, `app/api/process-voice/route.ts`: Next.js Route Handlers accepting `NextRequest`.

**Patterns:**
- Automated quality checks currently consist solely of:
  1. Static type checking via `npx tsc --noEmit` (passes with 0 errors under `strict: true` in `tsconfig.json`).
  2. Linting via `npm run lint` (currently fails with 3 errors and 5 warnings across `app/dashboard/page.tsx`, `app/layout.tsx`, and `context/ThemeContext.tsx`).

## Mocking

**Framework:** Not detected.

**Patterns:**
- Not detected in codebase. External boundaries requiring mocks or doubles when a test suite is introduced:
  - **Gemini SDK (`@google/genai`):** `GoogleGenAI` instantiated inside `processVoiceOrText` (`lib/ai.ts`) when `process.env.GEMINI_API_KEY` is configured. Note that `lib/ai.ts` already includes an unauthenticated text fallback (`parseTextFallback`) triggered automatically when `GEMINI_API_KEY` is unset or set to `'your-gemini-api-key-here'`.
  - **Prisma Client (`@/lib/db`):** Singleton `db` exported from `lib/db.ts`, including `db.$transaction` used in `app/api/inventory/confirm/route.ts` and `app/api/inventory/reset/route.ts`.
  - **Browser Web APIs:** `window.SpeechRecognition` / `webkitSpeechRecognition`, `window.speechSynthesis`, `window.matchMedia`, and `localStorage` used in `app/dashboard/page.tsx`, `context/ThemeContext.tsx`, and `components/landing/OrangeGlobe.tsx`.

**What to Mock:**
- `@google/genai` network calls (`ai.models.generateContent`) in unit tests for `lib/ai.ts`.
- Browser speech and DOM APIs (`SpeechRecognition`, `speechSynthesis`, `localStorage`, `<canvas>`) in component tests.

**What NOT to Mock:**
- Pure parsing, fraction mapping (`aadha`/`half` = `0.5`, `paav`/`quarter` = `0.25`, `dedh` = `1.5`, `dhai` = `2.5`), and stock projection arithmetic in `lib/ai.ts`.
- Prisma `$transaction` rollback behavior in API integration tests (run against an isolated SQLite database via `DATABASE_URL` instead of mocking `$transaction` when verifying insufficient-stock rollbacks in `app/api/inventory/confirm/route.ts`).

## Fixtures and Factories

**Test Data:**
- No test fixtures or factories exist; deterministic baseline datasets are duplicated across three runtime files instead:
  - `prisma/seed.ts` (`initialProducts` — 10 grocery SKUs seeded into SQLite via `npm run db:seed`).
  - `app/api/inventory/reset/route.ts` (`defaultProducts` — identical 10-SKU baseline restored via `POST /api/inventory/reset` inside `db.$transaction`).
  - `app/dashboard/page.tsx` (`INITIAL_PRODUCTS` — 10 client-side SKUs totaling 401 units with 2 low-stock alerts `<= 20`) and `components/views/ProductsView.tsx` (`defaultExampleProducts` — 8-item fallback array).

**Location:**
- Baseline seed data lives in `prisma/seed.ts` and `app/api/inventory/reset/route.ts`.
- Static landing-page globe coordinates live in `data/landdots.json` and `public/landdots.json`.

## Coverage

**Requirements:** None enforced.

**View Coverage:**
```text
Not detected (no coverage tool configured)
```

## Test Types

**Unit Tests:**
- Not used. Highest-value candidates are `lib/ai.ts` (`processVoiceOrText` fallback parser and LLM JSON normalization) and client command parsing helpers in `app/dashboard/page.tsx`.

**Integration Tests:**
- Not used. Highest-value candidates are API route handlers in `app/api/inventory/confirm/route.ts` (atomic `$transaction` stock deduction, negative-stock guard, and `TransactionLog` creation) and `app/api/process-voice/route.ts` (multipart/JSON payload validation and 400/415/500 error branches).

**E2E Tests:**
- Not used.

## Common Patterns

**Async Testing:**
- Not detected. All API route handlers (`app/api/**/route.ts`) and AI processing (`lib/ai.ts`) are `async` functions returning `Promise<NextResponse>` or `Promise<ProcessVoiceResult>`.

**Error Testing:**
- Not detected. Error contracts implemented in source code that tests should assert:
  - `app/api/process-voice/route.ts`: returns `415` on unsupported `Content-Type`, `400` when both audio and text are missing, `400` when `audioBuffer.length < 400`, `400` when catalog is empty, and `500` on unhandled errors.
  - `app/api/inventory/confirm/route.ts`: returns `400` `{ success: false, error: ... }` when `changes` is empty, quantity `<= 0` or `NaN`, product ID is missing, action is invalid, or `SALE` quantity exceeds `product.currentStock` without `allowNegativeStock: true`.
  - `app/api/inventory/[id]/route.ts`: returns `404` `{ success: false, error: 'Product not found' }` on missing `GET` or `PATCH` target.
  - `lib/ai.ts`: throws `Error` when `GEMINI_API_KEY` is unconfigured and audio (without text) is supplied, and falls back from `gemini-2.5-flash` to `gemini-1.5-flash` on API failure.

---

*Testing analysis: 2026-12-15*
