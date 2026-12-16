import { combineSeed, resample } from '@wondermap/illustrations/kit';
import type { Vec2 } from '@wondermap/illustrations/kit';
import { BIOME_IDS } from './biomes';
import type { BiomeId } from './biomes';
import { AROUND, COARSE, centreOf } from './coarse';
import { labelComponents } from './components';
import { isLandAt } from './context';
import type { Context } from './context';
import type { Box } from './footprint';
import { shapeCourse } from './course';
import { MinHeap } from './heap';
import { LAND } from './landmass';
import type { River } from './rivers';
import type { Site, SiteKind } from './settlements';

/**
 * Roads. Towns and cities are joined by a spanning tree of roads, with a few more to make loops; villages and castles
 * hang off the nearest road as trails. Each road is the cheapest way over the land: hills, marshes and mountains cost
 * more, so do the banks of a river (a road would need a bridge) and the room taken by names, and the cells of a road
 * that exists already cost less, so that new roads join old ones.
 */

const HUBS: readonly SiteKind[] = ['capital', 'city', 'town', 'port'];

/** What a cell costs to cross, by relief (flat, hills, mountains) and by biome. */
const RELIEF_COST = [1, 1.6, 5];
const BIOME_COST: Record<BiomeId, number> = { grass: 1, earth: 1, clay: 1.1, sand: 1.3, desert: 1.5, jungle: 1.8, swamp: 2.6, tundra: 1.5, snow: 2.5, ice: 3.5, stone: 1.4 };
const BIOME_FACTOR = [1, ...BIOME_IDS.map((id) => BIOME_COST[id])];
/** Extra cost per unit of height climbed in a step of the grid. */
const SLOPE_COST = 60;
/** Extra cost of a cell on the shore (within `SHORE` px of the sea). */
const SHORE = 20;
const SHORE_COST = 0.6;
/** Extra cost of a cell this close to a river (px) and of one under a name or another town. */
const RIVER_BAND = 12;
const CROSSING_COST = 24;
const OCCUPIED_COST = 10;
/** A cell of an existing road costs this share of what it would. */
const REUSE = 0.4;
/** The search steers by distance times this, the cheapest a cell can be; a little above it makes the search much quicker. */
const STEER = 0.6;

/** Roads are not made longer than this between neighbours (px × unit), and a trail not longer than this to the road it hangs off. */
const LINK_REACH = 900;
const TRAIL_REACH = 420;
/** Loops: how many extra roads per hub (share), the longest of them (px × unit) and how many hops of the tree they must save. */
const LOOP_SHARE = 0.3;
const LOOP_REACH = 520;
const LOOP_HOPS = 3;

/** Width in px (× unit) of a road and of a trail. */
const ROAD_WIDTH = 7.5;
const TRAIL_WIDTH = 3.4;

/** The line of a road: how finely the search's line is smoothed, spaced and bent (px). */
const SMOOTHING_PASSES = 2;
const CONTROL_GAP = 40;
const WANDER = 9;
const BEND = 140;
/** Room kept clear of names and towns around a road, in px, and the spacing of the boxes that keep it. */
const KEEP_MARGIN = 10;
const KEEP_STEP = 24;

/** Bridges: how big (× unit), and the least distance in px between two. */
const BRIDGE_SIZE = 0.55;
const BRIDGE_GAP = 40;

export interface Road {
  style: 'road' | 'trail';
  points: Vec2[];
}

interface Search {
  /** The cells from the start to where the search stopped, or null when there is no way. */
  find(from: number, to: number, stopAt: ((c: number) => boolean) | null, avoid: number, avoidToo: number): number[] | null;
}

