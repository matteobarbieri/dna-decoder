# WP-008 — Pixel-art pastel theme

Status: done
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

**What was done**

- Added `@fontsource/press-start-2p@^5.3.0` and `@fontsource/vt323@^5.3.0` as
  `dependencies` (fonts are the only allowed runtime deps). Both resolved to 5.3.0.
- New `src/styles/fonts.css`: four hand-written `@font-face` rules (each font × latin,
  latin-ext), woff2 only, with `unicode-range` copied from each package's `unicode.json`.
  The `src` URLs are bare specifiers (`url('@fontsource/vt323/files/…woff2')`), which Vite
  resolves and emits as hashed files under `<base>assets/`.
- New `src/styles/theme.css`: palette, font stacks and sizes as `:root` custom properties.
  It also has stepped borders (four `box-shadow`s, one per side, with notched corners,
  varied through `--edge` / `--lip` / `--bevel`), the button states (hover, pressed,
  disabled, focus-visible), the nav tabs with a raised pink current tab, the soft pink
  `#error` box, and VT323 at 22px in the text areas.
- `src/styles/index.css` now imports `fonts.css` and then `theme.css` after `layout.css`.
- `docs/architecture.md`: Stack (fonts), Layout (`fonts.css`), a new "Fonts and theme"
  section, and the Fonts key-decision row.

**Deviations**

- **An extra file, `fonts.css`.** The package says to import the fonts in `index.css`.
  But @fontsource's per-subset CSS files (`latin.css`, `latin-ext.css`) have **no**
  `unicode-range`, so importing both would make every page fetch both files. The full
  `400.css` would pull in the Cyrillic, Greek and Vietnamese subsets too. So the faces are
  declared by hand, and `index.css` imports `fonts.css`.
- **latin-ext is needed.** With latin only, VT323 cannot draw `ƒ Š Ž š ž Ÿ` (they fall
  outside its range) or `†`. latin-ext adds 9.9 kB (Press Start 2P) and 16.4 kB (VT323),
  and each is fetched only when the page shows one of those characters.
- **Some spacing changes, forced by the borders rather than the font metrics.** The
  stepped border is drawn with outside shadows, which take no layout space. So the theme
  adds space for them:
  - `margin-block` on the text areas, the button and `#error` (overriding layout.css's
    `margin: 0`);
  - `padding-block` on `header`, and margins on `.site-name` and `h1`;
  - `display: flex; gap` on `nav`, for the tabs.

  Sideways the borders reach 4px into the page padding (at least 12px). `.workspace`, the
  grid, the panes and `#middle` are untouched.
- `body` and `#error` use VT323 (the readable font), not the pixel font. Error sentences
  are long and quote whatever the user typed, so they need the readable font. Headings,
  labels, nav and buttons use Press Start 2P.
- No woff fallback files are referenced. Every target browser supports woff2.

**Read first was incomplete:**
- I also read `src/styles/base.css`, for the header container and the page padding,
  which the side borders rely on.
- I grepped `decode/index.html` for its label and heading text, to check widths at 375px.
- I read `vite.config.ts` to confirm there is no CSS transformer config.

**Acceptance results**

- `npm test`: **pass**, 7 files and 144 tests. `npm run typecheck`: **pass** (exit 0).
  `npm run build`: **pass**.
- `BASE_PATH=/dna-decoder/ npm run build && ls dist/assets/*.woff2`: **pass**. It lists
  `press-start-2p-latin-400-normal-*.woff2`, `press-start-2p-latin-ext-400-normal-*.woff2`,
  `vt323-latin-400-normal-*.woff2` and `vt323-latin-ext-400-normal-*.woff2`. The CSS
  references them as `url(/dna-decoder/assets/…woff2)`.
- `grep -rnE "fonts\.(googleapis|gstatic)" index.html decode/index.html src`: **pass**,
  prints nothing (exit 1). The same grep over `dist/` also prints nothing.
