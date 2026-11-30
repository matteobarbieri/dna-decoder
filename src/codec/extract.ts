/**
 * Finds the DNA in a paste that may carry a header, such as instructions or a link shared
 * from a pastebin, above it. Pure: no DOM, and it never throws.
 */

/** A line made only of `=` signs, at least 4 of them, once surrounding whitespace is trimmed. */
const SEPARATOR = /^={4,}$/;

/**
 * Returns the text after the **last** separator line (a line made only of 4 or more `=`,
 * with optional whitespace around them), or `pasted` unchanged if there is no separator.
 * Lines break on `\r\n`, `\r` or `\n`; the returned text keeps its line breaks, which
 * `decode` ignores along with all other whitespace. A separator on the last line returns
 * `''`.
 *
 * The last separator wins because the header is free text and may contain `====` lines
 * of its own, while the DNA below can never contain `=`, so no separator can sit inside
 * it. A `====` with other text on the same line is not a separator.
 */
export function extractDna(pasted: string): string {
  // The capture group keeps the line breaks: even indices are lines, odd ones the breaks
  // after them.
  const parts = pasted.split(/(\r\n|\r|\n)/);
  for (let i = parts.length - 1; i >= 0; i -= 2) {
    if (SEPARATOR.test(parts[i].trim())) {
      return parts.slice(i + 2).join('');
    }
  }
  return pasted;
}
