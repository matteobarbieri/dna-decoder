# DNA Decoder

A small pixel-art, pastel website that turns a message into a DNA sequence (A, C, G, T)
and back. Each character becomes exactly four bases using a fixed, public rule, so anyone
with the site can decode what you send them, accented letters included. Decoding types the
message out letter by letter with a little animation. It is a fun way to send a note to
friends and family, not encryption.

**Live site:** https://matteobarbieri.github.io/dna-decoder/

## Run it

Needs Node 22 (see `.nvmrc`).

```bash
npm install          # install dependencies (CI uses: npm ci)
npm run dev          # dev server: Encode at http://localhost:5173/, Decode at /decode/
npm test             # Vitest, single run
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ locally (honours BASE_PATH)
```

Every push to `main` is tested, built and deployed to GitHub Pages by
`.github/workflows/deploy.yml`.

## More

- `docs/product.md`: what the site does, and the encoding rule.
- `docs/architecture.md`: how it is built. Its section "Decode animation slot and the gif
  swap" explains how to replace the placeholder spinner with the final gif.
