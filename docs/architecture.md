# Architecture — DNA Decoder

> How the thing is built. Written before the first package, updated whenever a package
> changes the shape of the system. Intent lives in `docs/product.md`; this file is the how.

## Stack

- **Language / runtime:** TypeScript (`strict`), running in the browser. Node ≥ 22.12 for
  tooling (`.nvmrc` pins the major version used locally and in CI).
- **Build:** Vite, configured as a multi-page app (three HTML inputs: the two pages plus the
  `decode/` redirect; `appType: 'mpa'`).
  No UI framework: plain DOM APIs.
- **Tests:** Vitest. The default environment is `node`. DOM tests opt in per file with a
  `// @vitest-environment jsdom` comment (jsdom 31, a devDependency added by WP-004).
- **Fonts:** self-hosted through `@fontsource/*` npm packages (added by WP-008). No CDN.
  `@fontsource/press-start-2p` 5.3 (headings, nav, labels, buttons) and `@fontsource/vt323`
  5.3 (text areas and running text such as `#error`), both in `dependencies` (the only
  runtime dependencies). See "Fonts and theme" below.
- **Package manager:** npm. `package-lock.json` is committed and CI uses `npm ci`.
- **Hosting:** GitHub Pages, deployed by a GitHub Actions workflow on every push to `main`.
- **Lint / format:** none in v1. `tsc --noEmit` in strict mode is the static gate.
- **Versions (set by WP-001):** Vite 8, Vitest 5, TypeScript 7, plus `@types/node` 22
  (needed by `vite.config.ts` and by tests that read files with `node:fs`). The MPA
  entries use Vite 8's top-level `input` option, which feeds `build.rolldownOptions.input`.

## Layout

The target shape. Files appear as their packages land (package in brackets).

```
index.html                    Decode page — the site entry, served at <base>          [016]
encode/index.html             Encode page — served at <base>encode/                   [016]
decode/index.html             redirect to <base> for old links; no script             [016]
vite.config.ts                MPA inputs, base path from BASE_PATH, Vitest config     [001]
tsconfig.json                                                                         [001]
package.json, package-lock.json                                                       [001]
.nvmrc                        Node major version, used by CI too                      [001]
.github/workflows/deploy.yml  test + build + deploy to GitHub Pages                   [002]
README.md                     what it is, live URL, commands                          [010]
src/
  entry-encode.ts             page entry: styles, mountLabTable, mountEncodePage      [001]
  entry-decode.ts             page entry: styles, mountLabTable, mountDecodePage      [001]
  site.test.ts                static checks on the HTML files (IDs, nav, redirect…)   [001]
  codec/                      PURE: no DOM, no user-facing wording
    windows1252.ts            charToByte / byteToChar, SUPPORTED_CHARS (220)          [003]
    codec.ts                  encode() / decode()                                     [003]
    codec.test.ts                                                                     [003]
    extract.ts                extractDna(): drop a pasted header above the last ====  [015]
    extract.test.ts                                                                   [015]
  ui/                         DOM-facing helpers shared by both pages
    dom.ts                    typed element lookup that throws if an ID is missing    [004]
    messages.ts               codec errors -> plain-English sentences                 [004]
    reveal.ts                 letter-by-letter reveal: timing maths + controller      [006]
    follow-scroll.ts          updateFollowing(): keep #output pinned to its bottom    [020]
    follow-scroll.test.ts                                                             [020]
    decode-animation.ts       the ONLY reference to the animation asset; show/hide    [009]
    lab-table.ts              pick a random lab table tile and show it in .lab-table  [018]
    lab-table.test.ts                                                                 [018]
  pages/
    encode.ts                 mountEncodePage(doc): wires the Encode page             [004]
    decode.ts                 mountDecodePage(doc, options?): wires the Decode page   [005]
    encode.test.ts, decode.test.ts   jsdom wiring tests against the real HTML         [004/005]
  test/
    load-page.ts              test helper: load an HTML file into the jsdom document  [004]
    fake-clock.ts             test helper: fake now/schedule to drive the reveal      [006]
  styles/
    index.css                 imports the files below, in order                       [007]
    base.css                  reset, box-sizing, page container                       [007]
    layout.css                grid, phone stacking, middle-area size                  [007]
    fonts.css                 @font-face rules (latin + latin-ext, unicode-range)     [008]
    theme.css                 palette, font stacks, pixel borders, button/nav look    [008]
  assets/
    decode-animation.svg      placeholder spinner — the gif swap target               [009]
    lab-tables.png            lab table sprite sheet: 8×8 grid of 32px tiles          [018]
```

