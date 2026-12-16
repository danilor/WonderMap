import { describe, expect, it } from 'vitest';
import { absorbSmall, labelComponents } from './components';

/** Draws a grid from rows of characters: '.' is 0, '#' is 1, 'o' is 2. */
function grid(...rows: string[]): { values: Uint8Array; cols: number; rowCount: number } {
  const values = new Uint8Array(rows.length * rows[0]!.length);
  rows.forEach((row, y) => [...row].forEach((c, x) => (values[y * row.length + x] = c === '.' ? 0 : c === '#' ? 1 : 2)));
  return { values, cols: rows[0]!.length, rowCount: rows.length };
}

describe('labelComponents', () => {
  it('finds patches that touch along an edge, but not along a corner', () => {
    const { values, cols, rowCount } = grid('#..', '.#.', '...');
    const found = labelComponents(values, cols, rowCount);
    const land = [...found.value].map((v, c) => (v === 1 ? found.area[c]! : 0)).filter(Boolean);
    expect(land).toEqual([1, 1]);
    expect(found.count).toBe(3);
  });

  it('counts the cells of a patch and tells whether it touches the edge of the grid', () => {
    const { values, cols, rowCount } = grid('.....', '.###.', '.#o#.', '.###.', '.....');
    const found = labelComponents(values, cols, rowCount);
    const at = (x: number, y: number) => found.label[y * cols + x]!;
    expect(found.area[at(1, 1)]).toBe(8);
    expect(found.area[at(2, 2)]).toBe(1);
    expect(found.border[at(0, 0)]).toBe(1);
    expect(found.border[at(1, 1)]).toBe(0);
    expect(found.border[at(2, 2)]).toBe(0);
    expect(found.value[at(2, 2)]).toBe(2);
  });
});

describe('absorbSmall', () => {
  it('gives a speck the value around it and leaves big patches alone', () => {
    const { values, cols, rowCount } = grid('#####', '##o##', '#####', '.....', '.....');
    absorbSmall(values, cols, rowCount, () => 2);
    expect([...values.slice(0, 15)]).toEqual(new Array(15).fill(1));
    expect([...values.slice(15)]).toEqual(new Array(10).fill(0));
  });

  it('asks for a different size per value', () => {
    const { values, cols, rowCount } = grid('#####', '#o.o#', '#####');
    absorbSmall(values, cols, rowCount, (v) => (v === 2 ? 3 : 1));
    expect(values[cols + 1]).toBe(1);
    expect(values[cols + 3]).toBe(1);
    expect(values[cols + 2]).toBe(0);
  });

  it('never picks an ignored value, even when it is the longest border', () => {
    const { values, cols, rowCount } = grid('.....', '..o..', '.....');
    absorbSmall(values, cols, rowCount, (v) => (v === 2 ? 2 : 0), 0);
    expect(values[cols + 2]).toBe(2);
  });
});