function makeSearch(ctx: Context, riverDistance: Float32Array, sites: readonly Site[], roadCells: Uint8Array): Search {
  const { coarse, terrain } = ctx;
  const { cols, rows, fine, water } = coarse;
  const n = cols * rows;

  const base = new Float32Array(n);
  const occupant = new Int16Array(n);
  const named = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    if (water[c] !== LAND) {
      base[c] = Infinity;
      continue;
    }
    const k = fine[c]!;
    const shore = terrain.seaDistance[k]! < SHORE ? SHORE_COST : 0;
    const crossing = riverDistance[c]! < RIVER_BAND ? CROSSING_COST : 0;
    base[c] = RELIEF_COST[terrain.relief[k]!]! * BIOME_FACTOR[terrain.biome[k]!]! + shore + crossing;
  }
  sites.forEach((site, index) => {
    const mark = (box: Box, symbol: boolean) => {
      const i0 = Math.max(0, Math.floor((box.cx - box.halfW) / COARSE));
      const i1 = Math.min(cols - 1, Math.floor((box.cx + box.halfW) / COARSE));
      const j0 = Math.max(0, Math.floor((box.cy - box.halfH) / COARSE));
      const j1 = Math.min(rows - 1, Math.floor((box.cy + box.halfH) / COARSE));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          if (symbol) occupant[j * cols + i] = index + 1;
          else named[j * cols + i] = 1;
        }
      }
    };
    mark(site.symbol, true);
    mark(site.label, false);
  });

  const cost = new Float32Array(n);
  const came = new Int32Array(n);
  const closed = new Uint8Array(n);
  const heap = new MinHeap();

  return {
    find(from, to, stopAt, avoid, avoidToo) {
      cost.fill(Infinity);
      came.fill(-1);
      closed.fill(0);
      heap.clear();
      const tx = to % cols;
      const ty = (to - tx) / cols;
      const steer = (c: number) => {
        const x = c % cols;
        return STEER * Math.hypot(x - tx, (c - x) / cols - ty);
      };
      cost[from] = 0;
      heap.push(steer(from), from);
      while (heap.size > 0) {
        const c = heap.pop();
        if (closed[c]) continue;
        closed[c] = 1;
        if (c === to || (stopAt !== null && c !== from && stopAt(c))) {
          const cells = [c];
          for (let p = came[c]!; p !== -1; p = came[p]!) cells.push(p);
          return cells.reverse();
        }
        const i = c % cols;
        const j = (c - i) / cols;
        for (const [dx, dy] of AROUND) {
          const x = i + dx;
          const y = j + dy;
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          const q = y * cols + x;
          if (closed[q]) continue;
          let step = base[q]!;
          if (step === Infinity) continue;
          const owner = occupant[q]! - 1;
          if (owner >= 0 && owner !== avoid && owner !== avoidToo) step += OCCUPIED_COST;
          if (named[q]) step += OCCUPIED_COST;
          if (roadCells[q]) step *= REUSE;
          const through = cost[c]! + (dx !== 0 && dy !== 0 ? Math.SQRT2 : 1) * step + Math.abs(terrain.elevation[fine[q]!]! - terrain.elevation[fine[c]!]!) * SLOPE_COST;
          if (through < cost[q]!) {
            cost[q] = through;
            came[q] = c;
            heap.push(through + steer(q), q);
          }
        }
      }
      return null;
    },
  };
}

/** The nearest land cell to a point, looking up to a few cells around. */
function landCell(ctx: Context, x: number, y: number): number {
  const { coarse } = ctx;
  const ci = Math.min(coarse.cols - 1, Math.max(0, Math.floor(x / COARSE)));
  const cj = Math.min(coarse.rows - 1, Math.max(0, Math.floor(y / COARSE)));
  let best = -1;
  let bestDistance = Infinity;
  for (let dj = -5; dj <= 5; dj++) {
    for (let di = -5; di <= 5; di++) {
      const i = ci + di;
      const j = cj + dj;
      if (i < 0 || j < 0 || i >= coarse.cols || j >= coarse.rows) continue;
      if (coarse.water[j * coarse.cols + i] !== LAND) continue;
      const d = di * di + dj * dj;
      if (d < bestDistance) {
        bestDistance = d;
        best = j * coarse.cols + i;
      }
    }
  }
  return best;
}

