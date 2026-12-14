import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, IRON, TIMBER, beam, quadOf, quadPt, tilted } from './town-cart';
import type { Proj, V3, WheelLook } from './town-cart';
import { SACK, crate, hayMound, log, pitchfork, produce, sack } from './town-cart-load';
import type { Produce } from './town-cart-load';
import type { Bed } from './town-wagon';
import { cask } from './town-wagon-gear';
import { flatWheel, leaningWheel } from './town-wheel-pose';

/** What a wagon leaves behind when it breaks down: a splintered axle, a torn board, a lost wheel and goods on the ground. */

const dirt = (ctx: Ctx2D, c: Vec2, rx: number, ry: number, alpha = 0.3): void => softBlob(ctx, c[0] + 1, c[1] + 0.6, rx, ry, '#1d160c', alpha);

/** A lying board (or a stave) between two sprite points. */
function plank(ctx: Ctx2D, a: Vec2, b: Vec2, w: number, wood: string): void {
  const t = shades(wood);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = ((a[1] - b[1]) / len) * (w / 2);
  const ny = ((b[0] - a[0]) / len) * (w / 2);
  const poly: Vec2[] = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
  shape(ctx, poly, { fill: linearGradient(ctx, a[0] + nx, a[1] + ny, a[0] - nx, a[1] - ny, [t.light, t.base, t.shade]), stroke: INK, width: 0.9, join: 'round' });
  line(ctx, [lerp2(a, b, 0.1), lerp2(a, b, 0.9)], rgba(t.deep, 0.5), 0.5);
}

/** The pale, jagged break of a snapped timber; `dir` points away from the timber. */
function snap(ctx: Ctx2D, at: Vec2, dir: Vec2, half: number, wood: string): void {
  const len = Math.hypot(dir[0], dir[1]) || 1;
  const [ux, uy] = [dir[0] / len, dir[1] / len];
  const teeth = [0.9, 0.2, 1.5, 0.3, 1.1];
  const pts: Vec2[] = [[at[0] + uy * half, at[1] - ux * half]];
  teeth.forEach((d, i) => {
    const s = 0.8 - (i / (teeth.length - 1)) * 1.6;
    pts.push([at[0] + uy * half * s + ux * d * half, at[1] - ux * half * s + uy * d * half]);
  });
  pts.push([at[0] - uy * half, at[1] + ux * half]);
  shape(ctx, pts, { fill: mix(wood, '#f2dfb2', 0.6), stroke: INK, width: 0.8, join: 'round' });
}

/** The near end of a rear axle whose wheel has come off: an iron collar, a dent in the ground and a splintered tip. */
export function axleStub(ctx: Ctx2D, P: Proj, ground: Proj, x: number, r: number, wood: string): void {
  const a = P(x, 1, r);
  const b = P(x, -6.5, r);
  dirt(ctx, ground(x, -6.5), 6, 2.2, 0.4);
  beam(ctx, a, b, 3.6, wood);
  const c = lerp2(a, b, 0.55);
  line(ctx, [[c[0] - 0.4, c[1] - 2.1], [c[0] + 0.4, c[1] + 2.1]], IRON, 1.6);
  snap(ctx, b, [b[0] - a[0], b[1] - a[1]], 1.9, wood);
}

/** A gap where a board of the near side has been torn away; `at` and `width` are fractions of the side. */
export function torn(ctx: Ctx2D, P: Proj, bed: Bed, at: number, width: number): void {
  const q = quadOf(P, [bed.x0, bed.y0, bed.floor], [bed.x1 - bed.x0, 0, 0], [0, 0, bed.wall]);
  const edge: readonly (readonly [number, number])[] = [[0, 0.52], [0.22, 0.66], [0.4, 0.4], [0.62, 0.6], [0.8, 0.45], [1, 0.56]];
  const lower = edge.map(([s, t]): Vec2 => quadPt(q, at + width * s, t));
  const hole: Vec2[] = [...lower, quadPt(q, at + width, 1.02), quadPt(q, at, 1.02)];
  shape(ctx, hole, { fill: rgba('#1d140c', 0.92), stroke: INK, width: 0.8, join: 'round' });
  line(ctx, lower, mix(bed.wood, '#f2dfb2', 0.55), 0.9);
}

