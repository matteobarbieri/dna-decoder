/**
 * Text <-> DNA, per the fixed rule in docs/product.md: each character becomes its
 * Windows-1252 byte, split into four 2-bit pairs (most significant first), each pair
 * written as a base: A = 00, C = 01, G = 10, T = 11.
 *
 * Pure: no DOM, no user-facing wording. Bad input never throws; it returns `ok: false`
 * with a structured error that `src/ui/messages.ts` turns into a sentence.
 */
import { byteToChar, charToByte } from './windows1252';

export type EncodeError = { kind: 'unsupported-chars'; chars: string[] };
export type DecodeError =
  | { kind: 'invalid-letters'; chars: string[] }
  | { kind: 'bad-length'; length: number }
  | { kind: 'unsupported-groups'; groups: string[] };
export type EncodeResult = { ok: true; dna: string } | { ok: false; error: EncodeError };
export type DecodeResult = { ok: true; text: string } | { ok: false; error: DecodeError };

/** Base for each 2-bit value: the index is the value. Never change this order. */
const BASES = ['A', 'C', 'G', 'T'] as const;
const BASE_VALUES: ReadonlyMap<string, number> = new Map(BASES.map((base, value) => [base, value]));
const BASES_PER_CHAR = 4;

/** One byte as four bases, most significant pair first. */
function byteToGroup(byte: number): string {
  return (
    BASES[(byte >> 6) & 0b11] + BASES[(byte >> 4) & 0b11] + BASES[(byte >> 2) & 0b11] + BASES[byte & 0b11]
  );
}

/** Four uppercase bases back to their byte. The caller has already checked every letter. */
function groupToByte(group: string): number {
  let byte = 0;
  for (const base of group) {
    byte = (byte << 2) | (BASE_VALUES.get(base) ?? 0);
  }
  return byte;
}

/**
 * The uppercase form of one code point, as reported in `invalid-letters`. A few characters
 * uppercase to several (`ß` → `SS`); those are reported as typed, so every entry is a
 * single code point the user actually entered.
 */
function upperCodePoint(char: string): string {
  const upper = char.toUpperCase();
  return Array.from(upper).length === 1 ? upper : char;
}

/**
 * Encodes text as DNA. The text is NFC-normalised first, so a decomposed accent (`e` +
 * U+0300) encodes like the precomposed character (`è`). All-or-nothing: if any character
 * is unsupported, no DNA is returned and the error lists each unsupported character once,
 * in first-seen order.
 */
export function encode(text: string): EncodeResult {
  const unsupported = new Set<string>();
  const groups: string[] = [];

  for (const char of text.normalize('NFC')) {
    const byte = charToByte(char);
    if (byte === undefined) {
      unsupported.add(char);
    } else if (unsupported.size === 0) {
      groups.push(byteToGroup(byte));
    }
  }

  if (unsupported.size > 0) {
    return { ok: false, error: { kind: 'unsupported-chars', chars: Array.from(unsupported) } };
  }
  return { ok: true, dna: groups.join('') };
}

/**
 * Decodes DNA back to text. Whitespace is removed and case is ignored. Checks run in this
 * order and only the first failure is reported: invalid letters, then bad length (the
 * letter count after whitespace removal, when it is not a multiple of 4), then groups that
 * are not a supported character. Error lists are distinct, in first-seen order.
 */
export function decode(dna: string): DecodeResult {
  const stripped = dna.replace(/\s/g, '');

  const invalid = new Set<string>();
  for (const char of stripped) {
    const upper = upperCodePoint(char);
    if (!BASE_VALUES.has(upper)) invalid.add(upper);
  }
  if (invalid.size > 0) {
    return { ok: false, error: { kind: 'invalid-letters', chars: Array.from(invalid) } };
  }

  // Only A/C/G/T (either case) remain, so one UTF-16 unit is one letter.
  const letters = stripped.toUpperCase();
  if (letters.length % BASES_PER_CHAR !== 0) {
    return { ok: false, error: { kind: 'bad-length', length: letters.length } };
  }

  const unsupported = new Set<string>();
  const chars: string[] = [];
  for (let start = 0; start < letters.length; start += BASES_PER_CHAR) {
    const group = letters.slice(start, start + BASES_PER_CHAR);
    const char = byteToChar(groupToByte(group));
    if (char === undefined) {
      unsupported.add(group);
    } else if (unsupported.size === 0) {
      chars.push(char);
    }
  }

  if (unsupported.size > 0) {
    return { ok: false, error: { kind: 'unsupported-groups', groups: Array.from(unsupported) } };
  }
  return { ok: true, text: chars.join('') };
}
