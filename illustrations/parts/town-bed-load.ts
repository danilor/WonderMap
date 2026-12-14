import { mix, rgba } from '../kit/colors';
import { line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { convexHull } from './settle-geom';
import { INK, TIMBER, drawBox } from './town-cart';
import type { Proj } from './town-cart';
import { SACK, barrel, crate, hayMound, log, produce, sack } from './town-cart-load';
import type { Produce } from './town-cart-load';
import type { Bed } from './town-wagon';

/** What a cart or wagon carries: placed on the bed in vehicle space, drawn between the back and the front boards. */

export type LoadKind = 'sacks' | 'barrels' | 'logs' | 'firewood' | 'crates' | 'hay' | 'veg' | 'planks' | 'tarp' | 'empty';

interface Spot {
  fx: number;
  fy: number;
  z?: number;
}

/** Visits spots back to front (far first, then left to right) with their sprite position. */
function place(P: Proj, b: Bed, spots: readonly Spot[], draw: (p: Vec2, i: number) => void): void {
  [...spots]
    .sort((a, c) => c.fy - a.fy || a.fx - c.fx)
    .forEach((s, i) => draw(P(b.x0 + s.fx * (b.x1 - b.x0), b.y0 + s.fy * (b.y1 - b.y0), b.floor + (s.z ?? 0)), i));
}

const GRID_3x2: readonly Spot[] = [
  { fx: 0.18, fy: 0.74 }, { fx: 0.5, fy: 0.74 }, { fx: 0.82, fy: 0.74 }, { fx: 0.18, fy: 0.3 }, { fx: 0.5, fy: 0.3 }, { fx: 0.82, fy: 0.3 },
];

function sacks(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed): void {
  const tones = [SACK.burlap, SACK.flour, SACK.burlap, SACK.grey, SACK.burlap, SACK.flour, SACK.red, SACK.burlap];
  const spots: Spot[] = [...GRID_3x2, { fx: 0.33, fy: 0.52, z: 9 }, { fx: 0.68, fy: 0.5, z: 9 }];
  place(P, b, spots, (p, i) => sack(ctx, p[0] + rand.range(-0.8, 0.8), p[1] + 1.2, 10.4, 12.6, tones[i % tones.length]!, rand.range(-0.6, 0.6)));
}

function barrels(ctx: Ctx2D, P: Proj, b: Bed, wood: string): void {
  const spots: Spot[] = [...GRID_3x2.slice(0, 5), { fx: 0.5, fy: 0.52, z: 11 }];
  place(P, b, spots, (p, i) => barrel(ctx, p[0], p[1] + 1.5, 10.6, 12.6, { wood: i % 3 === 1 ? mix(wood, '#e2c58d', 0.2) : wood, fill: i === 5 ? '#b7432f' : undefined }));
}

function logs(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed, length: number): void {
  const w = b.y1 - b.y0;
  const layers: readonly (readonly [number, number[]])[] = [[2.5, [0.18, 0.5, 0.82]], [6.4, [0.34, 0.66]], [10.2, [0.5]]];
  const barks = ['#6f4c2d', '#7b5a38', '#5f4026', '#80613c'];
  for (const [z, ys] of layers) {
    for (const f of [...ys].sort((a, c) => c - a)) {
      const x0 = b.x0 + 2 + rand.range(0, 1.5);
      log(ctx, P, x0, Math.min(b.x1 - 1.5, x0 + length) + rand.range(0, 1.6), b.y0 + f * w, b.floor + z, 2.6, rand.pick(barks));
    }
  }
}

function crates(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed, wood: string): void {
  const len = b.x1 - b.x0;
  const boxes: readonly (readonly [number, number, number, number, number])[] = [
    [0.08, 0.34, 0.1, 0.5, 0], [0.38, 0.64, 0.12, 0.48, 0], [0.34, 0.62, 0.5, 0.88, 0], [0.04, 0.3, 0.52, 0.9, 0], [0.12, 0.4, 0.24, 0.72, 8.6],
  ];
  [...boxes]
    .sort((a, c) => c[3] - a[3] || a[0] - c[0])
    .forEach(([f0, f1, g0, g1, z]) => {
      const tone = mix(wood, '#e2c58d', rand.range(0, 0.25));
      crate(ctx, P, rand, { x0: b.x0 + f0 * len, x1: b.x0 + f1 * len, y0: b.y0 + g0 * (b.y1 - b.y0), y1: b.y0 + g1 * (b.y1 - b.y0), z0: b.floor + z, z1: b.floor + z + 8.6 }, tone);
    });
}

const VEG_KINDS: readonly Produce[] = ['cabbage', 'pumpkin', 'cabbage', 'turnip', 'cabbage', 'pumpkin', 'apple'];

function veg(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed): void {
  const spots: Spot[] = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 6 - layer * 2;
    for (let k = 0; k < count; k++) {
      spots.push({ fx: 0.1 + ((k + 0.5) / count) * 0.8 + rand.range(-0.02, 0.02), fy: 0.3 + (k % 2) * 0.4 + layer * 0.06, z: layer * 4.4 + 2 });
    }
  }
  place(P, b, spots, (p, i) => produce(ctx, VEG_KINDS[(i * 3) % VEG_KINDS.length]!, p[0], p[1], 3.5));
}

