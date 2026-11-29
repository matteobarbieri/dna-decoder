# WP-005 — Decode page with validation

Status: todo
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

