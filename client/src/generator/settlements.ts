import { symbolById } from '@wondermap/illustrations';
import { combineSeed, createRng } from '@wondermap/illustrations/kit';
import type { Rng } from '@wondermap/illustrations/kit';
import { BIOME_IDS, HILLS, MOUNTAINS } from './biomes';
import type { BiomeId } from './biomes';
import { centreOf, landScale } from './coarse';
import type { Coarse } from './coarse';
import { isLandAt } from './context';
import type { Context } from './context';
import { labelBox, siteLabelAnchor, symbolBox } from './footprint';
import type { Box, Side } from './footprint';
import { labelStyleOrThrow } from './labelExtent';
import { LAND, SEA } from './landmass';
import { share } from './layout';
import type { NameKind } from './names';

/**
 * Cities, towns, villages, castles, ports and landmarks, each with its name. They are put on the best spots first,
 * the biggest first, and every one keeps its distance from the others and has room for its name.
 */

export type SiteKind = 'capital' | 'city' | 'town' | 'village' | 'castle' | 'port' | 'landmark';

export interface Site {
  kind: SiteKind;
  asset: string;
  name: string;
  /** Where the symbol is anchored, in px. */
  x: number;
  y: number;
  /** The room the symbol and its name take. */
  symbol: Box;
  label: Box;
}

interface Choice {
  asset: string;
  weight: number;
  /** Multiplies the size of the map's unit. */
  size: number;
}

interface Plan {
  kind: SiteKind;
  name: NameKind;
  /** How many on a map with `REFERENCE_LAND` of land: least and most. */
  count: readonly [number, number];
  /** Size of the name in px (× unit) and its style. */
  label: number;
  style: string;
  /** On good farmland, on hills, on the shore or anywhere. */
  wants: 'fertile' | 'hills' | 'shore' | 'any';
  /** How much a river and the sea nearby add to a spot. */
  river: number;
  coast: number;
  /** What it is; empty means a landmark that fits the ground. */
  choices: readonly Choice[];
}

const PLANS: readonly Plan[] = [
  { kind: 'capital', name: 'city', count: [1, 1], label: 40, style: 'city', wants: 'fertile', river: 0.8, coast: 0.8, choices: [{ asset: 'settlement.city.large', weight: 1, size: 0.74 }] },
  { kind: 'city', name: 'city', count: [2, 3], label: 32, style: 'city', wants: 'fertile', river: 0.7, coast: 0.6, choices: [{ asset: 'settlement.city', weight: 1, size: 0.66 }] },
  { kind: 'port', name: 'port', count: [2, 4], label: 26, style: 'town', wants: 'shore', river: 0.6, coast: 0, choices: [{ asset: 'settlement.port', weight: 1, size: 0.62 }] },
  {
    kind: 'town',
    name: 'town',
    count: [5, 7],
    label: 26,
    style: 'town',
    wants: 'fertile',
    river: 0.6,
    coast: 0.4,
    choices: [
      { asset: 'settlement.town', weight: 3, size: 0.55 },
      { asset: 'settlement.walled-town', weight: 1, size: 0.56 },
    ],
  },
  {
    kind: 'castle',
    name: 'castle',
    count: [2, 4],
    label: 24,
    style: 'town',
    wants: 'hills',
    river: 0.2,
    coast: 0.1,
    choices: [
      { asset: 'castle.keep', weight: 3, size: 0.58 },
      { asset: 'castle.fortress', weight: 1, size: 0.62 },
      { asset: 'castle.tower', weight: 1, size: 0.48 },
    ],
  },
  {
    kind: 'village',
    name: 'village',
    count: [8, 12],
    label: 20,
    style: 'village',
    wants: 'fertile',
    river: 0.5,
    coast: 0.2,
    choices: [
      { asset: 'settlement.village', weight: 3, size: 0.5 },
      { asset: 'settlement.hamlet', weight: 2, size: 0.8 },
    ],
  },
  { kind: 'village', name: 'village', count: [1, 3], label: 20, style: 'village', wants: 'shore', river: 0, coast: 0, choices: [{ asset: 'settlement.fishing-village', weight: 1, size: 0.55 }] },
  { kind: 'landmark', name: 'landmark', count: [1, 2], label: 20, style: 'landmark', wants: 'shore', river: 0, coast: 0, choices: [{ asset: 'landmark.lighthouse', weight: 1, size: 0.75 }] },
  { kind: 'landmark', name: 'landmark', count: [4, 7], label: 20, style: 'landmark', wants: 'any', river: 0, coast: 0, choices: [] },
];