## Pages and shared markup

Two real HTML pages, so each has its own URL and the site opens on Decode, plus a redirect
for the old Decode URL (WP-016):

| Page | Source file | URL |
|---|---|---|
| Decode | `index.html` | `<base>` |
| Encode | `encode/index.html` | `<base>encode/` |
| (redirect) | `decode/index.html` | `<base>decode/` → `<base>` |

Both pages have the **same structure and element IDs**. Source order equals the phone
stacking order, so the phone layout needs no reordering:

```
<header> site name, lab table (<nav> Encode | Decode: commented out)
<main>
  (<h1>: commented out)
  <div class="workspace">                       ← the grid (WP-007)
    <section class="pane pane-input">  label, #input
    <div class="actions">              #action, #error   ← own centered row (WP-017)
    <div id="middle">
    <section class="pane pane-output"> label, #output
```

| ID | Element | Notes |
|---|---|---|
| — | `div.lab-table` | In `<header>`, directly after `p.site-name`: `<div class="lab-table" aria-hidden="true"></div>`. Decorative, so no text and hidden from screen readers. Empty in the markup; `mountLabTable` picks the tile (WP-018). |
| — | `<nav>` | Two links, Encode and Decode. The current page's link has `aria-current="page"`. **Commented out** for now (decided 2026-11-30), with a one-line note above it; its hrefs are kept right, so uncommenting it restores a working nav. The `<h1>` is commented out the same way. The nav CSS in `theme.css` stays. |
| `input` | `<textarea>` with a `<label>` | Left box. `aria-describedby="error"`. |
| `action` | `<button type="button">` | In `div.actions`, the row after the input pane (WP-017): centered under both boxes on desktop, between the input box and `#middle` on phones. Text: "Encode" / "Decode". |
| `error` | `<p role="alert">` | In `div.actions`, directly under the button. Empty and `hidden` when there is no error. |
| `middle` | `<div>` | Between the panes. The decode animation goes here (Decode page only). |
| `output` | `<textarea readonly>` with a `<label>` | Right box. |

The grid items are the two `.pane` wrappers, `div.actions` and `#middle`. At 720px and up
`layout.css` names grid areas (`"input middle output" "actions actions actions"`), so the
action row spans all three columns; below that, source order is the stacking order.
Anything added under a box goes **inside** its pane, never directly into `.workspace`.

`src/site.test.ts` asserts that both page files contain every shared ID exactly once, in
the source order above, and that each sits in its wrapper (`main > div.workspace >
section.pane.pane-input` for `#input`; `main > div.workspace > div.actions` for `#action`
and `#error`; `main > div.workspace` for `#middle`; `… > section.pane.pane-output` for
`#output`), that each has exactly one `header > div.lab-table` with `aria-hidden="true"`
directly after `p.site-name`, and that each loads its entry as its only module script. It reads the markup
with a small tag walker, not a real HTML parser, and runs these structural checks on the
HTML with comments stripped (`stripComments`), so commented-out markup can't satisfy them. It also asserts that
neither page has a `<nav>` or `<h1>` outside comments, that the raw file has exactly one
commented-out `<nav>` whose links have exactly the expected hrefs and `aria-current` (one
marked current), and that no `<a>` in the raw file (commented nav included) has a
root-absolute href. A separate spec checks `decode/index.html`: refresh meta with
`url=../`, an `<a href="../">`, no module script, no root-absolute href. When the shared
structure changes, change **both** page files and the expected paths in that test in the
same package. Extras that attach to a box (the Copy button and counters in Phase 5)
are inserted by a TS helper into the box's `.pane` instead, so both pages get them from
one place without duplicating markup.

