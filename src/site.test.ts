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
  action: 'main > div.workspace > div.actions',
  error: 'main > div.workspace > div.actions',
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

/**
 * The two real pages. Their nav is commented out for now (see "Core experience" in
 * docs/product.md); `nav` is what the commented-out nav must hold, so uncommenting it works.
 */
const pages: PageSpec[] = [
  {
    name: 'Decode',
    file: '../index.html',
    nav: [
      { text: 'Encode', href: 'encode/', current: undefined },
      { text: 'Decode', href: './', current: 'page' },
    ],
    entry: '/src/entry-decode.ts',
  },
  {
    name: 'Encode',
    file: '../encode/index.html',
    nav: [
      { text: 'Encode', href: './', current: 'page' },
      { text: 'Decode', href: '../', current: undefined },
    ],
    entry: '/src/entry-encode.ts',
  },
];

/** The old Decode URL, kept as a redirect to the site root so existing links still work. */
const REDIRECT_FILE = '../decode/index.html';

function readPage(file: string): string {
  return readFileSync(new URL(file, import.meta.url), 'utf8');
}

const HTML_COMMENT = /<!--([\s\S]*?)-->/g;

/** Removes every HTML comment, so commented-out markup can't satisfy a structural check. */
function stripComments(html: string): string {
  return html.replace(HTML_COMMENT, '');
}

/** The text inside each HTML comment, in source order. */
function commentBodies(html: string): string[] {
  return Array.from(html.matchAll(HTML_COMMENT), (match) => match[1]);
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
  attributes: Map<string, string>;
  /** Open elements enclosing this one, outermost first. */
  ancestors: ParsedElement[];
};

/**
 * Lists every element in source order with its enclosing elements. A deliberately small
 * tag walker for our own two hand-written pages: it doesn't understand comments (pass it
 * `stripComments(html)`) or tags inside <script>, and a closing tag closes everything opened
 * after its matching open tag.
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
      attributes,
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

/** Every `<a …>` opening tag, as written. */
function anchorTags(html: string): string[] {
  return Array.from(html.matchAll(/<a\b[^>]*>/g), (match) => match[0]);
}

/** The attributes of every `<meta …>` tag. */
function metaTags(html: string): Map<string, string>[] {
  return Array.from(html.matchAll(/<meta\b([^>]*)>/g), (match) => parseAttributes(match[1]));
}

describe.each(pages)('$name page ($file)', ({ file, nav, entry }) => {
  /** The raw file, comments included. */
  const html = readPage(file);
  /** The markup a browser renders: comments removed. */
  const live = stripComments(html);

  it('has no <nav> outside comments', () => {
    expect(parseElements(live).filter((element) => element.tag === 'nav')).toEqual([]);
  });

  it('has no <h1> outside comments', () => {
    expect(parseElements(live).filter((element) => element.tag === 'h1')).toEqual([]);
  });

  it('has exactly one commented-out <nav>', () => {
    expect(navBlocks(html)).toHaveLength(1);
    expect(commentBodies(html).flatMap(navBlocks)).toHaveLength(1);
  });

  it('has commented-out nav links with exactly the expected relative hrefs and aria-current', () => {
    const [block] = commentBodies(html).flatMap(navBlocks);
    expect(navLinks(block ?? '')).toEqual(nav);
  });

  it('marks exactly one commented-out nav link as the current page', () => {
    const [block] = commentBodies(html).flatMap(navBlocks);
    const current = navLinks(block ?? '').filter((link) => link.current !== undefined);
    expect(current).toHaveLength(1);
    expect(current[0]?.current).toBe('page');
  });

  it('contains each shared element ID exactly once', () => {
    const found = elementIds(live);
    expect(
      SHARED_IDS.map((id) => ({ id, count: found.filter((other) => other === id).length })),
    ).toEqual(SHARED_IDS.map((id) => ({ id, count: 1 })));
  });

  it('has the shared IDs in source order (which is also the phone stacking order)', () => {
    expect(elementIds(live).filter((id) => SHARED_IDS.includes(id))).toEqual(SHARED_IDS);
  });

  it('has one .workspace holding the input and output .pane sections', () => {
    const elements = parseElements(live);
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
    const elements = parseElements(live);
    const places = Object.fromEntries(
      SHARED_IDS.map((id) => {
        const element = elements.find((candidate) => candidate.id === id);
        return [id, element === undefined ? undefined : placeFrom(element, 'main')];
      }),
    );
    expect(places).toEqual(SHARED_ID_PLACES);
  });

  it('has one decorative .lab-table in <header>, right after .site-name', () => {
    const elements = parseElements(live);
    const tables = elements.filter((element) => element.classes.includes('lab-table'));
    expect(
      tables.map((element) => `${placeFrom(element, 'header')} > ${selector(element)}`),
    ).toEqual(['header > div.lab-table']);
    const [table] = tables;
    expect(table?.attributes.get('aria-hidden')).toBe('true');
    const header = table?.ancestors[table.ancestors.length - 1];
    const siblings = elements.filter(
      (element) => element.ancestors[element.ancestors.length - 1] === header,
    );
    const position = table === undefined ? -1 : siblings.indexOf(table);
    expect(siblings.slice(Math.max(position - 1, 0), position + 1).map(selector)).toEqual([
      'p.site-name',
      'div.lab-table',
    ]);
  });

  it('loads its entry file as a module script', () => {
    expect(moduleScriptSources(live)).toEqual([entry]);
  });

  // Vite rewrites root-absolute <script>/<link> URLs with the base, but not link hrefs, so a
  // root-absolute <a href="/..."> would break under a GitHub project-page base path. Checked
  // on the raw file, so the commented-out nav is guarded too.
  it('contains no root-absolute link href (href="/)', () => {
    const anchors = anchorTags(html);
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors.filter((tag) => tag.includes('href="/'))).toEqual([]);
  });
});

describe(`Decode redirect page (${REDIRECT_FILE})`, () => {
  const html = readPage(REDIRECT_FILE);
  const live = stripComments(html);

  it('refreshes straight to the site root (url=../)', () => {
    const refresh = metaTags(live)
      .filter((attributes) => attributes.get('http-equiv') === 'refresh')
      .map((attributes) => attributes.get('content'));
    expect(refresh).toEqual(['0; url=../']);
  });

  it('has a visible fallback link to the site root', () => {
    expect(anchorTags(live).map((tag) => parseAttributes(tag).get('href'))).toEqual(['../']);
  });

  it('loads no module script', () => {
    expect(moduleScriptSources(html)).toEqual([]);
  });

  it('contains no root-absolute link href (href="/)', () => {
    expect(anchorTags(html).filter((tag) => tag.includes('href="/'))).toEqual([]);
  });
});
