import { smoothstep } from '@wondermap/illustrations/kit';
import { BIOME, BIOME_IDS, MOUNTAINS } from './biomes';
import type { BiomeId } from './biomes';
import { findBlobs } from './blobs';
import type { Blob } from './blobs';
import { centreOf } from './coarse';
import type { Context } from './context';
import { average, blur, coverage } from './fields';
import { fbm, noiseLayer } from './noise';

/**
 * The big natural features of the land that get symbols and names: ranges, woods, deserts, marshes and cold wastes.
 * They are found on the planning grid from what stage 1 made, so that a name and its symbols always agree.
 */

export interface Features {
  ranges: Blob[];
  forests: Blob[];
  deserts: Blob[];
  swamps: Blob[];
  wastes: Blob[];
  /** Tree cover on the planning grid, 0..1: where woods grow and how thickly. */
  trees: Float32Array;
}

/** How well trees grow on each ground, and in each relief (flat, hills, mountains). */
const TREES_ON: Record<BiomeId, number> = { grass: 0.85, earth: 0.5, jungle: 1, tundra: 0.55, snow: 0.3, swamp: 0.35, clay: 0.1, sand: 0, desert: 0, ice: 0, stone: 0 };
const TREE_BASE = [0, ...BIOME_IDS.map((id) => TREES_ON[id])];
const TREES_IN_RELIEF = [1, 0.8, 0];

/** Ground where trees can grow at all, and the share of that ground the woods cover. */
const WOODED = 0.2;
const WOOD_SHARE = 0.32;
/** Of the short side: the size of the clusters woods grow in. */
const CLUSTER_SCALE = 0.09;
const CLUSTER_OCTAVES = 4;
/** How much damp ground pulls woods to it, and how soft the edge of a wood is (in the units of the noise). */
const MOISTURE_PULL = 0.6;
const WOOD_EDGE = 0.07;

/** A patch of cover is a feature from this density on, and a patch smaller than this many planning cells is not named. */
const FEATURE_COVER = 0.5;
const MIN_PATCH = 4;

const maskOf = (values: Float32Array): Uint8Array => Uint8Array.from(values, (v) => (v >= FEATURE_COVER ? 1 : 0));

export function findFeatures(ctx: Context): Features {
  const { coarse, terrain, seed } = ctx;
  const { cols, rows, fine } = coarse;
  const { biome, relief, moisture, grid } = terrain;

  const suit = average(coarse, terrain, (k) => TREE_BASE[biome[k]!]! * TREES_IN_RELIEF[relief[k]!]!);
  const layer = noiseLayer(seed, 'woods');
  const scale = 1 / (CLUSTER_SCALE * Math.min(grid.width, grid.height));
  const score = new Float32Array(cols * rows);
  const eligible: number[] = [];
  for (let c = 0; c < score.length; c++) {
    if (suit[c]! < WOODED) continue;
    const noise = fbm(layer, centreOf(c % cols) * scale, centreOf(Math.floor(c / cols)) * scale, CLUSTER_OCTAVES);
    score[c] = noise + MOISTURE_PULL * (moisture[fine[c]!]! - 0.5);
    eligible.push(score[c]!);
  }
  eligible.sort((a, b) => a - b);
  const threshold = eligible[Math.floor(eligible.length * (1 - WOOD_SHARE))] ?? Infinity;
  const raw = new Float32Array(cols * rows);
  for (let c = 0; c < raw.length; c++) {
    if (suit[c]! >= WOODED) raw[c] = suit[c]! * smoothstep(threshold - WOOD_EDGE, threshold + WOOD_EDGE, score[c]!);
  }
  const trees = blur(raw, cols, rows, 1);

  const on = (...ids: BiomeId[]) => maskOf(coverage(coarse, terrain, (k) => ids.some((id) => biome[k] === BIOME[id]) && relief[k] !== MOUNTAINS));
  return {
    ranges: findBlobs(coarse, maskOf(coverage(coarse, terrain, (k) => relief[k] === MOUNTAINS)), 1),
    forests: findBlobs(coarse, maskOf(trees), MIN_PATCH),
    deserts: findBlobs(coarse, on('desert', 'sand'), MIN_PATCH),
    swamps: findBlobs(coarse, on('swamp'), MIN_PATCH),
    wastes: findBlobs(coarse, on('tundra', 'ice', 'snow'), MIN_PATCH),
    trees,
  };
}
