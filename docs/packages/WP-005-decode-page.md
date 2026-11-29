# WP-005 — Decode page with validation

Status: done
Depends on: WP-004
Phase: 2

## Goal

On the Decode page, pasting DNA and pressing **Decode** checks the input first. If it is
invalid, a plain-language error appears, nothing is decoded, and the input is left
untouched. If it is valid, the decoded message appears in the output box, **instantly**
for now; WP-006 replaces this with the letter-by-letter reveal.

## Read first

- docs/architecture.md — sections Pages and shared markup, Module boundaries, Conventions
- index.html — mirror its structure
- decode/index.html
- src/pages/encode.ts — the pattern to follow. `decodeErrorMessage` already exists in
  `src/ui/messages.ts`, so import it; no need to read that file.
- src/pages/encode.test.ts — the test pattern and `loadPage` usage
- src/site.test.ts
- src/entry-decode.ts — a trivial two-line file

## Deliverables

- `decode/index.html` — keep the header, nav and `<h1>`. Add the same structure, wrappers
  and IDs as `index.html`, with these labels: input "DNA", output "Message". The button
  reads "Decode". The input placeholder is something like "Paste DNA here (A, C, G, T)…".
- `src/pages/decode.ts` — `mountDecodePage(doc: Document)`. A click on `#action` runs
  `decode(#input.value)`:
  - On success: set `#output.value` to the text, and clear and hide `#error`.
  - On failure: show `decodeErrorMessage(...)` in `#error` (unhidden), clear `#output`,
    and never touch `#input`.
- `src/pages/decode.test.ts` — jsdom, using `loadPage('decode/index.html')`.
- `src/entry-decode.ts` — call `mountDecodePage(document)`.
- `src/site.test.ts` — assert that **both** pages contain the IDs `input`, `action`,
  `error`, `middle` and `output`, in that source order, plus the `.workspace` and
  `.pane` wrappers.

## Acceptance

- [ ] `npm test` passes, including:
  - decode.test.ts: `CAATCGGCCGACCGTT` gives `#output` = `Ciao`; `caat cggc` gives `Ci`.
  - decode.test.ts round-trip through both real pages: load `index.html`, encode
    `L’è bello… 5€`, and take `#output.value`. Then load `decode/index.html`, paste that
    value, and decode. The output equals `L’è bello… 5€` exactly.
  - decode.test.ts: `CAAX` shows the invalid-letters message, `#input` is still `CAAX`,
    and `#output` is empty.
  - decode.test.ts: `CAATC` shows the length message, and `GAAC` shows the
    unsupported-group message.
  - site.test.ts: the shared IDs and wrappers are in both pages.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] (manual) On `npm run dev`, encode `L’è bello… 5€`, copy the DNA, and decode it on the
      Decode page. The text is identical.

## Out of scope

- Error wording. It is already in `src/ui/messages.ts` (WP-004). If a message reads
  badly in context, note it in the completion notes rather than editing it.
- Letter-by-letter reveal and disabling the button: WP-006.
- The spinner or anything in `#middle`: WP-009.
- Any CSS: WP-007 / WP-008.

## Completion notes

**What was done**

- `decode/index.html`: added the same `.workspace` / `.pane` structure and IDs as
  `index.html`, with the label "DNA" on the input, placeholder "Paste DNA here (A, C, G, T)…"
  (U+2026 ellipsis, as on the Encode page), button "Decode" and output label "Message".
  The header, nav, `<h1>` and script tag are unchanged.
- `src/pages/decode.ts`: `mountDecodePage(doc: Document)`, a mirror of `encode.ts`. On
  success it sets `#output` to the text and clears and hides `#error`. On failure it clears
  `#output` and shows `decodeErrorMessage(result.error)` in `#error`. It never writes to
  `#input`. It takes no `options` argument yet; WP-006 adds that.
- `src/entry-decode.ts`: now has the same shape as `entry-encode.ts` (comment, import,
  `mountDecodePage(document)`). There are no styles to import yet.
- `src/pages/decode.test.ts` (jsdom, `loadPage`), 11 tests: the starting state, `Ciao`,
  `caat cggc` → `Ci`, the three error kinds (input kept, output empty, error shown), the
  error being hidden again after a fix, a stale result being cleared on failure, whitespace
  -only input → empty output with no error, a missing ID throwing, and the round trip
  through both real pages with `L’è bello… 5€`. I checked the code points in that test
  string: U+2019, U+00E8, U+2026, U+20AC. The error tests compare `#error` with
  `decodeErrorMessage({...expected error})` rather than repeating the wording. This also
  checks that the codec returned the expected error kind and details (`['X']`, `length: 5`,
  `['GAAC']`). The wording itself is covered by `messages.test.ts`.
