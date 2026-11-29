import { describe, expect, it } from 'vitest';
import { encode } from '../codec/codec';
import { decodeErrorMessage, encodeErrorMessage, showInvisibles } from './messages';

describe('showInvisibles', () => {
  it.each([
    { name: 'BEL (U+0007, control)', text: '\u0007', shown: 'U+0007' },
    { name: 'NUL (U+0000, control)', text: '\u0000', shown: 'U+0000' },
    { name: 'CR (U+000D, control)', text: '\r', shown: 'U+000D' },
    { name: 'tab (U+0009, control)', text: '\t', shown: 'U+0009' },
    { name: 'U+0081 (C1 control)', text: '\u0081', shown: 'U+0081' },
    { name: 'zero-width space (U+200B, format)', text: '​', shown: 'U+200B' },
    { name: 'BOM (U+FEFF, format)', text: '﻿', shown: 'U+FEFF' },
    { name: 'no-break space (U+00A0, whitespace)', text: ' ', shown: 'U+00A0' },
    { name: 'ideographic space (U+3000, whitespace)', text: '　', shown: 'U+3000' },
    { name: 'astral format char (U+E0001)', text: '\u{e0001}', shown: 'U+E0001' },
  ])('shows $name as U+XXXX', ({ text, shown }) => {
    expect(showInvisibles(text)).toBe(shown);
  });

  it.each(['A', 'é', '✓', '😀', '你', 'SS', ' '])('keeps visible text %j as it is', (text) => {
    expect(showInvisibles(text)).toBe(text);
  });
});

describe('encodeErrorMessage', () => {
  it('lists the characters separated by single spaces, in the order given', () => {
    expect(encodeErrorMessage({ kind: 'unsupported-chars', chars: ['😀', '✓'] })).toBe(
      "These characters can't be encoded: 😀 ✓",
    );
  });

  it('lists a repeated character once (codec output for 😀😀)', () => {
    const result = encode('😀😀');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(encodeErrorMessage(result.error)).toBe("This character can't be encoded: 😀");
  });

  it('shows invisible characters as U+XXXX', () => {
    expect(encodeErrorMessage({ kind: 'unsupported-chars', chars: ['\u0007', '😀'] })).toBe(
      "These characters can't be encoded: U+0007 😀",
    );
  });

  it('shows CR from a pasted \\r\\n as U+000D (codec output)', () => {
    const result = encode('a\r\nb');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(encodeErrorMessage(result.error)).toBe("This character can't be encoded: U+000D");
  });
});

describe('decodeErrorMessage', () => {
  it('invalid-letters: names the offending letters', () => {
    expect(decodeErrorMessage({ kind: 'invalid-letters', chars: ['X', '1'] })).toBe(
      "DNA can only use the letters A, C, G and T. These don't belong: X 1",
    );
  });

  it('invalid-letters: uses the singular for one entry and shows invisibles as U+XXXX', () => {
    expect(decodeErrorMessage({ kind: 'invalid-letters', chars: ['​'] })).toBe(
      "DNA can only use the letters A, C, G and T. This doesn't belong: U+200B",
    );
  });

  it('bad-length: names the letter count', () => {
    expect(decodeErrorMessage({ kind: 'bad-length', length: 14 })).toBe(
      'This DNA has 14 letters, but every character uses exactly 4, so the total must be ' +
        'a multiple of 4. Check for a missing or extra letter.',
    );
  });

  it('bad-length: uses the singular for one letter', () => {
    expect(decodeErrorMessage({ kind: 'bad-length', length: 1 })).toMatch(
      /^This DNA has 1 letter, /,
    );
  });

  it('unsupported-groups: names the groups', () => {
    expect(
      decodeErrorMessage({ kind: 'unsupported-groups', groups: ['GAAC', 'AAAA'] }),
    ).toBe("Some groups of 4 letters don't stand for any character: GAAC AAAA");
  });

  it('unsupported-groups: uses the singular for one group', () => {
    expect(decodeErrorMessage({ kind: 'unsupported-groups', groups: ['AAAA'] })).toBe(
      "A group of 4 letters doesn't stand for any character: AAAA",
    );
  });
});
