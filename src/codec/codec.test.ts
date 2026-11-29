import { describe, expect, it } from 'vitest';
import { decode, encode } from './codec';
import { SUPPORTED_CHARS, byteToChar, charToByte } from './windows1252';

// Independent restatement of the fixed rule, so the tests don't trust the code under test.
const UNUSED_BYTES = [0x81, 0x8d, 0x8f, 0x90, 0x9d];

function isSupportedByte(byte: number): boolean {
  return (
    byte === 0x09 ||
    byte === 0x0a ||
    (byte >= 0x20 && byte <= 0x7e) ||
    (byte >= 0x80 && byte <= 0xff && !UNUSED_BYTES.includes(byte))
  );
}

const ALL_BYTES = Array.from({ length: 256 }, (_, byte) => byte);
const SUPPORTED_BYTES = ALL_BYTES.filter(isSupportedByte);

/** A byte as four bases: its base-4 digits, most significant first, with 0123 → ACGT. */
function groupFor(byte: number): string {
  return Array.from(byte.toString(4).padStart(4, '0'), (digit) => 'ACGT'[Number(digit)]).join('');
}

function roundTrips(text: string): boolean {
  const encoded = encode(text);
  if (!encoded.ok) return false;
  const decoded = decode(encoded.dna);
  return decoded.ok && decoded.text === text;
}

describe('example vectors from docs/product.md', () => {
  const vectors = [
    { name: 'C', text: 'C', dna: 'CAAT' },
    { name: 'i', text: 'i', dna: 'CGGC' },
    { name: 'a', text: 'a', dna: 'CGAC' },
    { name: 'o', text: 'o', dna: 'CGTT' },
    { name: 'è', text: 'è', dna: 'TGGA' },
    { name: '’', text: '’', dna: 'GCAG' },
    { name: '€', text: '€', dna: 'GAAA' },
    { name: 'newline', text: '\n', dna: 'AAGG' },
    { name: 'Ciao', text: 'Ciao', dna: 'CAATCGGCCGACCGTT' },
  ];

  it.each(vectors)('encodes $name as $dna', ({ text, dna }) => {
    expect(encode(text)).toEqual({ ok: true, dna });
  });

  it.each(vectors)('decodes $dna back to $name', ({ text, dna }) => {
    expect(decode(dna)).toEqual({ ok: true, text });
  });
});

describe('supported character set', () => {
  it('has 220 characters', () => {
    expect(SUPPORTED_CHARS.length).toBe(220);
  });

  it('lists exactly the supported bytes, in byte order, one code point each', () => {
    expect(SUPPORTED_CHARS.map(charToByte)).toEqual(SUPPORTED_BYTES);
    expect(SUPPORTED_CHARS.filter((char) => Array.from(char).length !== 1)).toEqual([]);
  });

  it('agrees with the WHATWG windows-1252 decoder for every supported byte', () => {
    const decoder = new TextDecoder('windows-1252');
    const mismatches = SUPPORTED_BYTES.filter(
      (byte) => byteToChar(byte) !== decoder.decode(Uint8Array.of(byte)),
    );
    expect(mismatches).toEqual([]);
  });

  it('round-trips every character on its own', () => {
    expect(SUPPORTED_CHARS.filter((char) => !roundTrips(char))).toEqual([]);
  });

  it('round-trips the whole set as one string, at 4 bases per character', () => {
    const all = SUPPORTED_CHARS.join('');
    const encoded = encode(all);
    expect(encoded.ok && encoded.dna.length).toBe(4 * 220);
    expect(roundTrips(all)).toBe(true);
  });
});

describe('every possible 4-letter group', () => {
  it('decodes exactly when its byte is supported', () => {
    const wrong = ALL_BYTES.filter((byte) => decode(groupFor(byte)).ok !== isSupportedByte(byte));
    expect(wrong).toEqual([]);
  });

  it('decodes supported bytes to their character', () => {
    const wrong = SUPPORTED_BYTES.filter((byte) => {
      const result = decode(groupFor(byte));
      return !result.ok || result.text !== byteToChar(byte);
    });
    expect(wrong).toEqual([]);
  });
});

describe('real messages', () => {
  it('round-trips L’è bello… 5€ exactly', () => {
    expect(roundTrips('L’è bello… 5€')).toBe(true);
  });

  it('round-trips a message with a newline and a tab exactly', () => {
    expect(roundTrips('Ciao\n\tmondo')).toBe(true);
  });
});

