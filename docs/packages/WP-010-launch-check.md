# WP-010 — Launch check on the live site

Status: done
Depends on: WP-002, WP-009
Phase: 4

## Goal

Every must-have is verified against the success criteria in `docs/product.md`, on the
deployed site and on real phones, and the results are recorded. The pages get final
titles and descriptions, and a short README tells a newcomer what this is, where it
lives, and how to run it.

## Read first

- docs/product.md — sections Requirements (Must have) and Success criteria
- docs/architecture.md — sections Deploy, How to run it, Decode animation slot and the gif swap
- index.html
- decode/index.html
- CLAUDE.md — the Commands line

## Deliverables

- `README.md` — one short paragraph on what the site is, the live URL, the commands (copied
  from architecture.md), and a pointer to architecture.md for the gif swap. Keep it under
  about 40 lines.
- `index.html`, `decode/index.html` — final `<title>` values ("DNA Decoder — Encode" /
  "DNA Decoder — Decode") and a one-sentence `<meta name="description">` on each page.
- **This package's Completion notes** — each success criterion below as pass or fail, with
  device and browser names for the phone checks. The orchestrator summarises them into
  `docs/progress.md`.
- **Small fixes only.** A defect found during the check may be fixed here if the fix is
  small and local (roughly 30 changed lines in total). Anything bigger becomes a new `todo`
  package in roadmap.md and is noted in the completion notes; it is not fixed here.

## Acceptance

- [ ] `npm test`, `npm run typecheck`, `npm run build` and
      `BASE_PATH=/dna-decoder/ npm run build` all pass.
- [ ] The live site serves both pages: `curl -sf https://<user>.github.io/<repo>/` and
      `curl -sf https://<user>.github.io/<repo>/decode/` succeed. The URL is in
      architecture.md's Deploy section.
- [ ] (manual — user, live URL, desktop browser)
  1. On Encode, `Ciao` gives `CAATCGGCCGACCGTT`.
  2. Decoding that reveals `Ciao` letter by letter. The spinner is visible during the
     reveal and disappears afterwards, and the button is disabled during it.
  3. `L’è bello… 5€` encodes, and the DNA pasted into Decode gives it back exactly.
  4. A 500-character message decodes, and its reveal finishes within about 5 s.
  5. `hi 😀` on Encode and `CAAX` on Decode each show a friendly error. The input is kept.
  6. The boxes are side by side, with the middle area between them.
  7. Opening `<url>/decode/` directly, and refreshing it, works.
- [ ] (manual — user, live URL, iPhone Safari **and** Android Chrome)
  8. The layout is stacked (input, button, middle, output), with no horizontal scrolling.
  9. Tapping a text box does not zoom the page.
  10. Accented characters and `€ ’ …` render correctly in both boxes.
  11. Criteria 1–3 work on the phone.
- [ ] All results are recorded in this package's Completion notes.

## Out of scope

- The nice-to-haves: Phase 5.
- New features, a favicon, social preview images, and analytics.
- Larger fixes. Log them as new packages instead.

## Completion notes

**What was done (2026-11-30, implementer agent).**
- `README.md` (new, 31 lines): one paragraph on what the site is, the live URL, the
  commands copied from architecture.md "How to run it", a line on the deploy workflow, and
  pointers to product.md and to architecture.md's gif-swap section.
