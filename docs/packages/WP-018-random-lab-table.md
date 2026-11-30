# WP-018 — Random lab table under the site name

Status: done
Depends on: WP-017
Phase: 5

## Goal

Both pages show one pixel-art lab table, centered just below "DNA Decoder". It is 128×128
px (a 32×32 tile from the sprite sheet, scaled 4× with crisp pixels), and which of the 64
tables appears is picked at random on every page load.

## Read first

- docs/product.md — section "Core experience", first paragraph only
- docs/architecture.md — sections Layout, Pages and shared markup, Module boundaries, and
  Fonts and theme
- index.html and encode/index.html — the `<header>` only
- src/entry-decode.ts and src/entry-encode.ts
- src/styles/theme.css — the `header` and `.site-name` rules only
- src/site.test.ts — how the shared markup of the two pages is checked

The sprite sheet is `lab_tables.png` at the repo root (untracked, provided by the user).
It is 256×256 RGBA, an 8×8 grid of 32×32 tiles on a transparent background, 45 KB.

## Deliverables

- `src/assets/lab-tables.png` — the sprite sheet, **moved** (`mv`, not copied) from
  `lab_tables.png` at the repo root. Don't re-encode or resize it.
- `index.html` and `encode/index.html` — inside `<header>`, directly after
  `<p class="site-name">DNA Decoder</p>` and before the nav comment, add
  `<div class="lab-table" aria-hidden="true"></div>`. It is decorative, so it has no text
  and is hidden from screen readers.
- `src/ui/lab-table.ts` (new):
  - `LAB_TABLE_GRID = 8` (tiles per row and per column) and `LAB_TABLE_COUNT = 64`.
  - `pickLabTable(random: () => number = Math.random): number` returns a tile index in
    0–63: `Math.floor(random() * LAB_TABLE_COUNT)`, clamped so that a `random()` of 1
    still gives 63.
  - `mountLabTable(doc: Document, random = Math.random): void` finds `.lab-table` and does
    nothing if it is missing. Otherwise it picks an index, sets the CSS custom properties
    `--lab-col` (index % 8) and `--lab-row` (index / 8, rounded down) with
    `style.setProperty`, then adds the class `is-ready`.
  - A short header comment: what it is, and that the sheet layout (8×8 grid of 32px
    tiles) is mirrored by the CSS.
- `src/entry-decode.ts` and `src/entry-encode.ts` — also call `mountLabTable(document)`.
  Update each file's one-line comment to match.
- `src/styles/theme.css` — a new "Lab table" rule right after `.site-name`, along these
  lines:
  ```css
  .lab-table {
    --lab-tile: 128px; /* one 32px tile at 4x */
    width: var(--lab-tile);
    height: var(--lab-tile);
    margin: 0 auto calc(var(--px) * 4);
    background: url('../assets/lab-tables.png') no-repeat;
    background-size: calc(var(--lab-tile) * 8) calc(var(--lab-tile) * 8);
    background-position:
      calc(var(--lab-col, 0) * var(--lab-tile) * -1)
      calc(var(--lab-row, 0) * var(--lab-tile) * -1);
    image-rendering: pixelated;
    visibility: hidden; /* until the script has picked a tile: no flash of tile 0 */
  }
  .lab-table.is-ready { visibility: visible; }
  ```
  Use `visibility` rather than `display` or `hidden`, so the 128px space is reserved from
  the first paint and nothing below it shifts. Keep margins on the 4px grid (`--px`). You
  may tweak the spacing between the site name and the table so it reads as one block.
- `src/ui/lab-table.test.ts` (new) — `pickLabTable` with a stub `random`: 0 → 0,
  0.5 → 32, 0.999999 → 63, 1 → 63. `mountLabTable` on a jsdom document with a stub
  `random`: index 0 → col 0, row 0; 10 → col 2, row 1; 63 → col 7, row 7; adds `is-ready`;
  does nothing (and doesn't throw) without a `.lab-table`.
- `src/site.test.ts` — if it has a natural place for it, check that both pages have exactly
  one `header > .lab-table`, right after `.site-name`, with `aria-hidden="true"`.
- `docs/architecture.md` — Layout (the new asset and module), Pages and shared markup (the
  header outline now holds `.lab-table`), Module boundaries (`src/ui/lab-table.ts`, called
  from both entry scripts), and Fonts and theme (the sprite sheet: an 8×8 grid of 32px
  tiles shown at 4× with `image-rendering: pixelated`, the tile chosen through `--lab-col`
  and `--lab-row`).

## Acceptance

- [ ] `npm test` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] `test -f src/assets/lab-tables.png && test ! -e lab_tables.png` succeeds.
- [ ] `grep -c 'class="lab-table"' index.html encode/index.html` gives 1 for each file.
- [ ] After `npm run build`, `dist/assets/` has a hashed `lab-tables-*.png`, the built
      CSS references it, and both `dist/index.html` and `dist/encode/index.html` contain
      `class="lab-table"`.
