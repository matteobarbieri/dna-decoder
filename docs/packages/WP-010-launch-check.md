# WP-010 — Launch check on the live site

Status: todo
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

