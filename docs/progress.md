# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 2 — Working encoder and decoder (not started). Phase 1 is done.
- In progress: none
- Done: WP-001, WP-002, WP-003. The site is live at https://matteobarbieri.github.io/dna-decoder/
  and redeploys on every push to `main`. WP-003 (codec) is committed on
  `feat/wp-001-skeleton` but not yet merged to `main` or pushed.
- Next up: WP-004 Encode page (`docs/packages/WP-004-encode-page.md`). Run `/next`.
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## Phase 1 — Foundations — done (2026-11-29)

Phase 1 delivered a Vite 8 + TS 7 + Vitest 5 skeleton (Encode at `/`, Decode at `decode/`),
a GitHub Pages deploy that runs on every push to `main` (WP-002), and a pure-TS codec in
`src/codec/` with 220 characters and 62 tests (WP-003). All acceptance checks were
reviewer-verified, and the user checked the live nav in a browser. Details, deviations and
FOR-NEXT notes are in each package's Completion notes.

Carried forward:
- **WP-004:** import `encode`/`decode` and the types from `src/codec/codec.ts`. Error
  entries can be invisible characters (`\r`, `\u0000`, `\u0081`, zero-width space), so
  `messages.ts` must show them as U+XXXX. `encode` rejects CR, so `\r\n` gives `['\r']`.
  Textarea values contain `\n` only.
- **WP-004:** the `site.test.ts` regex only matches double-quoted attributes. If it moves to
  DOM parsing, keep the test that no `<a href="/...">` link is root-absolute.
- **WP-005:** `invalid-letters` uppercases one code point at a time, so `CAAß` reports `ß`.
  A few characters still turn into letters the user never typed: `ı`→`I`, `ſ`→`S`, `µ`→`Μ`.
  Worth knowing when writing the decode error message.
- WP-003's acceptance checks had two bugs, fixed in the package file: the NFC check used a
  combining acute instead of a grave, and the purity grep matched `windows1252`. When
  writing later checks, expect that kind of mistake.

---

## Open questions

- **WP-003 test cleanups (not in any package):** in `src/codec/codec.test.ts`, the NFC test
  (around lines 211–212) uses literal UTF-8 for `e`+U+0300 and U+00E8 instead of `\u`
  escapes. An editor or tool that NFC-normalises source files would silently turn it into a
  trivial `è === è` check. The comment at line 119 also wrongly says the Greek case is
  "written as escapes". The tests are correct today. Decide: add these two fixes to
  WP-004's scope, or make them a tiny chore package.
- Final decode gif: size/aspect ratio unknown until Matteo provides it. Placeholder
  spinner until then; middle area sized for ~96–128 px square.
- **Keep or drop** the "Versions" bullet WP-001 added to `docs/architecture.md`? Accurate but
  unrequested, and it pins major versions someone must keep current.
- **For WP-007:** architecture.md allows root-absolute stylesheet `<link>`s in HTML, but the
  Layout section says entry TS files import styles. Pick one when doing WP-007.
