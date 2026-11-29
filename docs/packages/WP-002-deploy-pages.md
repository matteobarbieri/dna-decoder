# WP-002 — Deploy to GitHub Pages

Status: todo
Depends on: WP-001
Phase: 1

## Goal

Every push to `main` runs the tests, builds with the project-page base path and deploys
to GitHub Pages, so the site is live at a public URL. Doing this before any UI exists
catches base-path mistakes early, and gives later packages a real URL for phone checks.

## Read first

- docs/architecture.md — sections Deploy, Pages and shared markup, Key decisions
- vite.config.ts
- package.json
- .nvmrc

## Deliverables

- `.github/workflows/deploy.yml`:
  - Name `Deploy`. Triggers: `push` to `main`, and `workflow_dispatch`.
  - `permissions: { contents: read, pages: write, id-token: write }`, plus a concurrency
    group `pages` with `cancel-in-progress: false`.
  - Job `build`: `actions/checkout` → `actions/setup-node` (`node-version-file: .nvmrc`,
    `cache: npm`) → `npm ci` → `npm test` → `npm run build` with
    `env: BASE_PATH: /${{ github.event.repository.name }}/` → `actions/configure-pages` →
    `actions/upload-pages-artifact` (`path: dist`).
  - Job `deploy`: `needs: build`, `environment: { name: github-pages, url: ${{ steps.deployment.outputs.page_url }} }`,
    then `actions/deploy-pages` (`id: deployment`).
  - Use the current major version of each official action.
- `docs/architecture.md` — Deploy section. Correct anything that turned out differently.
  Replace the `https://<user>.github.io/<repo>/` placeholder with the real URL if the
  repo exists. Otherwise leave it and say so in the completion notes.

## Acceptance

- [ ] `npx --yes js-yaml .github/workflows/deploy.yml > /dev/null` succeeds (the YAML parses).
- [ ] `BASE_PATH=/dna-decoder/ npm run build` succeeds. Both `dist/index.html` and
      `dist/decode/index.html` reference their JS under `/dna-decoder/assets/`.
- [ ] Start `BASE_PATH=/dna-decoder/ npm run preview` (it serves on port 4173 by default).
      Then `curl -sf http://localhost:4173/dna-decoder/` and
      `curl -sf http://localhost:4173/dna-decoder/decode/` both succeed, and
      `curl -sf` on the JS asset URL referenced by each page succeeds.
- [ ] (manual) In a browser on that preview, the nav goes Encode → Decode → Encode and stays
      under `/dna-decoder/`.
- [ ] (manual — user) After the one-time GitHub setup below and a push to `main`, the
      Deploy workflow run is green. `https://<user>.github.io/<repo>/` shows Encode, the nav
      reaches Decode and back, and the browser console shows no 404s.

**One-time GitHub setup (human only — agents must not create repos or push):** create the
GitHub repository, add it as `origin`, push `main`, then set Settings → Pages → Source to
**GitHub Actions**.

If the GitHub side isn't set up yet: complete every local check, list the human steps in
the completion notes, and mark this package `blocked` with the reason "waiting for GitHub
repo + Pages setup". No package before WP-010 depends on this one.

## Out of scope

- A custom domain, PR preview deploys, and cache headers.
- Any application code or styling.
- Creating the GitHub repository, adding remotes, committing, or pushing. These belong to
  the user.

## Completion notes

