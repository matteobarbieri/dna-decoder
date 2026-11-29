# WP-006 — Letter-by-letter decode reveal

Status: todo
Depends on: WP-005
Phase: 2

## Goal

A valid decode clears the output box, disables the **Decode** button, and types the
message in one character at a time. Messages go at about 50 ms per character, but the
whole reveal always takes at least 1 s (very short messages slow down) and never more
than 5 s (long ones speed up). When the last character appears, the button is re-enabled.

## Read first

- docs/architecture.md — section Decode reveal
- docs/product.md — section "Core experience", the **Decoding** paragraph and its numbered steps
- src/pages/decode.ts
- src/pages/decode.test.ts

## Deliverables

- `src/ui/reveal.ts`:
  - `CHAR_DELAY_MS = 50`, `MIN_REVEAL_MS = 1000`, `MAX_REVEAL_MS = 5000`.
  - Pure functions: `revealDuration(length): number` (for `length ≥ 1`,
    `clamp(length × CHAR_DELAY_MS, MIN_REVEAL_MS, MAX_REVEAL_MS)`) and
    `visibleCount(elapsedMs, length): number` (characters spread evenly over the duration).
  - `startReveal({ text, onUpdate, onDone, now?, schedule? })`, which returns
    `{ cancel() }`. `onUpdate(shown: string)` gets the visible prefix. `onDone()` is
    called exactly once, after the full text has been shown. The defaults are
    `performance.now` and `requestAnimationFrame`.
  - Count characters by code point (`Array.from`).
- `src/ui/reveal.test.ts` — node environment, with a hand-rolled fake clock and scheduler.
- `src/pages/decode.ts` — signature becomes `mountDecodePage(doc, options?: { now?, schedule? })`.
  On a valid, non-empty decode:
  - clear `#output`, disable `#action`, and set `aria-busy="true"` on `#output`;
  - start the reveal, writing each prefix into `#output.value`;
  - on done, re-enable `#action` and remove `aria-busy`.

  An empty result (blank input) clears `#output` and starts no reveal. Invalid input
  behaves as in WP-005 and starts no reveal.
- `src/pages/decode.test.ts` — inject a fake clock and scheduler. Update the existing
  tests to run the reveal to completion before asserting output.

## Acceptance

- [ ] `npm test` passes, including:
  - reveal.test.ts: `revealDuration(1) === 1000`, `revealDuration(4) === 1000`,
    `revealDuration(20) === 1000`, `revealDuration(21) === 1050`,
    `revealDuration(100) === 5000`, `revealDuration(500) <= 5000` and
    `revealDuration(5000) <= 5000`.
  - reveal.test.ts: drive a 4-character reveal with the fake clock. It is not finished
    before `t = MIN_REVEAL_MS`, the characters appear one at a time spread across that
    second (the first one shows before `t = 500`), and `onDone` fires once at the end.
  - reveal.test.ts: drive a 500-character reveal with the fake clock. Every `onUpdate`
    value is a prefix of the text and at least as long as the previous one. By
    `t = MAX_REVEAL_MS` the full text has been shown and `onDone` was called exactly once.
    Further ticks call nothing.
  - reveal.test.ts: `cancel()` stops updates, and `onDone` is not called.
  - decode.test.ts: right after clicking Decode on `CAATCGGCCGACCGTT`, `#output` is empty,
    `#action.disabled` is true and `#output` has `aria-busy="true"`. After advancing the
    clock to the end: `#output` = `Ciao`, the button is enabled, and `aria-busy` is gone.
  - decode.test.ts: invalid input starts no reveal, and the button stays enabled.
  - The WP-005 round-trip test (`L’è bello… 5€`) still passes.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] (manual) On `npm run dev`, decoding `CAATCGGCCGACCGTT` shows the letters appearing
      one by one over about 1 s, with the button disabled until the end. Then encode a
      500-character message and decode it: the reveal finishes in about 5 s or less.

## Out of scope

- The spinner or anything in `#middle`: WP-009.
- Tap to skip: WP-012.
- Tuning the constants away from the spec's defaults.
- Any CSS.

## Completion notes

