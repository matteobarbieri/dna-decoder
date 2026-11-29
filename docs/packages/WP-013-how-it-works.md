# WP-013 — "How it works" panel

Status: todo
Depends on: WP-010
Phase: 5

## Goal

Both pages have a small, collapsible "How it works" panel that shows the A/C/G/T rule
table and one worked example, so a curious friend can see how a message becomes DNA. It
is collapsed by default and never gets in the way of encoding or decoding.

## Read first

- docs/architecture.md — sections Pages and shared markup, Conventions
- docs/product.md — section "The encoding rule"
- index.html
- decode/index.html
- src/site.test.ts
- src/styles/theme.css

## Deliverables

- `index.html`, `decode/index.html` — an identical
  `<details id="how-it-works"><summary>How it works</summary>…</details>` placed below the
  boxes. Content:
  - two or three plain sentences: every character becomes a number from 0 to 255; that
    number is written as four pairs of bits; each pair becomes one letter. Keep jargon
    minimal; one small-print mention of Windows-1252 is fine.
  - a table `A = 00`, `C = 01`, `G = 10`, `T = 11`.
  - the example `Ciao → CAATCGGCCGACCGTT`.
- `src/styles/theme.css` — pixel styling for the panel and its table, in keeping with the
  rest.
- `src/site.test.ts` — assert that both pages contain `#how-it-works` with all four
  mappings, and that the example DNA equals `encode('Ciao')` from the codec.

## Acceptance

- [ ] `npm test` passes, including the new site.test.ts assertions.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] (manual) The panel is collapsed on page load and expands on click or tap. At 375px it
      is readable with no horizontal scroll
      (`document.documentElement.scrollWidth <= window.innerWidth`).

## Out of scope

- A full 220-character table, an interactive bit calculator, and a separate page.

## Completion notes

