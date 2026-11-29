# WP-009 — Middle area: placeholder spinner and gif slot

Status: done
Depends on: WP-006, WP-008
Phase: 3

## Goal

While a decode reveal runs, a pixel-style placeholder spinner shows in the middle area,
and it disappears when the last character appears. On desktop the idle middle area shows
a static pixel arrow. The animation is one asset file referenced in one line, so swapping
in Matteo's gif is a file replacement plus a one-line change, exactly as
`docs/architecture.md` describes.

## Read first

- docs/architecture.md — sections Decode animation slot and the gif swap, Decode reveal
- src/pages/decode.ts
- src/pages/decode.test.ts
- src/styles/layout.css
- src/styles/theme.css — the palette values

## Deliverables

- `src/assets/decode-animation.svg` — the placeholder spinner:
  - a square `viewBox` and pixel squares with `shape-rendering="crispEdges"`;
  - stepped animation (e.g. a ring of squares lighting up in turn) using CSS keyframes or
    SMIL **inside the SVG**, with no script;
  - colours copied from the `theme.css` palette (an `<img>` can't read CSS variables).
- `src/ui/decode-animation.ts`:
  - **The only reference to the asset**, a single import line at the top.
  - `showDecodeAnimation(middle: HTMLElement)` and `hideDecodeAnimation(middle: HTMLElement)`,
    which add and remove an `<img class="decode-animation" alt="Decoding…">`.
- `src/pages/decode.ts` — show the animation when a reveal starts, and hide it in the
  reveal's done handler. Never show it for invalid or empty input.
- `src/pages/decode.test.ts` — add assertions: the `<img>` is in `#middle` during a reveal
  and gone after it; it never appears for invalid input.
- `src/styles/layout.css` — the `.decode-animation` size comes from `--anim-size`, with
  `object-fit: contain` and `image-rendering: pixelated`.
- `src/styles/theme.css` — the idle arrow, CSS only (e.g. a pixel-style `::before` on an
  empty `#middle`). It shows only at desktop widths and is hidden while the animation is
  showing. Both pages show it; the Encode page never shows an animation.
- `docs/architecture.md` — fix the gif-swap procedure if the rehearsal below shows it
  differs.

## Acceptance

- [ ] `npm test`, `npm run typecheck` and `npm run build` pass, including the new
      decode.test.ts assertions.
- [ ] Exactly one non-test source line references the asset:
      `grep -rnE "decode-animation\.(svg|gif)" src --include='*.ts' | grep -v '\.test\.ts' | wc -l`
      prints `1`.
- [ ] Gif-swap rehearsal, which must leave no trace afterwards:
  1. Create a throwaway gif:
     `echo 'R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==' | base64 -d > src/assets/decode-animation.gif`.
  2. Move the SVG aside, and change the one import line to `.gif`.
  3. `npm run build` succeeds, and `ls dist/assets/` shows the gif (or it is inlined into
     the JS as a data URL, which is also fine).
  4. Restore the SVG and the import, then delete the throwaway gif.
  5. Afterwards, `ls src/assets/` shows only `decode-animation.svg`, the import line ends
     in `.svg`, and `npm test` passes again.

  Record the outcome in the completion notes.
- [ ] (manual) On `npm run dev` at desktop width, the idle middle area shows the arrow on
      both pages. Decoding `CAATCGGCCGACCGTT` replaces it with the spinner during the
      reveal, and the arrow returns afterwards.
- [ ] (manual) At 375px, the spinner appears between the button and the output box during
      a decode, and the idle middle area shows nothing.

## Out of scope

- The real gif. It is not part of this project's build; see the Deferred section in
  roadmap.md.
- Tap to skip: WP-012.
- Changing reveal timing.

## Completion notes

**What was done**

- `src/assets/decode-animation.svg` (2.4 KB): 32 × 32 `viewBox` (one unit = 4px = `--px`
  at the default 128px), `shape-rendering="crispEdges"`. Eight blocks in a 3 × 3 ring, each
  with a notched ink outline like the theme's stepped borders. A CSS `@keyframes` rule
  inside the SVG (`step-end`, 1 s per turn, 125 ms per step, negative delays) lights one
  block pink-deep with a pink trail on lavender, clockwise. No script. Colours are hex
  values copied from `theme.css` (ink, lavender, pink, pink-deep). Valid XML (`xmllint`).
  The comment inside it warns that XML comments can't contain a double hyphen. My first
  draft mentioned `--px` and would have failed to load.
- `src/ui/decode-animation.ts`: the import on line 1 is the only reference to the asset.
  `showDecodeAnimation(middle)` adds `<img class="decode-animation" alt="Decoding…">`, and
  does nothing if one is already there. `hideDecodeAnimation(middle)` removes it.
- `src/pages/decode.ts`: looks up `#middle` (`HTMLDivElement`) with the other elements,
  calls show right after `disabled` and `aria-busy` are set, and calls hide in `onDone`.
  The disable/enable behaviour and focus handling are unchanged, as the user decided.
- `src/pages/decode.test.ts`: new helpers `animations()` and `expectAnimationShowing()`
  (exactly one img, inside `#middle`, alt `Decoding…`, non-empty `src`). `expectNoReveal()`
  now also asserts no animation, which covers the initial state, all three invalid-input
  tests, invalid input after a success, and blank input. The Ciao reveal test asserts the
  animation at the start and halfway, and that it is gone at the end (`#middle` has no
  children). The back-to-back test asserts it shows again on the second decode and is
  gone afterwards. Mutation check: removing the show call fails 2 tests, and removing the
  hide call fails 3. The test count is unchanged at 144, because these are new assertions
  in existing tests.
- `src/styles/layout.css`: `.decode-animation` is `display: block`, `--anim-size` square,
  `max-width: 100%`, `object-fit: contain`, `image-rendering: pixelated`.
- `src/styles/theme.css`: `@media (min-width: 720px) { #middle:empty::before { … } }` draws
  a pixel arrow (7 × 5 grid of 8px pixels, four `linear-gradient` rectangles, `--ink-soft`
  with a `--px` pink-deep `drop-shadow`, like the site name's shadow). `:empty` hides it
  while the img is present, with no JS. Updated the file's header comment.
- `docs/architecture.md`: expanded "Decode animation slot and the gif swap" (show/hide
  API, where the alt text lives, SVG details, the XML-comment gotcha, what the tests
  check, inlining versus emitted file in the build). Added an "Idle arrow" bullet under
  Fonts and theme.

**Acceptance**

- `npm test`: **pass**, 7 files, 144 tests. `npm run typecheck`: **pass** (no output).
  `npm run build`: **pass**. The SVG is inlined into `decode-*.js` as a base64 data URL,
  and `encode-*.js` doesn't contain it.
- One-reference grep: **pass**, it prints `1`
  (`src/ui/decode-animation.ts:1:import animationUrl from '../assets/decode-animation.svg';`).
  It also prints only that line without the `.test.ts` filter: the tests match on the
  class, not the file name.
- Gif-swap rehearsal: **pass, and it left no trace.**
  1. Created the 1 × 1 gif (`file`: GIF image data, version 89a, 1 x 1).
  2. Moved the SVG to the scratchpad and changed line 1 to `.gif`. `src/assets/` then held
     only the gif.
  3. `npm test`: 144 passed. `npm run build`: succeeded. `ls dist/assets/` showed no gif
     file, because it was inlined: `decode-*.js` contains
     `data:image/gif;base64,R0lGODlhAQABAIAAAP///…`, which the package allows. Extra check
     of the path a real (larger) gif will take:
     `BASE_PATH=/dna-decoder/ npx vite build --assetsInlineLimit 0` emitted
     `dist/assets/decode-animation-DsxBOPNA.gif`, referenced in the JS as
     `/dna-decoder/assets/decode-animation-DsxBOPNA.gif`.
  4. Moved the SVG back, set line 1 back to `.svg`, and deleted the gif.
  5. `ls src/assets/` showed `decode-animation.svg` only. Line 1 ends in `.svg`.
     `npm test`: 144 passed. The grep printed `1`. `xmllint` passed.
  The documented procedure worked as written. The architecture doc now only adds detail
  (inlining, a grep to confirm) and says the procedure was rehearsed.
- (manual) Desktop arrow and spinner: **checked in headless Chrome only. Not yet run by a
  human.** Headless Chrome 158 (macOS), 1280 × 900, through CDP, on `npm run dev` and again
  on `BASE_PATH=/dna-decoder/ npm run build && npm run preview`
  (`/dna-decoder/`). Results:
  - Idle Encode and Decode pages: `#middle::before` has content `""`, size 56 × 40px, and
    the drop-shadow filter. The screenshot shows the ink-soft arrow with its pink shadow,
    centred in the 160px middle column.
  - After pressing Decode with `CAATCGGCCGACCGTT`, at 250 ms: `::before` content is `none`,
    and `#middle` holds one img (alt `Decoding…`, `complete`, natural size 128 × 128,
    rendered at 128 × 128, `object-fit: contain`, `image-rendering: pixelated`). Four
    screenshots of the middle area 130 ms apart all differed, so the SVG animates inside
    an `<img>`.
  - About 1.5 s later: the img is gone, `::before` is back, the output is `Ciao`, and the
    middle-area screenshot is byte-identical to the idle one.
- (manual) 375px: **checked in headless Chrome only. Not yet run by a human.** Mobile
  emulation at 375 × 800 on the same two servers. Idle: `::before` content is `none`, and
  `#middle` is 0px tall on both pages. During the decode: the img is 128 × 128, centred
  (x 123.5), with its top (544) below the Decode button's bottom (524) and its bottom (672)
  above the output label's top (688). Afterwards `#middle` is back to 0px tall. No
  horizontal scroll at any point (`scrollWidth` 375). Screenshots matched.
  Not checked: real phones, Safari, Firefox.

**Deviations / under-specification**

- The alt text `Decoding…` is a constant in `decode-animation.ts`, as the package says,
  not in `messages.ts`. The architecture doc said `messages.ts` owns "all user-facing
  wording". I recorded the exception in the architecture doc, since the convention is
  really about error wording.
- `showDecodeAnimation` does nothing if the img is already there. The package didn't ask
  for that, but it costs one line and can't misfire.
- No `prefers-reduced-motion` handling in the SVG, because the package didn't ask for it.
  See FOR-NEXT.
- The **Read first** list was slightly incomplete. I also grepped `#middle` in
  `index.html` and `decode/index.html`, to confirm it has no whitespace inside so `:empty`
  works. I checked `tsconfig.json` (`types: ["vite/client"]`, which types the asset
  import), the `getById` signature in `src/ui/dom.ts`, and `vite.config.ts`.

**For next packages**

- On phones, `#middle` grows from 0 to 128px plus the workspace gap during a reveal, so
  the output box moves down about 128px and back up when the reveal ends. This is how the
  WP-007 layout was designed, but it is a visible layout shift. Worth a look in a polish
  pass, or by the product owner.
- Reduced motion: the spinner runs at 8 steps per second whatever the user's
  `prefers-reduced-motion` setting. If a polish package handles it, put a media query
  inside the SVG (it is honoured in an `<img>` in Chrome), or slow it down from the page.
- If the real gif is over 4 KB, it is emitted as a hashed file under `dist/assets/` with
  the base path prepended, and it is no longer inlined. Both paths were checked.
- `#middle` must stay empty in both HTML files, with no whitespace, or the idle arrow
  never shows (`:empty`).


Human check (2026-11-29): the user ran both manual checks above on `npm run dev` in a
desktop browser, using the devtools device toolbar at 1280×800 and 375×667. Both passed.
