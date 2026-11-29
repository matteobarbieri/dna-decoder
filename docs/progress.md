# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 3 — Look and feel (not started). Phases 1 and 2 are done.
- In progress: none.
- Done: WP-001 to WP-006. The site is live at https://matteobarbieri.github.io/dna-decoder/
  and redeploys on every push to `main`. WP-003 to WP-006 are committed on
  `feat/wp-001-skeleton` (no upstream), not merged or pushed, so the live site lacks them.
- Next up: WP-007 Responsive layout (`docs/packages/WP-007-responsive-layout.md`). Answer
  its open question (stylesheet `<link>` vs. TS import) first, then run `/next`.
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## Phase 2 — Working encoder and decoder — done (2026-11-29)

Both pages work end to end, unstyled: Encode (WP-004), Decode with validation (WP-005), and the
letter-by-letter decode reveal, held between 1 s and 5 s (WP-006). Final state: `npm test`
144 passed, typecheck and build pass, every package reviewer-verified, and the user ran each
manual `npm run dev` check. Details, deviations and FOR-NEXT notes are in each package's
Completion notes.

Carried forward:
- **WP-007/WP-008:** adding any wrapper inside a pane (e.g. a button row around `#action`)
  means updating `SHARED_ID_PLACES` in `site.test.ts`.
- **WP-009:** show and hide the spinner in `mountDecodePage`, next to where the button is
  disabled and `aria-busy` is set, and inside `onDone`. In tests, use
  `mountDecodePage(document, { now, schedule })` with `createFakeClock()` from
  `src/test/fake-clock.ts`, then `clock.runToEnd()`.
- **WP-012:** `mountDecodePage` does not keep the reveal's `{ cancel() }` handle, and
  `cancel()` deliberately skips `onDone`. Skipping needs the handle kept plus a "finish now"
  path. Also worth adding there: a test that the last `onUpdate` is the full text when
  `onDone` fires (the code does this today, but no test pins the order).
- In real time a reveal ends on the first frame at or after its target, so it can run one
  frame long (about 5012 ms for 500 characters). Fake-clock tests can't show this.

## Phase 1 — Foundations — done (2026-11-29)

Vite 8 + TS 7 + Vitest 5 skeleton (Encode at `/`, Decode at `decode/`), a GitHub Pages deploy
on every push to `main`, and a pure-TS Windows-1252 codec in `src/codec/` (220 characters).
Lesson that still applies: WP-003's own acceptance checks had bugs (wrong combining mark, an
over-broad grep). When writing later checks, expect that kind of mistake.

---

## Open questions

- **For WP-007 (decide before running it):** architecture.md allows root-absolute stylesheet
  `<link>`s in HTML, but the Layout section says entry TS files import styles. Pick one.
- **Keyboard focus after Decode (from WP-006, accessibility):** disabling the focused
  **Decode** button during the reveal drops keyboard focus to `<body>` in most browsers, so
  keyboard users must tab back after every decode. Fix it in a later package (e.g. WP-008 or a
  polish package), or accept it?
- **Decode error wording (from WP-005, product call):** (a) lowercase input is echoed in
  uppercase — `CAAX hello` gives "These don't belong: X H E L O"; (b) plain text pasted
  into the Decode box (e.g. `Ciao`) gives "These don't belong: I O" with no hint the user
  may be on the wrong page. Change either, or leave as is?
- **Small test cleanup, not in any package:** `src/ui/messages.test.ts` (lines ~12–15, 62)
  contains literal invisible characters (U+200B, U+FEFF, U+00A0, U+3000). These should be
  `\u` escapes. If an editor stripped them, the tests would fail loudly, not pass silently.
  WP-005 and WP-006 deliberately left it alone. Fold it into a later package, or leave it?
- **Raise `engines.node`?** jsdom 31 needs Node `^22.22.2 || ^24.15.0 || >=26`, but
  `package.json` says `>=22.12`. Local Node (22.23.3) and CI (latest 22.x) are fine today.
- **Keep or drop** the "Versions" bullet WP-001 added to `docs/architecture.md`? Accurate but
  unrequested, and it pins major versions someone must keep current.
- Final decode gif: size/aspect ratio unknown until Matteo provides it. Placeholder
  spinner until then; middle area sized for ~96–128 px square.
