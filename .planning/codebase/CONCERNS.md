---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
# Codebase Concerns

**Analysis Date:** 2026-12-15

## Tech Debt

**Frontend-Backend Disconnection (Mocked In-Memory State vs. API/DB):**
- Issue: The dashboard and products pages bypass all backend API routes (`/api/process-voice`, `/api/inventory`, `/api/inventory/confirm`, `/api/inventory/reset`, `/api/inventory/[id]`). `app/dashboard/page.tsx` initializes a hardcoded `INITIAL_PRODUCTS` array in React state (`useState`) and processes commands locally via browser Web Speech API + regex matching, while `app/products/page.tsx` uses `defaultExampleProducts` in local state. Neither page makes any `fetch()` calls, so all edits, additions, and resets are lost on reload and `TransactionLog` in SQLite is never written by the UI.
- Files: `app/dashboard/page.tsx`, `app/products/page.tsx`, `components/views/ProductsView.tsx`, `app/api/process-voice/route.ts`, `app/api/inventory/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`, `app/api/inventory/[id]/route.ts`
- Impact: Database persistence, Gemini multimodal audio parsing, atomic `$transaction` stock guards, and immutable `TransactionLog` audit trails documented in `README.md` are dead code from the user's perspective.
- Fix approach: Wire `app/dashboard/page.tsx` and `app/products/page.tsx` to `GET /api/inventory`, replace fake `setTimeout` handlers (`handleResetDemo`, `handleRefresh`) with `POST /api/inventory/reset` and `GET /api/inventory`, capture audio via `MediaRecorder` (or send text) to `POST /api/process-voice`, render a confirmation preview step, and commit via `POST /api/inventory/confirm`.

**Divergent Hardcoded Product Baselines:**
- Issue: Product seed/baseline lists are duplicated in four places with conflicting values and IDs: `INITIAL_PRODUCTS` in `app/dashboard/page.tsx` (10 items; `Toned Milk Packets: 20`, `Washing Detergent Powder: 25`, string IDs `'1'`..`'10'`), `defaultExampleProducts` in `components/views/ProductsView.tsx` (8 items; `Sugar (Refined): 0`, different naming format), `defaultProducts` in `app/api/inventory/reset/route.ts`, and `initialProducts` in `prisma/seed.ts` (10 items; `Toned Milk Packets: 25.0`, `Washing Detergent Powder: 20.0`).
- Files: `app/dashboard/page.tsx`, `components/views/ProductsView.tsx`, `app/api/inventory/reset/route.ts`, `prisma/seed.ts`
- Impact: UI metrics and low-stock counts differ depending on whether a user views `/dashboard`, `/products`, or inspects the SQLite database. Updating demo data requires editing multiple files manually.
- Fix approach: Consolidate the canonical demo catalog into a single shared module (e.g., `lib/demo-catalog.ts`) used by both `prisma/seed.ts` and `app/api/inventory/reset/route.ts`, and load UI state from `/api/inventory`.

**Duplicate Natural-Language Command Parsers:**
- Issue: Two independent heuristic command parsers with different keyword/synonym lists exist: `parseTextFallback` in `lib/ai.ts` and `executeCommand` / `findMatchingProduct` / `extractQuantity` in `app/dashboard/page.tsx`.
- Files: `lib/ai.ts`, `app/dashboard/page.tsx`
- Impact: Identical spoken or typed commands behave differently depending on whether they hit the UI parser or the server fallback (for example, `app/dashboard/page.tsx` supports `"set to"` / `"update"` absolute stock replacement and English number words, while `lib/ai.ts` supports Hindi fractions `"aadha"`, `"paav"`, `"dedh"`, `"dhai"`).
- Fix approach: Route all text and audio commands through `POST /api/process-voice` (`lib/ai.ts`) and remove client-side parsing logic from `app/dashboard/page.tsx`.