**Links and asset paths.**
- Nav links (in the commented-out nav) are **relative** so they work under any base path.
  Decode page (`index.html`): Encode → `encode/`, Decode → `./`. Encode page
  (`encode/index.html`): Encode → `./`, Decode → `../`. Never write root-absolute hrefs
  such as `/encode/` in markup: they break on a GitHub project page.
- **HTML comments must never contain `--`** (same rule as the spinner SVG). Keep the
  "hidden for now" notes free of double hyphens.
- **The `decode/` redirect.** `decode/index.html` is a static page with
  `<meta http-equiv="refresh" content="0; url=../">`, `<meta name="robots" content="noindex">`,
  a visible `<a href="../">` fallback and **no script**. It is the third Vite input
  (`'decode-redirect'`), so the build copies it to `dist/decode/index.html` unchanged; Vite
  doesn't rewrite the refresh URL, which stays relative under any base path. There is no
  `<link rel="canonical" href="../">`, because Vite rewrites `<link href>` URLs and `../`
  isn't an asset.
- Script references in HTML use Vite's root-absolute form
  (`<script type="module" src="/src/entry-encode.ts">`). Vite rewrites these with the base
  at build time.
- Stylesheets are **not** linked from HTML. Each `entry-*.ts` does
  `import './styles/index.css'`, and Vite injects the hashed `<link>` into the built pages.
  In dev the CSS arrives via JS, so a brief unstyled flash on load is expected and harmless.
- `appType: 'mpa'` stops the dev server from silently serving the Decode page (the root)
  for unknown paths.

## Module boundaries

Dependency direction: `entry-* → pages → ui → codec`. Codec never imports from `ui/` or
`pages/`, and never touches `document` or `window`.

Codec public API (`src/codec/codec.ts`) — this is the contract UI code is written against:

```ts
export type EncodeError = { kind: 'unsupported-chars'; chars: string[] };
export type DecodeError =
  | { kind: 'invalid-letters'; chars: string[] }
  | { kind: 'bad-length'; length: number }
  | { kind: 'unsupported-groups'; groups: string[] };
export type EncodeResult = { ok: true; dna: string } | { ok: false; error: EncodeError };
export type DecodeResult = { ok: true; text: string } | { ok: false; error: DecodeError };

export function encode(text: string): EncodeResult;
export function decode(dna: string): DecodeResult;
```

Codec rules:
- Never throws on bad user input; returns `ok: false`. Encoding is all-or-nothing: if any
  character is unsupported, no DNA is returned.
- `chars` and `groups` are **distinct, in first-seen order**. `chars` entries are whole
  Unicode code points (iterate with `for…of` / `Array.from`), so an emoji is one entry,
  never half a surrogate pair. `groups` are uppercase 4-letter groups. `invalid-letters`
  entries are uppercased (`x` → `X`), except a character whose uppercase is several letters
  (`ß` → `SS`), which is reported as typed.
- `encode` NFC-normalises its input first, so a decomposed `e` + combining accent encodes
  as `è`. Output is one continuous uppercase string.
- `decode` removes all whitespace (`/\s/`) and uppercases before checking. Checks run in
  this order and only the first failure is reported: invalid letters → bad length (the
  `length` reported is the letter count after whitespace removal) → unsupported groups.
- Empty input is valid: `encode('')` gives `''`; `decode('  \n')` gives `''`.

Header above a separator (`src/codec/extract.ts`): `extractDna(pasted: string): string`
returns the text after the **last** line that is only 4+ `=` once trimmed (lines split on
`\r\n`, `\r` or `\n`), or the input unchanged if there is none. Pure, never throws. The
Decode page calls it on `#input`'s value before `decode`; `#input` itself keeps the whole
paste. `decode` knows nothing about separators.

UI rules:
- `src/ui/messages.ts` owns all user-facing wording. Pages own DOM wiring. Pages call
  codec and messages; nothing else formats text for users.
- Page modules export a `mount…Page(doc)` function and do not run anything on import;
  the `entry-*.ts` files import the styles and call it. Tests import the page modules.
