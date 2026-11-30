# WP-016 — Decode at the site root, Encode at `encode/`

Status: done
Depends on: WP-010
Phase: 5

## Goal

The site opens on Decode at its root (`<base>`), Encode moves to `<base>encode/`, and the
old `<base>decode/` URL redirects to the root, so existing links keep working. On both
pages the nav and the `<h1>` are commented out, so Encode can only be reached by typing its URL.

## Read first

- docs/product.md — section "Core experience" (first paragraph) and Assumptions item 7 ("Navigation") only
- docs/architecture.md — sections Layout, Pages and shared markup, Conventions (the
  `loadPage` note), Key decisions, How to run it
- index.html (today: the Encode page)
- decode/index.html (today: the Decode page)
- vite.config.ts
- src/site.test.ts
- src/test/load-page.ts — the doc comment only
- The `loadPage(` lines in `src/pages/decode.test.ts` and `src/pages/encode.test.ts`. Find
  them with grep; don't read those files in full.

## Deliverables

- `index.html` — becomes the **Decode** page: today's `decode/index.html` content, keeping
  its `<title>`, meta description and `/src/entry-decode.ts` module script.
- `encode/index.html` — new. It holds the **Encode** page: today's `index.html` content,
  keeping its `<title>`, meta description and `/src/entry-encode.ts` module script.
- On both pages:
  - The whole `<nav>…</nav>` is wrapped in one HTML comment, with a short note above it
    (e.g. `<!-- Nav hidden for now (2026-11-30). Uncomment to restore. -->`). The
    commented nav's hrefs are fixed for the new layout, so uncommenting it just works:
    - Decode page (`index.html`): Encode → `encode/`, Decode → `./` with `aria-current="page"`.
    - Encode page (`encode/index.html`): Encode → `./` with `aria-current="page"`, Decode → `../`.
  - The `<h1>` is commented out the same way.
  - HTML comments must never contain `--` inside them (same lesson as the spinner SVG).
  - `<header>` keeps `<p class="site-name">DNA Decoder</p>`. Everything else in `<main>`
    is unchanged. `#middle` stays exactly `<div id="middle"></div>`.
- `decode/index.html` — becomes a redirect page with no module script:
  - `<meta http-equiv="refresh" content="0; url=../">`
  - `<meta name="robots" content="noindex">`
  - `lang="en"`, charset and viewport metas, `<title>DNA Decoder</title>`
  - a visible fallback in `<body>`: `<p><a href="../">Go to DNA Decoder</a></p>`
  - Don't add `<link rel="canonical" href="../">`. Vite rewrites `<link href>` URLs, and
    `../` isn't an asset.
- `vite.config.ts` — three inputs: `decode` → `index.html`, `encode` → `encode/index.html`,
  `'decode-redirect'` → `decode/index.html`. Update the `appType` comment, which currently
  says "falling back to the Encode page".
- `src/site.test.ts`:
  - The page specs follow the new files: Decode at `../index.html`, and Encode at
    `../encode/index.html`. Each spec keeps its entry script and the nav hrefs listed above.
  - Add a helper that strips HTML comments (`/<!--[\s\S]*?-->/g`). Run the structural
    checks (shared IDs, their places, wrappers, module script) on the stripped HTML, so
    commented markup can't satisfy them.
  - Replace the live-nav checks with these: the stripped HTML has **no** `<nav>` and
    **no** `<h1>`. The raw HTML has exactly one commented-out `<nav>`, whose links have
    exactly the expected hrefs and `aria-current`, with exactly one marked current.
  - The "no root-absolute link href" test keeps running on the raw HTML, so it also guards
    the commented nav.
  - A spec for `../decode/index.html`: it has the refresh meta with `url=../`, an
    `<a href="../">`, no module script, and no root-absolute href.
- `src/pages/decode.test.ts` — `loadPage('decode/index.html')` → `loadPage('index.html')`.
  In the Encode → Decode round trip, `loadPage('index.html')` (the Encode step) →
  `loadPage('encode/index.html')`. Change no other lines.
- `src/pages/encode.test.ts` — `loadPage('index.html')` → `loadPage('encode/index.html')`.
- `src/test/load-page.ts` — update the example paths in the doc comment.
- `README.md` — the `npm run dev` line: Decode at `http://localhost:5173/`, Encode at `/encode/`.
- `docs/architecture.md` — bring the sections listed under Read first in line: the file
  tree (`index.html` = Decode, `encode/index.html` = Encode, `decode/index.html` =
  redirect), the pages table, the page outline (nav and `<h1>` commented out), the nav row
  and relative-link note (new hrefs), the `site.test.ts` description, the `loadPage`
  example, the "Page structure" key decision (opens on Decode, and why the redirect
  exists), and How to run it.

## Acceptance

- [ ] `npm test` passes. The only changes to existing page tests are the `loadPage` paths.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes, and:
  - `dist/index.html` loads the decode bundle, with no `<nav>` and no `<h1>` outside comments;
  - `dist/encode/index.html` exists and loads the encode bundle;
  - `dist/decode/index.html` contains `http-equiv="refresh"` with `url=../`, and no `<script`.
- [ ] `BASE_PATH=/dna-decoder/ npm run build` passes. In its output, the asset URLs in
      `dist/index.html` and `dist/encode/index.html` start with `/dna-decoder/`, and the
      redirect still says `url=../`.
- [ ] `grep -rn 'href="/' index.html encode/index.html decode/index.html` finds nothing.
- [x] (manual — user, `npm run dev`) `/` shows Decode with "DNA Decoder" on top, no nav and
      no "Decode" heading, and decoding still works. `/encode/` shows Encode and encodes.
      `/decode/` lands on `/`.

