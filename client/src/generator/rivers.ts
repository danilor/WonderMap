import { clamp, combineSeed, resample } from '@wondermap/illustrations/kit';
import type { Vec2 } from '@wondermap/illustrations/kit';
import { AROUND, COARSE, centreOf } from './coarse';
import type { Coarse } from './coarse';
import { shapeCourse } from './course';
import { MinHeap } from './heap';
import { LAKE, LAND, cellIndex } from './landmass';
import { fbm, noiseLayer } from './noise';
import type { Terrain } from './terrain';

/**
 * Rivers. Water is let run downhill over the planning grid (a flood that starts at the sea and the lakes and climbs
 * inland, so that every cell knows where it drains to, even out of a pit); the more land drains through a cell, the
 * bigger the river. The biggest streams that reach the sea or a lake are kept, with a few tributaries.
 */

export interface River {
  /** From the source to the mouth, in px. The last point is in the water the river runs into, the others on land. */
  points: Vec2[];
  /** Width at the mouth in px. */
  width: number;
  mouth: 'sea' | 'lake' | 'river';
  /** The land it drains, as a share of what the biggest river drains. */
  flow: number;
}

/** One river per this much land (px²), at least and at most so many, and the lake-fed ones on top. */
const RIVER_AREA = 400_000;
const MIN_RIVERS = 2;
const MAX_RIVERS = 14;

/** Of the short side: the least distance between two mouths. */
const MOUTH_GAP = 0.1;
/** In cells of the planning grid: the shortest river, and the shortest tributary. */
const MIN_LENGTH = 22;
const MIN_TRIBUTARY = 9;

/** Every cell gets this share of the rain and the rest in proportion to its moisture. */
const RAIN_BASE = 0.25;
/** Flow (in cells of rain) a stream needs to be a river, and a tributary to be worth drawing. */
const SOURCE_FLOW = 4;
const TRIBUTARY_FLOW = 14;
const TRIBUTARY_SHARE = 0.15;
const MAX_TRIBUTARIES = 3;
/** Cells along a river between two tributaries. */
const JUNCTION_GAP = 10;

/** The pull of the nearest water on the flood, per px, and the size of the noise that keeps flats from draining in straight lines. */
const WATER_PULL = 0.00012;
const DRAIN_NOISE = 0.07;
const DRAIN_SCALE = 0.15;
/** Smaller than any real difference of height: makes the water run on over a flat. */
const FLAT_STEP = 1e-5;

/** In px: the distance between the control points of a river, and how far (× unit) and how slowly it may wander off. */
const CONTROL_GAP = 48;
const WANDER = 26;
const BEND = 200;

/** Width at the mouth of the biggest river and of the smallest (× unit), and a tributary's share of that. */
const WIDTH_MAX = 22;
const WIDTH_MIN = 8;
const TRIBUTARY_WIDTH = 0.55;

const SMOOTHING_PASSES = 5;

interface Drainage {
  /** The cell each cell drains into: water for the cells next to it, -1 for water. */
  parent: Int32Array;
  /** Land drained through each cell, in cells of rain. */
  flow: Float32Array;
}

