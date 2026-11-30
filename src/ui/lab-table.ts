// The decorative lab table under the site name: picks one of the 64 tiles at random on
// each page load. The sprite sheet (src/assets/lab-tables.png) is an 8×8 grid of 32px
// tiles; the `.lab-table` rule in src/styles/theme.css mirrors that layout and shows the
// tile chosen here through `--lab-col` and `--lab-row`.

/** Tiles per row and per column of the sprite sheet. */
export const LAB_TABLE_GRID = 8;

/** Number of tables on the sprite sheet. */
export const LAB_TABLE_COUNT = LAB_TABLE_GRID * LAB_TABLE_GRID;

/** A tile index in 0–63. A `random()` of exactly 1 still gives the last tile. */
export function pickLabTable(random: () => number = Math.random): number {
  return Math.min(Math.floor(random() * LAB_TABLE_COUNT), LAB_TABLE_COUNT - 1);
}

/** Shows a random table in `.lab-table`, if the page has one. */
export function mountLabTable(doc: Document, random: () => number = Math.random): void {
  const table = doc.querySelector<HTMLElement>('.lab-table');
  if (table === null) return;
  const index = pickLabTable(random);
  table.style.setProperty('--lab-col', String(index % LAB_TABLE_GRID));
  table.style.setProperty('--lab-row', String(Math.floor(index / LAB_TABLE_GRID)));
  table.classList.add('is-ready');
}
