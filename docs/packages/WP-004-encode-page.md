# WP-004 — Encode page end to end

Status: done
Depends on: WP-003
Phase: 2

## Goal

On the Encode page, typing a message and pressing **Encode** shows the DNA straight away
in the read-only output box. If the message has characters that can't be encoded, a
friendly error lists each one once, nothing is encoded, and the input is left untouched.
This package also writes the error wording for both pages. The page is still unstyled;
layout and look come in Phase 3. It also finishes two small test cleanups left over from
WP-003.

## Read first

- docs/architecture.md — sections Pages and shared markup, Module boundaries, Conventions
- docs/product.md — section "Core experience", the **Encoding** paragraph only
- index.html
- src/entry-encode.ts
- src/site.test.ts
- src/codec/codec.test.ts — lines ~115–125 (Greek case) and ~208–214 (NFC test) only

## Deliverables

- `index.html` — keep the header, nav and `<h1>`. Add the shared structure exactly as
  sketched in architecture.md ("Pages and shared markup"), including the `.workspace` div
  and both `.pane` sections:
  - in `.pane-input`: `<label for="input">Your message</label>`, then
    `<textarea id="input">` with a placeholder such as "Type or paste your message…",
    then `<button id="action" type="button">Encode</button>`, then
    `<p id="error" role="alert" hidden>`;
  - `<div id="middle">`, left empty;
  - in `.pane-output`: `<label for="output">DNA</label>`, then
    `<textarea id="output" readonly>`.
- `src/ui/dom.ts` — a typed lookup helper, e.g. `getById(root, id, HTMLTextAreaElement)`.
  It throws an `Error` naming the missing ID or the wrong element type.
- `src/ui/messages.ts` — **all** error wording for both pages, so WP-005 only has to
  wire it up:
  - `encodeErrorMessage(error: EncodeError): string`, producing exactly
    `These characters can't be encoded: 😀 ✓`. Characters are separated by single spaces,
    in the codec's order.
  - `decodeErrorMessage(error: DecodeError): string`. Use plain, friendly wording, for
    example:
    - invalid-letters: `DNA can only use the letters A, C, G and T. These don't belong: X 1`
    - bad-length: `This DNA has 14 letters, but every character uses exactly 4, so the total must be a multiple of 4. Check for a missing or extra letter.`
    - unsupported-groups: `Some groups of 4 letters don't stand for any character: GAAC AAAA`
  - A shared helper that shows invisible characters (control, format, and whitespace
    other than a plain space) as `U+XXXX`. Both message functions use it.
- `src/ui/messages.test.ts` — unit tests for all of the above, with one case per error
  kind.
- `src/test/load-page.ts` — `loadPage(relativePath)` replaces the jsdom document's content
  with the given HTML file from the project root. Scripts are not executed. Tests then
  call `mount…Page(document)`.
- `src/pages/encode.ts` — `mountEncodePage(doc: Document)`. A click on `#action` runs
  `encode(#input.value)`:
  - On success: set `#output.value` to the DNA, and clear and hide `#error`.
  - On failure: show `encodeErrorMessage(...)` in `#error` (unhidden), clear `#output`,
    and never touch `#input`.
- `src/pages/encode.test.ts` — jsdom (`// @vitest-environment jsdom`), using `loadPage('index.html')`.
- `src/entry-encode.ts` — call `mountEncodePage(document)`.
- `src/site.test.ts` — also assert that `index.html` contains the IDs `input`, `action`,
  `error`, `middle` and `output`. WP-005 extends this to the Decode page.
- `package.json` / `package-lock.json` — add `jsdom` as a devDependency.
- `src/codec/codec.test.ts` — two cleanups carried over from WP-003. Tests only: no
  codec behaviour changes.
  - In the NFC test (`encodes e + combining grave …`, around line 211), write both strings
    with `\u` escapes: `encode('e\u0300')` and `encode('\u00e8')`. Today they are literal
    UTF-8. An editor or tool that NFC-normalises source files would silently turn the test
    into a trivial `è` vs `è` comparison.
  - The comment at line 119 says the Greek case is "written as escapes", but line 120 is
    literal. Either write that string with escapes (`'\u0393\u03b5\u03b9\u03ac'`), or
    correct the comment.

