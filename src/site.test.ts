import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type NavLink = { text: string; href: string | undefined; current: string | undefined };

type PageSpec = {
  name: string;
  file: string;
  nav: NavLink[];
  entry: string;
  /** Element IDs the page must contain, each exactly once. */
  ids: readonly string[];
};

/** The IDs both pages share (see "Pages and shared markup" in docs/architecture.md). */
const SHARED_IDS = ['input', 'action', 'error', 'middle', 'output'] as const;

const pages: PageSpec[] = [
  {
    name: 'Encode',
    file: '../index.html',
    nav: [
      { text: 'Encode', href: './', current: 'page' },
      { text: 'Decode', href: 'decode/', current: undefined },
    ],
    entry: '/src/entry-encode.ts',
    ids: SHARED_IDS,
  },
  {
    name: 'Decode',
    file: '../decode/index.html',
    nav: [
      { text: 'Encode', href: '../', current: undefined },
      { text: 'Decode', href: './', current: 'page' },
    ],
    entry: '/src/entry-decode.ts',
    // WP-005 adds the shared markup to the Decode page and sets this to SHARED_IDS.
    ids: [],
  },
];

function readPage(file: string): string {
  return readFileSync(new URL(file, import.meta.url), 'utf8');
}

/** Parses `name="value"` pairs from the inside of an opening tag. */
function parseAttributes(source: string): Map<string, string> {
  const attributes = new Map<string, string>();
  for (const match of source.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)) {
    attributes.set(match[1], match[2]);
  }
  return attributes;
}

function navBlocks(html: string): string[] {
  return Array.from(html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g), (match) => match[1]);
}

function navLinks(nav: string): NavLink[] {
  return Array.from(nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g), (match) => {
    const attributes = parseAttributes(match[1]);
    return {
      text: match[2].trim(),
      href: attributes.get('href'),
      current: attributes.get('aria-current'),
    };
  });
}

function elementIds(html: string): string[] {
  return Array.from(html.matchAll(/<[a-zA-Z][\w-]*\b([^>]*)>/g), (match) =>
    parseAttributes(match[1]).get('id'),
  ).filter((id): id is string => id !== undefined);
}

function moduleScriptSources(html: string): string[] {
  return Array.from(html.matchAll(/<script\b([^>]*)>/g), (match) => parseAttributes(match[1]))
    .filter((attributes) => attributes.get('type') === 'module')
    .map((attributes) => attributes.get('src') ?? '');
}

describe.each(pages)('$name page ($file)', ({ file, nav, entry, ids }) => {
  const html = readPage(file);

  it('has exactly one <nav>', () => {
    expect(navBlocks(html)).toHaveLength(1);
  });

  it('has nav links with exactly the expected relative hrefs and aria-current', () => {
    const [block] = navBlocks(html);
    expect(navLinks(block ?? '')).toEqual(nav);
  });

  it('marks exactly one nav link as the current page', () => {
    const [block] = navBlocks(html);
    const current = navLinks(block ?? '').filter((link) => link.current !== undefined);
    expect(current).toHaveLength(1);
    expect(current[0]?.current).toBe('page');
  });

  it.skipIf(ids.length === 0)('contains each shared element ID exactly once', () => {
    const found = elementIds(html);
    expect(ids.map((id) => ({ id, count: found.filter((other) => other === id).length }))).toEqual(
      ids.map((id) => ({ id, count: 1 })),
    );
  });

  it('loads its entry file as a module script', () => {
    expect(moduleScriptSources(html)).toEqual([entry]);
  });

  // Vite rewrites root-absolute <script>/<link> URLs with the base, but not link hrefs, so a
  // root-absolute <a href="/..."> would break under a GitHub project-page base path.
  it('contains no root-absolute link href (href="/)', () => {
    const anchors = Array.from(html.matchAll(/<a\b[^>]*>/g), (match) => match[0]);
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors.filter((tag) => tag.includes('href="/'))).toEqual([]);
  });
});
