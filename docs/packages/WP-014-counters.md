# WP-014 — Character and base counters

Status: todo
Depends on: WP-010
Phase: 5

## Goal

Under each box, a small counter shows its length: "N characters" for a message and
"N bases" for DNA. The input counter updates as the user types, and the output counter
updates whenever the output changes, including during the decode reveal.

## Read first

- docs/architecture.md — sections Pages and shared markup (especially the note on extras
  inserted into a `.pane`), Conventions
- src/pages/encode.ts
- src/pages/decode.ts
- src/pages/encode.test.ts — the jsdom test pattern
- src/styles/layout.css

## Deliverables

- `src/ui/counter.ts`:
  - `countCharacters(text)` counts code points;
  - `countBases(text)` counts non-whitespace characters;
  - `formatCount(n, unit)` handles singular and plural ("1 character", "16 bases");
  - `attachCounter(box: HTMLTextAreaElement, unit)` creates `<p class="count">` inside the
    box's `.pane`, directly after the box, and returns an `update()` function. The counter
    is not a live region, to avoid noisy screen-reader announcements. No HTML file
    changes.
- `src/ui/counter.test.ts`.
- `src/pages/encode.ts` — the input count is in characters, updated on `input`. The
  output count is in bases, updated after each encode (cleared on error).
- `src/pages/decode.ts` — the input count is in bases, updated on `input`. The output
  count is in characters, updated on every reveal step (`#output.value` set by code
  doesn't fire `input`).
- `src/styles/layout.css` — small, unobtrusive `.count` styling under each box. In the
  input pane the action button must still read as directly below the box (product
  requirement): put the counter on the same row as the button (e.g. right-aligned) rather
  than as a separate row in between.

## Acceptance

- [ ] `npm test` passes, including:
  - `countCharacters('Ciao') === 4`, `countCharacters('😀') === 1`, and
    `countBases('caat cggc') === 8`;
  - `formatCount(1, …)` is singular and `formatCount(16, …)` is plural;
  - Encode page: typing `Ciao` (set the value and dispatch `input`) shows
    "4 characters", and encoding it shows "16 bases";
  - Decode page: after the reveal of `CAATCGGCCGACCGTT` completes, the output counter
    shows "4 characters".
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] (manual) At 375px, the counters sit directly under their boxes and cause no
      horizontal scroll.

## Out of scope

- Length limits or warnings.
- The Copy button: WP-011. If it has landed, keep the output counter and Copy on one tidy
  row under the box.

## Completion notes

