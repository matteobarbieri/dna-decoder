import type { DecodeError, EncodeError } from '../codec/codec';

/** Control (Cc), format (Cf) and whitespace characters. A plain space is excluded below. */
const INVISIBLE_CHAR = /[\p{Cc}\p{Cf}\p{White_Space}]/u;

/** A code point as `U+XXXX`: uppercase hex, at least four digits. */
function codePointLabel(char: string): string {
  const codePoint = char.codePointAt(0) ?? 0;
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * Makes text safe to show in a message: every character that would be invisible on its own
 * (control, format, and whitespace other than a plain space) becomes `U+XXXX`. Everything
 * else, including emoji and other astral characters, is kept as it is.
 */
export function showInvisibles(text: string): string {
  return Array.from(text, (char) =>
    char !== ' ' && INVISIBLE_CHAR.test(char) ? codePointLabel(char) : char,
  ).join('');
}

/** Entries shown one after another, separated by single spaces, in the order given. */
function list(entries: readonly string[]): string {
  return entries.map(showInvisibles).join(' ');
}

/** Why the message couldn't be encoded, e.g. `These characters can't be encoded: 😀 ✓`. */
export function encodeErrorMessage(error: EncodeError): string {
  const subject = error.chars.length === 1 ? 'This character' : 'These characters';
  return `${subject} can't be encoded: ${list(error.chars)}`;
}

/** Why the DNA couldn't be decoded, in plain words. */
export function decodeErrorMessage(error: DecodeError): string {
  switch (error.kind) {
    case 'invalid-letters': {
      const subject = error.chars.length === 1 ? "This doesn't" : "These don't";
      return `DNA can only use the letters A, C, G and T. ${subject} belong: ${list(error.chars)}`;
    }
    case 'bad-length': {
      const letters = error.length === 1 ? 'letter' : 'letters';
      return (
        `This DNA has ${error.length} ${letters}, but every character uses exactly 4, ` +
        'so the total must be a multiple of 4. Check for a missing or extra letter.'
      );
    }
    case 'unsupported-groups': {
      const subject =
        error.groups.length === 1
          ? "A group of 4 letters doesn't"
          : "Some groups of 4 letters don't";
      return `${subject} stand for any character: ${list(error.groups)}`;
    }
    default: {
      const unhandled: never = error;
      throw new Error(`Unhandled decode error: ${JSON.stringify(unhandled)}`);
    }
  }
}
