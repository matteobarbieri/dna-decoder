# WP-020 — Always-visible scrollbars, and an output box that follows the reveal

Status: done
Depends on: WP-019
Phase: 5

## Goal

Both text boxes on both pages always show a pixel-style pastel scrollbar, so a text too
long for its box is never missed. On Decode, the output box scrolls down by itself as the
reveal types past its bottom edge. It stops following if the reader scrolls up, and picks up
again once they scroll back to the bottom.

## Read first

- docs/product.md: the paragraph on scrollbars under "Core experience", and step 3 under
  **Decoding** (both already updated for this package)
- docs/architecture.md: sections "Decode reveal", "Fonts and theme" and "Conventions"
- src/pages/decode.ts
- src/pages/decode.test.ts: only the reveal tests and how they set up the page and the
  fake clock
- src/styles/theme.css
- src/styles/layout.css: only the rules that size `.pane textarea`

## Deliverables

- `src/ui/follow-scroll.ts` (new): a small, DOM-light helper that keeps a scroll box pinned
  to its bottom while its content grows. Suggested shape, but the details are yours:
  - `FOLLOW_TOLERANCE_PX`, a named constant of a few pixels for sub-pixel rounding.
  - `isAtBottom(box)`, which is true when
    `box.scrollHeight - box.scrollTop - box.clientHeight <= FOLLOW_TOLERANCE_PX`.
  - `updateFollowing(box, apply)`. It records `isAtBottom` and `scrollTop` **before**
    calling `apply()` (which sets the new text). Afterwards it sets `scrollTop` to
    `scrollHeight` if the box was at the bottom. Otherwise it restores the saved
    `scrollTop`. Restoring matters because some browsers reset a textarea's scroll
    position when its `value` is set.
  - Type `box` structurally (`Pick<HTMLElement, 'scrollTop' | 'scrollHeight' |
    'clientHeight'>`), so the unit tests can use plain objects in the `node` environment.
- `src/ui/follow-scroll.test.ts` (new, `node` environment). It covers being at the bottom
  exactly, being within and just beyond the tolerance, following after growth, keeping a
  scrolled-up position when `apply` resets `scrollTop` to 0, and the empty-box case
  (`scrollHeight === clientHeight`, which counts as at the bottom).
- `src/pages/decode.ts`: the reveal's `onUpdate` writes `#output` through
  `updateFollowing`. Nothing else in the reveal changes. A new decode clears `#output`, so
  it starts at the bottom and follows from the start, wherever the previous one was left.
- `src/pages/decode.test.ts`: new wiring tests. jsdom doesn't do layout, so stub
  `scrollHeight`, `clientHeight` and a get/set `scrollTop` on the `#output` element with
  `Object.defineProperty`, for example with `scrollHeight` growing with `value.length`.
  Test that (a) during a reveal the output ends pinned to the bottom, and (b) if the test
  scrolls up mid-reveal, later updates keep that position. Existing tests must not change
  behaviour.
- `src/styles/theme.css`: an always-visible pixel scrollbar on `.pane textarea` (both boxes,
  both pages).
  - `overflow-y: scroll`, not `auto`. The track is always there, so the text width doesn't
    change mid-reveal when the box starts to overflow.
  - Chrome, Edge and Safari: style `::-webkit-scrollbar`, `-track` and `-thumb` on
    `.pane textarea`. Giving it a width is what turns off macOS overlay scrollbars, which
    auto-hide. Make it about `--px` × 4 wide (16px). Draw the track and thumb from the
    palette custom properties, for example a light lavender or cream track and a pink or
    lavender thumb. Give the thumb a stepped or beveled look with `box-shadow` insets, not
    `border-radius`. Pick a hover colour for the thumb. Don't show the arrow buttons.
  - Firefox: `scrollbar-color` (and `scrollbar-width` if useful) **only** inside
    `@supports not selector(::-webkit-scrollbar)`. Since Chrome 121, setting
    `scrollbar-color` or `scrollbar-width` on an element makes Chrome ignore that element's
    `::-webkit-scrollbar` styles, and `scrollbar-color` is inherited. So neither may apply
    to the textareas in Chromium.
  - Keep the text areas' font rules untouched (≥ 16px, no `font:` shorthand).