- [ ] After `BASE_PATH=/dna-decoder/ npm run build`, the sprite URL in the built CSS
      resolves under `/dna-decoder/`, either relative to the CSS file or prefixed with the
      base.
- [x] (manual — user, `npm run dev`, browser at 1280px) On `/` and `/encode/`, a lab table
      appears centered just under "DNA Decoder". It is 128px square with crisp, not
      blurry, pixels, and no edge of a neighbouring tile shows. Reloading a few times
      shows different tables. Nothing below it jumps when it appears.
- [x] (manual — user, devtools at 390px) The table is still centered under the title, and
      there is no sideways scroll.

## Out of scope

- The reveal speed (WP-019).
- The nav, the `<h1>`, the site name text, and the decode animation slot.
- Animating the table, re-rolling it on click, or changing it during a decode.
- Any change to `src/pages/*.ts`, `src/ui/reveal.ts` or `src/codec/`.

## Completion notes

**What was done**

- `lab_tables.png` moved with `mv` to `src/assets/lab-tables.png` (not re-encoded; the
  emitted `dist/assets/lab-tables-<hash>.png` is byte-identical to it, checked with `cmp`).
  The sheet is the 8×8 grid of 32px tiles the package describes.
- Both pages: `<div class="lab-table" aria-hidden="true"></div>` directly after
  `p.site-name`, before the nav comment. `#middle` untouched.
- `src/ui/lab-table.ts`: `LAB_TABLE_GRID`, `LAB_TABLE_COUNT`, `pickLabTable`,
  `mountLabTable` as specified, with a header comment pointing at the CSS that mirrors the
  sheet layout. `.lab-table` is found with `querySelector`, not `dom.ts`, because it is a
  class that is allowed to be missing.
- Both entry scripts call `mountLabTable(document)` **before** `mount…Page(document)`, so
  the table still appears if page wiring throws. One-line comments updated.
- `theme.css`: the "Lab table" rule right after `.site-name`, as in the package. Spacing
  tweak (allowed): `.site-name` bottom margin went from `--px` × 5 (20px) to `--px` × 2
  (8px) so the name and table read as one block; the table keeps `--px` × 4 below it.
- `src/ui/lab-table.test.ts` (jsdom): every case the package lists, plus a check of the two
  constants and a sanity loop that the real `Math.random` always gives an integer in 0–63.
- `src/site.test.ts`: `ParsedElement` now keeps its `attributes` map (needed to read
  `aria-hidden`). New spec per page: exactly one `.lab-table`, at `header > div.lab-table`,
  with `aria-hidden="true"`, and its previous sibling under `<header>` is `p.site-name`.
- `docs/architecture.md`: Layout, Pages and shared markup (header outline, a
  `div.lab-table` row in the element table, the site-test description), Module
  boundaries, and Fonts and theme updated.

**Acceptance (run 2026-11-30, Node 22.23.3)**

- `npm test`: 9 files, 189 tests passed.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.
- `test -f src/assets/lab-tables.png && test ! -e lab_tables.png`: succeeds.
- `grep -c 'class="lab-table"' index.html encode/index.html`: `1` and `1`.
- After `npm run build`: `dist/assets/lab-tables-B4iSLBks.png` exists; the built CSS has
  `url(/assets/lab-tables-B4iSLBks.png)`; `dist/index.html` and `dist/encode/index.html`
  each contain `class="lab-table"` once.
- After `BASE_PATH=/dna-decoder/ npm run build`: the built CSS has
  `url(/dna-decoder/assets/lab-tables-B4iSLBks.png)` (base prefixed). `dist/` was then
  rebuilt with the default base.
- The two manual browser checks (1280px and 390px) were **not run**. They are for the user.

**Deviations**

- `LAB_TABLE_COUNT` is written as `LAB_TABLE_GRID * LAB_TABLE_GRID` (= 64) rather than the
  literal 64. A test pins both values.
- The `.site-name` margin change above (the package allowed it).

**For the next package / reviewer**

- Rolldown names the shared CSS and JS chunk after one of its modules, and it is now
  `dist/assets/lab-table-<hash>.css` / `.js` (the stylesheet both pages link). This is
  cosmetic only. Nothing refers to chunk names.
- The **Read first** list was enough. The only extra thing I read was the `target`/`lib`
  lines of `tsconfig.json`, to check which array methods the test may use.