- `src/site.test.ts`: both pages now run the "each shared ID exactly once" test (0
  skipped). Three tests are new, and each runs for both pages:
  - the shared IDs are in source order;
  - there is exactly one `div.workspace`, and the only `.pane`s are
    `section.pane.pane-input` and `section.pane.pane-output`, both direct children of it
    under `<main>`;
  - each shared ID sits in its wrapper (`#input`, `#action` and `#error` directly in the
    input pane, `#middle` directly in `.workspace`, `#output` directly in the output pane).

  These checks use a small tag walker (`parseElements`) that tracks nesting. `elementIds`
  now uses it too. The root-absolute `<a href="/…">` test and `parseAttributes` are
  unchanged (still double-quoted attributes only).
- `docs/architecture.md`: in "Pages and shared markup" and the layout line, recorded that
  `site.test.ts` now also checks order and wrappers, and that changing the shared
  structure means updating the expected paths in that test.

**Deviations**

- The WP-004 carry-forward said to set the Decode page's `ids` to `SHARED_IDS`. I removed
  the per-page `ids` field (and its `skipIf`) instead. Both pages must have the same shared
  IDs, so every check now uses `SHARED_IDS` directly. The result is the same: the test runs
  for both pages and nothing is skipped.
- The site checks go further than the package asked ("contain the `.workspace` and
  `.pane` wrappers"): they also check nesting, i.e. what sits inside which wrapper, as the
  architecture's "anything under a box goes inside its pane" rule requires. I broke the
  markup on purpose three times to check the new tests fail, then restored it each time
  (byte-identical, checked with `diff`): `#error` moved out of its pane, `#middle` moved
  after the output pane, and the `workspace` class removed. Each mutation failed the
  expected test.

**Acceptance results**

- `npm test`: 6 files, 128 tests passed, 0 skipped. By file: codec 62, decode 11, encode
  7, site 18 (9 per page), dom 3, messages 27.
- `npm run typecheck`: exit 0. `npm run build`: exit 0, and it emits
  `dist/decode/index.html` plus a `decode-*.js` chunk.
- (manual) Encode → copy → Decode in a browser: **not run**, because it needs a human with a
  browser. Automated substitute: a dev server was already running on :5173 (PID 63514, not
  started by me, left running). Against it, `/decode/` returned 200 with the five IDs, both
  wrappers, the new labels, the placeholder and the button text. `/src/entry-decode.ts`,
  `/src/pages/decode.ts`, `/src/codec/codec.ts`, `/src/ui/messages.ts` and
  `/src/ui/dom.ts` all returned 200, and `/decode/nope` returned 404. The jsdom round-trip
  test covers the same path as the manual check, minus the clipboard.

**Error wording in the Decode context** (wording is out of scope, so this is only
observed): all three messages read naturally on the Decode page, for example "DNA can only
use the letters A, C, G and T. This doesn't belong: X". Two small things a human may want to
look at:
- Lowercase input is reported in uppercase, so `CAAX hello` gives "These don't belong:
  X H E L O". The codec does this by design, but the user typed `hello`.
- If someone pastes plain text into the Decode box by mistake (e.g. `Ciao`), they get
  "These don't belong: I O". That is correct, but it doesn't hint that they may be on the
  wrong page.

**Read first was slightly incomplete**: I also read `src/entry-encode.ts` (to match the
entry's shape), `src/test/load-page.ts`, `tsconfig.json` (the lib is ES2022, so there is no
`findLastIndex`), and `package.json` / `vite.config.ts` (the scripts and the test
`include`). I didn't read `messages.ts`. To see the wording, I ran the messages through a
throwaway test file, which I deleted afterwards.

**For WP-006**: `mountDecodePage` has the success branch in one place (`output.value =
result.text`), and that is where the reveal goes. Add the `options` parameter
(`now` / `schedule`) there. The existing decode tests assume the output appears at once, so
they will need the fake clock, or must run the reveal to the end, once the reveal lands.


**Manual check (2026-11-29).** The user ran the `npm run dev` encode → copy → decode round trip with `L’è bello… 5€`, and it passed.
