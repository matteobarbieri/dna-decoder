# WP-003 — Codec: Windows-1252 ↔ DNA

Status: done
Depends on: WP-001
Phase: 1

## Goal

`src/codec/` implements `encode` and `decode` exactly per the fixed rule and the API in
`docs/architecture.md`, as pure TypeScript with no DOM. It is exhaustively unit-tested:
the product's example vectors, a round-trip of every supported character, and rejection
of every kind of bad input.

## Read first

- docs/architecture.md — sections Module boundaries, Data model: the encoding rule
- docs/product.md — section "The encoding rule" only
- src/site.test.ts — existing test style

## Deliverables

- `src/codec/windows1252.ts`:
  - The byte ↔ character mapping. Bytes `0x00–0x7F` and `0xA0–0xFF` map to the Unicode
    code point with the same value. Bytes `0x80–0x9F` use the table below.
  - Functions to look a character up as a supported byte, and a byte up as a supported
    character. Both return `undefined` when the input is unsupported.
  - `SUPPORTED_CHARS: readonly string[]`, the 220 supported characters in byte order. It
    is exported for the tests and for later UI.
- `src/codec/codec.ts` — `encode` / `decode` and the result types, exactly as specified in
  architecture.md (Module boundaries), including NFC normalisation, whitespace and case
  tolerance, the check order, and distinct first-seen error lists.
- `src/codec/codec.test.ts` — the tests listed under Acceptance.

Windows-1252 `0x80–0x9F` (byte → character, code point). The five bytes not listed
(`0x81 0x8D 0x8F 0x90 0x9D`) are **unused and unsupported**.

| Byte | Char | Code point | Byte | Char | Code point | Byte | Char | Code point |
|---|---|---|---|---|---|---|---|---|
| 80 | € | U+20AC | 89 | ‰ | U+2030 | 95 | • | U+2022 |
| 82 | ‚ | U+201A | 8A | Š | U+0160 | 96 | – | U+2013 |
| 83 | ƒ | U+0192 | 8B | ‹ | U+2039 | 97 | — | U+2014 |
| 84 | „ | U+201E | 8C | Œ | U+0152 | 98 | ˜ | U+02DC |
| 85 | … | U+2026 | 8E | Ž | U+017D | 99 | ™ | U+2122 |
| 86 | † | U+2020 | 91 | ‘ | U+2018 | 9A | š | U+0161 |
| 87 | ‡ | U+2021 | 92 | ’ | U+2019 | 9B | › | U+203A |
| 88 | ˆ | U+02C6 | 93 | “ | U+201C | 9C | œ | U+0153 |
|  |  |  | 94 | ” | U+201D | 9E | ž | U+017E |
|  |  |  |  |  |  | 9F | Ÿ | U+0178 |

The supported set is `0x09`, `0x0A`, `0x20–0x7E`, and `0x80–0xFF` minus the five unused
bytes. That is 2 + 95 + 27 + 96 = **220** characters.

## Acceptance

- [x] `npm test` passes, and `src/codec/codec.test.ts` contains at least these cases:
  - **Vectors:** encode `C`→`CAAT`, `i`→`CGGC`, `a`→`CGAC`, `o`→`CGTT`, `è`→`TGGA`,
    `’`→`GCAG`, `€`→`GAAA`, newline→`AAGG`, `Ciao`→`CAATCGGCCGACCGTT`. Each also decodes
    back.
  - **Supported set:** `SUPPORTED_CHARS.length === 220`. Every entry round-trips on its
    own. The whole set joined into one string round-trips, and its DNA length is
    `4 × 220`.
  - **Exhaustive bytes:** for all 256 four-letter groups, `decode(group).ok` is true
    exactly when the byte is in the supported set.
  - **Real messages:** `L’è bello… 5€` round-trips exactly. A message containing a
    newline and a tab round-trips exactly.
  - **Encode rejections** (no DNA returned): `😀✓😀` gives `chars` `['😀', '✓']`;
    `Привет`, `Γειά`, and `你好` are rejected; so are U+0000, U+0007, U+000D (CR) and
    U+007F; so are U+0081 and U+009D (C1 controls sitting at the unused positions); and
    `Ciao 😀` is rejected as a whole.
  - **Decode rejections:**
    - invalid-letters: `CAAX` gives `['X']`, `CA1T` gives `['1']`, and `CAXX` lists `X`
      once.
    - bad-length: `CAA` gives length 3, and `CAAT C` gives length 5.
    - unsupported-groups: the unused slots `GAAC` (0x81), `GATC` (0x8D), `GATT` (0x8F),
      `GCAA` (0x90) and `GCTC` (0x9D); the control bytes `AAAA` (0x00), `AATC` (0x0D)
      and `CTTT` (0x7F); `GAACGAAC` lists `GAAC` once.
    - Check order: `CAX` reports invalid-letters, not bad-length.
  - **Tolerance:** `caat cggc` and `CAAT\nCGGC\t` both decode to `Ci`.
  - **NFC:** `encode('e\u0300')` (e + combining grave) equals `encode('\u00E8')`
    (precomposed è), both `TGGA`.
  - **Empty:** `encode('')` is `{ ok: true, dna: '' }`, and `decode(' \n ')` is
    `{ ok: true, text: '' }`.
