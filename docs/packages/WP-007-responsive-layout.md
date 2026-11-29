# WP-007 — Responsive layout

Status: todo
Depends on: WP-005
Phase: 3

## Goal

Both pages share one layout. On desktop, two large text boxes sit side by side with the
middle area between them, and the button sits directly under the input. On phones they
stack as input, button, middle area, output, with no horizontal scrolling. This package is
structure only; palette, fonts and pixel borders come in WP-008.

## Read first

- docs/architecture.md — sections Layout, Pages and shared markup, Conventions
- docs/product.md — section "Core experience", the layout paragraph (the second paragraph)
- index.html
- decode/index.html
- src/entry-encode.ts
- src/entry-decode.ts

## Deliverables

- `src/styles/index.css` — `@import`s `base.css` and then `layout.css`. WP-008 appends
  `theme.css`.
- `src/styles/base.css` — `box-sizing: border-box` everywhere, a body margin reset, and a
  centred page container with sensible side padding.
- `src/styles/layout.css`:
  - Custom properties: `--anim-size: 128px`, and a middle-column width derived from it.
  - Desktop (from about 720px wide): `.workspace` is a three-column grid of
    `.pane-input` | `#middle` | `.pane-output`. The middle column keeps its width
    whether or not it has content.
  - Narrow screens: a single column in source order (input pane with its button and
    error, then middle, then output pane). An idle middle area may collapse to zero height.
  - Text areas: `width: 100%`, large (e.g. min-height around 50vh on desktop and 30vh on
    phones), `font-size` at least 16px, `resize: vertical`, and `overflow-wrap: anywhere`
    so one continuous DNA string wraps instead of overflowing.
  - Nothing may cause horizontal overflow at 320–375px.
- `src/entry-encode.ts`, `src/entry-decode.ts` — `import './styles/index.css'`.
- `index.html`, `decode/index.html` — no change expected, because the `.workspace` and
  `.pane` wrappers already exist. If one is truly needed, change both identically, keep
  every shared ID and its source order, and update architecture.md's markup sketch.

## Acceptance

- [ ] `npm test`, `npm run typecheck` and `npm run build` pass. `site.test.ts` is still
      green.
- [ ] (manual, devtools, both pages) At 1280×800, the input is on the left and the output
      on the right, with a gap for the middle area between them. The button is directly
      under the input.
- [ ] (manual, devtools, both pages) At 375×667 the order is input, button, middle area,
      output.
- [ ] (manual) At 375px, encode a 500-character message. Then, on both pages with that DNA
      in a box, `document.documentElement.scrollWidth <= window.innerWidth` in the
      devtools console returns `true`.
- [ ] (manual) At 375px, `getComputedStyle(document.getElementById('input')).fontSize` is
      at least `16px`.

## Out of scope

- Colours, fonts, borders and the nav look: WP-008.
- The content of the middle area (the idle arrow and the spinner): WP-009.
- Any change to page behaviour or tests other than keeping them green.

## Completion notes