/** The least distance in px (× unit) between a site and any other. */
const GAP: Record<SiteKind, number> = { capital: 340, city: 300, port: 260, castle: 230, town: 220, village: 150, landmark: 160 };

/** Room around a symbol and a name (px), and from the edge of the map. */
const SITE_GAP = 14;
const LABEL_GAP = 4;
const EDGE = 40;

/** Share of a symbol's box that must be on land: inland, and for a port or a lighthouse on the shore. */
const LAND_INLAND = 0.97;
const LAND_SHORE = 0.4;
/** Spacing in px of the points that test it, and how far a shore site may be from the water. */
const LAND_STEP = 12;
const SHORE_REACH = 28;
/** A shore site needs this many of the nine cells below it to be sea, and at most `SHORE_ABOVE` of those above. */
const SHORE_BELOW = 5;
const SHORE_ABOVE = 2;

/** How much luck changes the rank of a spot (share), the reach in px of a river's and the coast's pull, and how far a symbol may stray from the middle of its cell. */
const RIVER_SCALE = 90;
const COAST_SCALE = 160;
const RANK_NOISE = 0.35;
const JITTER = 12;

/** Villages and castles want a town or city this near (px × unit); a wilderness has none. */
const SETTLED_REACH = 520;

const SIDES: readonly Side[] = ['below', 'right', 'left', 'above'];

const FERTILITY_OF: Record<BiomeId, number> = { grass: 1, earth: 0.55, jungle: 0.35, tundra: 0.3, sand: 0.2, clay: 0.15, desert: 0.1, swamp: 0.1, snow: 0.05, ice: 0, stone: 0 };
const FERTILITY = [0, ...BIOME_IDS.map((id) => FERTILITY_OF[id])];
/** Indexed by the relief of the ground: flat, hills, mountains. */
const FARMABLE = [1, 0.55, 0];
const FORTIFIABLE = [0.6, 1, 0.15];

/** What a landmark can be where the ground is of this kind: [asset, weight, size]. */
type Landmarks = ReadonlyArray<readonly [string, number, number]>;

const MOUNTAIN_LANDMARKS: Landmarks = [
  ['cave.entrance', 3, 0.7],
  ['landmark.dragon-lair', 2, 0.7],
  ['cave.mine', 1, 0.7],
  ['landmark.watchtower', 1, 0.7],
];
const VOLCANOES: Landmarks = [
  ['volcano.dormant', 2, 0.8],
  ['volcano.active', 2, 0.8],
];
const HILL_LANDMARKS: Landmarks = [
  ['landmark.watchtower', 2, 0.7],
  ['landmark.standing-stones', 2, 0.75],
  ['landmark.ruined-tower', 2, 0.7],
  ['cave.hill', 1, 0.7],
  ['landmark.wizard-tower', 1, 0.7],
];
const MEADOW_LANDMARKS: Landmarks = [
  ['landmark.temple', 2, 0.7],
  ['landmark.standing-stones', 2, 0.75],
  ['landmark.shrine', 2, 0.7],
  ['landmark.graveyard', 1, 0.7],
  ['landmark.monolith', 1, 0.7],
  ['landmark.obelisk', 1, 0.7],
  ['landmark.battlefield', 1, 0.75],
  ['landmark.ruined-columns', 1, 0.7],
];
const DESERT_LANDMARKS: Landmarks = [
  ['desert.pyramids', 3, 0.7],
  ['desert.oasis', 3, 0.7],
  ['landmark.obelisk', 1, 0.7],
  ['landmark.ruined-columns', 2, 0.7],
];
const COLD_LANDMARKS: Landmarks = [
  ['ice.igloo', 3, 0.8],
  ['ice.cave', 1, 0.7],
  ['landmark.monolith', 1, 0.7],
];
const SWAMP_LANDMARKS: Landmarks = [
  ['swamp.hut', 3, 0.8],
  ['swamp.willow', 1, 0.8],
  ['landmark.graveyard', 1, 0.7],
];
const JUNGLE_LANDMARKS: Landmarks = [
  ['landmark.temple', 3, 0.7],
  ['landmark.ruined-columns', 2, 0.7],
  ['landmark.shrine', 1, 0.7],
];

