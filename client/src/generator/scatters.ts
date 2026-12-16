import { combineSeed, createRng, smoothstep } from '@wondermap/illustrations/kit';
import { BIOME_IDS, FLAT, HILLS, MOUNTAINS } from './biomes';
import type { BiomeId } from './biomes';
import { centreOf } from './coarse';
import type { Context } from './context';
import type { Features } from './features';
import { blur, fieldRegion, groundShares, isEmpty, sumShares } from './fields';
import { ellipse } from './geometry';
import type { ScatterSpec } from './MapBuilder';
import { fbm, noiseLayer } from './noise';
import type { Site, SiteKind } from './settlements';

/**
 * The symbols of the land: ranges, hills, woods, the dressing of deserts, marshes and ice, the beasts and monsters of
 * the wild, meadows and the farms around the towns. Each scatter is fed a density field on the planning grid, so that
 * its patch has the shape that stage 1 gave the ground and the names and towns put before it are left clear.
 */

/** A field thins out between these densities: below the first nothing grows, above the second it is full. */
const EDGE_FROM = 0.12;
const EDGE_TO = 0.65;

/** Ranges: how far a range's symbols spread beyond its cells (planning cells), where the climate turns them snowy, green or red, and the share of each look. */
const RANGE_SPREAD = 2;
const SNOWY_BELOW = 0.38;
const LUSH_ABOVE = [0.6, 0.55] as const;
const SCORCHED = [0.3, 0.55] as const;
const RANGE_LOOKS = ['mountains.gray', 'mountains.gray', 'mountains.gray', 'mountains.brown', 'mountains.brown', 'mountains.black'];

/** Hills of each ground. */
const HILLS_ON: ReadonlyArray<readonly [string, readonly BiomeId[]]> = [
  ['hills.green', ['grass', 'jungle', 'swamp']],
  ['hills.brown', ['earth', 'clay']],
  ['hills.dry', ['desert', 'sand']],
  ['hills.snowy', ['snow', 'tundra', 'ice', 'stone']],
];

/** Which trees grow where: cooler than `CONIFERS` the woods are pines, damper than `DAMP` they are dark, and bands of autumn and blossom run through the mild ones. */
const CONIFERS = 0.38;
const DAMP = 0.62;
const TREE_BANDS = 0.3;
const AUTUMN = 0.36;
const BLOSSOM = 0.66;
const PALM_COAST = 70;

/** What grows at the edge of a wood, and between the woods. */
const WOOD_EDGE_FROM = 0.1;
const WOOD_EDGE_TO = 0.55;

interface Dressing {
  ground: readonly BiomeId[];
  brush: string;
  hole: number;
  gap?: number;
}

/** What lies on the bare ground of the deserts, marshes and cold lands. */
const DRESSING: readonly Dressing[] = [
  { ground: ['desert', 'sand'], brush: 'desert.dunes', hole: 0.4 },
  { ground: ['desert', 'sand'], brush: 'desert.scrub', hole: 0.6, gap: 1.2 },
  { ground: ['desert', 'sand'], brush: 'desert.cacti', hole: 0.6, gap: 1.2 },
  { ground: ['desert'], brush: 'desert.mesas', hole: 0.75, gap: 1.2 },
  { ground: ['desert', 'sand'], brush: 'desert.bones', hole: 0.88 },
  { ground: ['clay'], brush: 'desert.mesas', hole: 0.5 },
  { ground: ['clay'], brush: 'crags.red', hole: 0.6 },
  { ground: ['swamp'], brush: 'swamp.marsh', hole: 0.3 },
  { ground: ['swamp'], brush: 'swamp.mist', hole: 0.55 },
  { ground: ['swamp'], brush: 'swamp.fungus', hole: 0.7 },
  { ground: ['snow', 'ice'], brush: 'ice.drifts', hole: 0.55, gap: 1.2 },
  { ground: ['snow', 'ice'], brush: 'ice.dead-trees', hole: 0.7 },
  { ground: ['tundra'], brush: 'veg.dry-grass', hole: 0.6, gap: 1.8 },
  { ground: ['tundra'], brush: 'veg.bushes', hole: 0.6, gap: 1.8 },
];
const DRESSING_FROM = 0.2;
const DRESSING_TO = 0.7;
/** Dressing keeps this far (px) from the sea. */
const DRESSING_INSET = 15;

