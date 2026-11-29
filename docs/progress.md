# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 3 — Look and feel (in progress, 2 of 3 done). Phases 1 and 2 are done.
- In progress: none.
- Done: WP-001 to WP-008. The site is live at https://matteobarbieri.github.io/dna-decoder/
  and redeploys on every push to `main`. WP-003 to WP-008 are committed on
  `feat/wp-001-skeleton` (no upstream), not merged or pushed, so the live site lacks them.
- Next up: WP-009 Middle area: placeholder spinner and gif slot
  (`docs/packages/WP-009-decode-animation-slot.md`). First, the user should look at WP-007's
  and WP-008's manual checks in a real browser (see the entries below).
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## 2026-11-29 — WP-008 Pixel-art pastel theme — done

Self-hosted fonts and a pastel pixel theme. Fonts: `@fontsource/press-start-2p` for headings,
nav, labels and buttons, and `@fontsource/vt323` for body, text areas and `#error`; both
5.3.0. New files: `src/styles/fonts.css` (hand-written `@font-face`, latin and latin-ext,
woff2 only) and `src/styles/theme.css`. `index.css` imports them after `layout.css`.
No HTML changes.

Acceptance:
- `npm test` (144 passed), typecheck, build and the `BASE_PATH` woff2 listing pass. The
  built CSS points to 4 woff2 files under `/dna-decoder/assets/`, and the external-font grep
  prints nothing. The reviewer re-ran all of these.
- The four manual checks have **not yet been run by a human**. The reviewer ran them in
  headless Chrome on macOS and all held:
  - Glyphs: VT323 draws 119 of the 121 test characters. ‡ and ‰ fall back to Menlo.
  - Contrast: all text is at least 4.5:1 (the lowest is the disabled button at 4.61:1).
    Every ratio is recomputed and listed in the package notes.
  - No horizontal scroll at 375px or 320px.
  - The disabled Decode button is clearly different (grey, flat, `not-allowed`).
  - Not checked: iOS Safari, Android, Firefox, Windows (Consolas fallback).

Deviations:
- `fonts.css` replaces @fontsource's subset CSS. Those files have no `unicode-range`, so
  every page would download both subsets.
- latin-ext is needed for ƒ Š Ž š ž Ÿ †, but it only downloads when one of those
  characters is shown.
- Theme spacing is vertical rhythm only (`margin-block` and header padding), plus a flex
  row for the nav tabs. The reviewer confirmed the grid, panes and `#middle` are untouched.
- Body and error text use VT323, not the pixel font, so they stay readable.
- New "Fonts and theme" section in `docs/architecture.md`.

FOR-NEXT notes for WP-009 are in WP-008's Completion notes. In short:
- The spinner is an `<img>` SVG, so it can't read CSS variables. Hard-code the palette hex
  values in it.
- `--px` (4px) is the pixel unit.
- A new bordered element must be added to the shared box-shadow selector in `theme.css`.

Next: WP-009.

## 2026-11-29 — WP-007 Responsive layout — done

A shared, mobile-first layout in `src/styles/` (`index.css` imports `base.css`, then
`layout.css`). Both entry files import it, and the HTML is unchanged. From 720px wide it is
a three-column grid with a 160px middle column derived from `--anim-size`. Below 720px it is
one column in source order.

Acceptance:
- `npm test` (144 passed), typecheck and build pass. The reviewer re-ran all three. The
  built CSS gets the base path.
- The four devtools checks have **not yet been run by a human**. The reviewer measured them
  on the built site in headless Chrome, at 1280px and at 375px and 320px (sized iframes), and
  every criterion held: no horizontal overflow with 2000 DNA characters or a long error, and
  16px text areas. That is Chrome only, not iOS Safari.

Deviations:
- Small structural extras: a `[hidden]` rule, `text-size-adjust`, `overflow-wrap` on
  `.pane`, and `#error { margin: 0 }`.
- A Conventions bullet in architecture.md.
- Decided before the run: stylesheets are imported from the entry TS files, not linked
  in HTML.

Notes:
- Safari before 16.4 ignores the minified `(width>=720px)` query, so it shows the stacked
  layout on desktop. That layout still works.
- On phones an empty middle area leaves a 32px gap between the input and the output.

FOR-NEXT notes for WP-008 and WP-009 are in WP-007's Completion notes. One example: never set
a text area's font size below 16px, and don't use the `font:` shorthand on text areas.

Next: WP-008.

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

- **Keyboard focus after Decode (from WP-006, accessibility):** disabling the focused
  **Decode** button during the reveal drops keyboard focus to `<body>` in most browsers, so
  keyboard users must tab back after every decode. WP-008 didn't take it on, because it
  wasn't in its deliverables. Fix it in WP-009 (which already edits `mountDecodePage`'s
  disable/enable path) or a polish package, or accept it?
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