/** A volcano needs mountains and warmth; this much of the warmth scale. */
const VOLCANO_HEAT = 0.55;

function landmarksOn(biome: BiomeId, relief: number, heat: number): Landmarks {
  if (relief === MOUNTAINS) {
    if (biome === 'snow' || biome === 'ice') return [['ice.cave', 1, 0.7], ['landmark.dragon-lair', 1, 0.7]];
    return heat > VOLCANO_HEAT ? [...MOUNTAIN_LANDMARKS, ...VOLCANOES] : MOUNTAIN_LANDMARKS;
  }
  if (biome === 'desert' || biome === 'sand' || biome === 'clay') return DESERT_LANDMARKS;
  if (biome === 'snow' || biome === 'ice' || biome === 'tundra') return COLD_LANDMARKS;
  if (biome === 'swamp') return SWAMP_LANDMARKS;
  if (biome === 'jungle') return JUNGLE_LANDMARKS;
  if (relief === HILLS || biome === 'stone') return HILL_LANDMARKS;
  return MEADOW_LANDMARKS;
}

function pickWeighted<T extends { weight: number }>(rng: Rng, list: readonly T[]): T {
  let left = rng.next() * list.reduce((sum, item) => sum + item.weight, 0);
  for (const item of list) {
    left -= item.weight;
    if (left <= 0) return item;
  }
  return list[list.length - 1]!;
}

/** How many of the cells `[-1, 1] × [from, to]` around a cell are sea. */
function seaIn(coarse: Coarse, c: number, from: number, to: number): number {
  const i = c % coarse.cols;
  const j = (c - i) / coarse.cols;
  let count = 0;
  for (let dj = from; dj <= to; dj++) {
    for (let di = -1; di <= 1; di++) {
      const x = i + di;
      const y = j + dj;
      if (x >= 0 && y >= 0 && x < coarse.cols && y < coarse.rows && coarse.water[y * coarse.cols + x] === SEA) count++;
    }
  }
  return count;
}

/** How much a plan wants the spot (0 when it cannot go there). */
function want(ctx: Context, plan: Plan, c: number, riverDistance: Float32Array): number {
  const { terrain, coarse } = ctx;
  const k = coarse.fine[c]!;
  const relief = terrain.relief[k]!;
  const fertile = FERTILITY[terrain.biome[k]!]! * FARMABLE[relief]!;
  const river = plan.river * Math.exp(-riverDistance[c]! / RIVER_SCALE);
  const coast = plan.coast * Math.exp(-terrain.seaDistance[k]! / COAST_SCALE);
  switch (plan.wants) {
    case 'fertile':
      return fertile > 0.1 ? fertile * (1 + river + coast) : 0;
    case 'hills':
      return FORTIFIABLE[relief]! * (FERTILITY[terrain.biome[k]!]! > 0.1 ? 1 : 0.3) * (1 + river + coast);
    case 'shore': {
      if (terrain.seaDistance[k]! > SHORE_REACH || relief === MOUNTAINS) return 0;
      const below = seaIn(coarse, c, 1, 3);
      return below >= SHORE_BELOW && seaIn(coarse, c, -3, -1) <= SHORE_ABOVE ? (below / 9) * (1 + river) : 0;
    }
    case 'any':
      return 1;
  }
}

/** The land cells of the planning grid, the spots the plan wants most first. */
function rank(ctx: Context, plan: Plan, riverDistance: Float32Array): number[] {
  const { coarse, seed } = ctx;
  const luckOf = createRng(combineSeed(seed, 'site-rank', plan.kind, plan.choices[0]?.asset ?? 'any'));
  const scores = new Float32Array(coarse.water.length);
  const cells: number[] = [];
  for (let c = 0; c < scores.length; c++) {
    const luck = luckOf.next();
    if (coarse.water[c] !== LAND) continue;
    const wanted = want(ctx, plan, c, riverDistance);
    if (wanted <= 0) continue;
    scores[c] = wanted * (1 - RANK_NOISE + 2 * RANK_NOISE * luck);
    cells.push(c);
  }
  return cells.sort((a, b) => scores[b]! - scores[a]! || a - b);
}

