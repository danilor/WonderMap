/** Connected patches of equal cells in a grid: for removing specks and for finding islands, lakes and regions. */

export interface Components {
  /** Number of the patch every cell belongs to. */
  label: Int32Array;
  count: number;
  /** Cells in each patch. */
  area: Int32Array;
  /** The value shared by the cells of each patch. */
  value: Uint8Array;
  /** 1 when the patch touches the edge of the grid. */
  border: Uint8Array;
}

/** Cells that touch along an edge belong together (4-connected). */
export function labelComponents(values: Uint8Array, cols: number, rows: number): Components {
  const n = cols * rows;
  const label = new Int32Array(n).fill(-1);
  const stack = new Int32Array(n);
  const area: number[] = [];
  const value: number[] = [];
  const border: number[] = [];
  for (let start = 0; start < n; start++) {
    if (label[start] !== -1) continue;
    const id = area.length;
    const v = values[start]!;
    let top = 0;
    stack[top++] = start;
    label[start] = id;
    let cells = 0;
    let touches = 0;
    while (top > 0) {
      const i = stack[--top]!;
      cells++;
      const x = i % cols;
      const y = (i - x) / cols;
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) touches = 1;
      if (x > 0 && label[i - 1] === -1 && values[i - 1] === v) {
        label[i - 1] = id;
        stack[top++] = i - 1;
      }
      if (x < cols - 1 && label[i + 1] === -1 && values[i + 1] === v) {
        label[i + 1] = id;
        stack[top++] = i + 1;
      }
      if (y > 0 && label[i - cols] === -1 && values[i - cols] === v) {
        label[i - cols] = id;
        stack[top++] = i - cols;
      }
      if (y < rows - 1 && label[i + cols] === -1 && values[i + cols] === v) {
        label[i + cols] = id;
        stack[top++] = i + cols;
      }
    }
    area.push(cells);
    value.push(v);
    border.push(touches);
  }
  return { label, count: area.length, area: Int32Array.from(area), value: Uint8Array.from(value), border: Uint8Array.from(border) };
}

/** Values are small numbers: a terrain or a water code. */
const VALUE_RANGE = 32;

/**
 * Gives every patch smaller than `minArea(value)` cells the value its neighbours share most along its border,
 * so that a biome never shows as a speck. Neighbours holding `ignore` are never chosen. Works in place.
 */
export function absorbSmall(values: Uint8Array, cols: number, rows: number, minArea: (value: number) => number, ignore = -1): void {
  const { label, count, area, value } = labelComponents(values, cols, rows);
  const slot = new Int32Array(count).fill(-1);
  let small = 0;
  for (let c = 0; c < count; c++) if (area[c]! < minArea(value[c]!)) slot[c] = small++;
  if (small === 0) return;

  const tally = new Int32Array(small * VALUE_RANGE);
  const n = cols * rows;
  const count1 = (s: number, v: number) => {
    if (v !== ignore) tally[s * VALUE_RANGE + v]!++;
  };
  for (let i = 0; i < n; i++) {
    const s = slot[label[i]!]!;
    if (s < 0) continue;
    const x = i % cols;
    const own = label[i]!;
    if (x > 0 && label[i - 1] !== own) count1(s, values[i - 1]!);
    if (x < cols - 1 && label[i + 1] !== own) count1(s, values[i + 1]!);
    if (i >= cols && label[i - cols] !== own) count1(s, values[i - cols]!);
    if (i < n - cols && label[i + cols] !== own) count1(s, values[i + cols]!);
  }
  const best = new Uint8Array(small);
  for (let s = 0; s < small; s++) {
    let top = 0;
    for (let v = 0; v < VALUE_RANGE; v++) {
      if (tally[s * VALUE_RANGE + v]! > top) {
        top = tally[s * VALUE_RANGE + v]!;
        best[s] = v;
      }
    }
    if (top === 0) best[s] = 255;
  }
  for (let i = 0; i < n; i++) {
    const s = slot[label[i]!]!;
    if (s >= 0 && best[s] !== 255) values[i] = best[s]!;
  }
}
