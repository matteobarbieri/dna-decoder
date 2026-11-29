# WP-011 — Copy button under the output box

Status: todo
Depends on: WP-010
Phase: 5

## Goal

On both pages, a **Copy** button under the output box copies the output text to the
clipboard and briefly confirms it. It is disabled while the output is empty and while a
decode reveal is running, so a half-revealed message is never copied.

## Read first

- docs/architecture.md — sections Pages and shared markup (especially the note on extras
  inserted into a `.pane`), Conventions
- src/pages/encode.ts
- src/pages/decode.ts
- src/pages/encode.test.ts — the jsdom test pattern
- src/ui/messages.ts
- src/styles/layout.css

## Deliverables

- `src/ui/copy-button.ts` — `attachCopyButton(output: HTMLTextAreaElement, ...)`:
  - creates `<button class="copy-button" type="button">Copy</button>` and inserts it
    inside the output's `.pane`, directly after `#output`. No HTML file changes.
  - copies with `navigator.clipboard.writeText`, falling back to selecting `#output` and
    calling `document.execCommand('copy')`.
  - on success, shows "Copied!" for about 1.5 s, then restores the label.
  - returns a function that pages call to refresh its enabled state.
- `src/ui/messages.ts` — a plain-language failure message (e.g. "Couldn't copy. Select the
  text and copy it by hand."). Pages show it in `#error`.
- `src/ui/copy-button.test.ts` — jsdom tests, with `navigator.clipboard` mocked.
- `src/pages/encode.ts`, `src/pages/decode.ts` — attach the button and refresh its state
  whenever the output changes. On Decode it is disabled from the start of a reveal to its
  end.
- `src/styles/layout.css` — `.copy-button` sits directly under the output box at every
  width. It picks up the existing button look from `theme.css` automatically.

## Acceptance

- [ ] `npm test` passes, including:
  - the button exists inside `.pane-output` on both pages after mounting;
  - clicking Copy after encoding `Ciao` calls `writeText('CAATCGGCCGACCGTT')`;
  - the button is disabled while `#output` is empty;
  - on Decode, the button is disabled during the reveal and enabled after it;
  - a rejected `writeText` shows the failure message, and `#input` is untouched.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] (manual — user, live URL) On iPhone Safari, Copy on Encode and then paste into
      Decode round-trips a message.

## Out of scope

- Share-sheet integration, a copy button for the input box, and copying formatted text.
- Counters: WP-014. If WP-014 has landed, keep the Copy button and the output counter on
  one tidy row under the box.

## Completion notes