function drain(terrain: Terrain, coarse: Coarse, seed: number): Drainage {
  const { cols, rows, fine, water } = coarse;
  const n = cols * rows;
  const short = Math.min(terrain.grid.width, terrain.grid.height);
  const noise = noiseLayer(seed, 'drain');
  const unit = 1 / (DRAIN_SCALE * short);
  const height = new Float32Array(n);
  const rain = new Float32Array(n);
  for (let c = 0; c < n; c++) {
    if (water[c] !== LAND) continue;
    const k = fine[c]!;
    const x = centreOf(c % cols);
    const y = centreOf(Math.floor(c / cols));
    height[c] = terrain.elevation[k]! + WATER_PULL * terrain.waterDistance[k]! + (fbm(noise, x * unit, y * unit, 2) - 0.5) * DRAIN_NOISE;
    rain[c] = RAIN_BASE + (1 - RAIN_BASE) * terrain.moisture[k]!;
  }

  const parent = new Int32Array(n).fill(-1);
  const level = new Float32Array(n);
  const reached = new Uint8Array(n);
  const order = new Int32Array(n);
  let count = 0;
  const heap = new MinHeap();
  for (let c = 0; c < n; c++) {
    if (water[c] === LAND) continue;
    reached[c] = 1;
    level[c] = -1;
    heap.push(-1, c);
  }
  while (heap.size > 0) {
    const c = heap.pop();
    order[count++] = c;
    const i = c % cols;
    const j = (c - i) / cols;
    for (const [dx, dy] of AROUND) {
      const x = i + dx;
      const y = j + dy;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const q = y * cols + x;
      if (reached[q]) continue;
      reached[q] = 1;
      parent[q] = c;
      level[q] = Math.max(height[q]!, level[c]! + FLAT_STEP);
      heap.push(level[q]!, q);
    }
  }

  const flow = new Float32Array(n);
  for (let c = 0; c < n; c++) flow[c] = rain[c]!;
  for (let o = count - 1; o >= 0; o--) {
    const c = order[o]!;
    const p = parent[c]!;
    if (p >= 0 && water[p] === LAND && water[c] === LAND) flow[p] = flow[p]! + flow[c]!;
  }
  return { parent, flow };
}

/** The cells upstream of `start`, always along the bigger branch, while at least `minFlow` drains through them. */
function upstream(start: number, drainage: Drainage, coarse: Coarse, used: Uint8Array, minFlow: number): number[] {
  const { cols, rows, water } = coarse;
  const cells = [start];
  let at = start;
  for (;;) {
    const i = at % cols;
    const j = (at - i) / cols;
    let best = -1;
    let top = minFlow;
    for (const [dx, dy] of AROUND) {
      const x = i + dx;
      const y = j + dy;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const q = y * cols + x;
      if (water[q] !== LAND || used[q] || drainage.parent[q] !== at) continue;
      if (drainage.flow[q]! >= top) {
        top = drainage.flow[q]!;
        best = q;
      }
    }
    if (best < 0) return cells;
    cells.push(best);
    at = best;
  }
}

function centres(cells: readonly number[], cols: number): Vec2[] {
  return cells.map((c): Vec2 => [centreOf(c % cols), centreOf(Math.floor(c / cols))]);
}

function nearestPoint(p: Vec2, line: readonly Vec2[]): Vec2 {
  let best = line[0]!;
  let top = Infinity;
  for (const q of line) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < top) {
      top = d;
      best = q;
    }
  }
  return best;
}