/** Prim's spanning tree over the given sites, by straight distance: pairs of indices into `nodes`. */
function spanningTree(nodes: readonly Site[]): Array<[number, number]> {
  const edges: Array<[number, number]> = [];
  const joined = new Set<number>([0]);
  while (joined.size < nodes.length) {
    let best: [number, number] | null = null;
    let bestDistance = Infinity;
    for (const a of joined) {
      for (let b = 0; b < nodes.length; b++) {
        if (joined.has(b)) continue;
        const d = Math.hypot(nodes[a]!.x - nodes[b]!.x, nodes[a]!.y - nodes[b]!.y);
        if (d < bestDistance) {
          bestDistance = d;
          best = [a, b];
        }
      }
    }
    if (!best) break;
    edges.push(best);
    joined.add(best[1]);
  }
  return edges;
}

/** Roads that close loops: the shortest pairs that the tree joins by a long way round. */
function loops(nodes: readonly Site[], tree: ReadonlyArray<[number, number]>, unit: number): Array<[number, number]> {
  const near: number[][] = nodes.map(() => []);
  for (const [a, b] of tree) {
    near[a]!.push(b);
    near[b]!.push(a);
  }
  const hops = (from: number): number[] => {
    const seen = new Array<number>(nodes.length).fill(-1);
    seen[from] = 0;
    const queue = [from];
    for (let q = 0; q < queue.length; q++) {
      for (const next of near[queue[q]!]!) {
        if (seen[next]! >= 0) continue;
        seen[next] = seen[queue[q]!]! + 1;
        queue.push(next);
      }
    }
    return seen;
  };
  const candidates: Array<[number, number, number]> = [];
  for (let a = 0; a < nodes.length; a++) {
    const away = hops(a);
    for (let b = a + 1; b < nodes.length; b++) {
      const d = Math.hypot(nodes[a]!.x - nodes[b]!.x, nodes[a]!.y - nodes[b]!.y);
      if (away[b]! >= LOOP_HOPS && d <= LOOP_REACH * unit) candidates.push([a, b, d]);
    }
  }
  candidates.sort((p, q) => p[2] - q[2] || p[0] - q[0] || p[1] - q[1]);
  const chosen: Array<[number, number]> = [];
  const busy = new Set<number>();
  for (const [a, b] of candidates) {
    if (chosen.length >= Math.floor(nodes.length * LOOP_SHARE)) break;
    if (busy.has(a) || busy.has(b)) continue;
    chosen.push([a, b]);
    busy.add(a);
    busy.add(b);
  }
  return chosen;
}

/** Where two line segments cross, if they do. */
function crossing(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 | null {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const denominator = rx * sy - ry * sx;
  if (denominator === 0) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / denominator;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / denominator;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * rx, a[1] + t * ry] : null;
}

