import { symbolById } from '@wondermap/illustrations';
import { combineSeed, createRng, smoothstep } from '@wondermap/illustrations/kit';
import type { Rng } from '@wondermap/illustrations/kit';
import { BIOME } from './biomes';
import { COARSE, centreOf } from './coarse';
import { waterAt } from './context';
import type { Context } from './context';
import { blur, coverage, fieldRegion, isEmpty } from './fields';
import { symbolBox } from './footprint';
import { SEA } from './landmass';
import { share } from './layout';
import type { PlaceOptions } from './MapBuilder';

/** Things at sea and in the corners of the map: the compass, the scale bar, clouds, ships, monsters, reefs and waves. */

/** Spacing in px of the points that test that a symbol stands in open water. */
const STEP = 12;

/** The compass and the scale bar keep this far (px) from the edge of the map, and need this share of their box to be sea. */
const CORNER_MARGIN = 70;
const OPEN_SEA = 0.98;
const COMPASS_SIZES = [1, 0.8, 0.64];
const BAR_SIZES = [1, 0.8];
/** Where along the bottom edge the scale bar is tried, as shares of the width. */
const BAR_SPOTS = [0.5, 0.35, 0.65, 0.2, 0.8];
const ROOM = 14;

/** Clouds: how much sea (px²) there is for each, the most, how much they hide what is under them, the share of one that must be over the sea, and their sizes. */
const SEA_PER_CLOUD = 1_200_000;
const MAX_CLOUDS = 6;
const CLOUD_CLEAR = 0.5;
const CLOUD_SEA = 0.85;
const CLOUD_SIZE = [0.9, 1.15] as const;

/** Ships and sea monsters: how much sea (px²) there is for each, the fewest and the most, the room around them and from the edge (px), and how many spots are tried for each. */
const SEA_PER_CREATURE = 600_000;
const MIN_CREATURES = 4;
const MAX_CREATURES = 16;
const CREATURE_ROOM = 20;
const CREATURE_EDGE = 100;
const SPOTS = 30;
const CREATURE_SIZE = [0.9, 1] as const;
/** Ships tilt by up to this many radians either way, and a ship that does not rotate stays level. */
const TILT = 0.25;

interface Creature {
  asset: string;
  weight: number;
  /** At most this many on a map. */
  most: number;
  /** The open water it needs around it, in px: monsters keep far out. */
  depth: number;
  /** A fishing boat stays near the coast: at most this far from it (px). */
  near?: number;
}

const CREATURES: readonly Creature[] = [
  { asset: 'sea.kraken', weight: 1, most: 1, depth: 180 },
  { asset: 'sea.whale', weight: 2, most: 2, depth: 140 },
  { asset: 'sea.shark', weight: 1, most: 2, depth: 120 },
  { asset: 'sea.dolphins', weight: 2, most: 2, depth: 90 },
  { asset: 'sea.turtle', weight: 2, most: 2, depth: 80 },
  { asset: 'sea.crab', weight: 1, most: 2, depth: 60, near: 170 },
  { asset: 'serpent.sea', weight: 2, most: 2, depth: 150 },
  { asset: 'serpent.dragon', weight: 1, most: 1, depth: 160 },
  { asset: 'wreck.graveyard', weight: 1, most: 1, depth: 150 },
  { asset: 'wreck.ship', weight: 1, most: 1, depth: 100 },
  { asset: 'ship.galleon', weight: 3, most: 4, depth: 70 },
  { asset: 'ship.caravel', weight: 2, most: 3, depth: 70 },
  { asset: 'ship.cog', weight: 2, most: 3, depth: 70 },
  { asset: 'ship.longship', weight: 2, most: 3, depth: 70 },
  { asset: 'ship.galley', weight: 1, most: 2, depth: 70 },
  { asset: 'ship.pirate', weight: 1, most: 2, depth: 90 },
  { asset: 'boat.fleet', weight: 1, most: 1, depth: 90 },
  { asset: 'boat.fishing', weight: 2, most: 3, depth: 50, near: 260 },
];