export function makeRivers(terrain: Terrain, coarse: Coarse, seed: number, unit: number): River[] {
  const { cols, rows, water } = coarse;
  const { grid } = terrain;
  const drainage = drain(terrain, coarse, seed);
  const used = new Uint8Array(cols * rows);
  const onLand = (p: Vec2) => terrain.water[cellIndex(grid, p[0], p[1])] === LAND;

  let landCells = 0;
  for (let c = 0; c < water.length; c++) if (water[c] === LAND) landCells++;
  const wanted = clamp(Math.round((landCells * COARSE * COARSE) / RIVER_AREA), MIN_RIVERS, MAX_RIVERS);
  const lakeFed = Math.ceil(wanted / 4);

  const mouths: Array<{ cell: number; into: number; cells: number[]; score: number }> = [];
  for (let c = 0; c < water.length; c++) {
    const p = drainage.parent[c]!;
    if (water[c] !== LAND || p < 0 || water[p] === LAND || drainage.flow[c]! < 2 * SOURCE_FLOW) continue;
    const cells = upstream(c, drainage, coarse, used, SOURCE_FLOW);
    if (cells.length >= MIN_LENGTH) mouths.push({ cell: c, into: p, cells, score: cells.length * Math.sqrt(drainage.flow[c]!) });
  }
  mouths.sort((a, b) => b.score - a.score || a.cell - b.cell);

  const gap = MOUTH_GAP * Math.min(grid.width, grid.height);
  const taken: Vec2[] = [];
  const found: Array<{ cells: number[]; into: number }> = [];
  let seaRivers = 0;
  let lakeRivers = 0;
  for (const { cell, into, cells } of mouths) {
    const lake = water[into] === LAKE;
    if (lake ? lakeRivers >= lakeFed : seaRivers >= wanted) continue;
    const at: Vec2 = [centreOf(cell % cols), centreOf(Math.floor(cell / cols))];
    if (taken.some((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) < gap)) continue;
    for (const c of cells) used[c] = 1;
    taken.push(at);
    found.push({ cells, into });
    if (lake) lakeRivers++;
    else seaRivers++;
  }

  const biggest = found.reduce((top, r) => Math.max(top, drainage.flow[r.cells[0]!]!), 1);
  const rivers: River[] = [];
  found.forEach((river, index) => {
    const mouthFlow = drainage.flow[river.cells[0]!]! / biggest;
    const width = unit * (WIDTH_MIN + (WIDTH_MAX - WIDTH_MIN) * Math.sqrt(mouthFlow));
    const into = centres([river.into], cols)[0]!;
    const line = [...centres(river.cells, cols).reverse(), into];
    const points = shapeCourse(line, course(unit, combineSeed(seed, 'river', index), onLand));
    if (!points) return;
    const entry = rivers.length;
    rivers.push({ points, width, mouth: water[river.into] === LAKE ? 'lake' : 'sea', flow: mouthFlow });

    const donors = river.cells.length;
    let lastJunction = -JUNCTION_GAP;
    let tributaries = 0;
    for (let i = 1; i < donors && tributaries < MAX_TRIBUTARIES; i++) {
      if (i - lastJunction < JUNCTION_GAP) continue;
      const at = river.cells[i]!;
      const next = river.cells[i + 1] ?? -1;
      const x = at % cols;
      const y = (at - x) / cols;
      let side = -1;
      let top = Math.max(TRIBUTARY_FLOW, TRIBUTARY_SHARE * drainage.flow[at]!);
      for (const [dx, dy] of AROUND) {
        const q = (y + dy) * cols + x + dx;
        if (x + dx < 0 || y + dy < 0 || x + dx >= cols || y + dy >= rows) continue;
        if (q === next || used[q] || water[q] !== LAND || drainage.parent[q] !== at) continue;
        if (drainage.flow[q]! >= top) {
          top = drainage.flow[q]!;
          side = q;
        }
      }
      if (side < 0) continue;
      const cells = upstream(side, drainage, coarse, used, SOURCE_FLOW);
      if (cells.length < MIN_TRIBUTARY) continue;
      const joint = nearestPoint(centres([at], cols)[0]!, rivers[entry]!.points.slice(0, -1));
      const branch = shapeCourse([...centres(cells, cols).reverse(), joint], { ...course(unit, combineSeed(seed, 'tributary', index, i), onLand), endsOnLand: true });
      if (!branch) continue;
      for (const c of cells) used[c] = 1;
      lastJunction = i;
      tributaries++;
      const share = drainage.flow[side]! / biggest;
      rivers.push({ points: branch, width: Math.min(width * TRIBUTARY_WIDTH, unit * (WIDTH_MIN * 0.6 + 5 * Math.sqrt(share))), mouth: 'river', flow: share });
    }
  });
  return rivers;
}

/** How the line of cells of a river is shaped into its course. */
function course(unit: number, seed: number, onLand: (p: Vec2) => boolean) {
  return { passes: SMOOTHING_PASSES, gap: CONTROL_GAP, wander: WANDER * unit, bend: BEND, seed, onLand };
}

/** How far every cell of the planning grid is from the nearest river, up to `reach` px. */
export function distanceToRivers(rivers: readonly River[], coarse: Coarse, reach: number): Float32Array {
  const { cols, rows } = coarse;
  const out = new Float32Array(cols * rows).fill(reach);
  const span = Math.ceil(reach / COARSE);
  for (const river of rivers) {
    for (const [px, py] of resample(river.points, COARSE)) {
      const ci = Math.floor(px / COARSE);
      const cj = Math.floor(py / COARSE);
      for (let j = Math.max(0, cj - span); j <= Math.min(rows - 1, cj + span); j++) {
        for (let i = Math.max(0, ci - span); i <= Math.min(cols - 1, ci + span); i++) {
          const d = Math.hypot(centreOf(i) - px, centreOf(j) - py);
          if (d < out[j * cols + i]!) out[j * cols + i] = d;
        }
      }
    }
  }
  return out;
}