**Unwired Settings, Static Chart, and Non-Functional Window Controls:**
- Issue: Multiple UI controls maintain local state or render interactive affordances with no effect:
  - `components/views/SettingsView.tsx` stores `dialect`, `soundEffects`, and `threshold` in local component state that resets on tab switch and does not configure `app/dashboard/page.tsx` (which hardcodes `recognition.lang = 'en-US'` and a `<= 20` low-stock threshold across `app/dashboard/page.tsx`, `components/views/ProductsView.tsx`, and `components/views/AlertsView.tsx`).
  - `components/dashboard/DashboardOverviewCard.tsx` renders static `chartData` (Mon–Sun) and an inactive `"This Month"` button with no click handler.
  - `components/layout/WindowBar.tsx` defines `onMinimize`, `onMaximize`, and `onClose` buttons, none of which are passed by `components/layout/AppLayout.tsx`.
- Files: `components/views/SettingsView.tsx`, `components/dashboard/DashboardOverviewCard.tsx`, `components/layout/WindowBar.tsx`, `components/layout/AppLayout.tsx`, `app/dashboard/page.tsx`, `components/views/ProductsView.tsx`, `components/views/AlertsView.tsx`
- Impact: Users changing settings (dialect, audio confirmation, alert threshold) or clicking chart/window controls experience silent no-ops.
- Fix approach: Lift settings into a persistent context/API or `localStorage`, pass `lowStockThreshold` to views, compute chart series from `TransactionLog` records, and remove or wire window control buttons.

**ESLint Failures and Type Safety Suppressions:**
- Issue: `npm run lint` currently fails with exit code `1` (3 errors, 5 warnings):
  - `context/ThemeContext.tsx` triggers `react-hooks/set-state-in-effect` error for calling `setMounted(true)` synchronously inside `useEffect`, plus an unused-var warning for `mounted`.
  - `app/dashboard/page.tsx` has two `@typescript-eslint/no-explicit-any` errors on line 385 (`(window as any).SpeechRecognition || (window as any).webkitSpeechRecognition`), an unused `eslint-disable-next-line` directive warning on line 383, and an unused `setAudioLevel` warning on line 179 (causing `audioLevel` passed to `VoiceCommandModal` to stay `0`).
  - `app/layout.tsx` triggers two `@next/next/google-font-preconnect` warnings (lines 18–19).
  - `lib/ai.ts` suppresses `@typescript-eslint/no-explicit-any` twice (lines 250, 264) via `contents as any`.
- Files: `context/ThemeContext.tsx`, `app/dashboard/page.tsx`, `app/layout.tsx`, `lib/ai.ts`
- Impact: CI/lint gates fail, Web Speech API typings are bypassed, and `VoiceCommandModal` receives a permanently zero `audioLevel`.
- Fix approach: Add proper `SpeechRecognition` DOM type declarations, remove `mounted` state from `ThemeContext.tsx` (or read theme safely), migrate `Anton`/`Archivo` fonts to `next/font/google` or add `rel="preconnect"`, and type Gemini `contents` using `@google/genai`'s `ContentListUnion` type.

**Dead Code, Unused Theme Plumbing, and Duplicate Static Files:**
- Issue:
  - `context/ThemeContext.tsx` (`useTheme`) is mounted in `app/layout.tsx` (`<ThemeProvider>`), but `useTheme` is never imported anywhere. `app/layout.tsx` puts `bg-white text-[#111111]` on `<body>`, while `app/globals.css` defines identical `#0a0a0a`/`#ffffff` variables for `:root` and `.dark`.
  - `components/ui/VoiceStatusWidget.tsx` is exported by `components/index.ts` but unused everywhere, and retains legacy light-mode blue styles (`bg-blue-600`, `text-slate-800`) inconsistent with the obsidian/orange design system.
  - `kv-landing.html` (root), `public/kv-landing.html`, and `public/styles.css` (2,811 lines) appear to be static HTML/CSS prototype artifacts not referenced by any Next.js route.
  - `data/landdots.json` (32.7 KB, imported by `components/landing/OrangeGlobe.tsx`) is duplicated in `public/landdots.json`.
  - `app/tailwind.css` (3,028 lines) is generated by `npm run css` (`package.json`) and imported by `app/layout.tsx`, yet is tracked in git rather than `.gitignore`d or compiled automatically via PostCSS (`@tailwindcss/postcss` is installed but unused in `app/layout.tsx`).
