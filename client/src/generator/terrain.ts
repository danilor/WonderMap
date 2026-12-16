import { distanceField } from './distanceField';
import { FLAT, pickBiome } from './biomes';
import { makeClimate } from './climate';
import type { Climate } from './climate';
import { absorbSmall } from './components';
import { addLakes } from './lakes';
import { LAND, SEA, makeLandmass } from './landmass';
import type { Grid, LandKind } from './landmass';
import { fbm, noiseLayer } from './noise';

/**
 * Stage 1: the land, its height and weather and the ground it gets. This is all the preview needs, and the full
 * generator paints exactly this into the terrain layer before it adds symbols.
 */

export interface Terrain extends Climate {
  grid: Grid;
  /** LAND, SEA or LAKE for every cell. */
  water: Uint8Array;
  /** The biome value of every land cell (see `BIOME`), 0 on water. */
  biome: Uint8Array;
  /** Distance in px to the sea (0 in it), and to the nearest water of any kind. */
  seaDistance: Float32Array;
  waterDistance: Float32Array;
}

/** Of the short side: the size of the waves with which borders between biomes wander, and how far they wander. */
const WANDER_SCALE = 0.2;
const WANDER_HEAT = 0.3;
const WANDER_RAIN = 0.4;
const VARIETY_SCALE = 0.13;
/** Of the short side: how far from the water a marsh can be and how big the patches are that marshes grow in (noise above the threshold). */
const SWAMP_REACH = 0.05;
const MARSH_SCALE = 0.09;
const MARSH_FROM = 0.52;

/** Of the short side squared: a patch of one biome smaller than this is taken over by its neighbours. */
const MIN_BIOME = 0.0005;

const SMOOTH_PASSES = 2;

/** Distance in px from every cell to the nearest cell that `isTarget` accepts. */
export function distanceTo(grid: Grid, water: Uint8Array, isTarget: (code: number) => boolean): Float32Array {
  const data = new Uint8Array(water.length);
  for (let i = 0; i < data.length; i++) data[i] = isTarget(water[i]!) ? 0 : 1;
  return distanceField({ cell: grid.cell, cols: grid.cols, rows: grid.rows, ids: [], data, rev: 0 }, 'sea');
}

/** Each land cell takes the biome most of its land neighbours have, when that is most of them. */
function smoothBiomes(biome: Uint8Array, water: Uint8Array, cols: number, rows: number): void {
  const source = biome.slice();
  const counts = new Uint8Array(32);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const k = y * cols + x;
      if (water[k] !== LAND) continue;
      counts.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(rows - 1, Math.max(0, y + dy)) * cols;
        for (let dx = -1; dx <= 1; dx++) {
          const q = yy + Math.min(cols - 1, Math.max(0, x + dx));
          if (water[q] === LAND) counts[source[q]!]!++;
        }
      }
      let best = source[k]!;
      let top = counts[best]!;
      for (let v = 1; v < 32; v++) {
        if (counts[v]! > top) {
          top = counts[v]!;
          best = v;
        }
      }
      if (top >= 5) biome[k] = best;
    }
  }
}

function paintBiomes(grid: Grid, water: Uint8Array, waterDistance: Float32Array, climate: Climate, seed: number): Uint8Array {
  const { width, height, cols, rows, cell } = grid;
  const short = Math.min(width, height);
  const swampReach = SWAMP_REACH * short;
  const heatLayer = noiseLayer(seed, 'wander-heat');
  const rainLayer = noiseLayer(seed, 'wander-rain');
  const varietyLayer = noiseLayer(seed, 'variety');
  const marshLayer = noiseLayer(seed, 'marsh');
  const wanderUnit = 1 / (WANDER_SCALE * short);
  const varietyUnit = 1 / (VARIETY_SCALE * short);
  const marshUnit = 1 / (MARSH_SCALE * short);
  const biome = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5) * cell;
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (water[k] !== LAND) continue;
      const x = (i + 0.5) * cell;
      const heat = climate.temperature[k]! + (fbm(heatLayer, x * wanderUnit, y * wanderUnit, 3) - 0.5) * WANDER_HEAT;
      const rain = climate.moisture[k]! + (fbm(rainLayer, x * wanderUnit, y * wanderUnit, 3) - 0.5) * WANDER_RAIN;
      const variety = fbm(varietyLayer, x * varietyUnit, y * varietyUnit, 2);
      const lowland = climate.relief[k] === FLAT && waterDistance[k]! < swampReach && fbm(marshLayer, x * marshUnit, y * marshUnit, 3) > MARSH_FROM;
      biome[k] = pickBiome(heat, rain, climate.relief[k]!, lowland, variety);
    }
  }
  for (let pass = 0; pass < SMOOTH_PASSES; pass++) smoothBiomes(biome, water, cols, rows);
  const minArea = Math.max(2, (MIN_BIOME * short * short) / (cell * cell));
  absorbSmall(biome, cols, rows, (v) => (v === 0 ? 0 : minArea), 0);
  return biome;
}

export function makeTerrain(grid: Grid, seed: number, kind: LandKind): Terrain {
  const water = makeLandmass(grid, seed, kind);
  const seaDistance = distanceTo(grid, water, (code) => code === SEA);
  addLakes(grid, water, seaDistance, seed);
  const waterDistance = distanceTo(grid, water, (code) => code !== LAND);
  const climate = makeClimate(grid, water, seaDistance, waterDistance, seed, kind);
  const biome = paintBiomes(grid, water, waterDistance, climate, seed);
  return { ...climate, grid, water, biome, seaDistance, waterDistance };
}