interface Wildlife {
  ground: readonly BiomeId[];
  /** The ranges and their hills are where the lairs are; flat ground and hills when left out. */
  reliefs?: readonly number[];
  /** The brush gives their spacing and size; the creatures are the ones fit to the ground. */
  brush: string;
  creatures: ReadonlyArray<{ asset: string; weight: number }>;
  hole: number;
}

const creature = (name: string, weight: number) => ({ asset: `creature.${name}`, weight });

/** Beasts and monsters in the wild, far apart: the ground each lives on, and the share of spots left empty. */
const WILDLIFE: readonly Wildlife[] = [
  { ground: ['tundra', 'snow', 'ice'], brush: 'creatures.beasts', creatures: [creature('mammoth', 3), creature('wolves', 3), creature('bear', 1)], hole: 0.45 },
  { ground: ['grass', 'earth'], brush: 'creatures.beasts', creatures: [creature('wolves', 3), creature('bear', 2)], hole: 0.92 },
  { ground: ['grass', 'jungle'], brush: 'creatures.legends', creatures: [creature('unicorn', 1)], hole: 0.93 },
  { ground: ['grass', 'jungle'], brush: 'creatures.monsters', creatures: [creature('treant', 1)], hole: 0.94 },
  { ground: ['jungle'], brush: 'creatures.monsters', creatures: [creature('spider', 3), creature('treant', 2)], hole: 0.7 },
  { ground: ['swamp'], brush: 'creatures.monsters', creatures: [creature('hydra', 3), creature('spider', 2), creature('troll', 1)], hole: 0.25 },
  { ground: BIOME_IDS, reliefs: [HILLS, MOUNTAINS], brush: 'creatures.legends', creatures: [creature('dragon', 2), creature('griffin', 2)], hole: 0.75 },
  { ground: BIOME_IDS, reliefs: [HILLS, MOUNTAINS], brush: 'creatures.monsters', creatures: [creature('giant', 2), creature('troll', 2)], hole: 0.65 },
  { ground: ['desert', 'sand', 'clay'], brush: 'creatures.legends', creatures: [creature('phoenix', 2), creature('dragon', 1)], hole: 0.25 },
];
/** Creatures are big: a wide grid, little jitter, so that two of them seldom touch. */
const WILDLIFE_GAP = 1.2;
const WILDLIFE_JITTER = 0.3;

interface Meadow {
  brush: string;
  /** Of the short side: the size of the patches, and where they begin to be thick (noise level). */
  scale: number;
  from: number;
  to: number;
  gap: number;
  hole: number;
}

/** Plants that grow in patches on the grassland. */
const MEADOWS: readonly Meadow[] = [
  { brush: 'veg.meadow', scale: 0.07, from: 0.42, to: 0.62, gap: 1.7, hole: 0.5 },
  { brush: 'veg.bushes', scale: 0.09, from: 0.45, to: 0.65, gap: 2.2, hole: 0.5 },
  { brush: 'veg.flowers', scale: 0.05, from: 0.5, to: 0.7, gap: 2, hole: 0.5 },
];
const MEADOW_OCTAVES = 3;
const MEADOW_INSET = 20;

/** Groves of trees standing alone on open ground: where they begin to be thick, and how big they are. */
const GROVE_SCALE = 0.06;
const GROVE_FROM = 0.5;
const GROVE_TO = 0.72;

/** The reach in px (× unit) of the fields around each kind of settlement, and the share of that reach that is solid farmland. */
const FARM_REACH: Partial<Record<SiteKind, number>> = { capital: 190, city: 165, town: 135, village: 95 };
const FARM_SOLID = 0.55;
const FARM_END = 1.15;
/** The shape of the fields around a settlement: how much flatter than round, how far noise pushes the edge and how wide the fringe is (px), and what grows beyond. */
const FARM_FLATNESS = 0.78;
const FARM_WARP = 40;
const FARM_FRINGE = 80;
const WHEAT_SIZE = 1.15;
const WHEAT_HOLE = 0.45;
const FARM_INSET = 12;

/** Fills a patch whose density is the field. */
function scatterField(ctx: Context, field: Float32Array, spec: Omit<ScatterSpec, 'area'>, from = EDGE_FROM, to = EDGE_TO): void {
  if (isEmpty(field)) return;
  ctx.builder.scatter({ ...spec, area: fieldRegion(ctx.coarse, field, (v) => smoothstep(from, to, v)) });
}

const blurred = (ctx: Context, field: Float32Array, passes: number) => blur(field, ctx.coarse.cols, ctx.coarse.rows, passes);