- Files: `context/ThemeContext.tsx`, `app/layout.tsx`, `app/globals.css`, `app/tailwind.css`, `components/ui/VoiceStatusWidget.tsx`, `components/index.ts`, `kv-landing.html`, `public/kv-landing.html`, `public/styles.css`, `data/landdots.json`, `public/landdots.json`, `package.json`, `.gitignore`
- Impact: Bloated repo size, confusing styling entry points, and potential git diff noise on every build.
- Fix approach: Remove unused prototype files (`kv-landing.html`, `public/kv-landing.html`, `public/styles.css`, `public/landdots.json`, `VoiceStatusWidget.tsx`), remove unused `ThemeContext` or wire it properly, and standardize on Next.js PostCSS compilation for `app/globals.css`.

## Known Bugs

**Broken Cross-Page Tab Routing from `/products`:**
- Symptoms: Clicking any sidebar link (`Alerts`, `Leftover Stock`, `Settings`, `About`) while on `/products` navigates to `/dashboard?tab=<key>`, but the dashboard always renders the `home` tab.
- Files: `app/products/page.tsx`, `app/dashboard/page.tsx`
- Trigger: Navigate to `/products` and select any sidebar item other than `Products`.
- Workaround: Navigate via `/dashboard` directly and switch tabs client-side.

**`ProductsView` Masks Empty Inventory with Mock Data:**
- Symptoms: Passing an empty `products={[]}` array to `ProductsView` causes it to render the 8 hardcoded `defaultExampleProducts` instead of an empty catalog state.
- Files: `components/views/ProductsView.tsx`
- Trigger: Render `ProductsView` when the database or state has `0` products (`Array.isArray(products) && products.length > 0 ? products : defaultExampleProducts`).
- Workaround: Ensure at least 1 product exists in state/DB.

**Uncleaned `setTimeout` Timers for Toasts and Save Indicators:**
- Symptoms: Firing multiple commands within 4 seconds causes the first toast's `setTimeout` (`4000ms`) to clear the newer toast prematurely; unmounting `TalkStockApp` or `SettingsView` leaves active timers firing `setState`.
- Files: `app/dashboard/page.tsx`, `components/views/SettingsView.tsx`
- Trigger: Execute two voice/manual commands back-to-back within 4 seconds, or switch away from `Settings` within 2.5 seconds of clicking `Save Preferences`.
- Workaround: None.

**Missing Input & Prisma Error Handling in Inventory API Routes:**
- Symptoms:
  - `POST /api/inventory` parses `currentStock` and `pricePerUnit` via `parseFloat` without rejecting `NaN` or negative values, and does not map Prisma `P2002` duplicate-name errors to `409 Conflict` (returns `500`).
  - `PATCH /api/inventory/[id]` allows `NaN` or negative `currentStock`/`pricePerUnit` and uses raw `newStock - existing.currentStock` without rounding.
  - `DELETE /api/inventory/[id]` does not handle Prisma `P2025` (non-existent ID), returning `500` instead of `404`.
  - `POST /api/inventory/confirm` catches all errors (including unexpected DB/connection errors) and unconditionally returns HTTP `400`.
- Files: `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/confirm/route.ts`
- Trigger: Create a product with an existing name, patch with a negative/non-numeric stock value, or delete a nonexistent ID.
- Workaround: None.

