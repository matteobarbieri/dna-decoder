# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 4 — Launch is done, and v1 is live. Phase 5 (nice-to-haves, all optional) is next.
- In progress: nothing. WP-020 (always-visible box scrollbars, output follows the reveal)
  is done and committed on the local branch `feat/box-scrollbars-autoscroll`, which is
  stacked on `feat/lab-table-slower-reveal` (WP-018, WP-019) → `feat/decode-home-page`
  (WP-016, WP-017) → `feat/decode-paste-separator` (WP-015) → `chore/wp-010-launch-check`.
  None of these are pushed yet.
- Done: WP-001 to WP-010, and WP-015 to WP-020. The live site https://matteobarbieri.github.io/dna-decoder/
  serves the full app. It redeploys on every push to `main`.
- **Not pushed:** WP-010's changes (README.md, a meta description on each page, docs) are
  committed on the local branch `chore/wp-010-launch-check`. To get the README and meta
  tags live, the user pushes it, opens a PR to `main` and merges it.
- Next up: WP-011 Copy button under the output box. WP-011 to WP-014 are independent, so
  any of them can be skipped or reordered. WP-012 (skip the reveal) matters more now that
  a long reveal can take 30 s. Before starting one, re-check it against the code as it
  actually landed.
- Decided 2026-11-29: keyboard focus dropping to `<body>` when Decode is disabled is left
  for a later polish package (see roadmap → Deferred).
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## 2026-11-30 — Box scrollbars and auto-scroll — WP-020 done

New scope from the user: scrollbars in the boxes should always be visible, so a long text
isn't missed, and the Decode output should scroll along as the reveal types.
`product.md` was updated first. The orchestrator chose the defaults below without asking,
and flagged them to the user:
- `overflow-y: scroll`, so the track always shows and the text doesn't reflow when overflow
  starts.
- Following stops if the reader scrolls up, and resumes at the bottom.
- No workaround for browsers that can't force a scrollbar (iOS Safari, Firefox on macOS
  overlay mode).

**What landed.**
- A pixel scrollbar on `.pane textarea`, both boxes on both pages: 16px, lavender track,
  pink bevelled thumb, butter on hover and drag. It is drawn with `::-webkit-scrollbar`.
  Firefox gets `scrollbar-color` only inside `@supports not selector(::-webkit-scrollbar)`,
  because of the Chrome 121 trap (see architecture.md → Scrollbars).
- `src/ui/follow-scroll.ts` (`updateFollowing`). The reveal's `onUpdate` writes `#output`
  through it, so the box sticks to the bottom unless the reader has scrolled up. It
  restores the scroll position if setting `value` resets it.

**Checks.** Reviewer PASS: 207 tests (17 new), typecheck and build pass. Mutation runs show
the new tests catch a bypassed helper and a missing scroll restore. In headless Chrome at
1280px and 390px:
- both boxes show the 16px styled track before any scrolling, with no sideways scroll;
- a 120-character reveal stayed pinned to the bottom on every frame;
- scrolling up held the position, and scrolling back down resumed following.

Headless Chrome only has classic scrollbars, so the macOS overlay case, Safari, Firefox and
real phones are untested. The acceptance criterion for `border-radius` was wrong: its grep
also matched an existing comment. It was reworded to check only added lines.

The user checked it in `npm run dev` on a Mac ("checked, it works"), so WP-020 is `done`.

## 2026-11-30 — Lab table and slower reveal — WP-018 and WP-019 done

New scope from the user. A random pixel-art lab table now sits under "DNA Decoder" on both
pages, and the decode reveal is half as fast. `product.md` was updated first. The user chose
both pages for the table. For the speed, they chose 100 ms per character, the minimum kept
at 1 s, and the cap raised from 5 s to 30 s.

**WP-018 (lab table):** the user's sheet was moved to `src/assets/lab-tables.png` (8×8
tiles of 32px). It is shown at 128px, pixelated, as a CSS background. `src/ui/lab-table.ts`
picks the tile on every load through `--lab-col` and `--lab-row`. The table is hidden with
`visibility` until a tile is picked, so nothing shifts. The `.site-name` bottom margin went
from 20px to 8px. Reviewer PASS: 189 tests, typecheck, build, and the base-path build
(`/dna-decoder/assets/lab-tables-*.png`). In headless Chrome at 1280px and 390px, every one
of the 64 tiles drew pixel-exact, the table was centered, nothing shifted, and nothing
scrolled sideways. The shared chunks are now named `lab-table-<hash>.*`, which is cosmetic.

**WP-019 (slower reveal):** `CHAR_DELAY_MS` went from 50 to 100 and `MAX_REVEAL_MS` from
5000 to 30000. The old test "500 characters in 5 s, several per frame" was split in two,
because both claims can't hold any more. A mutation run showed the split still catches the
same bugs. Reviewer PASS: 190 tests, typecheck, build. Real-time runs in headless Chrome:
`Ciao` took 1011 ms, 40 characters took 4011 ms and 500 characters took 30009 ms. The
spinner showed throughout each run and was gone at the end.

The user checked both in `npm run dev` ("checked, it works"), so both are `done`.

## 2026-11-30 — Decode as home page — WP-016 and WP-017 done

New scope from the user. Decode becomes the home page at the root, and Encode moves to
`encode/`. The old `decode/` URL redirects to the root. The nav and the page `<h1>` are
commented out, so Encode is reached by URL only. "DNA Decoder" is centered, and the action
button gets bigger, on its own centered row below both boxes (between input and output on
phones). `product.md` is updated to match. Two packages: WP-016 (routing) and WP-017
(layout).

