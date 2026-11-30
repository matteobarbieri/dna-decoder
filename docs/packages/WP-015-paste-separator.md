# WP-015 — Ignore a pasted header above a `====` line

Status: in-progress
Depends on: WP-010
Phase: 5

## Goal

On the Decode page, a paste that has text above a separator line (a line of 4 or more `=`)
decodes only the DNA below the **last** separator. Errors mention only characters below it.
Input without a separator decodes exactly as before. `decode()` and the encoding rule are
untouched.

## Read first

- docs/product.md — section "Header above a separator" only (the rule, with an example)
- docs/architecture.md — sections Module boundaries and Conventions
- src/codec/codec.ts — the public API only (`decode`, `DecodeResult`)
- src/codec/codec.test.ts — test style only, don't read it all
- src/pages/decode.ts
- src/pages/decode.test.ts

## Deliverables

- `src/codec/extract.ts` — `export function extractDna(pasted: string): string`. A pure
  function: no DOM access, and it never throws.
  - Split lines on `\r\n`, `\r` or `\n`.
  - Find the **last** line whose content, with surrounding whitespace trimmed, matches
    `/^={4,}$/`.
  - Return everything after that line (with any line endings in it; `decode` ignores
    whitespace anyway). If no such line exists, return the input unchanged.
  - A short doc comment explains the rule and why the last separator wins (the header may
    contain its own `====` lines, and DNA can never contain `=`).
- `src/codec/extract.test.ts` — unit tests for every case listed under Acceptance.
- `src/pages/decode.ts` — in the click handler, `decode(input.value)` becomes
  `decode(extractDna(input.value))`. That's the only call site, and nothing else on the
  page changes.
- `src/pages/decode.test.ts` — the page-level tests listed under Acceptance, following the
  file's existing fake-clock pattern.
- `docs/architecture.md` — under Module boundaries, a short note: `src/codec/extract.ts`
  exports `extractDna`, the Decode page calls it on `#input`'s value before `decode`, and
  `decode` itself knows nothing about separators.

## Acceptance

- [ ] `npm test` passes, with no change to the existing tests, and including these
      `extractDna` tests:
  - with no separator, the input is returned unchanged (including an empty string);
  - `'header\n====\nCAAT'` → `'CAAT'`;
  - with several separators, the last one wins (`'a\n====\nb\n=====\nCAAT'` → `'CAAT'`);
  - `=====`, `==========` and `'  ====  '` (spaces around it) count as separators;
  - `===` (only 3) doesn't count, so the input is returned unchanged;
  - `see ==== below` (mid-line) doesn't count, so the input is returned unchanged;
  - `'==== x'` (other text on the line) doesn't count;
  - CRLF input (`'header\r\n====\r\nCAAT'`) → `'CAAT'`;
  - a separator as the last line (nothing after it) → `''`;
  - a separator as the first line → everything after it.
- [ ] Page tests in `src/pages/decode.test.ts`:
  - the input `'Some instructions\n\nAn url\n\nhttp://www.google.com/\n====\nCAATCGGCCGACCGTT'`
    reveals `Ciao` in `#output`, and `#error` stays hidden;
  - the input `'Some instructions\n\nAn url\n\nhttp://www.google.com/\n====\nGATTACTG'`
    shows the *unsupported groups* error (GATT = 0x8F, ACTG = 0x1E), **not** an invalid
    letters error about the header's letters. This proves the header was ignored;
  - in both cases `#input` keeps exactly what was pasted.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] (manual — user, `npm run dev`) Paste the header example from `docs/product.md` into
      Decode and confirm that `Ciao` reveals letter by letter.

## Out of scope

- Changing `decode()`, its error types, or the encoding rule.
- Making the Encode page produce headers or separators.
- Any UI hint, placeholder text or help copy about the separator format.
- Error wording changes (the open question in `progress.md` about plain text pasted into
  Decode stays open).
- Counters (WP-014): if WP-014 lands later, it decides whether its input counter counts the
  header. Not this package's concern.

## Completion notes

- `src/codec/extract.ts`: `extractDna` splits with a capturing `/(\r\n|\r|\n)/`, so even
  indices are lines and odd ones the breaks after them. It walks the lines from the end,
  and at the first one whose `trim()` matches `/^={4,}$/` it returns everything after
  that line's break, with the original line breaks kept. With no separator it returns
  `pasted` itself. It has a doc comment on the rule and on why the last separator wins.
  `trim()` also strips tabs and other Unicode whitespace, so `\t====\t` counts too. That
  matches the package ("surrounding whitespace trimmed"), and product.md says "spaces".
- `src/codec/extract.test.ts`: 22 tests, covering every case on the Acceptance list plus
  lone-CR endings, a trailing newline after a final separator, a paste that is only
  `====`, kept line breaks, `x ====`, `== ==`, and a later `=== ` line not hiding the real
  separator above it.
- `src/pages/decode.ts`: added the import, and `decode(input.value)` became
  `decode(extractDna(input.value))`. Nothing else changed.
- `src/pages/decode.test.ts`: added a nested `describe` with the two page tests from the
  Acceptance list (`Ciao` reveal with `#error` hidden, and the `unsupported-groups` error
  for `['GATT', 'ACTG']`). Both check that `#input` keeps the full paste. No existing
  lines were changed (diff is +31/-0). I checked that both new tests fail when the call
  site is reverted to `decode(input.value)`, then put the call back.
- `docs/architecture.md`: added a short paragraph under Module boundaries, after the codec
  rules.
- Tests: 144 in 7 files before, 168 in 8 files after (+22 extract, +2 page). `npm test`,
  `npm run typecheck` and `npm run build` all pass.
- Not run: the manual `npm run dev` paste check is left for the user.
- Deviations: none. The package was complete. Every file I needed was on the Read first
  list.