- **Lab table (`src/ui/lab-table.ts`, WP-018).** `LAB_TABLE_GRID = 8`, `LAB_TABLE_COUNT =
  64`. `pickLabTable(random = Math.random)` returns a tile index in 0–63 (clamped, so a
  `random()` of 1 gives 63). `mountLabTable(doc, random = Math.random)` finds `.lab-table`
  (does nothing if it is missing), sets `--lab-col` (index % 8) and `--lab-row`
  (index / 8, floored) with `style.setProperty`, then adds `is-ready`. Both entry scripts
  call it before mounting their page; the page modules don't know about it. It is a
  class lookup that tolerates absence, so it doesn't go through `dom.ts`.

## Data model: the encoding rule

Fixed. See "The encoding rule" in `docs/product.md`. Never change the mapping or charset.

- character → Windows-1252 byte → four 2-bit pairs, most significant first →
  `A=00 C=01 G=10 T=11`. Four bases per character.
- **Supported bytes (220 in total):** `0x09`, `0x0A`, `0x20–0x7E`, and `0x80–0xFF` except
  the five unused slots `0x81 0x8D 0x8F 0x90 0x9D`. This includes `0xA0` (no-break space)
  and `0xAD` (soft hyphen), which are printable Windows-1252 characters rather than control
  characters. It excludes `0x7F` and every other control byte.
- The `0x80–0x9F` table is hand-written (WP-003 lists it). Do not use
  `TextDecoder('windows-1252')`: it maps the five unused bytes to C1 control characters,
  and browsers have no Windows-1252 encoder.

## Decode reveal

- Lives in `src/ui/reveal.ts`. Constants: `CHAR_DELAY_MS = 100`, `MIN_REVEAL_MS = 1000`,
  `MAX_REVEAL_MS = 30000`. For a non-empty message, total duration =
  `clamp(length × CHAR_DELAY_MS, MIN_REVEAL_MS, MAX_REVEAL_MS)`, with the characters
  spread evenly over it. So messages of 11 to 300 characters reveal at the full 100 ms
  pace, and `Ciao` takes 1 s (4 × 100 ms is under the minimum) at 250 ms per character. The
  minimum keeps the animation visible for short messages. The values are tuned by eye
  (WP-019 halved the original rate and raised the cap). Changing them is a one-line edit.
- **Time-based, not tick-based.** Each frame computes how many characters should be
  visible from the elapsed time, so the cap holds for any length. Long messages show
  several characters per frame.
- Character `k` of `n` appears at `k / n` of the duration (`visibleCount` floors), so the
  last character appears exactly when the reveal ends, and `onDone` fires on that frame.
  Characters are counted by code point (`Array.from`).
- `startReveal({ text, onUpdate, onDone, now?, schedule? })` returns `{ cancel() }`. The
  first frame is scheduled, never run synchronously. `onUpdate` is called only when the
  visible prefix grows (never with `''`), so the caller clears the output itself.
- The clock and scheduler are injectable (`now`, `schedule`; the defaults are
  `performance.now` and `requestAnimationFrame`, wrapped so they are only looked up when
  called). Tests drive the reveal with `createFakeClock()` from `src/test/fake-clock.ts`.
  `mountDecodePage(doc, options?)` passes them through (`DecodePageOptions` =
  `RevealTiming`).
- A blank input decodes to `''`: `#output` is cleared and no reveal starts.
- While a reveal runs: `#output` is cleared and then filled progressively, `#action` is
  `disabled`, `#output` has `aria-busy="true"`, and the animation is shown in `#middle`.
  When it finishes, all of these are reverted.
- **Following the text (WP-020).** `onUpdate` writes `#output` through
  `updateFollowing(box, apply)` from `src/ui/follow-scroll.ts`. It notes whether the box is
  at its bottom (`isAtBottom`, within `FOLLOW_TOLERANCE_PX` = 4px) and its `scrollTop`
  before `apply()` sets the text. Afterwards it scrolls to the new bottom if the box was at
  the bottom, and otherwise puts the old `scrollTop` back (some browsers reset a textarea's
  scroll position when `value` is set). So a reader who scrolls up stays put, and following
  resumes once they scroll back to the bottom. Each decode clears `#output` first, so every
  reveal starts at the bottom, following. `box` is typed structurally (`ScrollBox`), so the
  unit tests use plain objects; the jsdom page tests stub `scrollHeight`, `clientHeight`,
  `scrollTop` and `value` on `#output`, because jsdom has no layout.

