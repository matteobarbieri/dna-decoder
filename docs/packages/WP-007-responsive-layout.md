# WP-007 — Responsive layout

Status: done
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

**Done (2026-11-29).**

- `src/styles/index.css`: `@import './base.css'` then `@import './layout.css'`, with a
  comment saying WP-008 appends `theme.css`.
- `src/styles/base.css`: `--page-max-width: 1200px` and
  `--page-padding: clamp(12px, 4vw, 32px)`, `box-sizing: border-box` on `*`, `::before`
  and `::after`, `text-size-adjust: 100%` on `html` (stops iOS enlarging text in landscape),
  `body { margin: 0 }`, `[hidden] { display: none !important }`, and `header, main` as the
  centred container (`max-width`, `margin-inline: auto`, side padding), plus 32px of
  bottom padding on `main`.
- `src/styles/layout.css`: `--anim-size: 128px`, `--middle-padding: 16px`,
  `--middle-width: calc(var(--anim-size) + 2 * var(--middle-padding))` (160px),
  `--workspace-gap: 16px`, `--pane-gap: 8px`. Mobile-first: `.workspace` is a
  one-column grid (`minmax(0, 1fr)`); `.pane` is a flex column with `min-width: 0`;
  `.pane button` sits at its natural width (`align-self: flex-start`); `.pane textarea` has
  `width: 100%`, `min-height: 30vh`, `font-size: max(16px, 1rem)`, `resize: vertical` and
  `overflow-wrap: anywhere`; `#middle` is a centring flex box with no size of its own, so
  when empty it has zero height. From `@media (min-width: 720px)`:
  `grid-template-columns: minmax(0, 1fr) var(--middle-width) minmax(0, 1fr)`,
  `align-items: start` (the two boxes line up at the top), `#middle` stretches to the row
  height, and textareas get `min-height: 50vh`.
- `src/entry-encode.ts`, `src/entry-decode.ts`: `import './styles/index.css'` first, then
  the mount call. Comments updated.
- HTML unchanged. No new dependencies. `site.test.ts` unchanged.
- `docs/architecture.md`: one new Conventions bullet recording the mobile-first approach,
  the single 720px breakpoint and the `[hidden]` rule.

**Additions beyond the bullet list** (small, and all for the "no overflow / button under
the input" goals): `overflow-wrap: anywhere` on `.pane` as well as on the textareas, so a
long error line can't widen the page; `#error { margin: 0 }` (the flex gap does the
spacing, and `#error` is never given a `display`, so `hidden` keeps working); the `[hidden]`
rule and `text-size-adjust` in `base.css`.

**Acceptance**

- `npm test`: pass. 7 files, 144 tests, including `site.test.ts`.
- `npm run typecheck`: pass (exit 0, no output). The side-effect CSS import typechecks
  without any change to `tsconfig.json`.
- `npm run build`: pass (exit 0). Both built pages get
  `<link rel="stylesheet" crossorigin href="/assets/messages-<hash>.css">`, one shared CSS
  file (Vite names it after the shared `messages` chunk). Also checked with
  `BASE_PATH=/dna-decoder/` (built into a scratch folder, not `dist/`): the link becomes
  `/dna-decoder/assets/…`, so the base path applies to CSS too.
- (manual) 1280×800 layout: **not run, needs a human.** What should produce it: the
  `@media (min-width: 720px)` rule giving `.workspace` three columns (input | 160px middle |
  output); with the 1200px container and 32px padding each box is about 472px wide.
  `#action` follows `#input` inside the input pane's flex column.
- (manual) 375×667 order: **not run, needs a human.** What should produce it: below 720px
  `.workspace` is a single column in source order, which is already input pane (label,
  input, button, error), `#middle`, output pane.
- (manual) 375px `scrollWidth <= innerWidth` with 500 characters of DNA: **not run, needs a
  human.** What should produce it: `minmax(0, 1fr)` and `min-width: 0` on `.pane`;
  `width: 100%` and `box-sizing: border-box` on textareas; `overflow-wrap: anywhere` on the
  textareas (the DNA string) and on `.pane` (labels, error text); `body { margin: 0 }`
  and `header, main` with `width: 100%` and border-box padding.
- (manual) 375px `#input` font size at least 16px: **not run, needs a human.** What should
  produce it: `.pane textarea { font-size: max(16px, 1rem) }`, which computes to `16px` with
  the browser's default font size, or more if the user has set a larger one.

**Notes**

- The build minifier rewrites `(min-width: 720px)` to the range form `(width>=720px)`.
  Browsers too old to understand that (Safari before 16.4) ignore the rule and get the
  stacked phone layout, which still works because the CSS is mobile-first.
- On narrow screens an empty `#middle` still gets the grid gap on both sides, so idle
  pages show 32px rather than 16px between the input pane and the output pane. This is
  intended (it separates the two groups) and costs nothing.

**FOR-NEXT**

- WP-008 (theme): append `@import './theme.css';` after `layout.css` in `index.css`. Don't
  set a textarea `font-size` below 16px. A `font:` shorthand on textareas resets
  `font-size`, so use `font-family` (or keep `max(16px, …)`). `header` is the centred
  container (max 1200px). A full-width nav bar background therefore needs either the
  background on `body`/`html` or the container moved to an inner element, which would be
  an HTML change to both pages. No `border-radius`.
- WP-009 (middle area): `#middle` is already a flex box that centres its content. On
  desktop it is 160px wide and as tall as the row; on phones it has zero height until it
  holds something. Size the `<img>` with `width/height: var(--anim-size)`. Show the idle
  arrow only inside `@media (min-width: 720px)`. Toggling `hidden` on anything in
  `#middle` always hides it because of the `[hidden]` rule. If the final gif needs more
  room, changing `--anim-size` in `layout.css` also widens the middle column.


Human check (2026-11-29): the user ran all four manual checks above on `npm run dev` in a
desktop browser, using the devtools device toolbar at 1280×800 and 375×667. All passed.