describe('encode rejections', () => {
  it('lists unsupported characters once each, in first-seen order, as whole code points', () => {
    expect(encode('😀✓😀')).toEqual({
      ok: false,
      error: { kind: 'unsupported-chars', chars: ['😀', '✓'] },
    });
  });

  it.each([
    { name: 'Cyrillic', text: 'Привет', chars: ['П', 'р', 'и', 'в', 'е', 'т'] },
    // Γειά with a precomposed ά (U+03AC), written as escapes so the source is unambiguous.
    { name: 'Greek', text: '\u0393\u03b5\u03b9\u03ac', chars: ['Γ', 'ε', 'ι', 'ά'] },
    { name: 'Chinese', text: '你好', chars: ['你', '好'] },
  ])('rejects $name', ({ text, chars }) => {
    expect(encode(text)).toEqual({ ok: false, error: { kind: 'unsupported-chars', chars } });
  });

  it.each([
    { name: 'U+0000 (NUL)', char: '\u0000' },
    { name: 'U+0007 (BEL)', char: '\u0007' },
    { name: 'U+000D (CR)', char: '\r' },
    { name: 'U+007F (DEL)', char: '\u007F' },
    { name: 'U+0081 (C1 control at an unused slot)', char: '\u0081' },
    { name: 'U+009D (C1 control at an unused slot)', char: '\u009D' },
  ])('rejects $name', ({ char }) => {
    expect(encode(char)).toEqual({ ok: false, error: { kind: 'unsupported-chars', chars: [char] } });
  });

  it('rejects a message as a whole when one character is unsupported', () => {
    expect(encode('Ciao 😀')).toEqual({
      ok: false,
      error: { kind: 'unsupported-chars', chars: ['😀'] },
    });
  });
});

describe('decode rejections', () => {
  describe('invalid letters', () => {
    it.each([
      { dna: 'CAAX', chars: ['X'] },
      { dna: 'CA1T', chars: ['1'] },
      { dna: 'CAXX', chars: ['X'] },
      { dna: 'caxx', chars: ['X'] },
      { dna: 'CA😀T', chars: ['😀'] },
      { dna: 'CAAß', chars: ['ß'] },
    ])('reports $chars for $dna', ({ dna, chars }) => {
      expect(decode(dna)).toEqual({ ok: false, error: { kind: 'invalid-letters', chars } });
    });

    it('reports invalid letters before a bad length', () => {
      expect(decode('CAX')).toEqual({ ok: false, error: { kind: 'invalid-letters', chars: ['X'] } });
    });
  });

  describe('bad length', () => {
    it.each([
      { dna: 'CAA', length: 3 },
      { dna: 'CAAT C', length: 5 },
    ])('reports length $length for "$dna"', ({ dna, length }) => {
      expect(decode(dna)).toEqual({ ok: false, error: { kind: 'bad-length', length } });
    });

    it('reports a bad length before unsupported groups', () => {
      expect(decode('GAACG')).toEqual({ ok: false, error: { kind: 'bad-length', length: 5 } });
    });
  });

  describe('unsupported groups', () => {
    it.each([
      { name: 'unused 0x81', group: 'GAAC' },
      { name: 'unused 0x8D', group: 'GATC' },
      { name: 'unused 0x8F', group: 'GATT' },
      { name: 'unused 0x90', group: 'GCAA' },
      { name: 'unused 0x9D', group: 'GCTC' },
      { name: 'control 0x00', group: 'AAAA' },
      { name: 'control 0x0D', group: 'AATC' },
      { name: 'control 0x7F', group: 'CTTT' },
    ])('rejects $group ($name)', ({ group }) => {
      expect(decode(group)).toEqual({ ok: false, error: { kind: 'unsupported-groups', groups: [group] } });
    });

    it('lists each unsupported group once, uppercase, and returns no text', () => {
      expect(decode('GAACGAAC')).toEqual({
        ok: false,
        error: { kind: 'unsupported-groups', groups: ['GAAC'] },
      });
      expect(decode('CAAT gaac CGGC AAAA GAAC')).toEqual({
        ok: false,
        error: { kind: 'unsupported-groups', groups: ['GAAC', 'AAAA'] },
      });
    });
  });
});

describe('decode tolerance', () => {
  it.each(['caat cggc', 'CAAT\nCGGC\t'])('decodes %j to Ci', (dna) => {
    expect(decode(dna)).toEqual({ ok: true, text: 'Ci' });
  });
});

describe('NFC normalisation', () => {
  it('encodes e + combining grave (U+0300) like precomposed è (U+00E8)', () => {
    const decomposed = encode('e\u0300');
    expect(decomposed).toEqual(encode('\u00e8'));
    expect(decomposed).toEqual({ ok: true, dna: 'TGGA' });
  });
});

describe('empty input', () => {
  it('encodes an empty string to empty DNA', () => {
    expect(encode('')).toEqual({ ok: true, dna: '' });
  });

  it('decodes whitespace-only input to empty text', () => {
    expect(decode(' \n ')).toEqual({ ok: true, text: '' });
  });
});
