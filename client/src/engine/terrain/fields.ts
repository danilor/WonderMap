import type { Rect, TerrainLayer } from '../../model/types';

/**
 * Blurred copies of the terrain grid. The renderer samples these (bilinearly) to get smooth coastlines,
 * shallow water, beaches and soft transitions between terrains from a coarse 4 px grid.
 *
 * They exist only for a small window of the map at a time (a chunk and a few cells around it), never for the whole map,
 * so neither memory nor time depends on the size of the map. All arrays are Uint8 (0..255 = 0..1).
 *
 * The blur is exact integer arithmetic on 0/1 masks, so a cell gets the same value from every window that contains it:
 * neighbouring chunks agree to the last bit, there are no seams, and the result does not depend on the order of painting.
 * Cells beyond the map edge repeat the edge cells, so land running off the map does not create a coast there.
 */

export interface BlurSpec {
  radius: number;
  passes: number;
}

export const BLUR = {
  /** Smooths the coast line itself. */
  coast: { radius: 1, passes: 2 },
  /** Distance-to-coast on land: inner shade and beaches. */
  mid: { radius: 3, passes: 2 },
  /** Distance-to-coast in the sea: shallows and ripples. */
  big: { radius: 7, passes: 2 },
  /** Transition between two land terrains. */
  weight: { radius: 2, passes: 2 },
} as const satisfies Record<string, BlurSpec>;

const reachOf = (spec: BlurSpec) => spec.radius * spec.passes;

/** How far (in cells) a changed cell can influence the blurred fields. */
export const FIELD_REACH = Math.max(...Object.values(BLUR).map(reachOf)) + 2;

/** The three land blurs read their cells from one window with the reach of the widest of them. */
const LAND_REACH = Math.max(reachOf(BLUR.coast), reachOf(BLUR.mid), reachOf(BLUR.big));

/** The part of a terrain layer the blurs read. */
export type CellGrid = Pick<TerrainLayer, 'cols' | 'rows' | 'data'>;

export interface FieldWindow {
  /** Size of the map the window belongs to, in cells. */
  mapCols: number;
  mapRows: number;
  /** The cells of the map that the arrays cover; `width` is also their row length. */
  x0: number;
  y0: number;
  width: number;
  height: number;
  /** Land (any terrain) against sea: the coastline. */
  coast: Uint8Array;
  /** Land blurred wider: distance to the coast on land. */
  mid: Uint8Array;
  /** Land blurred widest: distance to the coast in the sea. */
  big: Uint8Array;
  /** Blurred indicator of each requested terrain value. */
  weights: Map<number, Uint8Array>;
}

const LAND_MASK = new Uint8Array(256).fill(1);
LAND_MASK[0] = 0;

/** Work arrays of the blurs, kept between calls (each is as large as the biggest window so far). */
const scratch: Record<'land' | 'mask' | 'a' | 'b', Int32Array> = { land: new Int32Array(0), mask: new Int32Array(0), a: new Int32Array(0), b: new Int32Array(0) };

const room = (buffer: Int32Array, size: number) => (buffer.length >= size ? buffer : new Int32Array(size));

/**
 * The blurred fields for the cells of `rect` (inside the map, max exclusive). `values` are the terrain values whose
 * weights are wanted; terrains that are not nearby can be left out, their weights would be zero.
 */
export function computeFields(grid: CellGrid, rect: Rect, values: readonly number[] = []): FieldWindow {
  const width = rect.x1 - rect.x0;
  const height = rect.y1 - rect.y0;
  const size = width * height;
  const fields: FieldWindow = {
    mapCols: grid.cols,
    mapRows: grid.rows,
    x0: rect.x0,
    y0: rect.y0,
    width,
    height,
    coast: new Uint8Array(size),
    mid: new Uint8Array(size),
    big: new Uint8Array(size),
    weights: new Map(),
  };
  if (size === 0) return fields;

  const lw = width + 2 * LAND_REACH;
  const lh = height + 2 * LAND_REACH;
  scratch.land = room(scratch.land, lw * lh);
  scratch.a = room(scratch.a, lw * lh);
  scratch.b = room(scratch.b, lw * lh);
  const ones = extract(grid, rect.x0 - LAND_REACH, rect.y0 - LAND_REACH, lw, lh, LAND_MASK, scratch.land);
  // Open sea and the inside of a continent are most of a big map, and their blur is known without doing it.
  if (ones === lw * lh) {
    fields.coast.fill(255);
    fields.mid.fill(255);
    fields.big.fill(255);
  } else if (ones > 0) {
    for (const [spec, out] of [[BLUR.coast, fields.coast], [BLUR.mid, fields.mid], [BLUR.big, fields.big]] as const) {
      const margin = LAND_REACH - reachOf(spec);
      const side = 2 * reachOf(spec);
      blur(scratch.land, margin * lw + margin, lw, width + side, height + side, spec, out);
    }
  }

  const reach = reachOf(BLUR.weight);
  const [mw, mh] = [width + 2 * reach, height + 2 * reach];
  scratch.mask = room(scratch.mask, mw * mh);
  for (const value of values) {
    const weights = new Uint8Array(size);
    const table = new Uint8Array(256);
    table[value] = 1;
    const count = extract(grid, rect.x0 - reach, rect.y0 - reach, mw, mh, table, scratch.mask);
    if (count === mw * mh) weights.fill(255);
    else if (count > 0) blur(scratch.mask, 0, mw, mw, mh, BLUR.weight, weights);
    fields.weights.set(value, weights);
  }
  return fields;
}

