# Roadmap — DNA Decoder

> The package index. Source of truth for ordering and dependencies.
> Status here must match the status inside each package file.
> Package files: `docs/packages/WP-NNN-<slug>.md`.

## Phase 1 — Foundations

A runnable, deployable skeleton, plus a fully tested codec that implements the fixed rule.

| ID | Package | Status | Depends on |
|---|---|---|---|
| WP-001 | Runnable skeleton (`WP-001-skeleton.md`) | done | none |
| WP-002 | Deploy to GitHub Pages (`WP-002-deploy-pages.md`) | done | WP-001 |
| WP-003 | Codec: Windows-1252 ↔ DNA (`WP-003-codec.md`) | done | WP-001 |

Why deploy comes this early: it is cheap, and it catches GitHub Pages base-path mistakes
before any UI is built on top of the nav. It also gives a real URL for the phone checks in
Phase 3. Its last check needs a one-time human step (create the GitHub repo, push, set
the Pages source). If that isn't ready, WP-002 can sit `blocked` without holding anything
up: only WP-010 depends on it, and WP-003 onward can proceed.

## Phase 2 — Working encoder and decoder

Both pages work end to end, unstyled. Encoding is instant. Decoding validates, then
reveals the message letter by letter within the duration cap.

| ID | Package | Status | Depends on |
|---|---|---|---|
| WP-004 | Encode page end to end (`WP-004-encode-page.md`) | done | WP-003 |
| WP-005 | Decode page with validation (`WP-005-decode-page.md`) | done | WP-004 |
| WP-006 | Letter-by-letter decode reveal (`WP-006-decode-reveal.md`) | done | WP-005 |

## Phase 3 — Look and feel

The site looks like the product: a responsive layout, a pastel pixel-art theme, and the
placeholder spinner in a gif-ready slot.

| ID | Package | Status | Depends on |
|---|---|---|---|
| WP-007 | Responsive layout (`WP-007-responsive-layout.md`) | done | WP-005 |
| WP-008 | Pixel-art pastel theme (`WP-008-pixel-theme.md`) | done | WP-007 |
| WP-009 | Middle area: placeholder spinner and gif slot (`WP-009-decode-animation-slot.md`) | done | WP-006, WP-008 |

## Phase 4 — Launch

Every must-have is verified against the success criteria in `product.md` on the live site
and on real phones. After this phase the link is ready to share.

| ID | Package | Status | Depends on |
|---|---|---|---|
| WP-010 | Launch check on the live site (`WP-010-launch-check.md`) | done | WP-002, WP-009 |

## Phase 5 — Nice to have

Optional extras from `product.md`. Each one is independent and depends only on the
shipped v1, so any of them can be skipped or reordered without affecting the must-haves.
They are planned in less detail than Phases 1–4. Re-check each against the code as it
actually landed before starting it.

| ID | Package | Status | Depends on |
|---|---|---|---|
| WP-011 | Copy button under the output box (`WP-011-copy-button.md`) | todo | WP-010 |
| WP-012 | Tap the output to skip the reveal (`WP-012-skip-reveal.md`) | todo | WP-010 |
| WP-013 | "How it works" panel (`WP-013-how-it-works.md`) | todo | WP-010 |
| WP-014 | Character and base counters (`WP-014-counters.md`) | todo | WP-010 |
| WP-015 | Ignore a pasted header above a `====` line (`WP-015-paste-separator.md`) | done | WP-010 |
| WP-016 | Decode at the site root, Encode at `encode/` (`WP-016-decode-home.md`) | done | WP-010 |
| WP-017 | Centered site name, a centered and bigger action button (`WP-017-centered-header-button.md`) | done | WP-016 |
| WP-018 | Random lab table under the site name (`WP-018-random-lab-table.md`) | done | WP-017 |
| WP-019 | Slower decode reveal: 100 ms per character, 30 s cap (`WP-019-slower-reveal.md`) | done | WP-010 |
| WP-020 | Always-visible box scrollbars; output follows the reveal (`WP-020-box-scrollbars-autoscroll.md`) | done | WP-019 |

## Deferred

- **Swap in the final decode gif.** This happens when Matteo provides the gif. It is a file
  swap, following the procedure in `docs/architecture.md`. It only becomes a package if the
  gif's size or aspect ratio forces layout changes.
- **Keyboard focus after Decode** (accessibility, found in WP-006). Disabling the focused
  Decode button during the reveal drops keyboard focus to `<body>`, so keyboard users
  must tab back after every decode. The user chose (2026-11-29) to fix it in a later polish
  package rather than in WP-009. It touches `mountDecodePage`'s disable/enable path.
- **Browser end-to-end tests** (e.g. Playwright). Only worth adding if the manual
  layout checks become a burden.
- Dark mode, translations, and characters outside Windows-1252 are non-goals in
  `product.md`. They are not deferred, they are out.
