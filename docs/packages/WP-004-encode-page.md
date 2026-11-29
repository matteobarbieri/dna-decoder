# WP-004 — Encode page end to end

Status: todo
Depends on: WP-003
Phase: 2

## Goal

On the Encode page, typing a message and pressing **Encode** shows the DNA straight away
in the read-only output box. If the message has characters that can't be encoded, a
friendly error lists each one once, nothing is encoded, and the input is left untouched.
This package also writes the error wording for both pages. The page is still unstyled;
layout and look come in Phase 3.

## Read first

- docs/architecture.md — sections Pages and shared markup, Module boundaries, Conventions
- docs/product.md — section "Core experience", the **Encoding** paragraph only
- index.html
- src/entry-encode.ts
- src/site.test.ts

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
- [ ] (manual) On `npm run dev`, Encode page: `Ciao` gives `CAATCGGCCGACCGTT`; `hi 😀` shows
      the error and keeps `hi 😀` in the input.

## Out of scope

- The Decode page markup and wiring: WP-005. Only its error wording lands here.
- Any CSS or layout: WP-007 / WP-008.
- The Copy button, counters and "How it works": Phase 5.
- Keyboard shortcuts, and auto-encoding while typing. The spec says "presses Encode".

## Completion notes