/** The terrain values (above 0, ascending) that occur in `rect` (inside the grid, max exclusive). */
export function terrainValuesIn(grid: CellGrid, rect: Rect): number[] {
  const seen = new Uint8Array(256);
  const { cols, data } = grid;
  for (let y = rect.y0; y < rect.y1; y++) {
    const row = y * cols;
    for (let x = rect.x0; x < rect.x1; x++) seen[data[row + x]!] = 1;
  }
  const values: number[] = [];
  for (let v = 1; v < 256; v++) if (seen[v]) values.push(v);
  return values;
}

/** Writes the 0/1 mask of a window of the map (`table` turns a cell value into its mask value) and returns how many cells are 1. */
function extract(grid: CellGrid, x0: number, y0: number, w: number, h: number, table: Uint8Array, out: Int32Array): number {
  const { cols, rows, data } = grid;
  const xs = new Int32Array(w);
  for (let x = 0; x < w; x++) xs[x] = Math.min(cols - 1, Math.max(0, x0 + x));
  let ones = 0;
  let o = 0;
  for (let y = 0; y < h; y++) {
    const row = Math.min(rows - 1, Math.max(0, y0 + y)) * cols;
    for (let x = 0; x < w; x++) {
      const hit = table[data[row + xs[x]!]!]!;
      out[o++] = hit;
      ones += hit;
    }
  }
  return ones;
}

/**
 * Box blurs a `w` x `h` window of a mask (row `y` starts at `base + y * stride`) and writes the 0..255 result to `out`.
 * Every pass only produces the cells whose whole box lies inside its input, so the window shrinks by the reach of the blur.
 */
function blur(src: Int32Array, base: number, stride: number, w: number, h: number, spec: BlurSpec, out: Uint8Array): void {
  const { radius, passes } = spec;
  let from = src;
  let fromBase = base;
  let fromStride = stride;
  let cw = w;
  let ch = h;
  for (let p = 0; p < passes; p++) {
    sumRows(from, fromBase, fromStride, cw, ch, radius, scratch.a);
    cw -= 2 * radius;
    sumCols(scratch.a, cw, ch, radius, scratch.b);
    ch -= 2 * radius;
    from = scratch.b;
    fromBase = 0;
    fromStride = cw;
  }
  // The sums add up to (2r+1)^(2 passes), an odd number, so 255 * sum / total is never half way between two integers
  // and any way of computing the rounding gives the same byte.
  const toByte = 255 / (2 * radius + 1) ** (2 * passes);
  for (let i = 0, n = cw * ch; i < n; i++) out[i] = (from[i]! * toByte + 0.5) | 0;
}

/** Sums of 2r+1 neighbours along every row; the result is 2r cells narrower. */
function sumRows(src: Int32Array, base: number, stride: number, w: number, h: number, r: number, dst: Int32Array): void {
  const span = 2 * r + 1;
  const outW = w - 2 * r;
  for (let y = 0; y < h; y++) {
    const i = base + y * stride;
    const o = y * outW;
    let sum = 0;
    for (let k = 0; k < span; k++) sum += src[i + k]!;
    dst[o] = sum;
    for (let x = 1; x < outW; x++) {
      sum += src[i + x + span - 1]! - src[i + x - 1]!;
      dst[o + x] = sum;
    }
  }
}

/** Sums of 2r+1 neighbours along every column, a row at a time so memory is read in order; the result is 2r rows shorter. */
function sumCols(src: Int32Array, w: number, h: number, r: number, dst: Int32Array): void {
  const span = 2 * r + 1;
  const outH = h - 2 * r;
  for (let x = 0; x < w; x++) dst[x] = src[x]!;
  for (let k = 1; k < span; k++) {
    const row = k * w;
    for (let x = 0; x < w; x++) dst[x] += src[row + x]!;
  }
  for (let y = 1; y < outH; y++) {
    const add = (y + span - 1) * w;
    const drop = (y - 1) * w;
    const o = y * w;
    for (let x = 0; x < w; x++) dst[o + x] = dst[o - w + x]! + src[add + x]! - src[drop + x]!;
  }
}
