# WP-006 — Letter-by-letter decode reveal

Status: done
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

**Done.**

- `src/ui/reveal.ts`: the three constants; `revealDuration(length)` (clamp as specified;
  returns `0` for `length ≤ 0`, which the spec left undefined); `visibleCount(elapsedMs,
  length)` = `floor(elapsed × length / duration)`, clamped to `[0, length]`, so character
  `k` of `n` appears at `k / n` of the duration and the last one lands exactly at the end
  (`Ciao`: 250 / 500 / 750 / 1000 ms). `startReveal({ text, onUpdate, onDone, now?,
  schedule? })` returns `{ cancel() }`. It counts by code point, schedules its first frame
  (never calls back synchronously), calls `onUpdate` only when the prefix grows, calls
  `onDone` on the frame the last character appears, and then stops scheduling. Exported
  types: `Clock`, `Scheduler`, `RevealTiming`, `RevealOptions`, `RevealHandle`. The defaults
  are wrapped (`() => performance.now()`, `cb => requestAnimationFrame(() => cb())`) to
  avoid "Illegal invocation", and they are only looked up when called.
- `src/pages/decode.ts`: `mountDecodePage(doc, options: DecodePageOptions = {})`, where
  `DecodePageOptions = RevealTiming`. On every click `#output` is cleared first. On an
  error, the WP-005 behaviour is unchanged (error shown, no reveal). On `''`, the error is
  hidden and nothing else happens. Otherwise the error is hidden, `#action.disabled = true`,
  `aria-busy="true"` is set on `#output`, and the reveal writes each prefix into
  `#output.value`. `onDone` re-enables the button and removes `aria-busy`.
  `entry-decode.ts` is unchanged: `mountDecodePage(document)` still compiles.
- `src/ui/reveal.test.ts` (node environment, 15 tests) and `src/pages/decode.test.ts`
  (12 tests, all of them using an injected fake clock).
- `docs/architecture.md`: added `src/test/fake-clock.ts` to Layout, and expanded "Decode
  reveal" with the timing formula, the callback contract, the fake clock and the
  blank-input rule.

**Deviations.**

- New file `src/test/fake-clock.ts` (`createFakeClock()`: `now`, `schedule`, `pending`,
  `frame`, `runUntil(end, frameMs)`, `runToEnd(frameMs)`). The package asked for a
  hand-rolled fake clock in *both* test files. I wrote it once as a shared test helper
  next to `load-page.ts` rather than duplicating it. `runUntil` shortens its last frame so
  that one frame lands exactly on `end`, which the "by `t = MAX_REVEAL_MS`" checks need.
- `revealDuration(0)` returns `0`, not the clamp's `1000`, so `startReveal('')` finishes
  on its first frame with no `onUpdate` call. The page never starts a reveal for `''`
  anyway.
- Existing decode tests: "clears a previous result when the next input fails" and "hides
  the error … once the input is fixed" now run the reveal to the end before the second
  submit. They have to, because the button is disabled during a reveal and jsdom ignores
  `click()` on a disabled button. New decode tests: the progressive-reveal test (`''` →
  `Ci` at 500 ms → `Ciao` at 1000 ms, with button and `aria-busy` checked at each step),
  "clears the previous message before revealing the next one", and an `expectNoReveal()`
  check (nothing scheduled, button enabled, no `aria-busy`) on all three error cases and on
  blank input.
- None of the acceptance checks looked wrong.

**Acceptance results.**

- `npm test`: **pass**. 7 files, 144 tests. reveal.test.ts has 15 and decode.test.ts has
  12, including:
  - `revealDuration` 1/4/20 → 1000, 21 → 1050, 100 → 5000, 500 and 5000 ≤ 5000.
  - 4 characters with 1 ms frames: not done at 999 ms. Updates are `C`@250, `Ci`@500,
    `Cia`@750, `Ciao`@1000. `onDone` fires once, at 1000. Nothing is scheduled afterwards,
    and later frames call nothing. With 16 ms frames, no character is skipped and `onDone`
    fires at 1008 (the first frame ≥ 1000).
  - 500 characters with 16 ms frames: every update is a non-shrinking prefix, at least one
    frame shows more than 1 new character, the full text and the single `onDone` come at
    exactly 5000 ms, and running on to 10 000 ms calls nothing.
  - `cancel()` mid-reveal (after `Ci`) and before the first frame: no further updates, no
    `onDone`, and the queue drains.
  - Code points: `a😀b` → `a`, `a😀`, `a😀b`. 21 emoji finish at 1050 ms, not 2100.
  - decode.test.ts: right after clicking on `CAATCGGCCGACCGTT`, output is `''`, the button
    is disabled and `aria-busy="true"`. At 1000 ms the output is `Ciao`, the button is
    enabled and `aria-busy` is gone. Invalid input: nothing scheduled, button enabled. The
    `L’è bello… 5€` round trip passes.
- `npm run typecheck`: **pass** (exit 0). `npm run build`: **pass** (13 modules, decode
  chunk 1.02 kB).
- (manual) browser check: **not run**, because it needs a human with a browser. There are
  two automated substitutes, and neither replaces the visual check:
  1. A Node 22 script (scratchpad only, not committed) ran `startReveal` with its
     **default** `performance.now` and a 16 ms `setTimeout` stand-in for
     `requestAnimationFrame`. 4 characters: 4 updates, first at 255 ms, done at 1003 ms.
     60 characters: done at 3016 ms. 500 characters: 296 updates, done at 5003 ms.
  2. The dev server already running on :5173 serves `/decode/` (200), and
     `/src/pages/decode.ts` imports `/src/ui/reveal.ts`.

**Read first was incomplete.** I also read `tsconfig.json` (to check that
`exactOptionalPropertyTypes` is off and DOM types are present), `vite.config.ts` (test
`include`), `src/test/load-page.ts` (helper style), `src/entry-decode.ts` (caller
signature) and the top of `src/ui/dom.ts`.

**FOR-NEXT.**

- WP-009 (spinner): show and hide the animation next to the existing
  `action.disabled = true` / `output.setAttribute('aria-busy', …)` lines and inside
  `onDone` in `mountDecodePage`. Decode tests already inject the clock through
  `mountDecodePage(document, { now, schedule })`, and `clock.runToEnd()` finishes a
  reveal.
- WP-012 (tap to skip): `startReveal` already returns `{ cancel() }`, but `mountDecodePage`
  does not keep the handle. A skip needs the handle kept, plus a "finish now" path (set the
  full text and run the same `onDone` steps). `cancel()` alone deliberately does not call
  `onDone`.
- Keyboard focus: disabling `#action` while it has focus drops focus to `<body>` in most
  browsers, so a keyboard user has to tab back after each decode. This was not in scope.
  Worth a look in a later accessibility or polish pass.



**Manual check (2026-11-29).** The user ran both `npm run dev` checks: `CAATCGGCCGACCGTT` reveals one letter at a time over about 1 s with the button disabled until the end, and a 500-character message finishes in about 5 s or less. Both passed.