- (manual) **Glyph coverage: pass in Chrome. Still needs a human in a real browser.**
  - fontTools on the woff2 files: VT323 (latin + latin-ext) has every supported
    character except `‡` U+2021 and `‰` U+2030. No mapped glyph is empty. Press Start 2P
    has the same two gaps.
  - Headless Chrome 158 (macOS) on the `BASE_PATH` build, at 375px, with the test string
    in `#input` on both pages. `CSS.getPlatformFontsForNode`, run one character at a time
    with the text-area font stack at 22px, reports: VT323 draws 119 of the 121 non-space
    characters; Menlo draws the other two, `‡‰`. No LastResort font and no empty boxes. The screenshots show every
    character as a real glyph.
  - Not checked: iOS Safari, Android Chrome, Firefox and Windows (Consolas fallback).
- (manual) **Contrast: pass.** Computed from the hex values and confirmed from
  `getComputedStyle` colours in Chrome:

  | Text | Colours | Ratio |
  |---|---|---|
  | Body, h1, labels, site name | ink `#2d2440` on cream `#fff8e7` | 13.79:1 |
  | Input text | ink on paper `#fffdf8` | 14.37:1 |
  | Output text | ink on baby blue `#cde8ff` | 11.53:1 |
  | Placeholder | `#5e5670` on paper | 6.79:1 |
  | Button | ink on mint `#c9f2dc` | 11.97:1 |
  | Button, hover or pressed | ink on butter `#fff1a6` | 12.79:1 |
  | Button, disabled (WCAG exempts these) | `#6b647a` on `#ebe7ef` | 4.61:1 |
  | Error | ink on pink `#ffd6e0` | 11.09:1 |
  | Nav tab | ink on lavender `#e4dafb` | 10.93:1 |
  | Nav tab, current | ink on pink | 11.09:1 |
  | Nav tab, hover | ink on baby blue | 11.53:1 |
  | Focus outline (not text, needs 3:1) | `#3b5bdb` on cream | 5.35:1 |

  Not yet checked with a real devtools contrast picker.
- (manual) **375px, no horizontal scroll: pass in headless Chrome.** With mobile
  emulation, `scrollWidth <= innerWidth` holds on both pages at 375px (375/375) and at
  320px (320/320). At 375px it also holds with the test string in the input and with an
  error showing. It holds at 1280px too. The header and nav fit on one row each
  ("DNA Decoder" is 264px at 24px). Not yet checked on a real phone.
- (manual) **Disabled Decode button during a reveal: pass in headless Chrome.**
  - Enabled: mint, ink text and ink edge, raised with a lip, `cursor: pointer`.
  - During the reveal (`disabled` = true): grey `#ebe7ef`, grey text and edge, flat, sunk
    4px, `cursor: not-allowed`.
  - It reverts when the reveal ends.
  - Screenshots confirm the two look clearly different. Hover, pressed and
    keyboard-focus outline were also checked with CDP mouse and key events.
  - Not yet checked by a person in a real browser.

**For the next package (WP-009)**

- `#middle` and the spinner are unstyled by this package. Use the palette custom
  properties for any CSS. The spinner is an `<img>`-loaded SVG, so it **cannot** read
  CSS variables. Hard-code palette hex values in the SVG and keep them in step with
  `theme.css` (`--ink #2d2440`, `--pink #ffd6e0`, `--mint #c9f2dc`, `--lavender #e4dafb`,
  `--butter #fff1a6`, `--baby-blue #cde8ff`).
- `--px` (4px) is the grid unit. Pixel-art sizes look best in multiples of it.
- Any new `button` (e.g. the Phase 5 Copy button) gets the full look automatically. Any
  other new bordered element must be added to the shared box-shadow selector in
  `theme.css` and needs `margin-block` to clear its border.


Human check (2026-11-29): the user ran all four manual checks above on `npm run dev` in a
desktop browser, using the devtools device toolbar at 1280×800 and 375×667. All passed:
glyphs, contrast (the ratios in the table above), no horizontal scroll at 375px, and the
disabled Decode button.