/** 1 on and around the fields of the settlements, fading to 0 beyond them: woods and meadows keep out of it. */
function farmField(ctx: Context, sites: readonly Site[]): Float32Array {
  const { coarse, unit } = ctx;
  const field = new Float32Array(coarse.cols * coarse.rows);
  for (const site of sites) {
    const reach = (FARM_REACH[site.kind] ?? 0) * unit;
    if (reach === 0) continue;
    for (let c = 0; c < field.length; c++) {
      const away = Math.hypot(centreOf(c % coarse.cols) - site.x, centreOf(Math.floor(c / coarse.cols)) - site.y);
      if (away < reach * FARM_END) field[c] = Math.max(field[c]!, 1 - smoothstep(FARM_SOLID * reach, FARM_END * reach, away));
    }
  }
  return field;
}

function rangeLook(ctx: Context, index: number, heat: number, damp: number): string {
  if (heat < SNOWY_BELOW) return 'mountains.snowy';
  const rng = createRng(combineSeed(ctx.seed, 'range', index));
  if (heat > SCORCHED[1] && damp < SCORCHED[0]) return rng.pick(['mountains.red', 'mountains.brown', 'mountains.red']);
  if (heat > LUSH_ABOVE[1] && damp > LUSH_ABOVE[0]) return 'mountains.green';
  return rng.pick(RANGE_LOOKS);
}

function scatterRanges(ctx: Context, features: Features): void {
  const { coarse, terrain } = ctx;
  const fields = new Map<string, Float32Array>();
  features.ranges.forEach((range, index) => {
    let heat = 0;
    let damp = 0;
    for (const c of range.cells) {
      heat += terrain.temperature[coarse.fine[c]!]!;
      damp += terrain.moisture[coarse.fine[c]!]!;
    }
    const look = rangeLook(ctx, index, heat / range.cells.length, damp / range.cells.length);
    const field = fields.get(look) ?? new Float32Array(coarse.cols * coarse.rows);
    for (const c of range.cells) field[c] = 1;
    fields.set(look, field);
  });
  for (const [brush, field] of fields) scatterField(ctx, blurred(ctx, field, RANGE_SPREAD), { brush, gap: 0.88, peak: 0.22, hole: 0.12, inset: 8 });
}

function scatterHills(ctx: Context, shares: readonly Float32Array[]): void {
  for (const [brush, ground] of HILLS_ON) scatterField(ctx, blurred(ctx, sumShares(shares, ground, [HILLS]), 1), { brush, hole: 0.3, inset: 6 }, 0.1, 0.6);
}

function woodBrush(biome: BiomeId, heat: number, damp: number, band: number, coast: boolean): string {
  switch (biome) {
    case 'jungle':
      return coast ? 'forest.palm' : 'forest.jungle';
    case 'tundra':
      return 'forest.pine';
    case 'snow':
      return 'forest.snowy';
    case 'swamp':
      return 'swamp.trees';
    case 'clay':
      return 'forest.dead';
    default:
      if (heat < CONIFERS) return damp > DAMP ? 'forest.dark' : 'forest.pine';
      if (biome === 'grass' && band < AUTUMN) return 'forest.autumn';
      if (biome === 'grass' && band > BLOSSOM) return 'forest.blossom';
      return damp > DAMP ? 'forest.dark' : 'forest.oak';
  }
}

function scatterWoods(ctx: Context, features: Features, farm: Float32Array): void {
  const { coarse, terrain, seed } = ctx;
  const kinds = noiseLayer(seed, 'tree-kinds');
  const scale = 1 / (TREE_BANDS * Math.min(terrain.grid.width, terrain.grid.height));
  const fields = new Map<string, Float32Array>();
  for (let c = 0; c < features.trees.length; c++) {
    const density = features.trees[c]! * (1 - farm[c]!);
    if (density <= 0) continue;
    const k = coarse.fine[c]!;
    const band = fbm(kinds, centreOf(c % coarse.cols) * scale, centreOf(Math.floor(c / coarse.cols)) * scale, 2);
    const brush = woodBrush(BIOME_IDS[terrain.biome[k]! - 1]!, terrain.temperature[k]!, terrain.moisture[k]!, band, terrain.seaDistance[k]! < PALM_COAST);
    const field = fields.get(brush) ?? new Float32Array(features.trees.length);
    field[c] = density;
    fields.set(brush, field);
  }
  for (const [brush, field] of fields) scatterField(ctx, blurred(ctx, field, 1), { brush, gap: 0.92, hole: 0.12, inset: 14 }, WOOD_EDGE_FROM, WOOD_EDGE_TO);
}