**Aggressive Substring Matching in Command Parsers:**
- Symptoms: Commands containing unrelated words with matching substrings or category names can resolve to unintended products. For example, in `app/dashboard/page.tsx`, `findMatchingProduct` matches `lower.includes(kw)` and 4+ character sub-words; in `lib/ai.ts`, `parseTextFallback` splits `product.category` into keywords (`grains`, `care`, `personal`) and matches any segment containing them, and LLM name fallback uses `.includes()` which can mis-map short product names.
- Files: `app/dashboard/page.tsx`, `lib/ai.ts`
- Trigger: Speak/type phrases like `"take care of 5 units"` or `"grains restock 10"` in fallback mode.
- Workaround: Use exact product names and rely on Gemini when `GEMINI_API_KEY` is configured.

**Global `overflow: hidden` and `user-select: none` on `body`:**
- Symptoms: `app/globals.css` sets `overflow: hidden; user-select: none;` globally on `body`, blocking native document scrolling unless wrapped in an explicit `overflow-y-auto` container and preventing users from copying transcripts or SKU names across the app.
- Files: `app/globals.css`, `app/page.tsx`
- Trigger: Any new route without an inner scroll wrapper cannot scroll vertically; text selection is disabled globally.
- Workaround: `app/page.tsx` and `components/layout/AppLayout.tsx` wrap content in `h-screen overflow-y-auto` containers.

## Security Considerations

**Unauthenticated Destructive Database Endpoints:**
- Risk: `POST /api/inventory/reset` deletes all `TransactionLog` and `Product` rows (`deleteMany({})`) with no authentication, CSRF protection, confirmation token, or `NODE_ENV` guard. All other mutating endpoints (`POST /api/inventory`, `PATCH/DELETE /api/inventory/[id]`, `POST /api/inventory/confirm`) are similarly unauthenticated.
- Files: `app/api/inventory/reset/route.ts`, `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/confirm/route.ts`
- Current mitigation: None.
- Recommendations: Gate `/api/inventory/reset` behind a development/demo flag or admin secret, add session/auth middleware before any production deployment, and add request origin/CSRF checks.

**Unbounded Audio Upload & Unauthenticated Gemini API Exposure:**
- Risk: `POST /api/process-voice` accepts arbitrary `multipart/form-data` audio files or JSON `audioBase64` strings with no max file size limit, no MIME type allowlist, and no rate limiting, allowing an unauthenticated caller to exhaust `GEMINI_API_KEY` quota or trigger high server memory allocation.
- Files: `app/api/process-voice/route.ts`, `lib/ai.ts`
- Current mitigation: Only checks `audioBuffer.length < 400` (minimum size, no maximum).
- Recommendations: Enforce a maximum payload size (e.g., 5–10 MB), validate `mimeType` against an audio allowlist (`audio/webm`, `audio/mp4`, `audio/wav`, `audio/ogg`), and add per-IP rate limiting.

**Prompt Injection via Unsanitized User Text and Product Names:**
- Risk: `lib/ai.ts` embeds raw `text` (`Shopkeeper said: "${text}"`) and database product `name`/`category` strings directly into Gemini prompts without escaping or length limits.
- Files: `lib/ai.ts`
- Current mitigation: `/api/process-voice` is read-only and post-processes LLM output by verifying `productId`/`productName` against the DB catalog and clamping `confidence` to `[0, 1]`.
- Recommendations: Use Gemini structured output (`responseSchema`), cap input `text` length, and reject negative or extreme `quantity` values from parsed LLM output.

**Raw Error Message Exposure:**
- Risk: API routes return `error.message` directly in JSON error responses, which can expose internal SQLite/Prisma paths or query errors to clients.
- Files: `app/api/process-voice/route.ts`, `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/reset/route.ts`, `app/api/inventory/confirm/route.ts`
- Current mitigation: Generic fallback string when `error` is not an `Error` instance.
- Recommendations: Return sanitized error messages for unexpected 500s and log full error details server-side only.