- [x] `npm run typecheck` passes.
- [x] The codec is pure: `grep -rnE "(^|[^[:alnum:]_])(document|window)([^[:alnum:]_]|$)|from '\.\./(ui|pages)" src/codec`
      prints nothing. (Whole-word match: the original `document|window` pattern also matched
      the required file name `windows1252`, so it could never pass.)

## Out of scope

- User-facing error wording: WP-004 / WP-005 (`src/ui/messages.ts`).
- Any UI or DOM code.
- Changing the bit mapping or charset. This is never allowed.

## Completion notes

**Done.**
- `src/codec/windows1252.ts`: the hand-written `0x80–0x9F` table (27 entries, the 5 unused
  bytes absent), a `supportedCodePoint(byte)` rule for the supported ranges, and maps built
  from it. Exports `charToByte(char): number | undefined`,
  `byteToChar(byte): string | undefined` and the frozen `SUPPORTED_CHARS` (220, byte order).
- `src/codec/codec.ts`: `encode` / `decode` and the five result/error types, exactly as in
  architecture.md. `encode` NFC-normalises, iterates by code point, and is all-or-nothing.
  `decode` strips `/\s/`, then checks invalid letters → bad length → unsupported groups. The
  error lists are `Set`s, so entries are distinct and in first-seen order.
- `src/codec/codec.test.ts`: 62 tests covering every listed case, plus a few extras: the
  `SUPPORTED_CHARS` byte order; a cross-check of every supported byte against Node's WHATWG
  `TextDecoder('windows-1252')`, used as an independent oracle in the test only; each
  supported group decoding to the right character; lowercase / emoji / `ß` invalid letters;
  bad length reported before unsupported groups; and a mixed-case multi-group rejection. The
  test file restates the supported-byte rule and the base mapping itself instead of reusing
  the module's.

**Acceptance results.**
- `npm test`: pass. 2 files, 72 tests (62 in `codec.test.ts`, 10 in `site.test.ts`).
- `npm run typecheck`: pass (exit 0, TypeScript 7, no pin needed). `npm run build` also
  passes.
- Purity grep: **fails as written, and cannot pass.** `grep -rnE "document|window|…"` matches
  the substring `window` in `windows1252` and `windows-1252`. Those hits are the import
  `from './windows1252'` (the file name this package mandates), one doc comment, and the
  test's `TextDecoder('windows-1252')`. The code has no `document` or `window` reference and
  no `../ui` or `../pages` import. A whole-word version prints nothing (exit 1):
  `grep -rnE "(^|[^[:alnum:]_])(document|window)([^[:alnum:]_]|$)|from '\.\./(ui|pages)" src/codec`.
  Suggested fix for the criterion: use that whole-word pattern.

**Deviations / decisions.**
- Invalid-letter reporting: each code point is uppercased on its own and reported in
  uppercase (`caxx` → `['X']`), matching "uppercases before checking". Uppercasing the whole
  string first would turn `ß` into `SS` and report a letter the user never typed, so a
  character whose uppercase is several code points is reported as typed (`ß` → `['ß']`). The
  validity result is identical either way: no code point except `a c g t` uppercases to
  A/C/G/T (checked over all code points while implementing). Recorded in architecture.md
  (Codec rules). `windows1252.ts`'s layout line there now names its exports.
- I also read `package.json`, `tsconfig.json` and `vite.config.ts`, which are not in
  **Read first**, to check the scripts and the test environment. Nothing in them needed
  changing.

**For WP-004.**
- Import from `src/codec/codec.ts` (`encode`, `decode`, types). `SUPPORTED_CHARS`,
  `charToByte` and `byteToChar` are in `src/codec/windows1252.ts` if the UI needs them.
- `invalid-letters` and `unsupported-chars` entries can be invisible characters, for
  example `'\r'`, `'\u0000'`, `'\u0081'` or `'​'` (zero-width space, which `/\s/` does
  not strip). Per the conventions, `messages.ts` must show those as `U+XXXX`.
- `unsupported-groups` entries are always uppercase 4-letter strings. `bad-length.length`
  is never a multiple of 4.
- CR (`\r`) is rejected by `encode`. Textarea values use `\n`, but a test that passes
  `'\r\n'` straight to `encode` gets `unsupported-chars: ['\r']`.