/** Sea symbols over the water: the inset is how far (px) they keep from land, the reach how far they may be from it, the hole the share of spots left empty. */
const WAVES = { brush: 'sea.waves', where: 'sea', inset: 30, hole: 0.65 } as const;
const REEFS = { brush: 'sea.reefs', where: 'sea', inset: 40, reach: 220, hole: 0.5, gap: 1.2 } as const;
const ROCKS = { brush: 'sea.rocks', where: 'sea', inset: 40, reach: 260, hole: 0.5, gap: 1.2 } as const;
const BERGS = { brush: 'ice.bergs', where: 'sea', reach: 240, hole: 0.5 } as const;
/** Icebergs drift off cold coasts: the cold land is spread this many passes, and the field thins out between these densities. */
const BERG_SPREAD = 12;
const BERG_FROM = 0.03;
const BERG_TO = 0.2;

interface Rules {
  /** Room around the symbol and from the edge of the map (px), and the share of its box that must be sea. */
  gap: number;
  margin: number;
  sea: number;
}

/** Puts the symbol at the first of the spots where its box is in open water and clear of everything else; false when there is no such spot. */
function putAtSea(ctx: Context, asset: string, spots: ReadonlyArray<readonly [number, number]>, size: number, rules: Rules, options: PlaceOptions = {}): boolean {
  const { builder, layout, terrain, unit } = ctx;
  const def = symbolById.get(asset)!;
  const onSea = (x: number, y: number) => waterAt(terrain, x, y) === SEA;
  for (const [x, y] of spots) {
    const box = symbolBox(def, x, y, size * unit);
    if (!layout.holds(box, rules.margin) || layout.hits(box, rules.gap) || share(box, STEP, onSea) < rules.sea) continue;
    builder.place(asset, x, y, { size, clear: 1, ...options });
    layout.add(box);
    return true;
  }
  return false;
}

const CORNERS = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

function placeCompass(ctx: Context, rng: Rng): void {
  const { width, height } = ctx.terrain.grid;
  const [w, h] = symbolById.get('decor.compass.rose')!.size;
  // Which corner comes first changes from map to map, so that the compass is not always in the same place.
  const first = rng.int(0, 1) * 2;
  const order = [0, 1, 2, 3].map((i) => CORNERS[(first + i) % 4]!);
  const rules = { gap: ROOM, margin: CORNER_MARGIN / 2, sea: OPEN_SEA };
  for (const size of COMPASS_SIZES) {
    const halfW = (w * size * ctx.unit) / 2;
    const halfH = (h * size * ctx.unit) / 2;
    const spots = order.map(([sx, sy]): [number, number] => [sx > 0 ? width - CORNER_MARGIN - halfW : CORNER_MARGIN + halfW, sy > 0 ? height - CORNER_MARGIN - halfH : CORNER_MARGIN + halfH]);
    if (putAtSea(ctx, 'decor.compass.rose', spots, size, rules)) return;
  }
}

function placeScaleBar(ctx: Context): void {
  const { width, height } = ctx.terrain.grid;
  const [, h] = symbolById.get('decor.scale-bar')!.size;
  const rules = { gap: ROOM, margin: CORNER_MARGIN / 2, sea: OPEN_SEA };
  for (const size of BAR_SIZES) {
    const spots = BAR_SPOTS.map((at): [number, number] => [at * width, height - CORNER_MARGIN - (h * size * ctx.unit) / 2]);
    if (putAtSea(ctx, 'decor.scale-bar', spots, size, rules)) return;
  }
}

/** Sea cells far enough from the edge for ships and monsters to be put on. */
function openWater(ctx: Context): number[] {
  const { coarse, terrain } = ctx;
  const { width, height } = terrain.grid;
  const cells: number[] = [];
  for (let c = 0; c < coarse.water.length; c++) {
    if (coarse.water[c] !== SEA) continue;
    const x = centreOf(c % coarse.cols);
    const y = centreOf(Math.floor(c / coarse.cols));
    if (x >= CREATURE_EDGE && y >= CREATURE_EDGE && x <= width - CREATURE_EDGE && y <= height - CREATURE_EDGE) cells.push(c);
  }
  return cells;
}