/* ------------------------------------------------------------------------------------ */
/* The wheel that came off                                                               */
/* ------------------------------------------------------------------------------------ */

export type Lost = 'flat' | 'leaning';

export function lostWheel(ctx: Ctx2D, P: Proj, pose: Lost, r: number, look: WheelLook): void {
  if (pose === 'flat') {
    const c = P(6, -16, 1.6);
    dirt(ctx, c, r * 0.95, r * 0.4, 0.3);
    flatWheel(ctx, c[0], c[1], r, look);
  } else {
    const c = P(-14, -3, r);
    dirt(ctx, P(-14, -3), r * 0.7, 2.4, 0.3);
    leaningWheel(ctx, c[0], c[1], r, look, 0.9, 0.2);
  }
}

/* ------------------------------------------------------------------------------------ */
/* Goods on the ground                                                                   */
/* ------------------------------------------------------------------------------------ */

export type Spill = 'crates' | 'sacks' | 'barrels' | 'logs' | 'produce' | 'hay';
export type Zone = 'tail' | 'front';

const ZONE: Record<Zone, readonly [number, number]> = { tail: [-11, 3], front: [18, -18] };

interface Crate {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
}

/** A crate that has come to rest on an edge or a corner. */
function fallen(ctx: Ctx2D, rand: Rng, P: Proj, c: Crate, wood: string, pitch: number, roll: number): void {
  const lift = (c.w / 2) * Math.abs(Math.sin(pitch)) + (c.d / 2) * Math.abs(Math.sin(roll));
  const at: V3 = [c.x + c.w / 2, c.y + c.d / 2, lift];
  dirt(ctx, P(at[0], at[1]), c.w * 0.75, c.d * 0.42);
  crate(ctx, tilted(P, { pitch, roll, at }), rand, { x0: c.x, x1: c.x + c.w, y0: c.y, y1: c.y + c.d, z0: lift, z1: lift + c.h }, wood);
}

function lyingSack(ctx: Ctx2D, c: Vec2, w: number, h: number, color: string, angle: number): void {
  dirt(ctx, [c[0], c[1] + w * 0.42], h * 0.5, w * 0.28);
  ctx.save();
  ctx.translate(c[0], c[1]);
  ctx.rotate(angle);
  sack(ctx, 0, h / 2, w, h, color, 0.4);
  ctx.restore();
}

function grain(ctx: Ctx2D, rand: Rng, c: Vec2, rx: number, ry: number, color: string): void {
  const t = shades(color);
  ellipse(ctx, c[0], c[1], rx, ry, { fill: linearGradient(ctx, c[0] - rx, c[1] - ry, c[0] + rx, c[1] + ry, [t.highlight, t.base, t.shade]), stroke: rgba(INK, 0.55), width: 0.6 });
  for (let i = 0; i < rx * 3; i++) {
    const a = rand.range(0, Math.PI * 2);
    const k = Math.sqrt(rand.next()) * 1.15;
    dot(ctx, c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k, 0.55, rgba(rand.chance(0.5) ? t.highlight : t.deep, 0.85));
  }
}

function puddle(ctx: Ctx2D, c: Vec2, rx: number, ry: number, color: string): void {
  ellipse(ctx, c[0], c[1], rx, ry, { fill: rgba(color, 0.6) });
  ellipse(ctx, c[0] - rx * 0.25, c[1] - ry * 0.25, rx * 0.5, ry * 0.3, { fill: rgba('#fff4d2', 0.3) });
}

