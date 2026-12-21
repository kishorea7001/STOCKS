<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
# UI & Design System Rules
- Aesthetic: "Warm Paper & Editorial Craft" — matte physical index cards.
- STRICT NEGATIVE CONSTRAINTS: Zero neon colors, zero dark-mode glows, zero gradients, zero glassmorphism, zero heavy blurry drop shadows.
- Palette:
  - Canvas: #F3F0EA (warm stone)
  - Card Surface: #FAF8F5 (alabaster paper)
  - Edit Back-Face: #EFECE6 (warm parchment)
  - Primary Ink: #1C1917 (charcoal)
  - Secondary Ink: #78716C (muted warm gray)
  - Borders: 1px solid #E2DDD5
  - Single Functional Accent: #C84B31 (terracotta — ONLY for low-stock warnings and Save buttons)
- Typography:
  - Headings: 'Instrument Serif' or Georgia (serif)
  - Body: 'Plus Jakarta Sans' or 'Inter'
  - Numbers / SKUs: 'JetBrains Mono' (monospace, tabular-nums)