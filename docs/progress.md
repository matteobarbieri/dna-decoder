# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 2 — Working encoder and decoder (in progress). Phase 1 is done.
- In progress: none.
- Done: WP-001 to WP-005. The site is live at https://matteobarbieri.github.io/dna-decoder/
  and redeploys on every push to `main`. WP-003 and WP-004 are committed on
  `feat/wp-001-skeleton` (no upstream), not merged or pushed, so the live site lacks them.
  WP-005 is done but **not committed yet**.
- Next up: WP-006 Letter-by-letter decode reveal (`docs/packages/WP-006-decode-reveal.md`).
  Run `/next`.
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## 2026-11-29 — WP-005 Decode page with validation — done

Decode page wired: `decode/index.html` mirrors Encode's structure (labels "DNA" / "Message",
button "Decode"), `src/pages/decode.ts` (`mountDecodePage`), `src/pages/decode.test.ts`,
`src/entry-decode.ts`. Reviewer re-ran everything: `npm test` 128 passed / 0 skipped
(Decode ID check now runs), typecheck and build pass, round trip `L’è bello… 5€` exact
(code points verified), codec/messages files untouched, and eight deliberate breaks in a
throwaway copy each failed the expected tests. The user ran the manual `npm run dev`
round trip, and it passed.
Deviations: `site.test.ts` dropped the per-page `ids` field and uses `SHARED_IDS` directly,
and adds stricter nesting checks (`parseElements` regex tag walker, `SHARED_ID_PLACES`);
`docs/architecture.md` notes this. FOR-NEXT for WP-006 is in WP-005's Completion notes.
**For WP-007/WP-008:** adding any wrapper inside a pane (e.g. a button row around `#action`)
means updating `SHARED_ID_PLACES` in `site.test.ts`.
Next: WP-006.

---

## 2026-11-29 — WP-004 Encode page end to end — done

Encode page wired end to end: shared markup in `index.html`, `src/ui/dom.ts` (`getById`),
`src/ui/messages.ts` (wording for both pages + `showInvisibles`), `src/pages/encode.ts`,
`src/test/load-page.ts`, jsdom tests. Both WP-003 test cleanups landed; codec unchanged.
Reviewer re-ran everything: `npm test` 110 passed / 1 skipped (Decode IDs, waits for
WP-005), typecheck and build pass, all cleanup greps and the codec `git diff` pass.
The user ran the manual `npm run dev` check, and it passed.
Deviations: one-entry errors use singular wording ("This character can't be encoded: 😀"),
approved by the user and recorded in `product.md`; extra `src/ui/dom.test.ts`;
`load-page.ts` uses `fileURLToPath`, because `new URL(…, import.meta.url)` gives an
`http:` URL under jsdom; `docs/architecture.md` got jsdom notes. FOR-NEXT for WP-005 is in WP-004's Completion notes.
Next: WP-005.

---

## Phase 1 — Foundations — done (2026-11-29)

Phase 1 delivered a Vite 8 + TS 7 + Vitest 5 skeleton (Encode at `/`, Decode at `decode/`),
a GitHub Pages deploy that runs on every push to `main` (WP-002), and a pure-TS codec in
`src/codec/` with 220 characters and 62 tests (WP-003). All acceptance checks were
reviewer-verified, and the user checked the live nav in a browser. Details, deviations and
FOR-NEXT notes are in each package's Completion notes.

Carried forward:
- **WP-005:** keep the `site.test.ts` test that no `<a href="/...">` link is root-absolute,
  even if the ID/attribute scan moves to DOM parsing (today it only reads double-quoted
  attributes).
- **WP-005:** `invalid-letters` uppercases one code point at a time, so `CAAß` reports `ß`.
  A few characters still turn into letters the user never typed: `ı`→`I`, `ſ`→`S`, `µ`→`Μ`.
  Worth knowing when writing the decode error message.
- WP-003's acceptance checks had two bugs, fixed in the package file: the NFC check used a
  combining acute instead of a grave, and the purity grep matched `windows1252`. When
  writing later checks, expect that kind of mistake.

---

## Open questions

- **Raise `engines.node`?** jsdom 31 needs Node `^22.22.2 || ^24.15.0 || >=26`, but
  `package.json` says `>=22.12`. Local Node (22.23.3) and CI (latest 22.x) are fine today.
- **Small test cleanup, not in any package:** `src/ui/messages.test.ts` (lines ~12–15, 62)
  contains literal invisible characters (U+200B, U+FEFF, U+00A0, U+3000). These should be
  `\u` escapes. If an editor stripped them, the tests would fail loudly, not pass silently.
  WP-005 deliberately left it alone. Fold it into WP-006 (or another package), or leave it?
- Final decode gif: size/aspect ratio unknown until Matteo provides it. Placeholder
  spinner until then; middle area sized for ~96–128 px square.
- **Keep or drop** the "Versions" bullet WP-001 added to `docs/architecture.md`? Accurate but
  unrequested, and it pins major versions someone must keep current.
- **For WP-007:** architecture.md allows root-absolute stylesheet `<link>`s in HTML, but the
  Layout section says entry TS files import styles. Pick one when doing WP-007.
- **Decode error wording (from WP-005, product call):** (a) lowercase input is echoed in
  uppercase — `CAAX hello` gives "These don't belong: X H E L O"; (b) plain text pasted
  into the Decode box (e.g. `Ciao`) gives "These don't belong: I O" with no hint the user
  may be on the wrong page. Change either, or leave as is?
