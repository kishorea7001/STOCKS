---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
<!-- refreshed: 2026-12-15 -->
# Architecture

**Analysis Date:** 2026-12-15

## System Overview

```text
┌──────────────────────────────────────────────────────────────────────┐
│                     Next.js App Router (Client UI)                   │
├──────────────────┬───────────────────────────┬───────────────────────┤
│   Landing Page   │    Workspace SPA Shell    │  Standalone Catalog   │
│   `app/page.tsx` │ `app/dashboard/page.tsx`  │ `app/products/page.tsx`│
└────────┬─────────┴─────────────┬─────────────┴───────────┬───────────┘
         │                       │                         │
         │                       ▼                         │
         │        ┌──────────────────────────────┐         │
         └───────►│  Presentation & View Layer   │◄────────┘
                  │ `components/` + `context/`   │
                  └──────────────┬───────────────┘
                                 │
          (Client state only — currently decoupled from API routes)
                                 │
 ┌───────────────────────────────┼───────────────────────────────┐
 │            Next.js Route Handlers (`app/api/*`)               │
 ├───────────────────────────────┼───────────────────────────────┤
 │  Voice Preview API            │  Inventory CRUD & Ledger API  │
 │ `app/api/process-voice/       │ `app/api/inventory/route.ts`  │
 │  route.ts`                    │ `app/api/inventory/[id]/      │
 │                               │  route.ts`                    │
 │                               │ `app/api/inventory/confirm/   │
 │                               │  route.ts`                    │
 │                               │ `app/api/inventory/reset/     │
 │                               │  route.ts`                    │
 └──────────────┬────────────────┴──────────────┬────────────────┘
                │                               │
                ▼                               ▼
 ┌──────────────────────────────┐  ┌─────────────────────────────┐
 │   AI Voice/Text Parser       │  │   Prisma ORM Singleton      │
 │  `lib/ai.ts`                 │  │  `lib/db.ts`                │
 │  (@google/genai + fallback)  │  │  SQLite (`prisma/dev.db`)   │
 └──────────────────────────────┘  └─────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Root Layout & Theme Shell | Loads compiled Tailwind CSS, prevents theme flash via inline script, wraps app in `ThemeProvider` | `app/layout.tsx` |
| Theme State Provider | Manages `light`/`dark` class on `document.documentElement` and persists `talkstock-theme` in `localStorage` | `context/ThemeContext.tsx` |
| Editorial Landing Page | Renders marketing hero (`OrangeGlobe`), interactive parser preview tabs, benchmark chart, testimonials, pricing, FAQs | `app/page.tsx` |
| Dashboard Workspace SPA | Hosts tab-routed workspace (`home`, `products`, `leftover`, `alerts`, `settings`, `about`), browser Web Speech API loop, and in-memory inventory state | `app/dashboard/page.tsx` |
| Standalone Products Route | Renders `ProductsView` outside the dashboard tab state with local fallback inventory | `app/products/page.tsx` |
| Application Frame | Provides desktop `WindowBar`, responsive `Sidebar`, mobile drawer, `Aurora` canvas backdrop, and floating `Dock` | `components/layout/AppLayout.tsx` |
| Voice Command Processor (UI) | Captures browser `SpeechRecognition` transcripts and speaks confirmations via `window.speechSynthesis` | `app/dashboard/page.tsx` |
| Voice Preview API | Accepts audio (`FormData` or base64 JSON) or text, fetches live catalog from SQLite, returns non-mutating `ProposedChange[]` | `app/api/process-voice/route.ts` |
| Multimodal AI Engine | Invokes `gemini-2.5-flash` (with `gemini-1.5-flash` fallback) for English/Hindi/Hinglish parsing, or local regex `parseTextFallback` | `lib/ai.ts` |
| Atomic Commit API | Validates stock sufficiency (`allowNegativeStock` guard) and commits `Product` updates + `TransactionLog` rows in `db.$transaction` | `app/api/inventory/confirm/route.ts` |
| Inventory CRUD & Reset APIs | Supports listing, creating, updating, deleting products and resetting the database to 10 baseline SKUs | `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/reset/route.ts` |
| Database Client | Exports global-cached `PrismaClient` singleton for SQLite access | `lib/db.ts` |

## Pattern Overview

**Overall:** Split Next.js 16 App Router architecture with two decoupled halves: a client-side stateful SPA workspace (`app/dashboard/page.tsx`) and a server-side REST + Prisma/Gemini backend (`app/api/*`, `lib/*`).

**Key Characteristics:**
- **Client-Side Workspace Routing:** `app/dashboard/page.tsx` keeps all workspace sub-views (`home`, `products`, `leftover`, `alerts`, `settings`, `about`) in local `activeTab` state rather than separate Next.js route segments (only `/products` has a dedicated page at `app/products/page.tsx`).
- **Two-Phase Preview-Then-Commit Backend Contract:** `app/api/process-voice/route.ts` is strictly read-only and returns `ProposedChange[]`; mutations occur separately through `app/api/inventory/confirm/route.ts` inside an atomic `db.$transaction`.
- **Browser-Native Voice Execution on Frontend:** Despite the backend Gemini pipeline in `lib/ai.ts`, `app/dashboard/page.tsx` currently executes voice commands synchronously on the client using `window.SpeechRecognition` / `webkitSpeechRecognition`, local regex/keyword matching (`findMatchingProduct`, `extractQuantity`), and `window.speechSynthesis`.
- **Strict UI/Data Boundary:** Presentation modules under `components/` never import `@/lib/db` or call Prisma directly (`components/README.md`).

## Layers

**App Routes & Pages:**
- Purpose: Top-level Next.js App Router entry points and global HTML/CSS shell.
- Location: `app/` (`app/layout.tsx`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/products/page.tsx`)
- Contains: Client page components (`'use client'`), root server layout, Tailwind v4 CSS entry (`app/globals.css`) and compiled output (`app/tailwind.css`).
- Depends on: `components/*`, `context/ThemeContext.tsx`.
- Used by: Next.js router.

**Presentation & Feature Views:**
- Purpose: Reusable UI primitives, layout chrome, animated ReactBits wrappers, domain views, and landing graphics.
- Location: `components/` (`ui/`, `layout/`, `dashboard/`, `views/`, `voice/`, `landing/`, `reactbits/`)
- Contains: Stateless/local-UI React client components communicating solely through props and callbacks.
- Depends on: `lucide-react`, `data/landdots.json` (in `components/landing/OrangeGlobe.tsx`), internal sibling components.
- Used by: `app/page.tsx`, `app/dashboard/page.tsx`, `app/products/page.tsx`.

**Client Context:**
- Purpose: Cross-cutting theme state (`light` / `dark`) synced to `localStorage` and `document.documentElement.classList`.
- Location: `context/ThemeContext.tsx`
- Contains: `ThemeProvider` and `useTheme`.
- Depends on: Browser `localStorage` and `matchMedia`.
- Used by: `app/layout.tsx`.

**API Route Handlers:**
- Purpose: HTTP endpoints for inventory CRUD, atomic transaction confirmation, demo reset, and AI voice/text parsing.
- Location: `app/api/`
- Contains: Next.js Route Handlers (`GET`, `POST`, `PATCH`, `DELETE`) using `NextRequest` and `NextResponse`.
- Depends on: `lib/db.ts`, `lib/ai.ts`, `@prisma/client`.
- Used by: External HTTP clients or future frontend integration (no `fetch('/api/...')` calls exist in `app/` or `components/` today).

**Domain & Infrastructure Services:**
- Purpose: Database connection management and multimodal AI/heuristic command parsing.
- Location: `lib/` (`lib/db.ts`, `lib/ai.ts`)
- Contains: `PrismaClient` singleton (`db`) and `processVoiceOrText` / `parseTextFallback`.
- Depends on: `@prisma/client`, `@google/genai`, `process.env.GEMINI_API_KEY`, `process.env.DATABASE_URL`.
- Used by: `app/api/*`.

**Persistence Layer:**
- Purpose: Relational schema, migrations, seed script, and local SQLite storage.
- Location: `prisma/` (`prisma/schema.prisma`, `prisma/seed.ts`, `prisma/dev.db`, `prisma/migrations/`)
- Contains: `Product` and `TransactionLog` models and `ActionType` enum (`SALE`, `RESTOCK`, `ADJUSTMENT`).
- Depends on: SQLite file configured by `DATABASE_URL`.
- Used by: `lib/db.ts`.

## Data Flow

### Current Frontend Voice & Inventory Path (Active in UI)

1. User clicks the mic in `components/dashboard/VoiceInteractionCard.tsx`, `components/layout/Sidebar.tsx`, `components/reactbits/Dock.tsx`, or `components/voice/VoiceCommandModal.tsx` (`app/dashboard/page.tsx:478`).
2. `startListening` initializes `window.SpeechRecognition` / `webkitSpeechRecognition` (`app/dashboard/page.tsx:384-396`) and streams `liveTranscript` into React state.
3. On final speech result (or clicking a sample chip / submitting manual text), `executeCommand` (`app/dashboard/page.tsx:234`) classifies intent (`reset`, `restock all`, `set/update`, `add/restock`, `deduct/sell/left`, or numeric fallback) using `findMatchingProduct` (`app/dashboard/page.tsx:93`) and `extractQuantity` (`app/dashboard/page.tsx:46`).
4. `setProducts` mutates the in-memory `INITIAL_PRODUCTS` array, `pushActivity` prepends to `activityFeed` (capped at 5 entries), `showToast` triggers a 4-second notification, and `speakFeedback` invokes `window.speechSynthesis` (`app/dashboard/page.tsx:78`).

### Backend AI Preview & Atomic Commit Path (API Layer)

1. Client sends `multipart/form-data` (`audio` file or `text`) or `application/json` (`text` or `audioBase64`) to `POST /api/process-voice` (`app/api/process-voice/route.ts:15`).
2. Route queries `db.product.findMany` (`app/api/process-voice/route.ts:74`) to ground the AI prompt with live `Product` IDs, names, units, and stock quantities.
3. `processVoiceOrText` (`lib/ai.ts:153`) checks `GEMINI_API_KEY`. If unconfigured, it runs `parseTextFallback` for text or throws for audio; if configured, it calls `gemini-2.5-flash` (falling back to `gemini-1.5-flash`) with `responseMimeType: 'application/json'` and `temperature: 0.1`, then reconciles returned items against the catalog and returns `ProcessVoiceResult` without writing to SQLite.
4. Client confirms proposed changes by posting `{ transcript, changes, allowNegativeStock }` to `POST /api/inventory/confirm` (`app/api/inventory/confirm/route.ts:26`).
5. Route executes `db.$transaction` (`app/api/inventory/confirm/route.ts:39`): validates positive quantities, verifies `currentStock >= qty` for `SALE` unless `allowNegativeStock` is `true`, updates `Product.currentStock` rounded to 3 decimals, appends an immutable `TransactionLog` row, and returns the refreshed inventory list.

**State Management:**
- Workspace inventory, activity feed, and active tab state live ephemerally in React `useState` inside `app/dashboard/page.tsx` and `app/products/page.tsx` (lost on page reload).
- Theme preference (`talkstock-theme`) persists in browser `localStorage` via `context/ThemeContext.tsx`.
- Persistent inventory and audit ledger live in SQLite (`prisma/dev.db`) managed through `lib/db.ts` and `app/api/*`.

## Key Abstractions

**`ProductItem` & `CatalogProduct`:**
- Purpose: Frontend (`components/views/ProductsView.tsx:19`) and backend (`lib/ai.ts:3`) representations of a store SKU (`id`, `name`, `category`, `currentStock`, `unit`, `pricePerUnit`).
- Examples: `components/views/ProductsView.tsx`, `components/views/LeftoverStockView.tsx`, `components/views/AlertsView.tsx`, `lib/ai.ts`.
- Pattern: Shared structural interface across views and AI grounding; backend Prisma `Product` adds `createdAt`, `updatedAt`, and `transactions`.

**`NavItemKey` & Tabbed Shell:**
- Purpose: Union type (`'home' | 'products' | 'leftover' | 'alerts' | 'settings' | 'about'`) coordinating active state across `Sidebar`, `Dock`, `AppLayout`, and `app/dashboard/page.tsx`.
- Examples: `components/layout/Sidebar.tsx:17`, `components/layout/AppLayout.tsx:13`, `app/dashboard/page.tsx:171`.
- Pattern: Controlled component callbacks (`activeItem` + `onSelectItem`).

**`ProposedChange` & `ProcessVoiceResult`:**
- Purpose: Read-only contract between AI parsing (`lib/ai.ts:12-27`) and confirmation payload (`app/api/inventory/confirm/route.ts:5-15`).
- Examples: `lib/ai.ts`, `app/api/process-voice/route.ts`, `app/api/inventory/confirm/route.ts`.
- Pattern: Structured LLM output grounded against live catalog IDs before persistence.

**`ReactBits` Motion/Visual Primitives:**
- Purpose: Self-contained animated wrappers (`Aurora`, `Dock`, `SpotlightCard`, `AnimatedList`, `BlurText`, `ShinyText`, `CountUp`, `ClickSpark`, `Squares`, `StarBorder`, `TiltedCard`) using Canvas 2D and CSS keyframes defined in `app/globals.css`.
- Examples: `components/reactbits/Aurora.tsx`, `components/reactbits/SpotlightCard.tsx`, `components/reactbits/Dock.tsx`.
- Pattern: Zero-dependency custom implementations respecting `prefers-reduced-motion`.

## Entry Points

**Landing Page (`/`):**
- Location: `app/page.tsx`
- Triggers: Direct browser navigation to `/`
- Responsibilities: Renders `TalkStockEditorialLanding` with `OrangeGlobe` canvas animation, interactive parser tabs, benchmark selector, testimonials, and links to `/dashboard` and `/products`.

**Main Application Workspace (`/dashboard`):**
- Location: `app/dashboard/page.tsx`
- Triggers: Direct browser navigation or CTA links from `/`
- Responsibilities: Initializes `INITIAL_PRODUCTS` (10 items, 401 total units, 2 low-stock alerts), manages Web Speech API listening, executes local NLP updates, and switches views inside `AppLayout`.

**Standalone Products Page (`/products`):**
- Location: `app/products/page.tsx`
- Triggers: Direct navigation or Catalog links from `/`
- Responsibilities: Renders `ProductsView` inside `AppLayout` using `defaultExampleProducts` (8 items) and redirects sidebar navigation back to `/dashboard`.

**API Endpoints (`/api/*`):**
- Location: `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`, `app/api/process-voice/route.ts`
- Triggers: HTTP requests (`GET`, `POST`, `PATCH`, `DELETE`)
- Responsibilities: Execute database reads/writes via Prisma (`lib/db.ts`) and multimodal voice/text parsing via Gemini (`lib/ai.ts`).

**Database Seed CLI:**
- Location: `prisma/seed.ts`
- Triggers: `npm run db:seed` (configured in `package.json:18-20` via `tsx prisma/seed.ts`)
- Responsibilities: Clears `TransactionLog` and `Product` tables and inserts 10 baseline grocery products with initial `RESTOCK` logs.

## Architectural Constraints

- **Two-Step CSS Build Pipeline:** `package.json` runs `npx tailwindcss -i app/globals.css -o app/tailwind.css` (`npm run css`) before `next dev` and `next build`, and `app/layout.tsx` imports `./tailwind.css` rather than `./globals.css`. Editing `app/globals.css` without regenerating `app/tailwind.css` leaves styles stale.
- **Prisma Global Singleton:** `lib/db.ts` attaches `PrismaClient` to `globalThis.prisma` in non-production environments to prevent SQLite connection exhaustion across Next.js hot reloads.
- **SQLite Single-File Concurrency:** `prisma/schema.prisma` targets `sqlite` (`DATABASE_URL`), restricting multi-instance horizontal scaling without migrating datasource provider.
- **CSS `body` Overflow Lock:** `app/globals.css:19` sets `overflow: hidden; user-select: none;` globally on `body`, requiring scrollable views (`app/page.tsx:231`, `app/dashboard/page.tsx` via `AppLayout` `<main>`) to define explicit `h-screen overflow-y-auto` containers.
- **Unconnected Frontend/Backend State:** `app/dashboard/page.tsx` and `app/products/page.tsx` maintain hardcoded client arrays and do not fetch `/api/inventory/*` or `/api/process-voice`. Baseline stock values also diverge slightly between `app/dashboard/page.tsx` (`Toned Milk Packets: 20`, `Washing Detergent Powder: 25`) and `app/api/inventory/reset/route.ts` / `prisma/seed.ts` (`Toned Milk Packets: 25`, `Washing Detergent Powder: 20`), while `app/products/page.tsx` uses a separate 8-item `defaultExampleProducts` list (`components/views/ProductsView.tsx:29`).

## Anti-Patterns

### Duplicated Domain Logic and Seed Data Across Client and Server

**What happens:** Voice command parsing and default product catalogs are implemented independently in three places: `app/dashboard/page.tsx` (`INITIAL_PRODUCTS`, `findMatchingProduct`, `extractQuantity`), `components/views/ProductsView.tsx` (`defaultExampleProducts`), and `lib/ai.ts` + `app/api/inventory/reset/route.ts` + `prisma/seed.ts`.
**Why it's wrong:** Changes to product names, synonyms, low-stock thresholds (`<= 20` hardcoded across `app/dashboard/page.tsx`, `components/views/ProductsView.tsx`, and `components/views/AlertsView.tsx`), or voice rules drift out of sync between `/dashboard`, `/products`, and the SQLite database.
**Do this instead:** Fetch initial inventory from `GET /api/inventory`, route voice/text commands through `POST /api/process-voice` + `POST /api/inventory/confirm`, and share a single seed constant between `prisma/seed.ts` and `app/api/inventory/reset/route.ts`.

### Hardcoded Dark Obsidian Styling Bypassing `ThemeContext`

**What happens:** `app/layout.tsx` wraps the app in `ThemeProvider` (`context/ThemeContext.tsx`) and injects a `dark` class toggle script, yet `app/globals.css:5-13` defines identical `--background: #0a0a0a` and `--foreground: #ffffff` variables for both `:root` and `.dark`, and components hardcode dark hex classes (`bg-[#0a0a0a]`, `bg-[#111111]`, `text-white`).
**Why it's wrong:** Toggling theme via `useTheme()` has no visual effect on the Obsidian & Orange UI, creating dead state infrastructure.
**Do this instead:** Either bind component colors to CSS custom properties that differ between `:root` and `.dark` in `app/globals.css`, or remove unused theme-switching logic if dark mode is intentional.

## Error Handling

**Strategy:** Try/catch boundaries at every API route and browser Speech API boundary, returning structured JSON (`{ success: false, error: string }`) on the server and displaying inline alerts + toast banners on the client.

**Patterns:**
- **API Route Guards:** All handlers in `app/api/inventory/**` wrap Prisma calls in `try/catch` and return HTTP `400`/`404`/`500` JSON responses (`app/api/inventory/confirm/route.ts:144-154`).
- **Gemini Resilience:** `lib/ai.ts:247-287` falls back from `gemini-2.5-flash` to `gemini-1.5-flash` on API failure, strips markdown code fences via `cleanJsonOutput`, and falls back to `parseTextFallback` if JSON parsing fails on text inputs.
- **Browser Speech Degradation:** `app/dashboard/page.tsx:388-474` handles missing `SpeechRecognition` and `'not-allowed' | 'audio-capture' | 'network' | 'no-speech'` errors by surfacing `speechError` in `VoiceInteractionCard` and `VoiceCommandModal` with manual text input as fallback.

## Cross-Cutting Concerns

**Logging:** `console.warn` / `console.error` in `lib/ai.ts`, `app/api/*`, and `app/dashboard/page.tsx`; Prisma query/error/warn logging enabled in development via `lib/db.ts:10`.
**Validation:** Manual imperative checks in API route handlers (`Array.isArray`, `typeof`, `isNaN`, stock balance checks in `app/api/inventory/confirm/route.ts:31-82`); no schema validation library (e.g., Zod) is installed.
**Authentication:** None implemented; all routes (`/dashboard`, `/products`, `/api/*`) are publicly accessible in single-tenant shopkeeper mode.

---

*Architecture analysis: 2026-12-15*