**Environment File `.gitignore` Coverage:**
- Risk: `.env` and `.env.local` exist in the repository root (note: contents not read). `.gitignore` ignores `.env`, `.env.local`, and `.env*.local`, but would not ignore `.env.production` or `.env.development` if created without `.local`.
- Files: `.gitignore`, `.env.example`
- Current mitigation: `.env` and `.env.local` are ignored by `.gitignore`.
- Recommendations: Add `.env.*` and `!.env.example` to `.gitignore` to ensure all non-example env files remain untracked.

## Performance Bottlenecks

**Full-Catalog Serialization in Gemini System Prompt:**
- Problem: Every call to `POST /api/process-voice` fetches all products and formats every SKU into `systemInstruction` text.
- Files: `app/api/process-voice/route.ts`, `lib/ai.ts`
- Cause: `db.product.findMany()` has no limit or pre-filtering, and `catalog.map(...)` serializes every product per request.
- Improvement path: Cache catalog context in memory/Runtime Cache (invalidated on inventory mutations) or use retrieval/pre-filtering for catalogs exceeding ~100 SKUs.

**Sequential N+1 Queries Inside `$transaction`:**
- Problem: `POST /api/inventory/confirm`, `POST /api/inventory/reset`, and `prisma/seed.ts` perform sequential `await` queries inside `for` loops inside a database transaction, followed by a full-table `findMany` with nested `transactions`.
- Files: `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`, `prisma/seed.ts`
- Cause: Looping `findUnique` + `update` + `create` per item instead of batching reads (`findMany({ where: { id: { in: ids } } })`) or bulk inserts.
- Improvement path: Batch product lookups with `in`, execute updates/log inserts via `Promise.all` or `createMany` (where supported), and return only affected products or paginated inventory.

**Heavy Continuous Canvas Animations & Client Bundle JSON:**
- Problem: `OrangeGlobe` statically imports `data/landdots.json` (32.7 KB) into the `/` client bundle and runs a continuous `requestAnimationFrame` loop drawing hundreds/thousands of `ctx.arc` paths per frame; `Aurora` runs an additional full-viewport radial-gradient `requestAnimationFrame` loop on every dashboard view.
- Files: `components/landing/OrangeGlobe.tsx`, `data/landdots.json`, `components/reactbits/Aurora.tsx`, `components/layout/AppLayout.tsx`
- Cause: Unthrottled 60fps canvas redraws with radial gradients/arcs regardless of tab visibility (`document.hidden`).
- Improvement path: Pause `requestAnimationFrame` when the canvas is off-screen (`IntersectionObserver`) or when `document.hidden` is true, and lazy-load `landdots.json`.

## Fragile Areas

**SQLite Persistence & Non-Atomic Stock Read-Modify-Write:**
- Files: `prisma/schema.prisma`, `lib/db.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/[id]/route.ts`
- Why fragile: `prisma/schema.prisma` targets local SQLite (`prisma/dev.db`), which blocks concurrent writers and does not persist across serverless deployments (`.vercel/` is present). Additionally, `confirm/route.ts` and `[id]/route.ts` read `product.currentStock` in JS and write back the computed value rather than using Prisma `{ increment }` / `{ decrement }`, creating lost-update race conditions if migrated to PostgreSQL.
- Safe modification: Migrate `prisma/schema.prisma` to PostgreSQL (e.g., Neon/Supabase) for hosted deployments and use atomic `{ increment: delta }` / `{ decrement: qty }` with a post-check or conditional `updateMany` (`currentStock: { gte: qty }`) inside `$transaction`.
- Test coverage: None.

