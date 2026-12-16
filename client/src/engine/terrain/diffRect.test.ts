import { describe, expect, it } from 'vitest';
import { createTerrainLayer, paintStroke, withTerrainId } from '../../model/terrainLayer';
import type { Rect } from '../../model/types';
import { diffRect, firstDiff, lastDiff } from './diffRect';

/** The obvious way, cell by cell. */
function naiveRect(a: Uint8Array, b: Uint8Array, cols: number, rows: number): Rect | null {
  let x0 = cols;
  let y0 = rows;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (a[y * cols + x] === b[y * cols + x]) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = y;
    }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

/** A copy of `size` bytes that starts `offset` bytes into its buffer, so it is not aligned to a 32-bit word. */
function viewAt(size: number, offset: number): Uint8Array {
  return new Uint8Array(new ArrayBuffer(size + offset), offset, size);
}

describe('diffRect', () => {
  const [cols, rows] = [9, 7];
  const blank = () => new Uint8Array(cols * rows);

  it('is null when nothing differs', () => {
    expect(diffRect(blank(), blank(), cols, rows)).toBeNull();
    expect(diffRect(new Uint8Array(0), new Uint8Array(0), 0, 0)).toBeNull();
  });

  it('finds a single changed cell', () => {
    const b = blank();
    b[3 * cols + 4] = 1;
    expect(diffRect(blank(), b, cols, rows)).toEqual({ x0: 4, y0: 3, x1: 5, y1: 4 });
  });

  it('finds the corners of the grid', () => {
    const first = blank();
    first[0] = 1;
    expect(diffRect(blank(), first, cols, rows)).toEqual({ x0: 0, y0: 0, x1: 1, y1: 1 });
    const last = blank();
    last[cols * rows - 1] = 1;
    expect(diffRect(blank(), last, cols, rows)).toEqual({ x0: cols - 1, y0: rows - 1, x1: cols, y1: rows });
  });

  it('covers the whole grid when everything changed', () => {
    const b = blank().fill(2);
    expect(diffRect(blank(), b, cols, rows)).toEqual({ x0: 0, y0: 0, x1: cols, y1: rows });
  });

  it('returns the bounding box of scattered changes', () => {
    const c = blank();
    c[2 * cols + 3] = 1;
    c[6 * cols + 7] = 1;
    c[4 * cols + 5] = 1;
    expect(diffRect(blank(), c, cols, rows)).toEqual({ x0: 3, y0: 2, x1: 8, y1: 7 });
  });

  it('sees a change on the left and on the right of rows between the first and the last', () => {
    const b = blank();
    b[1 * cols + 4] = 1;
    b[3 * cols + 0] = 1;
    b[4 * cols + 8] = 1;
    b[5 * cols + 4] = 1;
    expect(diffRect(blank(), b, cols, rows)).toEqual({ x0: 0, y0: 1, x1: 9, y1: 6 });
  });

  it('agrees with a cell by cell comparison on random edits of random sizes', () => {
    const rand = lcg(7);
    for (let round = 0; round < 400; round++) {
      const w = 1 + Math.floor(rand() * 90);
      const h = 1 + Math.floor(rand() * 40);
      const offset = Math.floor(rand() * 4);
      const a = viewAt(w * h, offset);
      const b = viewAt(w * h, Math.floor(rand() * 4));
      for (let i = 0; i < a.length; i++) a[i] = b[i] = rand() < 0.5 ? 0 : 1 + Math.floor(rand() * 5);
      const edits = Math.floor(rand() * 4);
      for (let e = 0; e < edits; e++) {
        // Each edit is a small block, so some rounds change cells far apart and some only a few close together.
        const bx = Math.floor(rand() * w);
        const by = Math.floor(rand() * h);
        const bw = 1 + Math.floor(rand() * 5);
        const bh = 1 + Math.floor(rand() * 5);
        for (let y = by; y < Math.min(h, by + bh); y++) for (let x = bx; x < Math.min(w, bx + bw); x++) b[y * w + x] = (b[y * w + x]! + 1) % 7;
      }
      expect(diffRect(a, b, w, h), `${w}x${h} round ${round}`).toEqual(naiveRect(a, b, w, h));
    }
  });

  it('finds the change of one cell wherever it is in a large grid', () => {
    const [w, h] = [301, 203];
    const a = new Uint8Array(w * h);
    const b = new Uint8Array(w * h);
    for (const [x, y] of [[0, 0], [300, 0], [0, 202], [300, 202], [150, 100], [3, 101], [297, 5]] as const) {
      b[y * w + x] = 9;
      expect(diffRect(a, b, w, h)).toEqual({ x0: x, y0: y, x1: x + 1, y1: y + 1 });
      b[y * w + x] = 0;
    }
  });

  it('finds the cells an edit of the terrain changed', () => {
    const t = withTerrainId(createTerrainLayer(480, 360), 'grass');
    const snapshot = t.layer.data.slice();
    const rect = paintStroke(t.layer, { points: [[100, 100]], radius: 30, value: t.value, mode: 'paint', roughness: 0 });
    expect(rect).not.toBeNull();
    expect(diffRect(snapshot, t.layer.data, t.layer.cols, t.layer.rows)).toEqual(rect);
  });
});

describe('firstDiff and lastDiff', () => {
  it('find the ends of the differing bytes of a range, aligned or not', () => {
    const rand = lcg(11);
    for (let round = 0; round < 300; round++) {
      const size = 1 + Math.floor(rand() * 200);
      const a = viewAt(size, Math.floor(rand() * 4));
      const b = viewAt(size, Math.floor(rand() * 4));
      for (let i = 0; i < size; i++) a[i] = b[i] = Math.floor(rand() * 256);
      const flips = Math.floor(rand() * 4);
      for (let f = 0; f < flips; f++) b[Math.floor(rand() * size)]! ^= 0x10;
      const from = Math.floor(rand() * size);
      const to = from + Math.floor(rand() * (size - from + 1));
      let first = -1;
      let last = -1;
      for (let i = from; i < to; i++) {
        if (a[i] === b[i]) continue;
        if (first < 0) first = i;
        last = i;
      }
      expect(firstDiff(a, b, from, to), `first in [${from}, ${to}) of ${size}`).toBe(first);
      expect(lastDiff(a, b, from, to), `last in [${from}, ${to}) of ${size}`).toBe(last);
    }
  });

  it('ignore differences outside the range', () => {
    const a = new Uint8Array(100);
    const b = new Uint8Array(100);
    b[10] = 1;
    b[90] = 1;
    expect(firstDiff(a, b, 11, 90)).toBe(-1);
    expect(lastDiff(a, b, 11, 90)).toBe(-1);
    expect(firstDiff(a, b, 11, 91)).toBe(90);
    expect(lastDiff(a, b, 10, 90)).toBe(10);
  });
});
