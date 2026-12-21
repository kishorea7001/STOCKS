---
last_mapped_commit: 8731f6135d6806de0715cfc64d0fa19579222d9b
last_mapped_at: 2026-12-15
---
# Coding Conventions

**Analysis Date:** 2026-12-15

## Naming Patterns

**Files:**
- React components use PascalCase matching the primary exported component: `components/ui/StatCard.tsx`, `components/views/ProductsView.tsx`, `components/voice/VoiceCommandModal.tsx`, `components/landing/OrangeGlobe.tsx`.
- Next.js App Router pages, layouts, and API route handlers use lowercase framework conventions: `app/page.tsx`, `app/layout.tsx`, `app/dashboard/page.tsx`, `app/products/page.tsx`, `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/process-voice/route.ts`.
- Context providers use PascalCase with a `Context` suffix: `context/ThemeContext.tsx`.
- Library utilities and database scripts use lowercase short names: `lib/db.ts`, `lib/ai.ts`, `prisma/seed.ts`.

**Functions:**
- Use `camelCase` for utility functions, event handlers, and API helper logic: `cleanJsonOutput`, `parseTextFallback`, `processVoiceOrText` (`lib/ai.ts`); `extractQuantity`, `speakFeedback`, `findMatchingProduct` (`app/dashboard/page.tsx`).
- Prefix UI callback handlers with `handle` inside components and `on` in component prop interfaces: `handleResetDemo` passed as `onResetDemo`, `handleAdjustStock` passed as `onAdjustStock`, `handleToggleVoice` (`app/dashboard/page.tsx`, `components/views/ProductsView.tsx`).
- Use `PascalCase` for React function components (`export function StatCard`, `export function ThemeProvider`) and uppercase HTTP method names for Next.js Route Handlers (`export async function GET`, `POST`, `PATCH`, `DELETE` in `app/api/inventory/route.ts` and `app/api/inventory/[id]/route.ts`).

**Variables:**
- Use `camelCase` for local variables, state hooks, and refs: `activeTab`, `isListening`, `recognitionRef`, `hasExecutedRef` (`app/dashboard/page.tsx`).
- Use `UPPER_SNAKE_CASE` for module-level static datasets and configuration constants: `INITIAL_PRODUCTS`, `INITIAL_ACTIVITY_FEED` (`app/dashboard/page.tsx`), `SPLIT_TABS`, `WHY_ITEMS`, `BENCHMARK_DATA` (`app/page.tsx`), `FLOATING_BADGES` (`components/landing/OrangeGlobe.tsx`).
- Exception: `defaultProducts` (`app/api/inventory/reset/route.ts`), `initialProducts` (`prisma/seed.ts`), and `defaultExampleProducts` (`components/views/ProductsView.tsx`) use `camelCase`. Standardize on `UPPER_SNAKE_CASE` for new module-level constant arrays.

**Types:**
- Use `PascalCase` for TypeScript interfaces and type aliases: `CatalogProduct`, `ProposedChange`, `ProcessVoiceResult` (`lib/ai.ts`), `ProductItem`, `ConfirmPayload`, `RouteContext`.
- Suffix component prop interfaces with `Props`: `ButtonProps` (`components/ui/Button.tsx`), `CardProps` (`components/ui/Card.tsx`), `AppLayoutProps` (`components/layout/AppLayout.tsx`), `ProductsViewProps` (`components/views/ProductsView.tsx`).
- Use union string literals for constrained domains rather than TypeScript `enum`: `'SALE' | 'RESTOCK'` (`lib/ai.ts`), `'home' | 'products' | 'leftover' | 'alerts' | 'settings' | 'about'` (`components/layout/Sidebar.tsx`), `'light' | 'dark'` (`context/ThemeContext.tsx`). Use Prisma's generated `ActionType` enum only in server-side persistence code (`app/api/inventory/route.ts`, `prisma/seed.ts`).

## Code Style

**Formatting:**
- No Prettier config or `.editorconfig` is present; formatting is maintained manually in TypeScript/TSX files.
- Use 2-space indentation, single quotes (`'...'`) for TS/TSX strings and imports (except `eslint.config.mjs` which uses double quotes), trailing commas in multiline objects/arrays/parameters, and semicolons.
- Style components using Tailwind CSS v4 utility classes (`@import "tailwindcss";` in `app/globals.css`), favoring sharp rectangular dark-mode surfaces (`bg-[#0a0a0a]`, `bg-[#111111]`, `border-white/10`) with `#ff6b1a` orange accents and `font-mono` for numeric metrics.
- Build compiled CSS with `npm run css` (`npx tailwindcss -i app/globals.css -o app/tailwind.css`), which runs automatically before `dev` and `build` in `package.json`.

