import { describe, expect, it } from 'vitest';
import { extractDna } from './extract';

describe('extractDna without a separator', () => {
  const unchanged = [
    { name: 'empty string', input: '' },
    { name: 'plain DNA', input: 'CAATCGGCCGACCGTT' },
    { name: 'DNA over several lines', input: 'CAAT\nCGGC\r\nCGAC\rCGTT\n' },
    { name: 'text with no = at all', input: 'header\n\nCAAT' },
  ];

  for (const { name, input } of unchanged) {
    it(`returns the input unchanged: ${name}`, () => {
      expect(extractDna(input)).toBe(input);
    });
  }
});

describe('extractDna with a separator', () => {
  it('returns only what follows the separator', () => {
    expect(extractDna('header\n====\nCAAT')).toBe('CAAT');
  });

  it('uses the last separator when there are several', () => {
    expect(extractDna('a\n====\nb\n=====\nCAAT')).toBe('CAAT');
  });

  const separators = ['=====', '==========', '  ====  ', '\t====\t'];
  for (const separator of separators) {
    it(`counts ${JSON.stringify(separator)} as a separator`, () => {
      expect(extractDna(`header\n${separator}\nCAAT`)).toBe('CAAT');
    });
  }

  it('handles CRLF line endings', () => {
    expect(extractDna('header\r\n====\r\nCAAT')).toBe('CAAT');
  });

  it('handles lone CR line endings', () => {
    expect(extractDna('header\r====\rCAAT')).toBe('CAAT');
  });

  it('returns an empty string when the separator is the last line', () => {
    expect(extractDna('header\n====')).toBe('');
    expect(extractDna('header\n====\n')).toBe('');
  });

  it('returns everything after a separator on the first line', () => {
    expect(extractDna('====\nCAAT\nCGGC')).toBe('CAAT\nCGGC');
  });

  it('keeps the line breaks in what follows', () => {
    expect(extractDna('header\n====\nCAAT\r\nCGGC\n')).toBe('CAAT\r\nCGGC\n');
  });

  it('treats a whole paste that is only a separator as empty', () => {
    expect(extractDna('====')).toBe('');
  });
});

describe('extractDna lines that are not separators', () => {
  const notSeparators = [
    { name: 'only 3 =', input: 'header\n===\nCAAT' },
    { name: '==== mid-line', input: 'see ==== below\nCAAT' },
    { name: '==== followed by other text', input: '==== x\nCAAT' },
    { name: '==== preceded by other text', input: 'x ====\nCAAT' },
    { name: '= signs split by a space', input: 'header\n== ==\nCAAT' },
  ];

  for (const { name, input } of notSeparators) {
    it(`returns the input unchanged: ${name}`, () => {
      expect(extractDna(input)).toBe(input);
    });
  }

  it('skips a non-separator line and uses the real one above it', () => {
    expect(extractDna('header\n====\nCAAT\n=== \nCGGC')).toBe('CAAT\n=== \nCGGC');
  });
});