WP-016 is reviewer-verified (PASS, 176 tests, both builds). Its manual check was batched
with WP-017's, since WP-017 builds on WP-016's files.

WP-017 is reviewer-verified too (PASS, 176 tests, build). The reviewer also checked the
built site in headless Chrome at 1280px and 390px: title centered, button 24px and
centered below both boxes (between input and output on phones), error under it, reveal
and spinner fine, no sideways scroll. What's left for both: the user's `npm run dev` look.
The user checked it in `npm run dev` ("checked, it works"), so both are `done`. Cosmetic note:
a long error on desktop spans the full width with left-aligned wrapped lines.

## 2026-11-30 — WP-015 paste separator — done

The user ran the manual paste check, and it passed.

What changed: on Decode, the new `extractDna()` in `src/codec/extract.ts` drops everything up
to the last line made only of 4+ `=`. `decode()` itself is untouched. Results: `npm test`
168 passed (was 144), typecheck and build pass, and an independent reviewer gave a PASS.

Deviation: `trim()` treats any Unicode whitespace around `====` as padding, including NBSP
and BOM. That is harmless, and `product.md` now says "spaces or tabs".

## Phase 4 — Launch — done (2026-11-30)

WP-010 added `README.md` and a one-sentence meta description on each page. The final titles
were already in place. Tests (144), typecheck and both builds pass, and the live JS/CSS is
byte-identical to a local base-path build. Two separate agent runs in headless Chrome
passed desktop checks 1–7 on the live URL. The user then tested the live site and signed
off ("I tested it enough, I'd say it works"), without per-item results or device names. So
real-phone coverage rests on that sign-off, and the WP-010 checklist stays blank.

Carried forward:
- `/favicon.ico` returns a 404 at the domain root. It's harmless, and a favicon was out of
  scope for v1.

## Phase 3 — Look and feel — done (2026-11-29)

Three packages: a responsive layout (WP-007: three columns from 720px, stacked below), a
pixel-art pastel theme with self-hosted Press Start 2P and VT323 fonts (WP-008), and a
placeholder pixel spinner in a gif-ready `#middle` slot (WP-009). All were
reviewer-verified. The user ran the manual checks for all three on 2026-11-29 (desktop
browser, devtools sizes), and all passed. Details, deviations and FOR-NEXT notes are in
each package's Completion notes.

Carried forward:
- `#middle` must stay exactly `<div id="middle"></div>`, with no whitespace inside, in both
  HTML files. Otherwise the idle arrow (`#middle:empty::before`, desktop only) never shows.
- Comments inside the spinner SVG must never contain `--`, or the image fails to load.
- `src/ui/decode-animation.ts` holds the only reference to the spinner asset. Its
  "Decoding…" alt text is a constant there, not in `messages.ts`. This exception is
  recorded in architecture.md.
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
- Adding any wrapper inside a pane (e.g. a button row around `#action`) means updating
  `SHARED_ID_PLACES` in `site.test.ts`.
- The spinner is shown and hidden in `mountDecodePage`, next to where the button is
  disabled and `aria-busy` is set, and inside `onDone`. In tests, use
  `mountDecodePage(document, { now, schedule })` with `createFakeClock()` from
  `src/test/fake-clock.ts`, then `clock.runToEnd()`.
- **WP-012:** `mountDecodePage` does not keep the reveal's `{ cancel() }` handle, and
  `cancel()` deliberately skips `onDone`. Skipping needs the handle kept plus a "finish now"
  path. Also worth adding there: a test that the last `onUpdate` is the full text when
  `onDone` fires (the code does this today, but no test pins the order).
- In real time a reveal ends on the first frame at or after its target, so it can run one
  frame long (about 5030 ms for 500 characters on the live site). Fake-clock tests can't
  show this.

## Phase 1 — Foundations — done (2026-11-29)

Vite 8 + TS 7 + Vitest 5 skeleton (Encode at `/`, Decode at `decode/`), a GitHub Pages deploy
on every push to `main`, and a pure-TS Windows-1252 codec in `src/codec/` (220 characters).
Lesson that still applies: WP-003's own acceptance checks had bugs (wrong combining mark, an
over-broad grep). When writing later checks, expect that kind of mistake.

---

## Open questions

- **Lab table sprite fleck (from WP-018, art):** tile 25 (row 3, column 1) has a 3×1 grey
  fleck on its bottom row. It's the top of the smoke plume from tile 33 below, which crosses
  the line between the two squares. When tile 25 comes up (1 load in 64), a 12×4px fleck
  shows at the table's bottom right. Touch up the sheet, skip tile 25, or accept it?
- **Stale docs sentence (from WP-019, tiny):** `docs/architecture.md` → Decode reveal still
  says "Long messages show several characters per frame". With the 30 s cap, that is now
  true only above about 1,900 characters. Fix it in the next docs pass.

- **`====` used as a footer (from WP-015, product call):** if a paste has a `====` line
  *below* the DNA (`CAAT…\n====`), everything above it is dropped. The output stays blank,
  and no error says why. This follows the spec ("nothing after the separator behaves like
  an empty box"). Show a hint such as "No DNA found after the ==== line", or accept it?
- **Sticky hover on phones (from WP-010, polish):** `theme.css` styles
  `button:not(:disabled):hover` and `nav a:hover` without an `@media (hover: hover)` guard.
  In 390px Chrome emulation the Encode button stayed butter yellow after a tap. The user
  didn't mention it at the WP-010 sign-off. It's cosmetic. Add the guard in a later polish
  package (a tiny change), or accept it?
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
