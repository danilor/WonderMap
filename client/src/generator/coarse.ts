import { clamp } from '@wondermap/illustrations/kit';
import { CELL } from '../model/types';
import { LAND, SEA } from './landmass';
import type { Grid } from './landmass';
import { distanceTo } from './terrain';
import type { Terrain } from './terrain';

/**
 * A planning grid coarser than the terrain. Rivers, roads and sites are worked out on cells of 16 px, which keeps the
 * searches small and smooths away the noise of the 4 px cells.
 */

export const COARSE = 16;

/** How many terrain cells a coarse cell is across. */
const STEP = COARSE / CELL;

export interface Coarse {
  cols: number;
  rows: number;
  /** For every coarse cell, the terrain cell at its middle: where the planning looks up the land, the water and the weather. */
  fine: Int32Array;
  /** LAND, SEA or LAKE at the middle of every cell. */
  water: Uint8Array;
  /** How far in px a sea cell is from the nearest land or lake (0 on land and in lakes). */
  offshore: Float32Array;
}

export function makeCoarse(terrain: Terrain): Coarse {
  const { grid } = terrain;
  const cols = Math.floor(grid.width / COARSE);
  const rows = Math.floor(grid.height / COARSE);
  const fine = new Int32Array(cols * rows);
  const water = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = (j * STEP + STEP / 2) * grid.cols + i * STEP + STEP / 2;
      fine[j * cols + i] = k;
      water[j * cols + i] = terrain.water[k]!;
    }
  }
  const own: Grid = { width: cols * COARSE, height: rows * COARSE, cols, rows, cell: COARSE };
  return { cols, rows, fine, water, offshore: distanceTo(own, water, (code) => code !== SEA) };
}

/** Land (px²) that the counts of places and names are meant for, and how far they may be scaled for another map. */
const REFERENCE_LAND = 2_400_000;
const MIN_SCALE = 0.5;
const MAX_SCALE = 2.2;

/** How many times more (or fewer) places and names than on a map with `REFERENCE_LAND` of land: it follows the sides of the land, not its area. */
export function landScale(coarse: Coarse): number {
  let cells = 0;
  for (const code of coarse.water) if (code === LAND) cells++;
  return clamp(Math.sqrt((cells * COARSE * COARSE) / REFERENCE_LAND), MIN_SCALE, MAX_SCALE);
}

/** Middle of a coarse cell in px, from its column or row. */
export const centreOf = (i: number): number => (i + 0.5) * COARSE;

/** The coarse cell a point is in, or the nearest one when it is outside. */
export function coarseAt(coarse: Coarse, x: number, y: number): number {
  const i = Math.min(coarse.cols - 1, Math.max(0, Math.floor(x / COARSE)));
  const j = Math.min(coarse.rows - 1, Math.max(0, Math.floor(y / COARSE)));
  return j * coarse.cols + i;
}

/** The eight neighbours of a cell, as steps in columns and rows. */
export const AROUND: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];