- `docs/architecture.md`: in "Fonts and theme", add a short **Scrollbars (WP-020)** bullet
  covering the approach, the Chrome 121 trap and the browsers that can't be forced (iOS
  Safari, Firefox on macOS with overlay scrollbars). In "Decode reveal", one bullet on
  `updateFollowing`. In "Layout", add `follow-scroll.ts` and its test under `src/ui/`.

## Acceptance

- [x] `npm test` passes, including the new `follow-scroll.test.ts` and the new
      `decode.test.ts` cases.
- [x] `npm run typecheck` passes.
- [x] `npm run build` passes.
- [x] `grep -n 'overflow-y: scroll' src/styles/theme.css` matches inside the `.pane textarea`
      rule, and `grep -n '::-webkit-scrollbar' src/styles/theme.css` finds the scrollbar
      rules.
- [x] Every `scrollbar-color` / `scrollbar-width` in `src/styles/*.css` sits inside an
      `@supports not selector(::-webkit-scrollbar)` block (check by reading the matches in
      context).
- [x] No `border-radius` declaration was added (`git diff -U0 -- src/styles | grep "^+.*border-radius"`
      prints nothing; the comment at `theme.css:113` already in HEAD doesn't count. Criterion
      reworded after review: the original grep also matched that comment).
- [x] (headless Chrome, agent) On `npm run build && npm run preview`, at 1280px and 390px,
      on Decode and on Encode: both boxes show the styled scrollbar track before any
      scrolling, and nothing scrolls sideways. Take a screenshot to confirm it.
- [x] (headless Chrome, agent) On Decode at 1280px, decode a message long enough to
      overflow the output box. A 120-character message takes 12 s. Encode it with the
      codec or on `/encode/`. Sample `#output` during the reveal and at the end: its
      `scrollTop + clientHeight` is within a few pixels of `scrollHeight` at each sample.
      In a second run, set `#output.scrollTop = 0` part-way through. It stays near 0 until
      the reveal ends.
- [x] (manual: user, `npm run dev`, on a Mac with System Settings → Appearance → Show scroll
      bars → "Automatically") Both boxes show the pixel scrollbar straight away. Decode a
      long message: the output scrolls along with the text. Scroll up mid-reveal: it stays
      put. Scroll back to the bottom: it follows again.

## Out of scope

- Skipping the reveal (WP-012), the Copy button (WP-011) and the counters (WP-014).
- Any auto-scroll on Encode (its output appears instantly) or on the input box.
- Workarounds for browsers that can't show a forced or styled scrollbar (iOS Safari,
  Firefox on macOS overlay mode), such as a "more below" indicator. If that's wanted, it
  becomes its own package.
- The phone layout shift when the spinner appears, and other open polish questions in
  `progress.md`.
- Reveal timing and algorithm (`src/ui/reveal.ts`).

## Completion notes

**What was done**

- `src/ui/follow-scroll.ts` (new): `FOLLOW_TOLERANCE_PX = 4`, `ScrollBox` (=
  `Pick<HTMLElement, 'scrollTop' | 'scrollHeight' | 'clientHeight'>`), `isAtBottom(box)` and
  `updateFollowing(box, apply)`, as the package suggested. It reads `isAtBottom` and
  `scrollTop` before `apply()`, then sets `scrollTop` to `scrollHeight` if the box was at
  the bottom, or back to the saved value if not.
- `src/ui/follow-scroll.test.ts` (new, `node`, 14 tests). It uses a plain-object box that
  clamps `scrollTop` like a browser. Covers: exactly at the bottom, within the tolerance
  (including a fractional position), 0.5px past it, the top of an overflowing box, the
  empty box (`scrollHeight === clientHeight`), `apply` running once, following after
  growth, snapping from within the tolerance to the exact bottom, following from empty,
  following when `apply` resets `scrollTop` to 0, keeping a scrolled-up position (with and
  without the reset), and staying at the very top.