export function makeRoads(ctx: Context, sites: readonly Site[], rivers: readonly River[], riverDistance: Float32Array): Road[] {
  const { coarse, seed, unit, builder, layout, terrain } = ctx;
  const roadCells = new Uint8Array(coarse.cols * coarse.rows);
  const search = makeSearch(ctx, riverDistance, sites, roadCells);
  const components = labelComponents(coarse.water, coarse.cols, coarse.rows);
  const cellOf = sites.map((site) => landCell(ctx, site.x, site.y));
  const pointOf = (index: number): Vec2 => {
    const site = sites[index]!;
    return isLandAt(terrain, site.x, site.y) ? [site.x, site.y] : [centreOf(cellOf[index]! % coarse.cols), centreOf(Math.floor(cellOf[index]! / coarse.cols))];
  };
  const roads: Road[] = [];

  const lay = (from: number, to: number, style: Road['style'], joinOthers: boolean): boolean => {
    const start = cellOf[from]!;
    const end = cellOf[to]!;
    if (start < 0 || end < 0) return false;
    const cells = search.find(start, end, joinOthers ? (c) => roadCells[c] === 1 : null, from, to);
    if (!cells) return false;
    const first = pointOf(from);
    const joined = cells[cells.length - 1]!;
    const last: Vec2 = joined === end ? pointOf(to) : [centreOf(joined % coarse.cols), centreOf(Math.floor(joined / coarse.cols))];
    const line: Vec2[] = [first, ...cells.slice(1, -1).map((c): Vec2 => [centreOf(c % coarse.cols), centreOf(Math.floor(c / coarse.cols))]), last];
    if (line.length < 2) return false;
    const points = shapeCourse(line, {
      passes: SMOOTHING_PASSES,
      gap: CONTROL_GAP,
      wander: WANDER * unit,
      bend: BEND,
      seed: combineSeed(seed, 'road', from, to),
      onLand: ([x, y]) => isLandAt(terrain, x, y),
      endsOnLand: true,
    });
    if (!points) return false;
    roads.push({ style, points });
    for (const [x, y] of resample(points, COARSE / 2)) {
      const i = Math.min(coarse.cols - 1, Math.floor(x / COARSE));
      const j = Math.min(coarse.rows - 1, Math.floor(y / COARSE));
      roadCells[j * coarse.cols + i] = 1;
    }
    return true;
  };

  // Hubs are joined within each landmass; a landmass with one hub has no roads between hubs.
  const hubs = sites.map((site, index) => ({ site, index })).filter(({ site, index }) => HUBS.includes(site.kind) && cellOf[index]! >= 0);
  const byLand = new Map<number, typeof hubs>();
  for (const hub of hubs) {
    const land = components.label[cellOf[hub.index]!]!;
    byLand.set(land, [...(byLand.get(land) ?? []), hub]);
  }
  const connected = new Set<number>();
  for (const group of [...byLand.keys()].sort((a, b) => a - b).map((key) => byLand.get(key)!)) {
    const nodes = group.map((hub) => hub.site);
    const tree = spanningTree(nodes);
    const extra = loops(nodes, tree, unit);
    for (const [a, b] of [...tree, ...extra]) {
      const from = group[a]!.index;
      const to = group[b]!.index;
      const reach = Math.hypot(sites[from]!.x - sites[to]!.x, sites[from]!.y - sites[to]!.y);
      if (reach > LINK_REACH * unit) continue;
      if (lay(from, to, 'road', false)) {
        connected.add(from);
        connected.add(to);
      }
    }
  }

  // Villages and castles join the nearest road or town, the nearest first.
  const spokes = sites.map((site, index) => ({ site, index })).filter(({ site }) => site.kind === 'village' || site.kind === 'castle');
  for (const { site, index } of spokes) {
    let target = -1;
    let targetDistance = TRAIL_REACH * unit;
    for (const other of connected) {
      if (components.label[cellOf[other]!] !== components.label[cellOf[index]!]) continue;
      const d = Math.hypot(sites[other]!.x - site.x, sites[other]!.y - site.y);
      if (d < targetDistance) {
        targetDistance = d;
        target = other;
      }
    }
    if (target < 0 || cellOf[index]! < 0) continue;
    if (lay(index, target, site.kind === 'castle' ? 'road' : 'trail', true)) connected.add(index);
  }

  for (const road of roads) {
    const width = Math.round((road.style === 'road' ? ROAD_WIDTH : TRAIL_WIDTH) * unit * 10) / 10;
    builder.path(road.style, road.points, width, { wiggle: 0, bend: BEND });
    const reach = width / 2 + KEEP_MARGIN;
    for (const [x, y] of resample(road.points, KEEP_STEP)) layout.add({ cx: x, cy: y, halfW: reach, halfH: reach, rotation: 0 }, true);
  }
  placeBridges(ctx, roads, rivers);
  return roads;
}

function placeBridges(ctx: Context, roads: readonly Road[], rivers: readonly River[]): void {
  const { builder, unit } = ctx;
  const placed: Vec2[] = [];
  for (const road of roads) {
    for (let i = 0; i + 1 < road.points.length; i++) {
      const a = road.points[i]!;
      const b = road.points[i + 1]!;
      for (const river of rivers) {
        for (let j = 0; j + 1 < river.points.length; j++) {
          const at = crossing(a, b, river.points[j]!, river.points[j + 1]!);
          if (!at || placed.some((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) < BRIDGE_GAP * unit)) continue;
          placed.push(at);
          // A bridge seen from the side looks the same turned half a circle, so it is never drawn upside down.
          let angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
          if (angle > Math.PI / 2) angle -= Math.PI;
          else if (angle < -Math.PI / 2) angle += Math.PI;
          builder.place(road.style === 'road' ? 'landmark.bridge.stone' : 'landmark.bridge.wood', at[0], at[1], { size: BRIDGE_SIZE, rotation: angle, clear: 0.6 });
        }
      }
    }
  }
}
