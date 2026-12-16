import { CELL } from '../model/types';
import { BIOME, BIOME_IDS, FLAT, HILLS, MOUNTAINS } from './biomes';
import type { BiomeId } from './biomes';
import { COARSE } from './coarse';
import type { Coarse } from './coarse';
import type { Region } from './regions';
import type { Terrain } from './terrain';

/**
 * Densities of the land on the planning grid: where the symbols of a kind may stand and how thickly. A field is
 * smoothed and read between its cells, so that a wood or a range thins out towards its edge instead of ending in a
 * staircase of 16 px steps.
 */

/** Terrain cells in a planning cell, along one side. */
const STEP = COARSE / CELL;

/** Cells below this density are left out of the box that a region gives to the scatter. */
const FLOOR = 0.02;

/** For every planning cell, the average of `value` over its terrain cells. */
export function average(coarse: Coarse, terrain: Terrain, value: (k: number) => number): Float32Array {
  const { cols, rows } = coarse;
  const out = new Float32Array(cols * rows);
  const stride = terrain.grid.cols;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let sum = 0;
      for (let b = 0; b < STEP; b++) {
        const row = (j * STEP + b) * stride + i * STEP;
        for (let a = 0; a < STEP; a++) sum += value(row + a);
      }
      out[j * cols + i] = sum / (STEP * STEP);
    }
  }
  return out;
}

/** For every planning cell, the share of its terrain cells that `test` accepts. */
export function coverage(coarse: Coarse, terrain: Terrain, test: (k: number) => boolean): Float32Array {
  return average(coarse, terrain, (k) => (test(k) ? 1 : 0));
}

/** Spreads the values over the neighbouring cells, `passes` times (a 3 × 3 average). */
export function blur(values: Float32Array, cols: number, rows: number, passes: number): Float32Array {
  let from = values;
  for (let pass = 0; pass < passes; pass++) {
    const across = new Float32Array(values.length);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        across[k] = (from[k - (i > 0 ? 1 : 0)]! + from[k]! + from[k + (i < cols - 1 ? 1 : 0)]!) / 3;
      }
    }
    const down = new Float32Array(values.length);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        down[k] = (across[k - (j > 0 ? cols : 0)]! + across[k]! + across[k + (j < rows - 1 ? cols : 0)]!) / 3;
      }
    }
    from = down;
  }
  return from;
}

/** The value of a field at a point, read between the middles of the four cells around it. */
function read(values: Float32Array, cols: number, rows: number, x: number, y: number): number {
  const fx = x / COARSE - 0.5;
  const fy = y / COARSE - 0.5;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const tx = fx - i;
  const ty = fy - j;
  const at = (a: number, b: number) => values[Math.min(rows - 1, Math.max(0, b)) * cols + Math.min(cols - 1, Math.max(0, a))]!;
  const top = at(i, j) + (at(i + 1, j) - at(i, j)) * tx;
  const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * tx;
  return top + (bottom - top) * ty;
}

/** A patch for a scatter: the weight is the field, and the box is where the field is more than a trace. */
export function fieldRegion(coarse: Coarse, values: Float32Array, shape: (value: number) => number = (value) => value): Region {
  const { cols, rows } = coarse;
  let i0 = cols;
  let i1 = -1;
  let j0 = rows;
  let j1 = -1;
  for (let c = 0; c < values.length; c++) {
    if (values[c]! <= FLOOR) continue;
    const i = c % cols;
    const j = (c - i) / cols;
    if (i < i0) i0 = i;
    if (i > i1) i1 = i;
    if (j < j0) j0 = j;
    if (j > j1) j1 = j;
  }
  return {
    x0: (i0 - 1) * COARSE,
    y0: (j0 - 1) * COARSE,
    x1: (i1 + 2) * COARSE,
    y1: (j1 + 2) * COARSE,
    weight: (x, y) => (i1 < 0 ? 0 : shape(read(values, cols, rows, x, y))),
  };
}

/** Is there anything in the field worth scattering on? */
export function isEmpty(values: Float32Array): boolean {
  for (let c = 0; c < values.length; c++) if (values[c]! > FLOOR) return false;
  return true;
}

/** How many biome values there are, counting 0 for water, and reliefs. */
const BIOME_VALUES = BIOME_IDS.length + 1;
const RELIEFS = 3;

/** For every combination of biome and relief, the share of each planning cell's terrain cells that have it: `shares[biome * 3 + relief]`. */
export function groundShares(coarse: Coarse, terrain: Terrain): Float32Array[] {
  const { cols, rows } = coarse;
  const shares = Array.from({ length: BIOME_VALUES * RELIEFS }, () => new Float32Array(cols * rows));
  const stride = terrain.grid.cols;
  const part = 1 / (STEP * STEP);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      for (let b = 0; b < STEP; b++) {
        const row = (j * STEP + b) * stride + i * STEP;
        for (let a = 0; a < STEP; a++) shares[terrain.biome[row + a]! * RELIEFS + terrain.relief[row + a]!]![j * cols + i]! += part;
      }
    }
  }
  return shares;
}

/** The sum of the shares of some biomes in some reliefs (all of them when `reliefs` is left out). */
export function sumShares(shares: readonly Float32Array[], ids: readonly BiomeId[], reliefs: readonly number[] = [FLAT, HILLS, MOUNTAINS]): Float32Array {
  const out = new Float32Array(shares[0]!.length);
  for (const id of ids) {
    for (const relief of reliefs) {
      const part = shares[BIOME[id] * RELIEFS + relief]!;
      for (let c = 0; c < out.length; c++) out[c]! += part[c]!;
    }
  }
  return out;
}
