import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Plain paths, not `new URL(..., import.meta.url)`: under jsdom the global `URL` is not
// Node's, the result comes out as an http: URL, and `node:fs` rejects it.
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * Replaces the current (jsdom) document's content with an HTML file from the project root,
 * e.g. `loadPage('index.html')` (Decode) or `loadPage('encode/index.html')` (Encode).
 *
 * Scripts are removed, never executed: tests call `mount…Page(document)` themselves.
 * Needs a DOM, so only use it in files marked `// @vitest-environment jsdom`.
 */
export function loadPage(relativePath: string): void {
  const html = readFileSync(resolve(projectRoot, relativePath), 'utf8');
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  for (const script of Array.from(parsed.querySelectorAll('script'))) {
    script.remove();
  }
  document.replaceChild(document.importNode(parsed.documentElement, true), document.documentElement);
}