## Acceptance

- [ ] `npm test` passes, including:
  - encode.test.ts: input `Ciao` + click gives `#output` = `CAATCGGCCGACCGTT` with
    `#error` hidden.
  - encode.test.ts: input `Ciao 😀 ✓` + click gives `#error` text
    `These characters can't be encoded: 😀 ✓`, `#input` still `Ciao 😀 ✓`, and `#output`
    empty.
  - encode.test.ts: after that failure, change the input to `Ciao` and click. The error
    is hidden and the DNA is shown.
  - messages.test.ts: `😀😀` is listed once, and U+0007 is shown as `U+0007`.
  - messages.test.ts: each of the three decode error kinds produces a non-empty message
    that names the offending letters, the letter count, or the groups.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] WP-003 test cleanups:
  - `grep -c 'encode(.e\\u0300.)' src/codec/codec.test.ts` prints `1` or more.
  - `grep -ci 'encode(.\\u00e8.)' src/codec/codec.test.ts` prints `1` or more.
  - Use these exact single-quoted BRE patterns. Do **not** use `grep -F "…̀…"`: on
    macOS it matches the literal unescaped character, so it passes on the unfixed file.
    Both patterns above print `0` on the file as it was at `c5cb1b8`.
  - `grep -c $'\xcc\x80' src/codec/codec.test.ts` prints `0`: no literal combining grave
    is left. Line 211 is its only occurrence today.
  - The comment at line ~119 is now true: the Greek string below it uses escapes, or the
    comment no longer claims it does.
  - The codec itself is unchanged:
    `git diff --exit-code c5cb1b8 -- src/codec/codec.ts src/codec/windows1252.ts` exits 0.
- [ ] (manual) On `npm run dev`, Encode page: `Ciao` gives `CAATCGGCCGACCGTT`; `hi 😀` shows
      the error and keeps `hi 😀` in the input.

## Out of scope

- The Decode page markup and wiring: WP-005. Only its error wording lands here.
- Any CSS or layout: WP-007 / WP-008.
- The Copy button, counters and "How it works": Phase 5.
- Keyboard shortcuts, and auto-encoding while typing. The spec says "presses Encode".
- Any other change under `src/codec/`, beyond the two test cleanups above.

## Completion notes

**What was done.**
- `index.html`: added `.workspace`, `.pane.pane-input` (label, `#input` with placeholder
  "Type or paste your message…" and `aria-describedby="error"` from the architecture table,
  `#action`, an empty `<p id="error" role="alert" hidden>`), an empty `#middle`, and
  `.pane.pane-output` (label "DNA", `#output readonly`). Header, nav and `<h1>` unchanged.
- `src/ui/dom.ts`: `getById(root, id, Type)`. `root` is any `NonElementParentNode` (Document
  or DocumentFragment). It throws `No element with id "x" found.` or
  `Element #x is a <div>, expected HTMLTextAreaElement.`
- `src/ui/messages.ts`: `showInvisibles(text)` (the shared helper, exported), plus
  `encodeErrorMessage` and `decodeErrorMessage`. "Invisible" means `\p{Cc}`, `\p{Cf}` or
  `\p{White_Space}`, except a plain space. The helper works per code point, so astral
  characters come out as e.g. `U+E0001`.
- `src/test/load-page.ts`: parses the file with `DOMParser`, removes every `<script>`, then
  swaps in the new `<html>` element with `document.replaceChild`.
- `src/pages/encode.ts`: `mountEncodePage(doc)` looks up the four elements up front, so
  broken markup throws at mount, then wires the click as specified.
- `src/entry-encode.ts`: now just calls `mountEncodePage(document)`. The placeholder
  `data-page` line is gone. `entry-decode.ts` is untouched.