**Floating-Point Stock Calculations:**
- Files: `app/dashboard/page.tsx`, `app/api/inventory/[id]/route.ts`, `lib/ai.ts`, `app/api/inventory/confirm/route.ts`
- Why fragile: `currentStock` is stored as `Float`. While `lib/ai.ts` and `confirm/route.ts` round with `.toFixed(3)`, `app/dashboard/page.tsx` and `[id]/route.ts` perform unrounded arithmetic, risking IEEE-754 drift (e.g., `15.5 + 0.1 = 15.600000000000001`).
- Safe modification: Normalize all stock arithmetic through a shared rounding helper (or store quantities as integer milli-units) and validate non-negative bounds everywhere.
- Test coverage: None.

**Hardcoded Gemini Model Names & No Schema Validation on LLM Output:**
- Files: `lib/ai.ts`
- Why fragile: `processVoiceOrText` hardcodes `'gemini-2.5-flash'` and `'gemini-1.5-flash'` and parses `response.text` via manual string stripping (`cleanJsonOutput`) + `JSON.parse` without runtime schema validation. If Gemini returns unexpected field types (e.g., negative or `NaN` quantity), `finalProposedChanges` can emit invalid values (`parseFloat("abc") -> NaN`).
- Safe modification: Make model IDs configurable via env vars, pass `responseSchema` to Gemini, and validate parsed output with `zod` (rejecting non-finite/non-positive quantities).
- Test coverage: None.

**Browser-Only Web Speech API Dependency:**
- Files: `app/dashboard/page.tsx`, `components/voice/VoiceCommandModal.tsx`
- Why fragile: Live voice relies solely on `window.SpeechRecognition || window.webkitSpeechRecognition` (`en-US`), which is unsupported in Firefox and restricted in several browsers/environments, contradicting `README.md` (`MediaRecorder` + Gemini audio upload).
- Safe modification: Implement `MediaRecorder` audio capture posting `FormData` to `/api/process-voice` with Web Speech API as an optional fast-transcript enhancement.
- Test coverage: None.

## Scaling Limits

**Single-Tenant Global Product Catalog:**
- Current capacity: 1 store / 1 global `Product` table (`name` has `@unique` constraint in `prisma/schema.prisma`).
- Limit: Cannot support multiple shopkeepers, stores, or users without overwriting or colliding on product names.
- Scaling path: Add `Store`/`User` models, scope `Product` and `TransactionLog` by `storeId`, and replace `@unique` on `name` with `@@unique([storeId, name])`.

**Unpaginated Inventory & Transaction Queries:**
- Current capacity: Designed for ~10–100 products (`GET /api/inventory` and `POST /api/inventory/confirm` return the full `Product` table with nested `transactions`).
- Limit: Response payloads and serialization latency degrade once a store reaches several thousand SKUs.
- Scaling path: Add `take`/`skip` (or cursor) pagination to `GET /api/inventory`, and return only updated records from `POST /api/inventory/confirm`.

**Local SQLite File Database:**
- Current capacity: Single-node local process (`prisma/dev.db`).
- Limit: Concurrent write locks (`SQLITE_BUSY`) under parallel requests and zero persistence across serverless cold starts.
- Scaling path: Switch `datasource db` in `prisma/schema.prisma` to `postgresql` with connection pooling.

## Dependencies at Risk

**Bleeding-Edge Framework & SDK Versions:**
- Risk: `package.json` pins/uses very recent major versions (`next: 16.4.6`, `react: 19.3.0`, `react-dom: 19.3.0`, `@google/genai: ^3.3.0`, `tailwindcss: 4.3.3`, `lucide-react: ^1.73.0`). `@google/genai` types already mismatch `contents` in `lib/ai.ts` (requiring `contents as any`), and `eslint-config-next` (`16.4.6`) enforces strict React 19 compiler hook rules (`react-hooks/set-state-in-effect`) that currently fail `npm run lint`.
- Impact: Minor updates or strict ESLint rules can break builds or require type adjustments.
- Migration plan: Align `lib/ai.ts` types with `@google/genai` v3 `ContentListUnion`, fix React 19 ESLint errors, and pin/verify compatibility before upgrading dependencies.

