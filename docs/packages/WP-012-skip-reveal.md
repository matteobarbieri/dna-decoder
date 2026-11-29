# WP-012 — Tap the output to skip the reveal

Status: todo
Depends on: WP-010
Phase: 5

## Goal

Clicking or tapping the output box during a decode reveal immediately shows the full
message, hides the animation and re-enables the Decode button, exactly as if the reveal
had finished normally.

## Read first

- docs/architecture.md — sections Decode reveal, Decode animation slot and the gif swap
- src/ui/reveal.ts
- src/ui/reveal.test.ts
- src/pages/decode.ts
- src/pages/decode.test.ts

## Deliverables

- `src/ui/reveal.ts` — add `finish()` to the controller returned by `startReveal`. It
  shows the full text, stops scheduling, and calls `onDone` exactly once. Calling it after
  the reveal has ended does nothing.
- `src/ui/reveal.test.ts` — tests for `finish()`.
- `src/pages/decode.ts` — while a reveal is running, a `click` on `#output` calls
  `finish()`. On mobile, a `click` also fires for taps. When idle, clicking the output does
  nothing special (normal text selection).
- `src/pages/decode.test.ts` — page-level tests.

## Acceptance

- [ ] `npm test` passes, including:
  - reveal: `finish()` halfway gives an `onUpdate` with the full text and exactly one
    `onDone`, and advancing the clock afterwards produces no more calls;
  - reveal: `finish()` after the reveal has completed is a no-op;
  - page: clicking `#output` mid-reveal leaves `#output` with the full message,
    `#action` enabled, no `aria-busy`, and no `<img>` in `#middle`;
  - page: clicking `#output` when idle changes nothing.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] (manual) On a phone, tapping the output box during a long reveal shows the whole
      message at once.

## Out of scope

- A visible "tap to skip" hint and keyboard shortcuts (e.g. Escape). The spec doesn't ask
  for them; raise them as an open question if they seem needed.
- Changing reveal timing.

## Completion notes

