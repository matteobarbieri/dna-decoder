# WP-017 — Centered site name, a centered and bigger action button

Status: done
Depends on: WP-016
Phase: 5

## Goal

"DNA Decoder" is centered at the top of both pages. The Encode/Decode button is bigger and
sits on its own centered row: below both text boxes on desktop, and between the input box
and the middle area on phones. The error message moves with the button and stays directly
under it.

## Read first

- docs/product.md — section "Core experience", second paragraph only (the layout)
- docs/architecture.md — sections Pages and shared markup, and Fonts and theme (stepped
  borders and buttons)
- index.html (the Decode page, after WP-016)
- encode/index.html (the Encode page, after WP-016)
- src/styles/layout.css
- src/styles/theme.css — the header/site-name rules and the Buttons section only
- src/site.test.ts — `SHARED_ID_PLACES` and the test that checks it

## Deliverables

- `index.html` and `encode/index.html` — move `#action` and `#error`, in that order and
  otherwise unchanged, out of `section.pane.pane-input` into a new `<div class="actions">`.
  That div is a direct child of `div.workspace`, placed between the input pane and
  `#middle`:
  ```
  div.workspace
    section.pane.pane-input   label, #input
    div.actions               #action, #error
    div#middle
    section.pane.pane-output  label, #output
  ```
  Source order (and so tab order) stays input → button → output. `#input` keeps
  `aria-describedby="error"`. `#middle` stays exactly `<div id="middle"></div>`.
- `src/styles/layout.css`:
  - `.actions` is a flex column with `align-items: center` and `gap: var(--pane-gap)`,
    plus `min-width: 0` and `overflow-wrap: anywhere`. Until now `#error` inherited those
    two from `.pane`; it echoes the offending characters, so a long run must still wrap.
  - Narrow screens need no placement rule: source order already gives input → button →
    middle → output.
  - Wide screens (`min-width: 720px`): keep the three columns and add
    `grid-template-areas: "input middle output" "actions actions actions"`. Assign each of
    the four children its area, so the button row spans the full width under both boxes.
    `#middle` keeps `align-self: stretch` in row 1.
  - Update the header comment's layout diagram. Keep the `.pane button` rule (the Copy
    button in WP-011 relies on it), and say in a comment that `#action` no longer matches it.
- `src/styles/theme.css`:
  - `.site-name` gets `text-align: center`.
  - A new `.actions button` rule sets `font-size: var(--pixel-text-large)` (24px, on the 8px
    font grid) and `padding: calc(var(--px) * 5) calc(var(--px) * 8)` (20px × 32px instead of
    12px × 16px). It lives in the Buttons section, after the base `button` rule. Lip, bevel,
    hover, active and disabled states stay as they are.
- `src/site.test.ts` — in `SHARED_ID_PLACES`, `action` and `error` become
  `'main > div.workspace > div.actions'`. Nothing else changes, unless the places test
  needs a tweak to accept the new wrapper.
- `docs/architecture.md` — the page outline, the `action` row of the IDs table (it's now in
  `.actions`, the row after the input pane), and a line under Fonts and theme: the action
  button uses the large pixel size and padding.

## Acceptance

- [ ] `npm test` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] `grep -c 'class="actions"' index.html encode/index.html` gives 1 for each file, and
      `grep -c '<div id="middle"></div>' index.html encode/index.html` gives 1 for each file.
- [x] (manual — user, `npm run dev`, browser at 1280px wide) On `/` and `/encode/`:
      "DNA Decoder" is centered, the button is visibly bigger and centered below both boxes,
      and the idle arrow still shows between the boxes. An invalid paste (e.g. `CAAX`) shows
      the error directly under the button. The decode spinner and letter-by-letter reveal
      still work.
- [x] (manual — user, devtools at 390px wide) The order is input, button (centered),
      output. During a decode the spinner appears between button and output. No sideways
      scroll, even with a long invalid paste.

## Out of scope