**No Runtime Validation Library:**
- Risk: Project lacks `zod` (or equivalent) for validating API request payloads and Gemini JSON outputs; validation relies on scattered manual `typeof` / `isNaN` checks.
- Impact: Edge cases like `NaN`, negative prices, or malformed LLM JSON slip through into Prisma queries.
- Migration plan: Add `zod` schemas for all API route bodies (`/api/inventory`, `/api/inventory/[id]`, `/api/inventory/confirm`, `/api/process-voice`) and `RawLLMOutput` in `lib/ai.ts`.

## Missing Critical Features

**AI Review & Confirmation UI Flow:**
- Problem: The `AI Review Card` and `Stock Guards` described in `README.md` do not exist in the UI (`app/dashboard/page.tsx` mutates local state immediately without previewing proposed changes or calling `/api/inventory/confirm`).
- Blocks: Safe voice transactions with user confirmation and server-side stock guard enforcement.

**Transaction Audit Log UI:**
- Problem: `TransactionLog` records in SQLite are created by API routes, but no page or component queries or renders persisted transaction history (`Live Activity` in `app/dashboard/page.tsx` only shows ephemeral in-memory actions).
- Blocks: Auditability, morning reconciliation, and end-of-day sales/restock reporting.

**Product Edit & Delete UI:**
- Problem: `PATCH` and `DELETE` endpoints exist in `app/api/inventory/[id]/route.ts`, but `components/views/ProductsView.tsx` only exposes `+1`/`-1` stock buttons and an `Add Product` modal.
- Blocks: Editing product names, prices, units, categories, or removing obsolete SKUs from the UI.

**Authentication & Multi-Store Features:**
- Problem: Landing page marketing copy (`app/page.tsx`) advertises `"Multi-store shared ledgers"`, `"SSO and SAML"`, and `"Custom roles and permissions"`, none of which exist in the schema, API, or UI.
- Blocks: Multi-user or production retail deployment.

## Test Coverage Gaps

**Zero Automated Test Suite:**
- What's not tested: The entire codebase has 0 test files (`*.test.*`, `*.spec.*`) and no test runner configured in `package.json`.
- Files: `package.json`, `app/api/**`, `lib/**`, `app/**`, `components/**`
- Risk: Regressions in atomic stock transactions, Gemini JSON parsing, regex fallbacks, and UI state logic go completely undetected.
- Priority: High

**Critical Backend Transaction & AI Parsing Paths:**
- What's not tested:
  - `POST /api/inventory/confirm` atomic rollback on partial failure, insufficient-stock rejection, `allowNegativeStock` flag, and `TransactionLog` creation (`app/api/inventory/confirm/route.ts`).
  - `processVoiceOrText` and `parseTextFallback` catalog grounding, Hinglish fraction extraction, and malformed LLM JSON handling (`lib/ai.ts`).
  - `POST /api/process-voice` multipart/JSON parsing and empty-audio rejection (`app/api/process-voice/route.ts`).
  - `GET/POST /api/inventory`, `GET/PATCH/DELETE /api/inventory/[id]`, and `POST /api/inventory/reset`.
- Files: `app/api/inventory/confirm/route.ts`, `lib/ai.ts`, `app/api/process-voice/route.ts`, `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/reset/route.ts`
- Risk: Inventory corruption, silent stock calculation errors, or broken AI extraction under edge-case inputs.
- Priority: High

**Dashboard Voice & Navigation Flows:**
- What's not tested: `executeCommand` parsing, `?tab=` navigation from `/products`, `ProductsView` empty-state behavior, and `VoiceCommandModal` interactions.
- Files: `app/dashboard/page.tsx`, `app/products/page.tsx`, `components/views/ProductsView.tsx`, `components/voice/VoiceCommandModal.tsx`
- Risk: Broken navigation, lost state, and UI parsing bugs.
- Priority: Medium

---

*Concerns audit: 2026-12-15*