- `src/site.test.ts`: added `SHARED_IDS` and a per-page `ids` field, plus a test that each
  ID occurs exactly once. The Decode page has `ids: []`, so the test is skipped there (it
  shows as 1 skipped). WP-005 sets it to `SHARED_IDS`. The ID scan reuses the existing
  double-quote-only `parseAttributes`. The root-absolute `href` test is unchanged.
- `src/codec/codec.test.ts`: the Greek `text` and both NFC strings are now `\u` escapes. No
  other lines changed.
- `jsdom` `^31.0.1` added as a devDependency. `docs/architecture.md` now records this, the
  `loadPage` usage, and the jsdom `URL` gotcha below.

**Deviations and additions (all small):**
- **Singular wording.** One entry gives `This character can't be encoded: 😀`,
  `This doesn't belong: X`, `A group of 4 letters doesn't stand for any character: AAAA`,
  and `This DNA has 1 letter, …`. Two or more entries give exactly the package's wording. I
  read "exactly `These characters …: 😀 ✓`" as fixing the format, not as asking for
  "These characters: 😀" when there is only one character. If the plural should always be
  used, it is a one-line change per message plus its test.
- **Extra test file** `src/ui/dom.test.ts`, which is not listed under Deliverables. It
  covers the two throw messages. `encode.test.ts` also has extra cases: initial state,
  clearing a stale result on failure, empty input, and the mount throwing on missing markup.
- **The jsdom `URL` gotcha.** Under `// @vitest-environment jsdom`,
  `new URL('../../', import.meta.url)` resolves to an `http:` URL, which I checked with a
  probe test, and `readFileSync` rejects it ("The URL must be of scheme file"). So
  `load-page.ts` uses `node:path` and `fileURLToPath` instead. `site.test.ts` runs in
  `node`, so its `new URL` use is fine.

**Acceptance results.**
- `npm test`: 5 files, 110 passed and 1 skipped (the Decode-page ID check, waiting for
  WP-005). All the named encode and messages cases are present and pass.
- `npm run typecheck`: exit 0. `npm run build`: exit 0.
- Greps: `encode(.e\\u0300.)` gives 1, `encode(.\\u00e8.)` gives 1, and `$'\xcc\x80'`
  gives 0. Against `c5cb1b8`'s copy of the file the same greps give 0, 0 and 1, so the
  patterns really tell the two versions apart. The Greek comment is now true.
  `git diff --exit-code c5cb1b8 -- src/codec/codec.ts src/codec/windows1252.ts` exits 0.
- The acceptance commands as written were correct this time. I found no copy mistakes.
- Manual `npm run dev` check: **not run**. That needs a browser and a human. The only
  smoke check done: the dev server served `/` with all five IDs, and
  `/src/entry-encode.ts` and `/src/pages/encode.ts` both returned 200.

**For WP-005.**
- `decodeErrorMessage` is ready. Wire it up the same way `encode.ts` does.
- `loadPage('decode/index.html')` works as-is.
- In `site.test.ts`, set the Decode page's `ids` to `SHARED_IDS` and drop the comment.
- Copy the Encode markup block. The input label/placeholder and output label will differ.
- New jsdom test files must not use `new URL(…, import.meta.url)` for file paths.

**Read first was a little short.** Besides the listed files I also read: the export lines
of `src/codec/codec.ts` (the handoff allowed this), `package.json` (a deliverable),
`vite.config.ts` and `tsconfig.json` (to check the test environment and typecheck scope),
and `decode/index.html` (a glance, not needed in the end).

**Flag.** jsdom 31 declares `engines.node` as `^22.22.2 || ^24.15.0 || >=26`, but
`package.json` says `>=22.12`. Local Node is 22.23.3. CI gets the latest 22.x through
`.nvmrc` (`22`), so both work today. On Node 22.12–22.22.1, `npm test` would be outside
jsdom's supported range. I left `engines` alone because it is out of scope.