/** Noise on the planning grid, thresholded: 1 inside the patches. */
function patches(ctx: Context, salt: string, scale: number, from: number, to: number): Float32Array {
  const { coarse, terrain } = ctx;
  const layer = noiseLayer(ctx.seed, salt);
  const size = 1 / (scale * Math.min(terrain.grid.width, terrain.grid.height));
  const field = new Float32Array(coarse.cols * coarse.rows);
  for (let c = 0; c < field.length; c++) {
    field[c] = smoothstep(from, to, fbm(layer, centreOf(c % coarse.cols) * size, centreOf(Math.floor(c / coarse.cols)) * size, MEADOW_OCTAVES));
  }
  return field;
}

function scatterDressing(ctx: Context, shares: readonly Float32Array[]): void {
  for (const dressing of DRESSING) {
    const field = blurred(ctx, sumShares(shares, dressing.ground, [FLAT, HILLS]), 1);
    scatterField(ctx, field, { brush: dressing.brush, hole: dressing.hole, gap: dressing.gap, on: dressing.ground, inset: DRESSING_INSET }, DRESSING_FROM, DRESSING_TO);
  }
}

function scatterWildlife(ctx: Context, shares: readonly Float32Array[], farm: Float32Array): void {
  for (const life of WILDLIFE) {
    const ground = blurred(ctx, sumShares(shares, life.ground, life.reliefs ?? [FLAT, HILLS]), 1);
    const field = ground.map((v, c) => v * (1 - farm[c]!));
    scatterField(ctx, field, { brush: life.brush, items: life.creatures, hole: life.hole, gap: WILDLIFE_GAP, jitter: WILDLIFE_JITTER, on: life.ground, inset: DRESSING_INSET }, DRESSING_FROM, DRESSING_TO);
  }
}

function scatterMeadows(ctx: Context, shares: readonly Float32Array[], open: Float32Array): void {
  const grass = sumShares(shares, ['grass'], [FLAT, HILLS]);
  const bare = sumShares(shares, ['grass', 'earth'], [FLAT, HILLS]);
  const groves = patches(ctx, 'groves', GROVE_SCALE, GROVE_FROM, GROVE_TO);
  scatterField(ctx, bare.map((v, c) => v * open[c]! * groves[c]!), { brush: 'forest.patches', inset: 40, hole: 0.55, gap: 1.2 }, 0.3, 0.8);
  for (const meadow of MEADOWS) {
    const spots = patches(ctx, meadow.brush, meadow.scale, meadow.from, meadow.to);
    scatterField(ctx, grass.map((v, c) => v * open[c]! * spots[c]!), { brush: meadow.brush, gap: meadow.gap, hole: meadow.hole, inset: MEADOW_INSET }, 0.3, 0.8);
  }
}

function scatterFarms(ctx: Context, sites: readonly Site[]): void {
  const { builder, seed, unit } = ctx;
  for (const site of sites) {
    const reach = (FARM_REACH[site.kind] ?? 0) * unit;
    if (reach === 0) continue;
    const turn = createRng(combineSeed(seed, 'farm', Math.round(site.x), Math.round(site.y))).range(0, Math.PI);
    const farms = { on: ['grass', 'earth'], inset: FARM_INSET, warp: FARM_WARP, soft: FARM_FRINGE };
    builder.scatter({ ...farms, area: ellipse(site.x, site.y, reach, reach * FARM_FLATNESS, turn), brush: 'veg.farmland', hole: 0.3 });
    if (site.kind !== 'village') {
      builder.scatter({ ...farms, area: ellipse(site.x, site.y, reach * WHEAT_SIZE, reach * WHEAT_SIZE * FARM_FLATNESS, turn), brush: 'veg.wheat', hole: WHEAT_HOLE });
    }
  }
}

/** Puts the symbols of the land on the map, the big ones first so that the small ones fill in around them. */
export function scatterNature(ctx: Context, features: Features, sites: readonly Site[]): void {
  const shares = groundShares(ctx.coarse, ctx.terrain);
  const farm = farmField(ctx, sites);
  const open = features.trees.map((trees, c) => (1 - trees) * (1 - farm[c]!));
  scatterWildlife(ctx, shares, farm);
  scatterRanges(ctx, features);
  scatterHills(ctx, shares);
  scatterWoods(ctx, features, farm);
  scatterDressing(ctx, shares);
  scatterFarms(ctx, sites);
  scatterMeadows(ctx, shares, open);
}
