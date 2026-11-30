// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { LAB_TABLE_COUNT, LAB_TABLE_GRID, mountLabTable, pickLabTable } from './lab-table';

/** A `random` that makes `pickLabTable` return `index`. */
function randomFor(index: number): () => number {
  return () => index / LAB_TABLE_COUNT;
}

describe('the sprite sheet layout', () => {
  it('is an 8×8 grid of 64 tables', () => {
    expect(LAB_TABLE_GRID).toBe(8);
    expect(LAB_TABLE_COUNT).toBe(64);
  });
});

describe('pickLabTable', () => {
  it.each([
    [0, 0],
    [0.5, 32],
    [0.999999, 63],
    [1, 63],
  ])('maps random() = %d to tile %d', (value, index) => {
    expect(pickLabTable(() => value)).toBe(index);
  });

  it('returns an integer tile index in 0–63 with the real Math.random', () => {
    for (let i = 0; i < 200; i += 1) {
      const index = pickLabTable();
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(LAB_TABLE_COUNT);
    }
  });
});

describe('mountLabTable', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<header><p class="site-name">DNA Decoder</p><div class="lab-table" aria-hidden="true"></div></header>';
  });

  function labTable(): HTMLElement {
    const table = document.querySelector<HTMLElement>('.lab-table');
    if (table === null) throw new Error('test page has no .lab-table');
    return table;
  }

  it.each([
    [0, '0', '0'],
    [10, '2', '1'],
    [63, '7', '7'],
  ])('shows tile %d at column %s, row %s', (index, col, row) => {
    mountLabTable(document, randomFor(index));
    const table = labTable();
    expect(table.style.getPropertyValue('--lab-col')).toBe(col);
    expect(table.style.getPropertyValue('--lab-row')).toBe(row);
  });

  it('marks the table as ready once a tile is picked', () => {
    expect(labTable().classList.contains('is-ready')).toBe(false);
    mountLabTable(document, randomFor(10));
    expect(labTable().classList.contains('is-ready')).toBe(true);
  });

  it('does nothing, and does not throw, when the page has no .lab-table', () => {
    document.body.innerHTML = '<header><p class="site-name">DNA Decoder</p></header>';
    const before = document.body.innerHTML;
    expect(() => mountLabTable(document, randomFor(10))).not.toThrow();
    expect(document.body.innerHTML).toBe(before);
  });
});