## Decode animation slot and the gif swap

- The animation is `src/assets/decode-animation.svg`, a pixel-style placeholder spinner
  that animates itself (CSS or SMIL inside the SVG, no script). It is referenced in
  **exactly one line**: the import at the top of `src/ui/decode-animation.ts`.
- It renders as an `<img class="decode-animation" alt="Decoding…">` inside `#middle`,
  added by `showDecodeAnimation(middle)` and removed by `hideDecodeAnimation(middle)` (both
  in `src/ui/decode-animation.ts`; show does nothing if it is already there). The alt text
  lives in that module next to the asset, not in `messages.ts`, which holds error wording.
  `mountDecodePage` calls show next to disabling `#action`, and hide in the reveal's
  `onDone`. Invalid or blank input never shows it, and the Encode page never imports it.
- The CSS variable `--anim-size` in `src/styles/layout.css` sizes it (default `128px`),
  with `object-fit: contain` and `image-rendering: pixelated` so a pixel-art gif scales
  crisply. `max-width: 100%` stops it overflowing a very narrow screen.
- The placeholder SVG is a 32 × 32 `viewBox` (one unit = 4px at the default size, the
  theme's `--px`) with `shape-rendering="crispEdges"`: a ring of eight notched pixel blocks
  lit in turn by CSS keyframes (`step-end`, 125 ms per step). Its colours are hex values
  copied from `theme.css`, because an `<img>` can't read CSS variables. It is XML, so a
  comment inside it must not contain a double hyphen, or the image fails to load.
- `decode.test.ts` checks that exactly one `img.decode-animation` sits in `#middle` during
  a reveal and none before or after, and only that its `src` is non-empty, so the tests
  pass with either the SVG or a gif.
- Build output: Vite inlines assets under 4 KB into the JS as a data URL (the placeholder
  SVG, and the throwaway gif in the rehearsal). Bigger files are emitted as
  `dist/assets/decode-animation-<hash>.gif` and referenced with the base path prepended
  (checked with `BASE_PATH=/dna-decoder/ npx vite build --assetsInlineLimit 0`). Both
  work under GitHub Pages.

**To swap in the final gif** (rehearsed in WP-009 with a throwaway 1 × 1 gif; the steps
worked as written):

1. Add the gif as `src/assets/decode-animation.gif` and delete
   `src/assets/decode-animation.svg`.
2. In `src/ui/decode-animation.ts`, change the import line from `decode-animation.svg` to
   `decode-animation.gif`. Nothing else references the file (check with
   `grep -rnE "decode-animation\.(svg|gif)" src --include='*.ts'`).
3. Run `npm test && npm run build`, then decode something in `npm run dev` to see it.

Optional: if the gif is not roughly square or not about 96–128 px, adjust `--anim-size` in
`src/styles/layout.css`.

## Fonts and theme

- `src/styles/index.css` imports, in order: `base.css`, `layout.css`, `fonts.css`,
  `theme.css`.
- **Fonts (`fonts.css`).** The `@font-face` rules are written by hand and point at the
  packages' woff2 files (`url('@fontsource/vt323/files/…woff2')`; Vite resolves the bare
  specifier and emits hashed files under `<base>assets/`). Only the latin and latin-ext
  subsets, woff2 only. They are not imported from `@fontsource/*/latin.css`, because those
  per-subset files have no `unicode-range`, so importing both subsets would make every page
  fetch both files. The ranges come from each package's `unicode.json`. latin-ext is
  declared after latin so it is tried first where ranges overlap (VT323's † is only in
  latin-ext).