- `src/pages/decode.ts`: `onUpdate` now calls
  `updateFollowing(output, () => { output.value = shown; })`. Nothing else changed apart
  from the doc comment. The existing `output.value = ''` on each decode already puts a new
  reveal at the bottom.
- `src/pages/decode.test.ts`: a `stubOutputLayout` helper and a new
  `describe('scrolling #output during a reveal that overflows it')` with 3 tests. The stub
  sets `clientHeight` to 100px. `scrollHeight` grows by one 20px line per 4 characters, and
  setting `scrollTop` clamps it. The tests reveal `'Ciao' × 30` (120 characters, 600px of
  fake content), stepping the fake clock by 16ms frames.
  (a) The output is pinned to the bottom after every frame.
  (b) Scrolled to 40 at the halfway point, it stays at 40 after every later frame.
  (c) Scrolled to the top, it stays there, then follows again once scrolled back down.
  The other tests don't use the stub and are unchanged. A mutation check passed: with
  `updateFollowing` bypassed in `decode.ts`, all 3 new tests fail.
- `src/styles/theme.css`: `overflow-y: scroll` in the `.pane textarea` rule. A new
  "Scrollbars on the text areas (WP-020)" section follows `.pane textarea[readonly]`:
  - `::-webkit-scrollbar`: width `--px` × 4 (16px).
  - `-track` and `-corner`: lavender, with a `--px` ink line on the left (an inset shadow).
  - `-thumb`: pink. A transparent `--px` left border with `background-clip: padding-box`
    lets the track's ink line show past the thumb. Inset shadows draw ink caps at the top
    and bottom, a white 65% light column on the left and an ink 15% shade column on the
    right (the button bevel).
  - `-thumb:hover` and `-thumb:active`: butter.
  - `-button`: `display: none`.
  - `@supports not selector(::-webkit-scrollbar) { .pane textarea { scrollbar-color:
    var(--pink-deep) var(--lavender); } }` for Firefox.
  No font rules were touched.
- `docs/architecture.md`: two `src/ui/` entries in Layout, a "Following the text (WP-020)"
  bullet in Decode reveal, and a "Scrollbars (WP-020)" bullet in Fonts and theme. The
  Scrollbars bullet covers the approach, the Chrome 121 trap, the browsers that can't be
  forced, and the Puppeteer capture gotcha (below).

**Acceptance, as run**

- `npm test`: `Test Files 10 passed (10)`, `Tests 207 passed (207)`. Of these, 17 are new:
  14 in `follow-scroll.test.ts` and 3 in `decode.test.ts`.
- `npm run typecheck`: `tsc --noEmit`, exit 0, no output.
- `npm run build`: exit 0 (`✓ built`).
- grep: `162:  overflow-y: scroll;` is inside the `.pane textarea` rule (lines 148–163).
  `::-webkit-scrollbar` matches 9 lines (187–221): the rules plus the `@supports`
  condition.
- `scrollbar-color` / `scrollbar-width`: the only declaration is `theme.css:223`, inside
  `@supports not selector(::-webkit-scrollbar) { .pane textarea { … } }` (lines 221–225).
  Two more matches are in the explanatory comment (183–184). The built CSS keeps the
  block intact. In headless Chrome, the computed `scrollbar-color` and `scrollbar-width`
  on both text areas and on `body` are `auto`.
- `border-radius`: none added. The grep does **not** print nothing, though. It prints one
  line, `theme.css:113: * are notched, so the box looks drawn on a pixel grid. No
  border-radius anywhere.`, a comment that is already in `HEAD`
  (`git show HEAD:src/styles/theme.css | grep border-radius` prints the same line). I left
  that comment alone.
