# DNA Decoder

A pixel-art, pastel static website that encodes messages into DNA (A/C/G/T) and decodes them back, with a letter-by-letter decode animation.

## How work happens here

This project is built in **work packages**. The full method is in the
`project-workflow` skill — load it before planning, executing or reviewing work.

- `docs/product.md` — what we are building and why. Source of truth for intent.
- `docs/architecture.md` — stack, layout, conventions, key decisions.
- `docs/roadmap.md` — phases and the ordered work package index with statuses.
- `docs/progress.md` — session log and open questions. **Read this first when resuming.**
- `docs/packages/WP-*.md` — one file per work package.

## Rules

1. Do not write code outside an `in-progress` work package. If the work isn't in a
   package, say so and stop.
2. Read only what a package's **Read first** section lists. Don't explore the repo.
3. A package is `done` only when its acceptance criteria have been run and pass.
4. Update `docs/progress.md` and the package status before finishing a session.
5. Product questions go under `## Open questions` in `docs/progress.md` — don't guess.

## Commands

`/brief` resume briefing · `/next` run the next package · `/wrap` close out a session
· `/breakdown` re-plan the roadmap

## Project specifics

- Stack: Vite + TypeScript, no UI framework, Vitest. Static site deployed to GitHub Pages.
- The encoding rule in `docs/product.md` is fixed — never change the bit mapping or charset
  (Windows-1252, A=00 C=01 G=10 T=11, MSB first); it would break every existing message.
- Commands: `npm install` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build` · `npm run preview`
- `description.md` is the user's original brief; `docs/product.md` supersedes it.