- `index.html`, `decode/index.html`: the `<title>`s were already the final values ("DNA
  Decoder — Encode" / "DNA Decoder — Decode"), so they are unchanged. Added one
  `<meta name="description">` to each, right after the title. `#middle` is untouched
  (still `<div id="middle"></div>`).
- No defects were found, so no fixes were made and no new packages are needed.
- Nothing is committed. The meta descriptions and README reach the live site only after
  they are committed and merged to `main`.

**Live deploy status.** The live site serves the merged app (PR #1, commit e33dc01), not
the WP-002 skeleton. The Deploy run for e33dc01 (run 46311445909, 2026-11-29 21:18 UTC)
succeeded. Both live pages reference `/dna-decoder/assets/…` bundles, and the four
JS/CSS files downloaded from the live site are byte-identical to a local
`BASE_PATH=/dna-decoder/ npm run build` of the current source. All four font files return
200. The decode bundle contains the inlined spinner SVG (data URL) and the `Decoding…` alt
text. `/dna-decoder/decode` (no slash) redirects 301 to `/dna-decoder/decode/`.

**Automated checks (agent-run).**

| Check | Result |
|---|---|
| `npm test` | pass: 7 files, 144 tests |
| `npm run typecheck` | pass (exit 0) |
| `npm run build` | pass (exit 0) |
| `BASE_PATH=/dna-decoder/ npm run build` | pass (exit 0). Built HTML has the meta descriptions and `/dna-decoder/` asset URLs. |
| `curl -sf https://matteobarbieri.github.io/dna-decoder/` | pass: 200, 1287 B, the full Encode page |
| `curl -sf https://matteobarbieri.github.io/dna-decoder/decode/` | pass: 200, 1279 B, the full Decode page |

**Desktop items 1–7: agent pre-run in headless Chrome against the live URL. These are
NOT yet human-verified.** Run in Chrome headless (`--headless=new`, 1280 × 900), driven
over the DevTools protocol by a throwaway script that was not committed. Text was entered
with real input events, and the button and nav links were clicked with real mouse events.
State was sampled on every animation frame. Screenshots were checked by eye.

| # | Result (headless) | Evidence |
|---|---|---|
| 1 | pass | `Ciao` → `CAATCGGCCGACCGTT`. Independently re-derived from the rule table: C 0x43 CAAT, i 0x69 CGGC, a 0x61 CGAC, o 0x6F CGTT. |
| 2 | pass | Output went `''` → `C` (279 ms) → `Ci` (529) → `Cia` (778) → `Ciao` (1028). On every frame of the reveal the button was disabled, `aria-busy="true"` was set, and exactly one `img.decode-animation` was visible in `#middle` (128 × 128, loaded). Afterwards: no img, button enabled, `aria-busy` removed, idle arrow back. |
| 3 | pass | `L’è bello… 5€` → `CATAGCAGTGGAAGAACGAGCGCCCGTACGTACGTTGACCAGAAATCCGAAA` (52 bases = 13 × 4). Decoding gives back exactly `L’è bello… 5€`. |
| 4 | pass | A 500-code-point message (accents, `’ … € “ ” – — ß ñ`, newline, tab) encoded to 2000 bases. The reveal took 5031 ms from click to button re-enabled (cap 5000 ms; the extra ~30 ms is frame granularity). The decoded text matched exactly, and the spinner was visible throughout. |
| 5 | pass | Encode `hi 😀` showed "This character can't be encoded: 😀" (singular). Input kept, output empty. Decode `CAAX` showed "DNA can only use the letters A, C, G and T. This doesn't belong: X". Input kept, no spinner. |
| 6 | pass | At 1280 px: input pane x 72–544, `#middle` 560–720, output pane 736–1208. The two text areas share the same top (y 224). No horizontal scroll. |
| 7 | pass | Loaded `…/dna-decoder/decode/` directly from `about:blank`, then reloaded with the cache bypassed. Both times: title "DNA Decoder — Decode", Decode tab current, `CAATCGGCCGACCGTT` decoded to `Ciao`. The nav links also work both ways. |

Console and network during the whole run: the only error was a 404 for
`https://matteobarbieri.github.io/favicon.ico`, which the browser requests automatically at
the domain root. Favicons are out of scope (see the flag below). No JS exceptions.

**Phone items 8–11: pending — user.** As a side check only (it is not a substitute), the
same flows were run in Chrome's mobile emulation at 390 × 844 and 360 × 800, @3x, with
touch. In both, the layout stacked as input, button, middle, output, with no horizontal
scroll. Both text areas use 22px VT323 (at least 16px, so iOS should not zoom). The `Ciao`
round trip with the spinner and the `L’è bello… 5€` round trip both worked, and
`’ … € è` rendered in the pixel font. Real-device behaviour (zoom on focus, Safari font
rendering, the on-screen keyboard) can only be confirmed on the phones.

**Checklist for the user.** Use the live URL https://matteobarbieri.github.io/dna-decoder/.
The meta descriptions and README only appear once this package is merged, and they don't
affect any item below.

```
Desktop: browser + version: ____________ OS: ____________
[ ] 1  Ciao -> CAATCGGCCGACCGTT                                  pass / fail
[ ] 2  Decoding reveals Ciao letter by letter; spinner shows,
       then goes; button disabled meanwhile                      pass / fail
[ ] 3  L’è bello… 5€ round trip is exact                         pass / fail
[ ] 4  500-char message reveal finishes in about 5 s             pass / fail
[ ] 5  "hi 😀" (Encode) and "CAAX" (Decode) show friendly errors;
       input kept                                                pass / fail
[ ] 6  Boxes side by side, middle area between                   pass / fail
[ ] 7  Open <url>/decode/ directly, then refresh: works          pass / fail

iPhone: model + iOS version: ____________ Browser: Safari
[ ] 8  Stacked (input, button, middle, output), no sideways scroll pass / fail
[ ] 9  Tapping a text box does not zoom                          pass / fail
[ ] 10 Accents and € ’ … render correctly in both boxes          pass / fail
[ ] 11 Items 1-3 work                                            pass / fail

Android: model + Android version: ____________ Browser: Chrome ____
[ ] 8  Stacked (input, button, middle, output), no sideways scroll pass / fail
[ ] 9  Tapping a text box does not zoom                          pass / fail
[ ] 10 Accents and € ’ … render correctly in both boxes          pass / fail
[ ] 11 Items 1-3 work                                            pass / fail
```

A 500-character test message for item 4: type or paste any 500 characters, e.g. the line
`Ciao è bello! L’è… 5€ àèéìòùç ÀÉÒ ñ ß “sì” – — ok` repeated about 10 times.

**Product success criteria (docs/product.md).**
- Unit tests for the vectors, round trip and rejections: pass (`npm test`).
- `Ciao` on the deployed site, with the letter-by-letter reveal and spinner: pass
  (headless), pending human desktop and phone checks.
- `L’è bello… 5€` round trip: pass (headless), pending human checks.
- 500-character reveal within the cap: pass (headless, 5031 ms), pending a human check.
- Usable on phone and desktop: desktop pass (headless). Phone pending — user (emulation
  looked right).
- Gif swap is a one-file swap documented in architecture.md: pass (the section exists and
  was rehearsed in WP-009).

**For the reviewer and orchestrator.** The package cannot be `done` until the user fills in
the checklist above. The **Read first** list was sufficient.

**Flags (not fixed, out of scope).**
- `/favicon.ico` 404 in the console at the domain root. It is harmless, and favicons are
  explicitly out of scope. A later package could add `<link rel="icon">` if wanted.
- Watch on real phones: after tapping a button, touch browsers can keep its `:hover` look
  (butter yellow) until you tap elsewhere. That is cosmetic, and it is not one of the
  criteria. `theme.css` has `button:not(:disabled):hover` and `nav a:hover` without an
  `@media (hover: hover)` guard. If this bothers the user, adding the guard is a tiny fix
  for a later package.

**Human sign-off (2026-11-30).** The user tested the live site and accepted it: "I tested
it enough, I'd say it works." They did not give per-item results or device and browser
names, so the checklist above stays unfilled. The user accepted this gap in the
"record device and browser names" criterion. The package is marked `done` on the user's
sign-off together with the agent-verified results above.