- Headless Chrome, scrollbar look: Chrome 158 headless, driven by `puppeteer-core` 24
  installed in the scratchpad (not in the repo), against `npm run preview` of a fresh
  build. Checked Decode and Encode at 1280 × 800 and 390 px wide. On every page and width,
  both boxes report:
  - computed `overflow-y: scroll`;
  - `offsetWidth − clientWidth = 16` (the scrollbar);
  - `scrollWidth − clientWidth = 0` (no sideways overflow), for the box and for the page;
  - font size 22px.
  The same holds after filling the input with 60 lines.
  Screenshots are in
  `/private/tmp/claude-501/-Users-matteo-projects-dna-decoder/78900442-a9af-44cb-8a6a-4f9c614edc14/scratchpad/tools/shots/`
  (`{decode,encode}-{1280,390}-{empty,long-input}.png`, `closeup-idle.png`,
  `closeup-hover.png`). They show the lavender track with its ink divider on both empty
  boxes, the pink bevelled thumb once the input overflows, butter on hover, and a matching
  corner by the resize handle. In the 390px "empty" captures the viewport was enlarged to
  the page height, so the `vh`-based box heights grew and the bottom of the output box is
  cut off. Both tracks are still visible.
- Headless Chrome, reveal follow: a 120-character message (40 lines of `01`…`40`, each
  followed by a newline), encoded on `/encode/` (480 letters). Decoded on `/` at
  1280 × 800 and sampled every animation frame, after the reveal's own update:
  - Run 1, no scrolling: 723 samples over 12,019 ms. The gap
    (`scrollHeight − scrollTop − clientHeight`) is 0 at every sample. The box first
    overflows at about 4.2 s. At the end: `scrollTop 706`, `clientHeight 400`,
    `scrollHeight 1106`, and the text matches.
  - Run 2, `scrollTop = 0` at 6 s: before that, gap 0 at all 361 samples. After it,
    `scrollTop` is 0 at all 361 samples until the end (gap 178 → 706).
  - Run 3 (extra), scrolled up at 5 s and back to the bottom at 8 s: pinned (gap 0) before
    5 s, `scrollTop` 0 from 5 to 8 s, then pinned again (gap 0) for all 241 samples to the
    end.
- Manual check: not run, left unticked. It needs the user's Mac with overlay scrollbars
  ("Automatically").

**Deviations, and why**

- The page-test stub also wraps `value` (around jsdom's own accessor), so that setting it
  resets `scrollTop` to 0, as some browsers do. Without that, test (b) would pass even if
  the saved position were never restored. That's why (b) scrolls to 40, not 0.
- I added a third wiring test (c), for following again after scrolling back to the
  bottom. That behaviour is in the package's Goal, but the deliverable listed only (a)
  and (b).
- I also styled `::-webkit-scrollbar-corner`. With `resize: vertical`, Chrome leaves a
  scrollbar-sized corner under the track for the resize handle, and that corner would
  otherwise not match the track.
- I added `:active` to the thumb's hover colour, so it stays butter while dragged.
- I set no `scrollbar-width` for Firefox. The default (`auto`) is the full-width bar, and
  `thin` would be easier to miss.

**Limits of what was checked**

- Headless Chrome uses classic, non-overlay scrollbars, so it can't show macOS overlay
  behaviour (bars that auto-hide). The user's manual check covers that. In a probe,
  headless Chrome didn't paint unstyled native scrollbars at all, while the styled ones
  showed. That suggests the styles are what draw the bar, but it doesn't prove the overlay
  case.
- I didn't check Safari, Firefox, Edge or a real phone. iOS Safari and Firefox on macOS in
  overlay mode are expected to keep their own auto-hiding bars (see `product.md`).
- Puppeteer gotchas, for anyone repeating this. Puppeteer passes `--hide-scrollbars` by
  default, so drop it with `ignoreDefaultArgs`. Full-page screenshots, and clip
  screenshots with the default `captureBeyondViewport: true`, leave the scrollbars out.
  Use plain viewport captures with `captureBeyondViewport: false`.

**Read first**

The list was enough for the work itself. Beyond it I read:
- `src/test/fake-clock.ts`, which the task brief pointed to;
- the first lines of `src/ui/lab-table.ts` and `lab-table.test.ts`, for the house style of
  a `src/ui/` module and its test;
- `package.json` and `vite.config.ts`, for the `preview` script and the base path.

**For the next package**

- `updateFollowing` is generic. Anything else that grows a scroll box can reuse it.
- Skipping the reveal (WP-012) sets the whole text at once. If it goes through `onUpdate`,
  or through `updateFollowing` directly, the box jumps to the bottom unless the reader
  has scrolled up. That is probably what's wanted.