function placeCreatures(ctx: Context, rng: Rng): void {
  const { coarse } = ctx;
  const cells = openWater(ctx);
  if (cells.length === 0) return;
  const wanted = Math.max(MIN_CREATURES, Math.min(MAX_CREATURES, Math.round((cells.length * COARSE * COARSE) / SEA_PER_CREATURE)));
  const rules = { gap: CREATURE_ROOM, margin: CREATURE_EDGE, sea: OPEN_SEA };
  const used = new Map<string, number>();
  for (let n = 0; n < wanted; n++) {
    const choices = CREATURES.filter((creature) => (used.get(creature.asset) ?? 0) < creature.most);
    if (choices.length === 0) return;
    let roll = rng.next() * choices.reduce((sum, creature) => sum + creature.weight, 0);
    const creature = choices.find((candidate) => (roll -= candidate.weight) <= 0) ?? choices[0]!;
    const spots: Array<[number, number]> = [];
    for (let t = 0; t < SPOTS; t++) {
      const c = cells[rng.int(0, cells.length - 1)]!;
      const away = coarse.offshore[c]!;
      const x = centreOf(c % coarse.cols) + (rng.next() - 0.5) * COARSE;
      const y = centreOf(Math.floor(c / coarse.cols)) + (rng.next() - 0.5) * COARSE;
      if (away >= creature.depth && (creature.near === undefined || away <= creature.near)) spots.push([x, y]);
    }
    const size = CREATURE_SIZE[0] + (CREATURE_SIZE[1] - CREATURE_SIZE[0]) * rng.next();
    const rotation = (rng.next() - 0.5) * 2 * TILT;
    const flip = rng.chance(0.5);
    const rotatable = symbolById.get(creature.asset)!.rotatable;
    if (putAtSea(ctx, creature.asset, spots, size, rules, { flip, rotation: rotatable ? rotation : 0 })) used.set(creature.asset, (used.get(creature.asset) ?? 0) + 1);
  }
}

function placeClouds(ctx: Context, rng: Rng): void {
  const { width, height } = ctx.terrain.grid;
  let seaCells = 0;
  for (const code of ctx.coarse.water) if (code === SEA) seaCells++;
  const wanted = Math.min(MAX_CLOUDS, Math.round((seaCells * COARSE * COARSE) / SEA_PER_CLOUD));
  const rules = { gap: ROOM, margin: CREATURE_EDGE / 2, sea: CLOUD_SEA };
  let placed = 0;
  for (let t = 0; t < wanted * SPOTS && placed < wanted; t++) {
    const spot: [number, number] = [rng.range(CREATURE_EDGE, width - CREATURE_EDGE), rng.range(CREATURE_EDGE, height - CREATURE_EDGE)];
    const size = CLOUD_SIZE[0] + (CLOUD_SIZE[1] - CLOUD_SIZE[0]) * rng.next();
    if (putAtSea(ctx, 'decor.cloud', [spot], size, rules, { clear: CLOUD_CLEAR, flip: rng.chance(0.5) })) placed++;
  }
}

/** Waves, reefs and rocks over the whole sea, and icebergs off the cold coasts. */
function scatterSea(ctx: Context): void {
  const { builder, coarse, terrain } = ctx;
  const { width, height } = terrain.grid;
  const everywhere = { x0: 0, y0: 0, x1: width, y1: height, weight: () => 1 };
  for (const spec of [WAVES, REEFS, ROCKS]) builder.scatter({ ...spec, area: everywhere });
  const cold = coverage(coarse, terrain, (k) => terrain.biome[k] === BIOME.snow || terrain.biome[k] === BIOME.ice || terrain.biome[k] === BIOME.tundra);
  const drifting = blur(cold, coarse.cols, coarse.rows, BERG_SPREAD);
  if (!isEmpty(drifting)) builder.scatter({ ...BERGS, area: fieldRegion(coarse, drifting, (v) => smoothstep(BERG_FROM, BERG_TO, v)) });
}

/** The compass, the scale bar, clouds, ships, monsters and the symbols of the sea. */
export function decorate(ctx: Context): void {
  placeCompass(ctx, createRng(combineSeed(ctx.seed, 'compass')));
  placeScaleBar(ctx);
  placeCreatures(ctx, createRng(combineSeed(ctx.seed, 'sea-life')));
  placeClouds(ctx, createRng(combineSeed(ctx.seed, 'clouds')));
  scatterSea(ctx);
}
