# WP-009 — Middle area: placeholder spinner and gif slot

Status: todo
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

