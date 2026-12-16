import { clamp, combineSeed, createRng, smoothstep } from '@wondermap/illustrations/kit';
import { FLAT, HILLS, MOUNTAINS } from './biomes';
import { LAND } from './landmass';
import type { Grid, LandKind } from './landmass';
import { fbm, noiseLayer, ridged } from './noise';

/**
 * Stage 1b: how high the land is and what the weather is like. Height rises from the coast and carries ridged noise,
 * so that mountains form chains well inland; temperature follows the latitude; moisture follows the sea and the wind.
 */

export interface Climate {
  /** 0..1 on land. */
  elevation: Float32Array;
  /** FLAT, HILLS or MOUNTAINS on land. */
  relief: Uint8Array;
  /** 0..1, 1 = hot. */
  temperature: Float32Array;
  /** 0..1, 1 = wet. */
  moisture: Float32Array;
}

/** Of the short side: how far from the water the land has risen fully, and the size of the broad swells of height. */
const INLAND_RANGE = 0.09;
const BROAD_SCALE = 0.6;

/** Of the short side: the waves of the ridge noise are this long along the ranges and this far apart across them. */
const RIDGE_LENGTH = 0.55;
const RIDGE_SPACING = 0.3;
const RIDGE_OCTAVES = 4;

/** The ridge noise (0..1) is a crest from the first value on and full height at the second. */
const CREST_FROM = 0.35;
const CREST_TO = 0.75;

/** Of the land: how much is mountain, and how much is hill. */
const MOUNTAIN_SHARE = 0.065;
const HILL_SHARE = 0.17;

/** Of the short side: how far from the sea the air is still damp, and the size of the weather noise. */
const DAMP_RANGE = 0.14;
const WEATHER_SCALE = 0.55;

/** Temperature of a mirrored globe (cold at both edges) and of a tilted one (cold in the north) are mixed by a seeded tilt. */
const COLD_EDGE_SHARPNESS = 1.3;
const ALTITUDE_COOLING = 0.45;
/** How far the seed may make a whole world wetter or drier (in shares of the land) or warmer than usual. */
const DRYNESS_RANGE = 0.1;
const WARMTH_RANGE = [-0.08, 0.06] as const;
/** Warmer worlds for island kinds: palms and jungle make better islands. */
const WARMTH: Record<LandKind, number> = { continent: 0, islands: 0.05, archipelago: 0.1 };

const BINS = 1024;

/** The value that this share of the land is above. */
function valueAbove(values: Float32Array, water: Uint8Array, share: number): number {
  const bins = new Int32Array(BINS);
  let land = 0;
  for (let i = 0; i < values.length; i++) {
    if (water[i] !== LAND) continue;
    bins[Math.min(BINS - 1, Math.floor(values[i]! * BINS))]!++;
    land++;
  }
  let above = 0;
  for (let b = BINS - 1; b >= 0; b--) {
    above += bins[b]!;
    if (above > land * share) return (b + 1) / BINS;
  }
  return 0;
}

/** Replaces each land value by its rank among the land cells (0..1), so that the thresholds are shares of the land. */
function toRanks(values: Float32Array, water: Uint8Array): void {
  const bins = new Int32Array(BINS);
  let land = 0;
  for (let i = 0; i < values.length; i++) {
    if (water[i] !== LAND) continue;
    bins[Math.min(BINS - 1, Math.floor(values[i]! * BINS))]!++;
    land++;
  }
  const rank = new Float32Array(BINS);
  let below = 0;
  for (let b = 0; b < BINS; b++) {
    rank[b] = (below + bins[b]! / 2) / land;
    below += bins[b]!;
  }
  for (let i = 0; i < values.length; i++) {
    if (water[i] === LAND) values[i] = rank[Math.min(BINS - 1, Math.floor(values[i]! * BINS))]!;
  }
}

export function makeClimate(grid: Grid, water: Uint8Array, seaDistance: Float32Array, waterDistance: Float32Array, seed: number, kind: LandKind): Climate {
  const { width, height, cols, rows, cell } = grid;
  const short = Math.min(width, height);
  const n = cols * rows;
  const rng = createRng(combineSeed(seed, 'climate'));
  const tilt = rng.range(0, 1);
  const dryness = rng.range(-DRYNESS_RANGE, DRYNESS_RANGE);
  const warmth = rng.range(WARMTH_RANGE[0], WARMTH_RANGE[1]) + WARMTH[kind];
  const rangeAngle = rng.range(0, Math.PI);
  const cosA = Math.cos(rangeAngle);
  const sinA = Math.sin(rangeAngle);

  const ridgeLayer = noiseLayer(seed, 'ridges');
  const broadLayer = noiseLayer(seed, 'broad');
  const heatLayer = noiseLayer(seed, 'heat');
  const rainLayer = noiseLayer(seed, 'rain');
  const alongUnit = 1 / (RIDGE_LENGTH * short);
  const acrossUnit = 1 / (RIDGE_SPACING * short);
  const broadUnit = 1 / (BROAD_SCALE * short);
  const weatherUnit = 1 / (WEATHER_SCALE * short);
  const inlandRange = INLAND_RANGE * short;
  const dampRange = DAMP_RANGE * short;

  const elevation = new Float32Array(n);
  const temperature = new Float32Array(n);
  const moisture = new Float32Array(n);

  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5) * cell;
    const lat = y / height;
    const mirrored = 1 - Math.pow(Math.abs(2 * lat - 1), COLD_EDGE_SHARPNESS);
    const tilted = 0.05 + lat * 0.95;
    const base = mirrored + (tilted - mirrored) * tilt;
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (water[k] !== LAND) continue;
      const x = (i + 0.5) * cell;
      const inland = smoothstep(0, inlandRange, waterDistance[k]!);
      const along = (x * cosA + y * sinA) * alongUnit;
      const across = (y * cosA - x * sinA) * acrossUnit;
      const crest = smoothstep(CREST_FROM, CREST_TO, ridged(ridgeLayer, along, across, RIDGE_OCTAVES));
      const broad = fbm(broadLayer, x * broadUnit, y * broadUnit, 3);
      elevation[k] = clamp(inland * (0.12 * broad + 0.88 * crest), 0, 1);

      const heat = (fbm(heatLayer, x * weatherUnit, y * weatherUnit, 3) - 0.5) * 0.6;
      temperature[k] = clamp(base * 0.9 + heat + warmth - ALTITUDE_COOLING * Math.max(0, elevation[k]! - 0.3), 0, 1);

      const rain = clamp((fbm(rainLayer, x * weatherUnit, y * weatherUnit, 4) - 0.5) * 3 + 0.5, 0, 1);
      moisture[k] = clamp(rain * 0.8 + Math.exp(-seaDistance[k]! / dampRange) * 0.2, 0, 1);
    }
  }

  toRanks(moisture, water);
  const mountains = valueAbove(elevation, water, MOUNTAIN_SHARE);
  const hills = valueAbove(elevation, water, MOUNTAIN_SHARE + HILL_SHARE);
  const relief = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    if (water[k] !== LAND) continue;
    relief[k] = elevation[k]! >= mountains ? MOUNTAINS : elevation[k]! >= hills ? HILLS : FLAT;
    moisture[k] = clamp(moisture[k]! + dryness, 0, 1);
  }
  return { elevation, relief, temperature, moisture };
}