function planks(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed, wood: string): void {
  const rows: readonly (readonly [number, number])[] = [[0, 3.2], [3.2, 6.4], [6.4, 9.2]];
  rows.forEach(([z0, z1], i) => {
    const lean = i * 1.4;
    drawBox(ctx, P, { x0: b.x0 + 2 + lean, x1: b.x1 + 9 - lean * 2, y0: b.y0 + 3, y1: b.y1 - 3, z0: b.floor + z0, z1: b.floor + z1 }, { wood: mix(wood, '#e8d3a0', rand.range(0, 0.3)), rand, rows: 1, topRows: 4 });
  });
  const a = P(b.x0 + (b.x1 - b.x0) * 0.45, b.y0 + 2, b.floor + 9.2);
  const c = P(b.x0 + (b.x1 - b.x0) * 0.45, b.y1 - 2, b.floor + 9.2);
  line(ctx, [a, c], INK, 1.6);
  line(ctx, [a, c], '#c7b27c', 0.8);
}

/** A canvas sheet roped over a lumpy load. */
function tarp(ctx: Ctx2D, P: Proj, b: Bed, canvas: string): void {
  const t = shades(canvas);
  const zt = b.floor + b.wall - 1;
  const len = b.x1 - b.x0;
  const mid = (b.y0 + b.y1) / 2;
  const hull = convexHull([
    P(b.x0 + 1, b.y0 + 1.2, zt), P(b.x1 - 1, b.y0 + 1.2, zt), P(b.x1 - 1, b.y1 - 1.2, zt), P(b.x0 + 1, b.y1 - 1.2, zt),
    P(b.x0 + len * 0.22, mid, zt + 8), P(b.x0 + len * 0.55, mid, zt + 11), P(b.x0 + len * 0.85, mid, zt + 7),
  ]);
  const ys = hull.map((p) => p[1]);
  shape(ctx, hull, { fill: linearGradient(ctx, 0, Math.min(...ys), 0, Math.max(...ys), [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 1, smooth: true });
  for (const f of [0.2, 0.5, 0.8]) {
    const start = P(b.x0 + len * f, b.y0 + 1.2, zt);
    const top = P(b.x0 + len * f, mid, zt + (f === 0.5 ? 11 : 8));
    const end = P(b.x0 + len * f, b.y1 - 1.2, zt);
    line(ctx, [start, top, end], rgba(INK, 0.75), 1.5, { smooth: true });
    line(ctx, [start, top, end], '#cdb98a', 0.75, { smooth: true });
  }
  for (const f of [0.34, 0.68]) {
    const p = P(b.x0 + len * f, mid - 2, zt + 8);
    line(ctx, [[p[0] - 3, p[1] + 1.6], [p[0] + 1, p[1] - 0.6], [p[0] + 4, p[1] + 2]], rgba(t.deep, 0.5), 0.7, { smooth: true });
  }
}

/** Heap of loose straw bulging over the sides; `tall` is its height above the sideboards. */
export function hayLoad(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed, tall: number, straw = '#d9b45a'): void {
  const left = P(b.x0, b.y0, 0)[0];
  const right = P(b.x1, b.y1, 0)[0];
  const base = P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.floor + b.wall * 0.5);
  hayMound(ctx, rand, (left + right) / 2, base[1] + 2, right - left + 4, tall + b.wall * 0.55, straw);
}

/** Fills the bed with a load. `wood` tints barrels, crates and planks; `canvas` is the tarp colour. */
export function fillBed(ctx: Ctx2D, rand: Rng, P: Proj, b: Bed, kind: LoadKind, wood: string = TIMBER.oak, canvas = '#c9b58a'): void {
  switch (kind) {
    case 'sacks':
      return sacks(ctx, rand, P, b);
    case 'barrels':
      return barrels(ctx, P, b, wood);
    case 'logs':
      return logs(ctx, rand, P, b, b.x1 - b.x0);
    case 'firewood':
      return logs(ctx, rand, P, b, 8);
    case 'crates':
      return crates(ctx, rand, P, b, wood);
    case 'hay':
      return hayLoad(ctx, rand, P, b, 15);
    case 'veg':
      return veg(ctx, rand, P, b);
    case 'planks':
      return planks(ctx, rand, P, b, wood);
    case 'tarp':
      return tarp(ctx, P, b, canvas);
    case 'empty':
      return;
  }
}
