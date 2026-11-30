# WP-019 — Slower decode reveal

Status: done
Depends on: WP-010
Phase: 5

## Goal

The decode reveal types characters at half its old speed: 100 ms per character instead of
50 ms. The 1 s minimum stays, and the cap rises from 5 s to 30 s, so messages of up to 300
characters reveal at the full 100 ms pace.

## Read first

- docs/product.md — section "Core experience", the pacing paragraph under **Decoding**,
  and Assumption 5 (both already updated for this package)
- docs/architecture.md — section Decode reveal
- src/ui/reveal.ts
- src/ui/reveal.test.ts
- src/pages/decode.test.ts — only the parts that use the timing constants or hard-code a
  duration

## Deliverables

- `src/ui/reveal.ts` — `CHAR_DELAY_MS = 100` and `MAX_REVEAL_MS = 30000`.
  `MIN_REVEAL_MS` stays `1000`. Update any comment that quotes the old numbers. The
  algorithm doesn't change.
- `src/ui/reveal.test.ts` — the constants test expects 100 / 1000 / 30000. The
  `revealDuration` boundaries move: 1, 4 and 10 → 1000; 11 → 1100; 60 → 6000;
  300 → 30000; 301 → 30000; 500 and 5000 → at most 30000; 0 → 0. Rename test titles that
  quote "50 ms". Any other test that hard-codes a duration should still test the same
  thing (the minimum, the linear range, the cap). Where it's cheap, derive the duration
  from the constants instead of using literals.
- `src/pages/decode.test.ts` — change it only where it hard-codes durations that the new
  constants break. Prefer deriving them from the constants.
- `docs/architecture.md` — section Decode reveal: the new constants and any sentence or
  example that quotes 50 ms or 5 s. `Ciao` still takes 1 s (4 × 100 ms is under the
  minimum), at 250 ms per character.

## Acceptance

- [ ] `npm test` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] `grep -E 'CHAR_DELAY_MS = 100;|MIN_REVEAL_MS = 1000;|MAX_REVEAL_MS = 30000;' src/ui/reveal.ts`
      prints all three lines.
- [ ] `grep -nE '\b50 ?ms|\b5 ?s\b|5000' src/ui/reveal.ts` prints nothing, and the Decode
      reveal section of `docs/architecture.md` no longer quotes 50 ms or a 5 s / 5000 ms
      cap.
- [x] (manual — user, `npm run dev`) Decoding `CAATCGGCCGACCGTT` (`Ciao`) still takes about
      1 s. Encode a sentence of about 40 characters on `/encode/`, then decode it on `/`.
      The reveal takes about 4 s (it took 2 s before), and the characters visibly appear
      slower. The spinner shows the whole time and disappears at the end.

## Out of scope

- Skipping the reveal (WP-012). With a 30 s cap it matters more, but it stays its own
  package.
- The lab table (WP-018).
- The spinner's speed, the minimum duration, and the reveal algorithm.

## Completion notes

**What was done**

- `src/ui/reveal.ts`: `CHAR_DELAY_MS = 100`, `MAX_REVEAL_MS = 30000`; `MIN_REVEAL_MS`
  stays `1000`. None of the comments quoted the old numbers, so none changed. The algorithm
  didn't change.
- `src/ui/reveal.test.ts`:
  - The constants test expects 100 / 1000 / 30000.
  - `revealDuration` boundaries are as the plan lists: 1, 4 and 10 → 1000; 11 → 1100;
    60 → 6000; 300 → 30000; 301 → 30000; 500 and 5000 → at most 30000; 0 → 0. These stay
    literals on purpose, because they pin the spec. Titles renamed ("100 ms per character",
    "thirty seconds").
  - `visibleCount` long-message test: times derived from `MAX_REVEAL_MS` (half, cap − 1,
    cap).
  - The emoji test expects `21 * CHAR_DELAY_MS` (2100 ms). The comment is updated.
  - The 500-character `startReveal` test is split in two (see Deviations). Two small
    helpers were added, `letters(length)` and `revealedInOrder(text, updates)`, so the two
    tests don't repeat the prefix-checking loop.
  - The Ciao, frame-rate (done at 1008), cancel and empty-text tests needed no change. They
    already use `MIN_REVEAL_MS` / `MAX_REVEAL_MS` or durations under the minimum.
- `src/pages/decode.test.ts`: **no change needed**. Its only timed test (Ciao) already uses
  `MIN_REVEAL_MS / 2` and `MIN_REVEAL_MS`. Everything else uses `clock.runToEnd()`, and the
  longest message there (the 13-character round trip, 1300 ms) is well inside
  `MAX_FRAMES`.
- `docs/architecture.md`, Decode reveal section only: new constants; says messages of 11 to
  300 characters reveal at the full 100 ms pace and that `Ciao` takes 1 s (4 × 100 ms is
  under the minimum) at 250 ms per character. Dropped "the spec's starting values" (they
  aren't any more) and noted that WP-019 halved the rate and raised the cap.

**Acceptance**

- `npm test`: pass (9 files, 190 tests).
- `npm run typecheck`: pass (exit 0).
- `npm run build`: pass (built in 52 ms).
- grep for the three constants: prints all three lines.
- grep for `50 ms` / `5 s` / `5000` in `reveal.ts`: prints nothing. The same pattern over
  the Decode reveal section of `architecture.md` also prints nothing.
- Manual check (`npm run dev`: Ciao ≈ 1 s; a ≈ 40-character sentence ≈ 4 s; spinner shown
  throughout): **not run**. It's left for the user.

**Deviations**

- The old test "reveals a 500-character message within five seconds, several characters
  per frame" can't hold both claims under the new constants. 500 characters over 30 s gives
  each character a 60 ms slot, which is longer than a 16 ms frame, so no frame shows more
  than one character. I split it so both properties are still tested:
  1. "reveals a 500-character message within the cap, in order": `done` at `MAX_REVEAL_MS`
     and nothing after. This keeps the product's 500-character success criterion.
  2. "shows several characters per frame when a message is long enough": a
     `MAX_REVEAL_MS / 10` = 3000-character message (10 ms slots, so the old "16 ms frame
     covers more than one 10 ms slot" comment stays true) and `biggestStep > 1`.

**For next**

- With a 30 s cap, a 300+ character message keeps the Decode button disabled for 30 s.
  That makes WP-012 (skip the reveal) more valuable, as the package notes.
