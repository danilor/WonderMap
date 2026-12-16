import { getTheme } from '@wondermap/illustrations/themes';
import { LIMITS, CELL } from '../model/types';
import type { MapDocument, TerrainLayer } from '../model/types';
import { createTerrainLayer, withTerrainId } from '../model/terrainLayer';
import { BIOME_IDS } from './biomes';
import { makeCoarse } from './coarse';
import type { Context } from './context';
import { decorate } from './decor';
import { findFeatures } from './features';
import { nameLands } from './lands';
import { Layout } from './layout';
import { MapBuilder } from './MapBuilder';
import type { BuildResult } from './MapBuilder';
import { createNamer } from './names';
import type { WorldOptions } from './options';
import { seedOf } from './options';
import { distanceToRivers, makeRivers } from './rivers';
import { makeRoads } from './roads';
import { scatterNature } from './scatters';
import { placeSites } from './settlements';
import { makeTerrain } from './terrain';
import type { Terrain } from './terrain';
import { drawRivers } from './waterways';
import { nameWilds } from './wilds';

/** Symbols and names grow with the map: 1 at about 2600 px across the middle, between these. */
const UNIT_AT = 2600;
const MIN_UNIT = 0.8;
const MAX_UNIT = 1.5;

/** How far from a river (px) the planning looks for it. */
const RIVER_REACH = 400;

function assertSize(options: WorldOptions): void {
  const { width, height } = options;
  const ok = (v: number) => Number.isInteger(v) && v % CELL === 0 && v >= LIMITS.minSize && v <= LIMITS.maxSize;
  if (!ok(width) || !ok(height) || width * height > LIMITS.maxArea) {
    throw new Error(`A world is ${LIMITS.minSize}–${LIMITS.maxSize} px on each side, a multiple of ${CELL}, and at most ${LIMITS.maxArea / 1e6} megapixels (got ${width} × ${height}).`);
  }
}

/** The terrain grid of stage 1 as the document's terrain layer: every biome is a terrain, water is empty. */
function paintLayer(terrain: Terrain): TerrainLayer {
  const { width, height } = terrain.grid;
  let layer = createTerrainLayer(width, height);
  for (const id of BIOME_IDS) layer = withTerrainId(layer, id).layer;
  layer.data.set(terrain.biome);
  return layer;
}

/** Builds the whole map and what the builder noticed that looks wrong (a town in the sea…); the document is `generateWorld`'s. */
export function buildWorld(options: WorldOptions): BuildResult {
  assertSize(options);
  const { width, height } = options;
  const seed = seedOf(options.seed);
  const theme = getTheme(options.themeId);
  const unit = Math.round(Math.min(MAX_UNIT, Math.max(MIN_UNIT, Math.sqrt(width * height) / UNIT_AT)) * 100) / 100;

  const terrain = makeTerrain({ width, height, cols: width / CELL, rows: height / CELL, cell: CELL }, seed, options.land ?? 'continent');
  const namer = createNamer(seed);
  // Made before anything else, so that giving the world a name does not change the names of its places.
  const made = namer.name('world');
  const builder = new MapBuilder({
    id: `world-${(seed >>> 0).toString(36).padStart(7, '0')}`,
    name: options.name?.trim() || made,
    width,
    height,
    themeId: theme.id,
    frameId: theme.frame,
    seed,
    unit,
    terrain: paintLayer(terrain),
  });
  const ctx: Context = { seed, unit, terrain, coarse: makeCoarse(terrain), builder, layout: new Layout(width, height), namer };

  const rivers = makeRivers(terrain, ctx.coarse, seed, unit);
  drawRivers(ctx, rivers);
  const riverDistance = distanceToRivers(rivers, ctx.coarse, RIVER_REACH);
  nameLands(ctx, options.name?.trim() || made);
  const sites = placeSites(ctx, riverDistance);
  makeRoads(ctx, sites, rivers, riverDistance);
  const features = findFeatures(ctx);
  nameWilds(ctx, features);
  decorate(ctx);
  scatterNature(ctx, features, sites);
  return builder.build();
}

export function generateWorld(options: WorldOptions): MapDocument {
  return buildWorld(options).doc;
}