- **Glyph coverage.** VT323 and Press Start 2P both cover every supported character except
  `‡` (U+2021) and `‰` (U+2030). Both font stacks end in
  `ui-monospace, Menlo, Consolas, monospace`, so those two are drawn by the system
  monospace font (Menlo in Chrome on macOS). Checked with fontTools against the woff2 files
  and with Chrome's `CSS.getPlatformFontsForNode` (WP-008).
- **Theme (`theme.css`).** Palette, font stacks and sizes are `:root` custom properties
  (`--cream`, `--pink`, `--mint`, `--lavender`, `--butter`, `--baby-blue`, `--ink`, …;
  `--font-pixel`, `--font-readable`; `--px` = 4px, one "pixel" of the grid). Press Start 2P
  is drawn on an 8 × 8 grid, so keep it at multiples of 8px (16px, 24px). VT323 runs small,
  so text areas and `#error` use 22px.
- **Stepped borders.** No CSS `border`: one shared rule gives `.pane textarea`, `button`,
  `nav a` and `#error` four solid `box-shadow`s (one per side, `--px` thick), which leaves
  the corners notched. Per element or state, set `--edge` (colour), `--lip` (an extra
  shadow under raised controls) and `--bevel` (inset highlights). The shadows take no
  layout space, so ringed elements get `margin-block` to clear them; sideways they reach
  4px into the page padding. Adding a new bordered control (e.g. the Copy button) means
  adding it to that selector list, or it is just a `button` and gets the look for free.
- **Scrollbars (WP-020).** Both text areas on both pages always show a scrollbar:
  `.pane textarea` has `overflow-y: scroll` (not `auto`, so the text width never changes
  mid-reveal when the box starts to overflow). In Chrome, Edge and Safari it is drawn with
  `::-webkit-scrollbar` rules on `.pane textarea`: 16px wide (`--px` × 4), a lavender track
  split from the text by a `--px` ink line (an inset shadow; the `-corner` by the resize
  handle matches), a pink thumb with ink caps and a button-style bevel from inset shadows
  (a transparent left border plus `background-clip: padding-box` lets the ink line show
  past it), butter on hover and drag, and no arrow buttons. Giving the scrollbar a width is
  what turns off macOS overlay scrollbars. Firefox gets
  `scrollbar-color: var(--pink-deep) var(--lavender)` instead, and that rule must stay inside
  `@supports not selector(::-webkit-scrollbar)`. **The Chrome 121 trap:** since Chrome 121,
  an element with `scrollbar-color` or `scrollbar-width` ignores its `::-webkit-scrollbar`
  styles, and `scrollbar-color` is inherited, so neither property may reach the text areas
  in Chromium (nor be set on an ancestor such as `html` or `body`). Browsers that can't be
  forced: iOS Safari (always overlay) and Firefox on macOS with overlay scrollbars (it takes
  the colours but still hides the bar until you scroll); there the browser's own scrollbar
  is used. When checking scrollbars in headless Chrome through Puppeteer, drop its default
  `--hide-scrollbars` flag and take plain viewport captures: full-page or
  `captureBeyondViewport` captures leave the scrollbars out.
- **The action button (WP-017).** `.actions button` (the Encode / Decode button only) uses
  `--pixel-text-large` (24px) and padding of `--px` × 5 by `--px` × 8 (20px × 32px; other
  buttons have 12px × 16px). Lip, bevel and states are the shared button ones. The site
  name is centered (`.site-name { text-align: center }`).
- **Lab table (WP-018).** `src/assets/lab-tables.png` is an 8 × 8 grid of 32px tiles on a
  transparent background. The `.lab-table` rule (right after `.site-name` in `theme.css`)
  shows one tile at 4× (`--lab-tile: 128px`, `background-size` of 8 tiles each way,
  `image-rendering: pixelated`), chosen through `background-position` from `--lab-col` and
  `--lab-row` (both default to 0). It is `visibility: hidden` until the script adds
  `.is-ready`, so the 128px box is reserved from the first paint and nothing shifts, and
  tile 0 never flashes. `.site-name` has a `--px` × 2 bottom margin so the name and table
  read as one block; the table has `--px` × 4 below it. The sheet is 45 KB, over Vite's
  4 KB inline limit, so it is emitted as `dist/assets/lab-tables-<hash>.png` and the built
  CSS points at it with the base path prepended. The sheet layout lives in two places
  (the CSS and `lab-table.ts`): change both if the sheet changes.