- Any change to `src/pages/*.ts`, `src/ui/` or `src/codec/`. The page scripts find
  elements by ID, so the move needs no TS change. If one turns out to be needed, stop and
  record why.
- The sticky-hover guard, the focus-after-Decode fix, and the phone layout shift (all open
  items in `progress.md`).
- The nav and the `<h1>` (WP-016 commented them out, and they stay that way).
- Resizing the Copy button or any other button.

## Completion notes

**What was done**

- `index.html`, `encode/index.html`: `#action` and `#error` moved, in that order and
  unchanged, out of `section.pane.pane-input` into a new `<div class="actions">`, a direct
  child of `div.workspace` between the input pane and `#middle`. `#input` keeps
  `aria-describedby="error"`; `#middle` is still `<div id="middle"></div>`. No HTML comments
  added.
- `src/styles/layout.css`: new `.actions` rule (flex column, `align-items: center`,
  `gap: var(--pane-gap)`, `min-width: 0`, `overflow-wrap: anywhere`). At `min-width: 720px`
  the workspace gets `grid-template-areas: "input middle output" "actions actions actions"`,
  and `.pane-input`, `.actions`, `#middle` and `.pane-output` each get their `grid-area`.
  `#middle` keeps `align-self: stretch`. No narrow-screen placement rule. Header diagram
  updated. `.pane button` kept, and its comment now says it is for buttons inside a pane
  (the Copy button) and that `#action` no longer matches it.
- `src/styles/theme.css`: `.site-name` gets `text-align: center`. New `.actions button`
  rule in the Buttons section, right after the base `button` rule: `padding:
  calc(var(--px) * 5) calc(var(--px) * 8)` and `font-size: var(--pixel-text-large)`. The
  hover, active and disabled rules are unchanged. They don't set padding or font-size, so
  they still apply to the bigger button.
- `src/site.test.ts`: only `SHARED_ID_PLACES` changed (`action` and `error` →
  `'main > div.workspace > div.actions'`). The places test needed no tweak. The
  "one .workspace holding the input and output .pane sections" test also needed no change,
  because `div.actions` has no `pane` class.
- `docs/architecture.md` (Pages and shared markup): outline, `action` and `error` rows of
  the IDs table, the site.test.ts wrapper-paths paragraph, and the "grid items" sentence
  (it said the `.pane` wrappers were the only grid items; it now lists `div.actions` and
  `#middle` too and names the wide-screen grid areas). Under Fonts and theme: a new
  bullet for the action button's size and padding, and the centered site name.

**Acceptance (automated)**

- `npm test`: 8 files, 176 tests pass, exit 0. Before: 8 files, 176 tests. The count is
  unchanged because only expected values in an existing test changed.
- `npm run typecheck` (`tsc --noEmit`): exit 0.
- `npm run build`: exit 0. The built CSS contains
  `grid-template-areas:"input middle output""actions actions actions"` and the
  `.actions button` rule.
- `grep -c 'class="actions"'` → `index.html:1`, `encode/index.html:1`.
  `grep -c '<div id="middle"></div>'` → `index.html:1`, `encode/index.html:1`.
- Manual checks (1280px and 390px): not run. They are for the user.

**Deviations / notes**

- No TS change was needed. The page scripts find elements by ID.
- Beyond the package's list, architecture.md's "The `.pane` wrappers are the grid items"
  sentence was also updated. It would have been wrong otherwise. WP-016's FOR-NEXT also
  pointed at the site.test.ts paragraph.
- Read first was slightly incomplete. To confirm the move doesn't break the error's
  styling, I grepped `src/styles/*.css` for `.pane`/`#error` selectors. `theme.css` styles
  `#error` by ID alone, so it doesn't depend on `.pane`. I didn't read the Errors section
  itself.
- On wide screens `#error` is centered under the button at its natural width, up to the
  full workspace width. Wrapped lines inside it stay left-aligned (no `text-align` was
  specified). The user may want to judge that in the manual check.
