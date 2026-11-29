# Progress — DNA Decoder

> Newest entries at the top. Read this first when resuming work.
> Keep it lean: collapse finished phases into a two-line summary.

## Current state

- Phase: 1 — Foundations
- In progress: none
- Done: WP-001
- Next up: WP-002 Deploy to GitHub Pages (`docs/packages/WP-002-deploy-pages.md`) — run
  `/next`. Its last check needs the GitHub repo (see Open questions); if that isn't ready,
  WP-003 Codec is also runnable (`/next WP-003`).
- Commands: `npm ci` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
  · `npm run preview` (Node 22).

---

## 2026-11-29 — WP-001 Runnable skeleton — done

Vite 8 + TS 7.0.2 + Vitest 5 skeleton, Encode at `/`, Decode at `decode/`, relative nav.
Reviewer re-ran acceptance independently: `npm ci`, `npm test` (10/10 in `site.test.ts`),
typecheck, build (both pages), `BASE_PATH=/dna-decoder/` build greps, dev-server curls all
pass. Manual browser nav check **not run** (needs a human; hrefs verified by test + curl).
Deviations (reviewer: acceptable): added devDep `@types/node@^22` (typecheck fails without
it); root-absolute check covers all `<a>` tags, not whole file (stylesheet `<link>` may be
root-absolute); Vite 8 top-level `input` for MPA; extra "Versions" bullet in architecture.md.
FOR-NEXT: WP-002 passes `BASE_PATH=/<repo>/` (trailing slash). If TS 7 causes trouble, pin
`typescript@^5`. `site.test.ts` regex only matches double-quoted attrs; WP-004 may move to DOM
parsing — keep the `<a href="/` test.
Next: WP-002 (or WP-003 if the GitHub repo isn't ready).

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

- **GitHub repo for WP-002 — mostly resolved 2026-11-29:** public repo
  `matteobarbieri/dna-decoder` created, `main` (default) + `docs/project-plan` pushed, Pages
  source = GitHub Actions → https://matteobarbieri.github.io/dna-decoder/ (so
  `BASE_PATH=/dna-decoder/`). Still needed before WP-002's workflow can be pushed: the `gh`
  token lacks the `workflow` scope (`gh auth refresh -h github.com -s workflow`). Git has no
  HTTPS credential helper; push via `gh auth setup-git` or a one-off
  `-c credential.helper='!gh auth git-credential'`. Repo-local git email is `neopard@gmail.com`.
- Final decode gif: size/aspect ratio unknown until Matteo provides it. Placeholder
  spinner until then; middle area sized for ~96–128 px square.
- **WP-001 manual check:** click the nav links on `npm run dev` (Encode ↔ Decode). Use the
  links or `/decode/` with trailing slash — `/decode` 404s in Vite dev (Pages redirects).
- **Keep or drop** the "Versions" bullet WP-001 added to `docs/architecture.md`? Accurate but
  unrequested, and it pins major versions someone must keep current.
- **For WP-007:** architecture.md allows root-absolute stylesheet `<link>`s in HTML, but the
  Layout section says entry TS files import styles. Pick one when doing WP-007.