- **States.** Focus: `outline: var(--px) solid var(--focus)` with a `--px` offset on
  `:focus-visible`. Buttons: hover → butter; `:active` → shifts down by `--px` and loses
  its lip; `:disabled` → grey, grey edge, flat, sunk by `--px`, `cursor: not-allowed`.
  Nav: the `aria-current="page"` tab is pink and raised (has a lip).
- **Idle arrow (WP-009).** At desktop widths (the 720px breakpoint, in `theme.css`),
  `#middle:empty::before` draws a pixel arrow pointing from input to output: four solid
  `linear-gradient` rectangles on a 7 × 5 grid of 8px pixels, in `--ink-soft` with a
  `--px` pink drop shadow (`filter: drop-shadow`). `:empty` stops matching when the
  animation `<img>` is added, so the arrow gives way to the animation with no JS. Both
  pages show it. Below the breakpoint the idle `#middle` stays empty and has no height.
  `#middle` in both HTML files must stay `<div id="middle"></div>` with no whitespace
  inside, or `:empty` never matches.

## Deploy

- `vite.config.ts` sets `base` from the `BASE_PATH` environment variable, defaulting to `/`.
  Local dev therefore runs at `/`, and the production build gets the project-page prefix.
- `.github/workflows/deploy.yml` (WP-002), workflow `Deploy`, runs on push to `main` and
  on manual dispatch (`workflow_dispatch`). Two jobs:
  - `build`: checkout → setup-node (version from `.nvmrc`, npm cache) → `npm ci` →
    `npm test` → `npm run build` (which typechecks first) with
    `BASE_PATH=/${{ github.event.repository.name }}/` (taken from the repository name, so
    renaming the repo needs no code change) → `actions/configure-pages` →
    `actions/upload-pages-artifact` with `dist/`.
  - `deploy`: `needs: build`, in the `github-pages` environment →
    `actions/deploy-pages`. A failing test or typecheck therefore never deploys.
  - Permissions `contents: read, pages: write, id-token: write`. Concurrency group `pages`
    with `cancel-in-progress: false`, so a newer push queues behind a running deploy
    instead of cancelling it.
  - Action majors (current as of WP-002, Nov 2026): `checkout@v7`, `setup-node@v7`,
    `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`.
  - A manual dispatch from any branch other than `main` fails at `deploy`, because the
    `github-pages` environment's branch rule only allows `main`. That is expected and is
    not a bug.
- **One-time human setup:** create the GitHub repository, push `main`, then set
  Settings → Pages → Source to **GitHub Actions**. Agents never create repos or push.
  This is done for `matteobarbieri/dna-decoder`.
- **Live URL:** https://matteobarbieri.github.io/dna-decoder/ (so `BASE_PATH` is
  `/dna-decoder/` in CI).
- **Check the production base path locally:**
  `BASE_PATH=/dna-decoder/ npm run build && BASE_PATH=/dna-decoder/ npm run preview`, then
  open `http://localhost:4173/dna-decoder/`.
- With a custom domain or a user page (`<user>.github.io`), set `BASE_PATH` to `/` in the
  workflow.

## Conventions

- TypeScript `strict`, ES modules, named exports. Default exports only where a tool needs
  them (e.g. `vite.config.ts`). No `any` without a comment saying why.
- File names are kebab-case. Tests sit next to their source as `*.test.ts`.
- DOM lookups go through `src/ui/dom.ts`, which throws a clear error naming any missing ID.
  Never use non-null assertions (`!`) on lookups.
- User-facing text is plain, friendly English, with no jargon such as "byte",
  "Windows-1252" or "invalid input". All error wording lives in `src/ui/messages.ts`.
- Characters that are invisible on their own (control, format, and whitespace characters
  other than a plain space) are shown in messages as `U+XXXX`.
- Errors **never** modify `#input`. On an error, `#output` is cleared so a stale result
  can't be mistaken for the new one.
