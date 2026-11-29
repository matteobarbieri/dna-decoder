# WP-008 — Pixel-art pastel theme

Status: todo
Depends on: WP-007
Phase: 3

## Goal

The site gets its pastel pixel-art look: a pixel font for headings, nav, labels and
buttons; a readable font in the text areas that renders every supported character; chunky
stepped borders; and a light pastel palette on cream with comfortably dark text. Buttons
have clear hover, pressed, disabled and focus states, and errors look friendly rather
than alarming.

## Read first

- docs/architecture.md — sections Stack, Conventions, Key decisions (Fonts)
- docs/product.md — the "pixel-art look" bullet under Requirements, and Assumptions 8 and 9
- src/styles/index.css
- src/styles/layout.css
- index.html — header, nav and label markup
- package.json

## Deliverables

- `package.json` / `package-lock.json`:
  - Add `@fontsource/press-start-2p` for headings, nav, labels and buttons.
  - Add a readable text-area font that covers Latin-1 and the Windows-1252 extras.
    `@fontsource/vt323` is recommended; another free `@fontsource` font is fine if its
    coverage is better.
  - Import only the subsets needed (latin, and latin-ext if required).
- `src/styles/theme.css`:
  - **Palette** as custom properties: cream background, pink, mint, lavender, butter
    yellow and baby blue, plus a dark "ink" colour for text.
  - **Font stacks** that end in `ui-monospace, Menlo, Consolas, monospace`, so any glyph a
    pixel font lacks falls back instead of rendering as a box.
  - **Stepped, chunky borders** on the text areas, buttons and nav, with no
    `border-radius` (e.g. layered `box-shadow` steps).
  - **Buttons:** hover, pressed (shifts down a pixel or two), `:disabled` (visibly muted,
    `cursor: not-allowed`) and `:focus-visible` (a clear outline).
  - **Nav:** pixel tabs, with the `aria-current="page"` link highlighted.
  - **`#error`:** a soft pastel box with dark text.
  - Text-area text stays at least 16px.
- `src/styles/index.css` — import the fonts and `theme.css` after `layout.css`.

## Acceptance

- [ ] `npm test`, `npm run typecheck` and `npm run build` pass.
- [ ] Fonts are self-hosted under the base path:
      `BASE_PATH=/dna-decoder/ npm run build && ls dist/assets/*.woff2` lists font files.
- [ ] No external font requests:
      `grep -rnE "fonts\.(googleapis|gstatic)" index.html decode/index.html src` prints
      nothing.
- [ ] (manual) Paste this into the input box on both pages. Every character renders as a
      real glyph, with no empty boxes or question marks:
      `€ ‚ ƒ „ … † ‡ ˆ ‰ Š ‹ Œ Ž ‘ ’ “ ” • – — ˜ ™ š › œ ž Ÿ ¡¢£¤¥¦§¨©ª«¬®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ`
- [ ] (manual) Body text, text-area text, button text and error text each have a contrast
      of at least 4.5:1 against their background (devtools contrast checker). Record the
      ratios in the completion notes.
- [ ] (manual) At 375px, the nav and header fit with no horizontal scroll (Press Start 2P
      is wide), and `document.documentElement.scrollWidth <= window.innerWidth` is still
      `true`.
- [ ] (manual) While a decode reveal runs, the disabled Decode button looks clearly
      different from the enabled one.

## Out of scope

- Layout and grid changes beyond what the new font metrics force: WP-007 owns layout.
- The middle-area arrow and spinner: WP-009.
- Dark mode (a non-goal), favicon and page meta: WP-010.

## Completion notes

