# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 1 — Foundations
- In progress: none
- Next up: WP-001 Runnable skeleton (`docs/packages/WP-001-skeleton.md`) — run `/next`

---

## 2026-11-29 — roadmap planned

`/breakdown` wrote `docs/architecture.md`, `docs/roadmap.md` and 14 packages (all `todo`):
Phase 1 Foundations (WP-001–003), Phase 2 Encoder/decoder (WP-004–006), Phase 3 Look and
feel (WP-007–009), Phase 4 Launch check (WP-010), Phase 5 Nice to have (WP-011–014,
skippable). Deploy (WP-002) is early to catch base-path issues; only WP-010 depends on it.
Planner assumptions worth a glance: 220 supported chars incl. 0xA0 NBSP and 0xAD soft
hyphen; encoder NFC-normalises input; errors clear the output box; empty input is a no-op;
Decode lives at `decode/`; fonts Press Start 2P + VT323 bundled via `@fontsource`.
Decided: decode reveal lasts at least 1 s (`MIN_REVEAL_MS = 1000`) so the spinner is
visible on short messages — product.md, architecture.md and WP-006 updated.

## 2026-11-29 — project kicked off

Product spec written and confirmed (`docs/product.md`). Decisions: friends-and-family
static site on GitHub Pages, Windows-1252 charset at 4 bases/char (A=00 C=01 G=10 T=11),
Vite + TypeScript + Vitest, English UI.

---

## Open questions

- **GitHub repo for WP-002:** WP-002's final check needs Matteo to create the GitHub repo,
  push, and set Pages source to "GitHub Actions". WP-002 may sit `blocked` until then;
  WP-003 onward can proceed.
- Final decode gif: size/aspect ratio unknown until Matteo provides it. Placeholder
  spinner until then; middle area sized for ~96–128 px square.
