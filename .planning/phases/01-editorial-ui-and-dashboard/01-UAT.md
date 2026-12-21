---
status: testing
phase: 01-editorial-ui-and-dashboard
source: 01-01-SUMMARY.md
started: 2026-12-15T16:55:00Z
updated: 2026-12-15T16:55:00Z
---

## Current Test
number: 1
name: Landing Page Globe & Split Voice Parser
expected: |
  Open http://localhost:3000. You should see the dark obsidian (#0a0a0a) and warm orange (#ff6b1a) editorial landing page with a rotating orange dotted 3D globe and floating @handle badges. Scrolling to the split "Voice that counts with you" section and clicking each of the 3 rows ("Edit in plain language", "Track 50+ SKU units", "Flag low inventory instantly") updates the right-side orange parser preview panel.
awaiting: user response

## Tests

### 1. Landing Page Globe & Split Voice Parser
expected: Open http://localhost:3000. Dark obsidian (#0a0a0a) and orange (#ff6b1a) layout renders with the rotating dotted 3D globe, and clicking the 3 rows in "Voice that counts with you" switches the right-side parser preview.
result: [pending]

### 2. Landing Page Benchmark, Testimonials, Pricing & FAQ
expected: Scrolling down on http://localhost:3000 shows the Benchmark bar chart (switching between Update speed / Parse accuracy / Alert latency), clickable 5-portrait testimonials, 3-column Pricing with the white Pro card, interactive FAQ accordion, and pixel-mosaic footer.
result: [pending]

### 3. Dashboard Theme, Aurora, KPIs & Dock
expected: Open http://localhost:3000/dashboard. The dashboard matches the dark obsidian & orange theme with Aurora background, SpotlightCard + CountUp KPI cards (10, 2, 401), ClickSpark Quick Actions, orange line chart, Live Activity AnimatedList, and bottom Dock.
result: [pending]

### 4. Voice & Typed Command Execution
expected: On http://localhost:3000/dashboard, clicking a sample command (e.g., "5kg rice left") or typing a command updates Total Stock / Alerts immediately, prepends an entry to Live Activity, and clicking "Reset Demo" restores 10 / 2 / 401.
result: [pending]

### 5. Products, Leftover Stock & Alerts Views
expected: Switching tabs via Sidebar or Dock to Products (or visiting http://localhost:3000/products), Leftover Stock, and Alerts renders matching dark/orange tables and cards with working + / - stock buttons, Add Product modal, and Restock actions.
result: [pending]

## Summary

total: 5
passed: 0
issues: 0
pending: 5
skipped: 0
blocked: 0

## Gaps
