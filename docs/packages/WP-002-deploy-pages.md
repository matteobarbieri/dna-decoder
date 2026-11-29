# WP-002 — Deploy to GitHub Pages

Status: done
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

**Done (2026-11-29).** The reviewer independently re-ran every agent-runnable check and all
passed. The user pushed `main` at `6cf08d7` and Deploy run 46295479230 was green (build and
deploy). `curl` on the live site returned 200 for both pages and all their scripts. The user
then confirmed in a browser that the nav goes Encode → Decode → Encode with no console 404s.
- Added `.github/workflows/deploy.yml` exactly as specified: workflow `Deploy`, triggers
  `push` to `main` and `workflow_dispatch`, permissions
  `contents: read, pages: write, id-token: write`, concurrency group `pages` with
  `cancel-in-progress: false`. Job `build` (ubuntu-latest): checkout → setup-node
  (`node-version-file: .nvmrc`, `cache: npm`) → `npm ci` → `npm test` → `npm run build`
  with `BASE_PATH: /${{ github.event.repository.name }}/` → configure-pages →
  upload-pages-artifact (`path: dist`). Job `deploy`: `needs: build`, environment
  `github-pages` with `url: ${{ steps.deployment.outputs.page_url }}`, then deploy-pages
  (`id: deployment`).
- Action majors, checked against each repo's latest GitHub release on 2026-11-29:
  `actions/checkout@v7` (v7.0.1), `actions/setup-node@v7` (v7.1.0),
  `actions/configure-pages@v6` (v6.0.0), `actions/upload-pages-artifact@v5` (v5.0.0),
  `actions/deploy-pages@v5` (v5.0.1). The floating major tags all exist. None of the
  release notes change the inputs used here. setup-node v7 still accepts `cache: npm`.
- `docs/architecture.md` Deploy section: described the two jobs, the permissions and
  concurrency, and the action majors. Replaced the URL placeholder with the real one,
  https://matteobarbieri.github.io/dna-decoder/, and recorded that the one-time setup is
  done for `matteobarbieri/dna-decoder`.

**Acceptance results (local, Node v22.23.3).**
- YAML parse: `npx --yes js-yaml .github/workflows/deploy.yml > /dev/null`, exit 0.
- `npm ci` + `npm test` (the CI steps) passed: 1 file, 10 tests.
- `BASE_PATH=/dna-decoder/ npm run build`, exit 0. `dist/index.html` loads
  `/dna-decoder/assets/encode-Btv2P-C0.js` and `dist/decode/index.html` loads
  `/dna-decoder/assets/decode-4RP58VXp.js`. Both modulepreload links are also under
  `/dna-decoder/assets/`.
- `BASE_PATH=/dna-decoder/ npm run preview` (port 4173): `curl -sf` on `/dna-decoder/`,
  `/dna-decoder/decode/`, each page's script and the shared modulepreload polyfill all
  exited 0 with HTTP 200. Extra checks: `/decode/` (outside the base) and
  `/dna-decoder/nope/` return 404. The preview server was stopped afterwards.
- (manual) Browser nav check: **not run**, because agents have no browser here. As a
  stand-in, both nav targets (`decode/` from Encode, `../` from Decode) resolve to URLs
  under `/dna-decoder/` that return 200. A human should still click through once.
- (manual — user) Live Deploy run and live-site check: **not run, and it can't pass
  yet**. The GitHub side is ready (repo public, `main` pushed, Pages source = GitHub
  Actions), but `deploy.yml` exists only in the working tree on branch
  `feat/wp-001-skeleton`. It is not committed or on `main`.

**Human steps left:** commit `.github/workflows/deploy.yml`, then merge the **whole**
`feat/wp-001-skeleton` branch into `main` and push. `origin/main` has only the docs commit.
The WP-001 skeleton (`package.json`, lockfile, `src/`, `vite.config.ts`) exists only on that
branch, so pushing `deploy.yml` on its own would fail at `npm ci`. Then check that the Deploy run in the Actions tab is green, open
https://matteobarbieri.github.io/dna-decoder/, click Encode → Decode → Encode, and check
the console for 404s.

**Deviations:** none from the deliverables. `runs-on: ubuntu-latest` was not specified
in the package but each job needs a runner.

**For later packages:**
- When Pages source is set to GitHub Actions, GitHub usually limits the `github-pages`
  environment to deployments from the default branch. A `workflow_dispatch` run started
  from another branch will then fail at the `deploy` job. That is expected, not a bug.
- `dist/` is gitignored. Nothing about the build output needs committing.