- Text areas use a font size of at least 16px, which stops iOS Safari zooming on focus.
- CSS: plain CSS files under `src/styles/`. Palette and sizes are custom properties. No
  `border-radius` (pixel look). Class names are kebab-case. Style by ID only for the
  shared IDs above.
- Layout CSS is mobile-first: the unconditioned rules in `layout.css` are the phone layout
  (one column, source order), and a single breakpoint, `@media (min-width: 720px)`,
  switches `.workspace` to three columns. Reuse that breakpoint for anything desktop-only.
  `base.css` sets `[hidden] { display: none !important; }`, so the `hidden` attribute
  always hides an element, whatever `display` other rules give it.
- No runtime dependencies except fonts. If a package seems to need one, raise it as an
  open question first.
- Testing split: codec and timing logic are unit-tested in the `node` environment. Page
  wiring is tested in jsdom against the real HTML files, loaded by `src/test/load-page.ts`
  (`loadPage('index.html')` for Decode or `loadPage('encode/index.html')` for Encode; it
  strips `<script>`s, so tests call `mount…Page(document)` themselves). Visual and layout
  checks are manual, and packages mark them `(manual)`.
- In jsdom test files, don't build file paths with `new URL(…, import.meta.url)`: the global
  `URL` there is not Node's and resolves to an `http:` URL that `node:fs` rejects. Use
  `node:path` + `fileURLToPath`, as `load-page.ts` does.

## Key decisions

| Decision | Choice | Why |
|---|---|---|
| Page structure | `index.html` (Decode) at the root, `encode/index.html` (Encode), `decode/index.html` (redirect to the root) | Each page has its own bookmarkable URL. The site opens on Decode, with the nav hidden, so Encode is reached only by its URL (product decision, 2026-11-30). Decode used to live at `decode/`, so that URL stays as a static meta-refresh page and links already shared keep working; GitHub Pages has no server-side redirects. Folder URLs work on Pages with no rewrites. |
| Shared markup | Static HTML duplicated in both pages, guarded by `site.test.ts` | With only two pages, a templating step isn't worth it. Static markup renders before JS runs. |
| Base path | `BASE_PATH` env var, set by the workflow from the repo name | Works for a project page whatever the repo is called. Dev stays at `/`. |
| Nav links | Relative hrefs | Work under any base path, in dev, preview and production. |
| Codec errors | Structured results; wording in `ui/messages.ts` | The codec stays pure and exhaustively testable. Wording can change without touching the rule. |
| Charset table | Hand-written Windows-1252 table | Browsers have no Windows-1252 encoder, and `TextDecoder` maps the unused bytes to controls. |
| Normalisation | NFC before encoding | Accents typed or pasted in decomposed form still encode instead of being rejected. |
| Reveal timing | Time-based, with an injected clock | The cap holds for any length, and tests are deterministic. |
| Animation asset | Self-animating SVG imported in one line | Gif swap = replace one file + change one import line (product requirement). |
| Stylesheet loading | `import './styles/index.css'` in each entry TS file, no `<link>` in HTML | One declaration per entry next to the mount code; HTML stays untouched. The built output is the same as a `<link>`; the only cost is an unstyled flash in dev. (Decided 2026-11-29.) |
| Fonts | Self-hosted via `@fontsource`: Press Start 2P + VT323, latin and latin-ext only, own `@font-face` rules with `unicode-range` | No third-party requests. Fonts are bundled under the base path. latin-ext loads only when needed. |
| Testing | Vitest (node + jsdom); no browser e2e | Proportionate for a two-page static site. Layout and look are checked by hand, on real phones at launch. |
| Lint | None; `tsc` strict | Minimal tooling for a small codebase. |
| Deploy early | WP-002, straight after the skeleton | Catches base-path mistakes before any UI exists, and gives a real URL for phone checks. |

## How to run it

```bash
npm install          # install dependencies (CI uses: npm ci)
npm run dev          # dev server: Decode at http://localhost:5173/, Encode at /encode/
                     # (/decode/ redirects to /)
npm test             # Vitest, single run
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ locally (honours BASE_PATH)
```