/** A wicker basket on its side, its mouth to the right. */
function basket(ctx: Ctx2D, c: Vec2, r: number): void {
  const t = shades('#b58a4c');
  dirt(ctx, [c[0], c[1] + r * 0.9], r * 1.5, r * 0.45);
  shape(ctx, [[c[0] - r * 1.2, c[1] - r * 0.6], [c[0] + r * 0.5, c[1] - r], [c[0] + r * 0.5, c[1] + r], [c[0] - r * 1.2, c[1] + r * 0.6]], { fill: linearGradient(ctx, 0, c[1] - r, 0, c[1] + r, [t.light, t.base, t.shade]), stroke: INK, width: 0.9, join: 'round' });
  for (const k of [-0.8, -0.3, 0.2]) line(ctx, [[c[0] + r * k, c[1] - r * 0.85], [c[0] + r * k, c[1] + r * 0.85]], rgba(t.deep, 0.6), 0.6);
  ellipse(ctx, c[0] + r * 0.5, c[1], r * 0.34, r, { fill: '#2a1d12', stroke: INK, width: 0.9 });
}

interface Site {
  ctx: Ctx2D;
  rand: Rng;
  P: Proj;
  wood: string;
  /** Spot of the ground the goods are scattered around, in vehicle space. */
  bx: number;
  by: number;
}

const SCENES: Record<Spill, (s: Site) => void> = {
  crates({ ctx, rand, P, wood, bx, by }) {
    plank(ctx, P(bx - 9, by - 4, 0.6), P(bx - 2, by - 9, 0.6), 2.4, wood);
    plank(ctx, P(bx + 9, by + 5, 0.6), P(bx + 16, by + 1, 0.6), 2.2, wood);
    fallen(ctx, rand, P, { x: bx - 6, y: by + 1, w: 9, d: 7, h: 7.5 }, wood, -0.5, 0.2);
    fallen(ctx, rand, P, { x: bx + 5, y: by - 5, w: 8, d: 7, h: 7 }, wood, 0.3, 0.45);
  },
  sacks({ ctx, rand, P, bx, by }) {
    grain(ctx, rand, P(bx + 9, by + 1, 0.5), 6.5, 2.4, '#d8b25a');
    lyingSack(ctx, P(bx + 1, by + 2, 4.6), 10, 14, SACK.burlap, 1.2);
    lyingSack(ctx, P(bx - 7, by - 4, 4.2), 9, 13, SACK.flour, -0.35);
  },
  barrels({ ctx, P, wood, bx, by }) {
    puddle(ctx, P(bx + 10, by - 1), 8, 2.6, '#7d2f3a');
    cask(ctx, P, bx - 12, bx + 2, by + 2, 5.2, 5.2, wood);
    plank(ctx, P(bx + 3, by - 7, 0.6), P(bx + 9, by - 10, 0.6), 1.5, wood);
    plank(ctx, P(bx + 8, by + 6, 0.6), P(bx + 14, by + 4, 0.6), 1.5, wood);
  },
  logs({ ctx, P, bx, by }) {
    log(ctx, P, bx - 12, bx + 1, by + 3, 3.2, 3.2);
    log(ctx, P, bx - 9, bx + 5, by - 4, 3, 3);
    log(ctx, P, bx - 11, bx + 3, by - 0.5, 8.4, 3);
  },
  produce({ ctx, rand, P, bx, by }) {
    basket(ctx, P(bx - 7, by + 1, 5), 5);
    const kinds: Produce[] = ['pumpkin', 'cabbage', 'apple', 'turnip', 'pumpkin', 'apple', 'cabbage', 'apple'];
    kinds.forEach((kind, i) => {
      const c = P(bx - 1 + i * 2.6 + rand.range(-1, 1), by + rand.range(-7, 6), 3);
      produce(ctx, kind, c[0], c[1], rand.range(2.6, 3.6));
    });
  },
  hay({ ctx, rand, P, bx, by }) {
    const c = P(bx, by + 1);
    hayMound(ctx, rand, c[0], c[1] + 1, 24, 11);
    pitchfork(ctx, [c[0] + 3, c[1] - 5], [c[0] + 14, c[1] - 17]);
  },
};

/** Goods thrown out of the load and scattered around one of the two spots next to the wagon. */
export function spill(ctx: Ctx2D, rand: Rng, P: Proj, kind: Spill, zone: Zone, wood: string = TIMBER.oak): void {
  const [bx, by] = ZONE[zone];
  SCENES[kind]({ ctx, rand, P, wood, bx, by });
}