export function placeSites(ctx: Context, riverDistance: Float32Array): Site[] {
  const { coarse, seed, unit, builder, layout, terrain, namer } = ctx;
  const factor = landScale(coarse);
  const counts = createRng(combineSeed(seed, 'site-counts'));
  const sites: Site[] = [];
  // A name that was made for a spot that did not work out is used for the next one.
  const unused = new Map<string, string>();

  for (const plan of PLANS) {
    const range = plan.count;
    const wanted = Math.round(counts.int(range[0], range[1]) * (plan.kind === 'capital' ? 1 : factor));
    if (wanted === 0) continue;
    let placed = 0;
    for (const c of rank(ctx, plan, riverDistance)) {
      if (placed >= wanted) break;
      const rng = createRng(combineSeed(seed, 'site', plan.kind, c));
      const x = centreOf(c % coarse.cols) + (rng.next() - 0.5) * JITTER;
      const y = centreOf(Math.floor(c / coarse.cols)) + (rng.next() - 0.5) * JITTER;
      const k = coarse.fine[c]!;
      const choice = plan.choices.length > 0 ? pickWeighted(rng, plan.choices) : landmarkAt(terrain.biome[k]!, terrain.relief[k]!, terrain.temperature[k]!, rng);
      if (sites.some((s) => Math.hypot(s.x - x, s.y - y) < Math.max(GAP[plan.kind], GAP[s.kind]) * unit)) continue;
      if ((plan.kind === 'village' || plan.kind === 'castle') && plan.wants !== 'shore' && !nearSettled(sites, x, y, unit)) continue;

      const def = symbolById.get(choice.asset)!;
      const scale = choice.size * unit;
      const box = symbolBox(def, x, y, scale);
      const shore = plan.wants === 'shore';
      if (!layout.holds(box, EDGE) || layout.hits(box, SITE_GAP) || !isLandAt(terrain, x, y)) continue;
      if (share(box, LAND_STEP, (px, py) => isLandAt(terrain, px, py)) < (shore ? LAND_SHORE : LAND_INLAND)) continue;

      const key = `${plan.name}|${choice.asset}`;
      const text = unused.get(key) ?? namer.name(plan.name, choice.asset);
      unused.set(key, text);
      const style = labelStyleOrThrow(plan.style);
      const size = Math.round(plan.label * unit);
      let side: Side | null = null;
      let name: Box | null = null;
      for (const option of SIDES) {
        const [lx, ly] = siteLabelAnchor(def, x, y, scale, text, style, size, option);
        const candidate = labelBox(text, style, size, lx, ly);
        if (layout.holds(candidate, EDGE / 2) && !layout.hits(candidate, LABEL_GAP)) {
          side = option;
          name = candidate;
          break;
        }
      }
      if (!side || !name) continue;

      builder.site(choice.asset, x, y, text, { size: choice.size, labelSize: size, style: plan.style, side });
      layout.add(box);
      layout.add(name);
      sites.push({ kind: plan.kind, asset: choice.asset, name: text, x, y, symbol: box, label: name });
      unused.delete(key);
      placed++;
    }
  }
  return sites;
}

function landmarkAt(biome: number, relief: number, heat: number, rng: Rng): Choice {
  const picked = pickWeighted(
    rng,
    landmarksOn(BIOME_IDS[biome - 1]!, relief, heat).map(([asset, weight, size]) => ({ asset, weight, size })),
  );
  return { ...picked, weight: 1 };
}

function nearSettled(sites: readonly Site[], x: number, y: number, unit: number): boolean {
  return sites.some((s) => (s.kind === 'town' || s.kind === 'city' || s.kind === 'capital') && Math.hypot(s.x - x, s.y - y) < SETTLED_REACH * unit);
}
