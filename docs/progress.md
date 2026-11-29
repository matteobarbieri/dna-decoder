# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 3 — Look and feel is done. Phase 4 (Launch) is next. Phases 1–3 are done.
- In progress: none.
- Done: WP-001 to WP-009. The site is live at https://matteobarbieri.github.io/dna-decoder/
  and redeploys on every push to `main`. WP-003 to WP-009 are committed on
  `feat/wp-001-skeleton` and pushed (2026-11-29). They are in draft PR #1 to `main`
  (https://github.com/matteobarbieri/dna-decoder/pull/1). Until it is merged, the live site
  stays at WP-002 (skeleton only).
- Next up: WP-010 Launch check on the live site (`docs/packages/WP-010-launch-check.md`).
  It checks the live site, so PR #1 must be merged first. Marking it ready and merging is a
  user step. The manual browser checks from WP-007, WP-008 and WP-009 passed (user,
  2026-11-29), so nothing else is blocking the merge.
- Decided 2026-11-29: keyboard focus dropping to `<body>` when Decode is disabled is left
  for a later polish package (see roadmap → Deferred). WP-009 left it alone.
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## 2026-11-29 — Manual checks for WP-007 to WP-009 — passed

The user ran all 10 manual browser checks from WP-007, WP-008 and WP-009 on `npm run dev`
in a desktop browser, using devtools sizes (1280×800 and 375×667). All passed. The results
are in each package's Completion notes. Real phones, Safari and Firefox are left to WP-010.

## 2026-11-29 — WP-009 Middle area: placeholder spinner and gif slot — done

A placeholder spinner, `src/assets/decode-animation.svg`: a ring of pixel squares animated
inside the SVG, with the palette hex values hard-coded. `src/ui/decode-animation.ts` holds
the only reference to the asset. It shows the spinner in `#middle` when a reveal starts and
removes it in `onDone`. The idle arrow is CSS only (`#middle:empty::before` in `theme.css`)
and shows at desktop widths only.

Acceptance:
- `npm test` (144 passed), typecheck, build and the one-reference grep (prints `1`) pass.
  The new assertions catch breakage: removing the show call fails 2 tests and removing the
  hide call fails 3. The reviewer re-ran all of these.
- The gif-swap rehearsal passed and left no trace. The reviewer confirmed byte-identical
  files and an unchanged `git status`. The 43-byte gif is inlined as a data URL. With
  `--assetsInlineLimit 0`, it lands in `dist/assets/` under the base path.
- The two manual checks have **not yet been run by a human**. Both agents ran them in
  headless Chrome (1280px and 375px, on the dev server and on a base-path preview build),
  and every criterion held. Not checked: Safari, Firefox, real phones.

Deviations:
- The "Decoding…" alt text is a constant in `decode-animation.ts`, not in `messages.ts`.
  This exception is recorded in `docs/architecture.md`.
- `showDecodeAnimation` does nothing if the spinner is already showing.
- `docs/architecture.md` gained more than the gif-swap fix: the show/hide API, notes on the
  SVG and on inlining, and an "Idle arrow" bullet. The reviewer found it accurate.

FOR-NEXT notes are in WP-009's Completion notes. In short:
- `#middle` must stay exactly `<div id="middle"></div>`, with no whitespace inside, in both
  HTML files. Otherwise the idle arrow never shows.
- Comments inside the SVG must never contain `--`, or the image fails to load.

Next: WP-010.

## Phase 3 — Look and feel — done (2026-11-29)

Three packages: a responsive layout (WP-007: three columns from 720px, stacked below), a
pixel-art pastel theme with self-hosted Press Start 2P and VT323 fonts (WP-008), and the
spinner slot (WP-009). All were reviewer-verified, and `npm test` passes (144 tests). The
user ran the manual checks for all three on 2026-11-29 (desktop browser, devtools sizes),
and all passed. Details, deviations and FOR-NEXT notes are in each package's Completion notes.

Carried forward:
- Safari before 16.4 ignores the minified `(width>=720px)` query, so it shows the stacked
  layout on desktop. That layout still works.
- VT323 lacks ‡ and ‰. Those two fall back to the system monospace font.
- Never set a text area's font size below 16px, and don't use the `font:` shorthand on text
  areas. A new bordered element must be added to the shared box-shadow selector in
  `theme.css`.
- `fonts.css` replaces @fontsource's subset CSS to keep `unicode-range`, so the latin-ext
  fonts only download when a character needs them.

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

- **Phone layout shift during a decode (from WP-009, polish/product call):** below 720px,
  `#middle` grows from 0 to 128px when the spinner appears. The output box drops about
  128px and jumps back up when the reveal ends. The WP-007 layout works this way by design.
  Reserve the space, overlay the spinner, or accept it?
- **Reduced motion (from WP-009, accessibility):** the spinner ignores
  `prefers-reduced-motion` and runs at 8 steps a second. Show a static frame for
  reduced-motion users in a polish package, or accept it?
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