**Linting:**
- ESLint 9 flat config in `eslint.config.mjs` extends `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
- TypeScript `strict: true` is enforced via `tsconfig.json`.
- Avoid `any` types (`@typescript-eslint/no-explicit-any` errors in `app/dashboard/page.tsx`) and avoid synchronous `setState` inside `useEffect` (`react-hooks/set-state-in-effect` error in `context/ThemeContext.tsx`).
- When wrapping non-standard browser APIs or untyped SDK inputs, define explicit interface extensions rather than `eslint-disable` comments.

## Import Organization

**Order:**
1. Framework directive if client component: `'use client';` at line 1 (`app/dashboard/page.tsx`, `context/ThemeContext.tsx`, `components/layout/AppLayout.tsx`).
2. React and Next.js core imports (`react`, `next/link`, `next/navigation`, `next/server`).
3. Third-party libraries (`lucide-react`, `@prisma/client`, `@google/genai`).
4. Internal modules using `@/*` path alias (`@/lib/db`, `@/lib/ai`, `@/components/...`) in `app/*` routes and pages, or relative imports (`../ui/Card`, `./Sidebar`) inside `components/*`.

**Path Aliases:**
- `@/*` maps to the repository root `./*` in `tsconfig.json`.
- Use `@/` in `app/` pages and API routes (e.g., `import { db } from '@/lib/db';` in `app/api/inventory/route.ts`).
- Respect the architectural boundary documented in `components/README.md`: never import `@/lib/db` inside client components.

## Error Handling

**Patterns:**
- Wrap all API route handlers in `try { ... } catch (error: unknown)` and narrow unknown errors before reading `.message`:
```typescript
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : 'Failed to fetch products';
  return NextResponse.json({ success: false, error: message }, { status: 500 });
}
```
  (Used across `app/api/inventory/route.ts`, `app/api/inventory/[id]/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`.)
- Note response shape discrepancy: `app/api/inventory/**` routes return `{ success: boolean, data?: ..., error?: string }` (`{ success: true, data: ... }` / `{ success: false, error: message }`), whereas `app/api/process-voice/route.ts` returns raw `ProcessVoiceResult` on 200 and `{ error: message }` on 400/415/500. Standardize new endpoints on `{ success, data, error }`.
- Validate required payload fields early with HTTP `400` or `415` responses before database calls (`app/api/process-voice/route.ts`, `app/api/inventory/confirm/route.ts`).
- Wrap multi-step database writes in `db.$transaction(async (tx) => { ... })` so validation failures roll back atomically (`app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`).
- Guard browser-only APIs (`localStorage`, `window.speechSynthesis`, `window.matchMedia`, `SpeechRecognition`) with `typeof window !== 'undefined'` and `try/catch` blocks (`context/ThemeContext.tsx`, `app/dashboard/page.tsx`, `components/landing/OrangeGlobe.tsx`).

## Logging

**Framework:** Standard `console` (`console.log`, `console.warn`, `console.error`) + Prisma query logging in development.

**Patterns:**
- Configure Prisma logging by environment in `lib/db.ts`: `['query', 'error', 'warn']` in `development` and `['error']` otherwise.
- Log recoverable AI fallbacks and speech API errors with `console.warn` (`lib/ai.ts`, `app/dashboard/page.tsx`).
- Log unexpected server exceptions with `console.error` before returning `500`/`400` responses (`app/api/process-voice/route.ts`, `app/api/inventory/confirm/route.ts`, `app/api/inventory/reset/route.ts`).
- Use `console.log` in CLI scripts only (`prisma/seed.ts`).

## Comments

**When to Comment:**
- Document API route endpoints with a JSDoc block specifying HTTP method, path, purpose, and architectural invariants (e.g., read-only preview rule in `app/api/process-voice/route.ts`, atomic `$transaction` rule in `app/api/inventory/confirm/route.ts`).
- Add concise JSDoc comments on exported service helpers (`cleanJsonOutput`, `parseTextFallback`, `processVoiceOrText` in `lib/ai.ts`).
- Use inline section comments in JSX (`{/* Top Header */}`, `{/* Overview Metric Cards Row */}`) to demarcate large layout blocks (`components/views/ProductsView.tsx`, `components/voice/VoiceCommandModal.tsx`, `app/dashboard/page.tsx`).

**JSDoc/TSDoc:**
- Use `/** ... */` blocks for route handlers and shared utilities; omit JSDoc on UI component prop fields and simple React components.

## Function Design

**Size:**
- API route handlers are self-contained (`80–156` lines) with inline validation and Prisma queries.
- Pure parsing helpers (`cleanJsonOutput`, `extractQuantity`, `findMatchingProduct`, `generateSmoothPath`) are extracted as small module-level functions above the main component or exported function.
- `app/dashboard/page.tsx` (`682` lines) and `app/page.tsx` (`1041` lines) hold substantial inline logic and static data; keep new features modular by placing sub-views in `components/views/` and domain parsers in `lib/`.

**Parameters:**
- Use single destructured options objects for multi-argument functions and all React components with default values in the destructuring signature:
```typescript
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonProps)
```
  (`components/ui/Button.tsx`, `lib/ai.ts`).
- In Next.js 16 dynamic route handlers, type `context.params` as `Promise<{ id: string }>` and `await context.params` before use (`app/api/inventory/[id]/route.ts`).

**Return Values:**
- API routes always return `NextResponse.json(..., { status })`.
- Helper parsers return typed result objects (`ProcessVoiceResult` in `lib/ai.ts`) or `T | undefined` / `number | null` when no match is found (`findMatchingProduct`, `extractQuantity` in `app/dashboard/page.tsx`).

## Module Design

**Exports:**
- UI and layout components consistently provide **both** a named export (`export function Card`) and a default export (`export default Card`) (`components/ui/Button.tsx`, `components/ui/Badge.tsx`, `components/ui/Card.tsx`, `components/reactbits/AnimatedList.tsx`, `lib/db.ts`).
- Next.js App Router pages export `export default function PageName()`, and API routes export named HTTP verb handlers (`GET`, `POST`, `PATCH`, `DELETE`).
- View components (`components/views/*`) and `lib/ai.ts` use named exports only.

**Barrel Files:**
- `components/index.ts` re-exports core UI (`ui/*`), layout (`layout/*`), and dashboard (`dashboard/*`) modules via `export * from '...'`.
- Views (`components/views/*`), voice modals (`components/voice/*`), landing components (`components/landing/*`), and reactbits animations (`components/reactbits/*`) are not included in `components/index.ts`; import them directly by file path.

---

*Convention analysis: 2026-12-15*