## Out of scope

- Centering the site name, moving the action button, or resizing it (WP-017).
- Promoting "DNA Decoder" to an `<h1>`, or any other heading or landmark change.
- Restyling or deleting the nav CSS in `theme.css`. It stays for when the nav comes back.
- A `404.html`, a favicon, or any change to `.github/workflows/deploy.yml`.
- Any change to `src/pages/*.ts`, `src/ui/`, `src/codec/` or the entry files.

## Completion notes

**What was done**

- `index.html` is now the Decode page and `encode/index.html` (new) the Encode page. Each is
  the old file moved, with only these changes: the `<nav>` is wrapped in one comment, with
  `<!-- Nav hidden for now (2026-11-30). Uncomment to restore. -->` above it, and its hrefs
  fixed (Decode: `encode/` and `./` current; Encode: `./` current and `../`). The `<h1>` is
  commented out as `<!-- <h1>…</h1> -->`, with a similar "Page heading hidden for now" note
  above it. Titles, meta descriptions, entry scripts, `<main>` and `#middle` are unchanged.
  No comment contains `--`.
- `decode/index.html` is the redirect page exactly as specified (refresh `0; url=../`,
  `robots noindex`, `lang`, charset, viewport, `<title>DNA Decoder</title>`, fallback link,
  no script, no canonical). It also has a one-line comment explaining why the page exists.
- `vite.config.ts`: inputs `decode` → `index.html`, `encode` → `encode/index.html`,
  `'decode-redirect'` → `decode/index.html`. The `appType` comment now says it would fall
  back to the Decode page at the root. The build gives no warning for the script-less input
  and copies it to `dist/decode/index.html` unchanged.
- `src/site.test.ts`: the page specs now point at `../index.html` (Decode) and
  `../encode/index.html` (Encode). New helpers: `stripComments` and `commentBodies` (both
  built on `/<!--([\s\S]*?)-->/g`), plus `anchorTags` and `metaTags`. The structural checks
  (IDs, their order, wrappers, module script) run on `live = stripComments(html)`. The three
  live-nav tests are replaced by five: no `<nav>` and no `<h1>` in the live markup (using the
  tag walker), exactly one commented-out `<nav>`, its links equal the spec, and exactly one
  link is marked current. The root-absolute href test still runs on the raw file. There is a
  new `describe` for `../decode/index.html` with four tests: the refresh content is exactly
  `0; url=../`, the only `<a>` is `href="../"`, there is no module script, and there is no
  root-absolute href.
- Page tests: only the `loadPage` paths changed (`decode.test.ts` lines 53, 222 and 230;
  `encode.test.ts` line 26). `load-page.ts` doc example, README dev line updated.
- `docs/architecture.md`: Layout tree, pages table (with a redirect row), page outline,
  nav row, `site.test.ts` paragraph, relative-link note (plus a "no `--` in HTML comments"
  bullet and a "`decode/` redirect" bullet), `appType` note, `loadPage` example, "Page
  structure" key decision and How to run it. The Stack line also changed, from "two HTML
  entry points" to "three HTML inputs". That line wasn't in the listed sections, but it had
  become wrong.

**Tests:** 168 before, 176 after (8 files both times). Each page spec has two more tests
(9 → 11), and the redirect spec adds four. Mutation check: I uncommented the nav and `<h1>`
in `index.html` and five site tests failed. I then restored the file and confirmed it is
byte-identical to before.

**Acceptance (run by implementer)**

- `npm test`: 176 passed. `npm run typecheck`: clean.
- `npm run build`: passes. `dist/index.html` loads `/assets/decode-*.js`. With comments
  stripped it has no `<nav` and no `<h1` (count 0). `dist/encode/index.html` exists and loads
  `/assets/encode-*.js`. `dist/decode/index.html` has `http-equiv="refresh"
  content="0; url=../"` and no `<script` (count 0).
- `BASE_PATH=/dna-decoder/ npm run build`: passes. All script, modulepreload and stylesheet
  URLs in `dist/index.html` and `dist/encode/index.html` start with `/dna-decoder/assets/`.
  The redirect still says `url=../`.
- `grep -rn 'href="/' index.html encode/index.html decode/index.html` finds nothing (exit 1).
- Manual `npm run dev` check: not run. It is for the user.

**Deviations:** none of substance. The two small extras are the explanatory comment in
`decode/index.html` and the Stack-line fix in `architecture.md`. One oddity in the package
itself: the **Read first** list points at "success criterion 7" in `product.md`, but the 7th
success criterion is the gif swap, which has nothing to do with this package. It made no
difference to the work.

**For WP-017**

- The pages are now `index.html` (Decode) and `encode/index.html` (Encode). Edit those two.
  `decode/index.html` is only the redirect and has no `<main>`, so leave it alone. The page
  tests load `index.html` and `encode/index.html`.
- Moving `#action` and `#error` into `div.actions` means updating `SHARED_ID_PLACES` in
  `src/site.test.ts`, and probably the `.pane` expectations in the
  "has one .workspace holding…" test, depending on where `div.actions` sits. These checks
  run on comment-stripped HTML, so commented-out markup won't count in either direction.
  Any new HTML comment must not contain `--`.
- `<header>` now holds `<p class="site-name">` plus two comment lines (note and commented
  nav). The nav CSS in `theme.css` is untouched, and any header rule that spaced the name
  against the nav now has only the name to place.
- `docs/architecture.md` "Pages and shared markup" (outline, ID table and the
  `site.test.ts` paragraph) is where the `div.actions` change needs to be recorded.
