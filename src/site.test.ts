import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type NavLink = { text: string; href: string | undefined; current: string | undefined };

type PageSpec = {
  name: string;
  file: string;
  nav: NavLink[];
  entry: string;
};

/**
 * The IDs both pages share, in source order (see "Pages and shared markup" in
 * docs/architecture.md). Each must appear exactly once.
 */
const SHARED_IDS: readonly string[] = ['input', 'action', 'error', 'middle', 'output'];

/** Where each shared element sits, as a path of tag.class selectors starting at <main>. */
const SHARED_ID_PLACES: Record<string, string> = {
  input: 'main > div.workspace > section.pane.pane-input',
  action: 'main > div.workspace > section.pane.pane-input',
  error: 'main > div.workspace > section.pane.pane-input',
  middle: 'main > div.workspace',
  output: 'main > div.workspace > section.pane.pane-output',
};

/** Elements that have no closing tag. */
const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);

const pages: PageSpec[] = [
  {
    name: 'Encode',
    file: '../index.html',
    nav: [
      { text: 'Encode', href: './', current: 'page' },
      { text: 'Decode', href: 'decode/', current: undefined },
    ],
    entry: '/src/entry-encode.ts',
  },
  {
    name: 'Decode',
    file: '../decode/index.html',
    nav: [
      { text: 'Encode', href: '../', current: undefined },
      { text: 'Decode', href: './', current: 'page' },
    ],
    entry: '/src/entry-decode.ts',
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

type ParsedElement = {
  tag: string;
  id: string | undefined;
  classes: string[];
  /** Open elements enclosing this one, outermost first. */
  ancestors: ParsedElement[];
};

/**
 * Lists every element in source order with its enclosing elements. A deliberately small
 * tag walker for our own two hand-written pages: it doesn't understand comments or tags
 * inside <script>, and a closing tag closes everything opened after its matching open tag.
 */
function parseElements(html: string): ParsedElement[] {
  const elements: ParsedElement[] = [];
  const open: ParsedElement[] = [];
  for (const match of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const [, closing, name, rest] = match;
    const tag = name.toLowerCase();
    if (closing) {
      const index = open.map((element) => element.tag).lastIndexOf(tag);
      if (index !== -1) open.length = index;
      continue;
    }
    const attributes = parseAttributes(rest);
    const element: ParsedElement = {
      tag,
      id: attributes.get('id'),
      classes: (attributes.get('class') ?? '').split(/\s+/).filter((className) => className !== ''),
      ancestors: [...open],
    };
    elements.push(element);
    if (!VOID_ELEMENTS.has(tag) && !rest.trimEnd().endsWith('/')) open.push(element);
  }
  return elements;
}

function elementIds(html: string): string[] {
  return parseElements(html)
    .map((element) => element.id)
    .filter((id): id is string => id !== undefined);
}

/** `section.pane.pane-input` */
function selector(element: ParsedElement): string {
  return [element.tag, ...element.classes].join('.');
}

/** The element's enclosing elements from <main> inwards, e.g. `main > div.workspace`. */
function placeFrom(element: ParsedElement, outermost: string): string {
  const start = element.ancestors.findIndex((ancestor) => ancestor.tag === outermost);
  return element.ancestors
    .slice(Math.max(start, 0))
    .map(selector)
    .join(' > ');
}

function moduleScriptSources(html: string): string[] {
  return Array.from(html.matchAll(/<script\b([^>]*)>/g), (match) => parseAttributes(match[1]))
    .filter((attributes) => attributes.get('type') === 'module')
    .map((attributes) => attributes.get('src') ?? '');
}

describe.each(pages)('$name page ($file)', ({ file, nav, entry }) => {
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

  it('contains each shared element ID exactly once', () => {
    const found = elementIds(html);
    expect(
      SHARED_IDS.map((id) => ({ id, count: found.filter((other) => other === id).length })),
    ).toEqual(SHARED_IDS.map((id) => ({ id, count: 1 })));
  });

  it('has the shared IDs in source order (which is also the phone stacking order)', () => {
    expect(elementIds(html).filter((id) => SHARED_IDS.includes(id))).toEqual(SHARED_IDS);
  });

  it('has one .workspace holding the input and output .pane sections', () => {
    const elements = parseElements(html);
    expect(
      elements.filter((element) => element.classes.includes('workspace')).map(selector),
    ).toEqual(['div.workspace']);
    expect(
      elements
        .filter((element) => element.classes.includes('pane'))
        .map((element) => `${placeFrom(element, 'main')} > ${selector(element)}`),
    ).toEqual([
      'main > div.workspace > section.pane.pane-input',
      'main > div.workspace > section.pane.pane-output',
    ]);
  });

  it('places each shared element inside its wrapper', () => {
    const elements = parseElements(html);
    const places = Object.fromEntries(
      SHARED_IDS.map((id) => {
        const element = elements.find((candidate) => candidate.id === id);
        return [id, element === undefined ? undefined : placeFrom(element, 'main')];
      }),
    );
    expect(places).toEqual(SHARED_ID_PLACES);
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
