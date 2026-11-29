/**
 * The Windows-1252 byte <-> character table, limited to the characters the product supports.
 *
 * Bytes 0x00–0x7F and 0xA0–0xFF are the Unicode code point with the same value. Bytes
 * 0x80–0x9F use the table below. It is written by hand because browsers have no
 * Windows-1252 encoder, and `TextDecoder('windows-1252')` maps the five unused bytes
 * (0x81 0x8D 0x8F 0x90 0x9D) to C1 control characters instead of rejecting them.
 *
 * Supported bytes: 0x09 (tab), 0x0A (newline), 0x20–0x7E, and 0x80–0xFF minus the five
 * unused bytes. That is 220 characters. Every other byte is a control byte or unused.
 *
 * This mapping is fixed. Changing it would make every existing message undecodable.
 */

/** Windows-1252 bytes 0x80–0x9F → Unicode code point. The five unused bytes are absent. */
const HIGH_BYTE_CODE_POINTS: ReadonlyMap<number, number> = new Map([
  [0x80, 0x20ac], // €
  [0x82, 0x201a], // ‚
  [0x83, 0x0192], // ƒ
  [0x84, 0x201e], // „
  [0x85, 0x2026], // …
  [0x86, 0x2020], // †
  [0x87, 0x2021], // ‡
  [0x88, 0x02c6], // ˆ
  [0x89, 0x2030], // ‰
  [0x8a, 0x0160], // Š
  [0x8b, 0x2039], // ‹
  [0x8c, 0x0152], // Œ
  [0x8e, 0x017d], // Ž
  [0x91, 0x2018], // ‘
  [0x92, 0x2019], // ’
  [0x93, 0x201c], // “
  [0x94, 0x201d], // ”
  [0x95, 0x2022], // •
  [0x96, 0x2013], // –
  [0x97, 0x2014], // —
  [0x98, 0x02dc], // ˜
  [0x99, 0x2122], // ™
  [0x9a, 0x0161], // š
  [0x9b, 0x203a], // ›
  [0x9c, 0x0153], // œ
  [0x9e, 0x017e], // ž
  [0x9f, 0x0178], // Ÿ
]);

/** The code point a supported byte stands for, or `undefined` if the byte is unsupported. */
function supportedCodePoint(byte: number): number | undefined {
  if (byte === 0x09 || byte === 0x0a) return byte; // tab, newline
  if (byte >= 0x20 && byte <= 0x7e) return byte; // printable ASCII (0x7F is DEL, a control)
  if (byte >= 0x80 && byte <= 0x9f) return HIGH_BYTE_CODE_POINTS.get(byte);
  if (byte >= 0xa0 && byte <= 0xff) return byte; // Latin-1, including NBSP and soft hyphen
  return undefined;
}

const BYTE_TO_CHAR = new Map<number, string>();
const CHAR_TO_BYTE = new Map<string, number>();

for (let byte = 0x00; byte <= 0xff; byte++) {
  const codePoint = supportedCodePoint(byte);
  if (codePoint === undefined) continue;
  const char = String.fromCodePoint(codePoint);
  BYTE_TO_CHAR.set(byte, char);
  CHAR_TO_BYTE.set(char, byte);
}

/** The 220 supported characters, in byte order. */
export const SUPPORTED_CHARS: readonly string[] = Object.freeze(Array.from(BYTE_TO_CHAR.values()));

/**
 * The Windows-1252 byte for one supported character (a single code point), or `undefined`
 * if the character is not supported.
 */
export function charToByte(char: string): number | undefined {
  return CHAR_TO_BYTE.get(char);
}

/** The character for a supported Windows-1252 byte, or `undefined` if the byte is unsupported. */
export function byteToChar(byte: number): string | undefined {
  return BYTE_TO_CHAR.get(byte);
}
