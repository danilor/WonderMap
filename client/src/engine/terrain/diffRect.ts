import type { Rect } from '../../model/types';

/**
 * Finds what changed in the terrain grid. A map can have ten million cells and the renderer compares its copy with the
 * grid after every edit, so the comparison reads 32-bit words and only looks at single cells where they differ.
 */

const WORD = 4;
/** Words compared per step of the scanning loops. */
const UNROLL = 4;
/** Shorter ranges are not worth the setup of the word loops. */
const MIN_WORD_RANGE = 2 * UNROLL * WORD;

/** Both arrays as 32-bit words, or `null` when they do not start on a word boundary (a view into the middle of a buffer). */
function wordViews(a: Uint8Array, b: Uint8Array): [Uint32Array, Uint32Array] | null {
  if (a.byteOffset % WORD !== 0 || b.byteOffset % WORD !== 0) return null;
  const count = Math.min(a.length, b.length) >> 2;
  return [new Uint32Array(a.buffer, a.byteOffset, count), new Uint32Array(b.buffer, b.byteOffset, count)];
}

/** Index of the first byte in `[from, to)` that differs between `a` and `b`, or -1. */
export function firstDiff(a: Uint8Array, b: Uint8Array, from: number, to: number): number {
  let i = from;
  const words = to - from >= MIN_WORD_RANGE ? wordViews(a, b) : null;
  if (words) {
    const [wa, wb] = words;
    for (const head = (from + WORD - 1) & ~3; i < head; i++) if (a[i] !== b[i]) return i;
    let w = i >> 2;
    for (const end = to >> 2; w + UNROLL <= end; w += UNROLL) {
      if ((wa[w]! ^ wb[w]!) | (wa[w + 1]! ^ wb[w + 1]!) | (wa[w + 2]! ^ wb[w + 2]!) | (wa[w + 3]! ^ wb[w + 3]!)) break;
    }
    i = w << 2;
  }
  for (; i < to; i++) if (a[i] !== b[i]) return i;
  return -1;
}

/** Index of the last byte in `[from, to)` that differs between `a` and `b`, or -1. */
export function lastDiff(a: Uint8Array, b: Uint8Array, from: number, to: number): number {
  let i = to;
  const words = to - from >= MIN_WORD_RANGE ? wordViews(a, b) : null;
  if (words) {
    const [wa, wb] = words;
    for (const tail = to & ~3; i > tail; ) {
      i--;
      if (a[i] !== b[i]) return i;
    }
    let w = i >> 2;
    for (const start = (from + WORD - 1) >> 2; w - UNROLL >= start; w -= UNROLL) {
      if ((wa[w - 1]! ^ wb[w - 1]!) | (wa[w - 2]! ^ wb[w - 2]!) | (wa[w - 3]! ^ wb[w - 3]!) | (wa[w - 4]! ^ wb[w - 4]!)) break;
    }
    i = w << 2;
  }
  while (i > from) {
    i--;
    if (a[i] !== b[i]) return i;
  }
  return -1;
}

/** Bounding box (cells, max exclusive) of the cells that differ between two equally sized arrays, or `null`. */
export function diffRect(a: Uint8Array, b: Uint8Array, cols: number, rows: number): Rect | null {
  const count = cols * rows;
  const first = firstDiff(a, b, 0, count);
  if (first < 0) return null;
  const last = lastDiff(a, b, first, count);
  const y0 = Math.floor(first / cols);
  const y1 = Math.floor(last / cols);

  // The rows in between only need a look at the cells outside the box found so far.
  let x0 = first - y0 * cols;
  let x1 = x0;
  for (let y = y0; y <= y1; y++) {
    const row = y * cols;
    const end = y === y1 ? last + 1 : row + cols;
    if (x0 > 0) {
      const found = firstDiff(a, b, row, Math.min(row + x0, end));
      if (found >= 0) x0 = found - row;
    }
    if (row + x1 + 1 < end) {
      const found = lastDiff(a, b, row + x1 + 1, end);
      if (found >= 0) x1 = found - row;
    }
  }
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}
