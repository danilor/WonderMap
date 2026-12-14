import { lighten, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shape, softBlob } from '../kit/draw';
import { TAU, bounds, pointInPoly } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';

/** The warm golds shared by everything in a hoard. */
export const GOLD = { glint: '#fff6c4', light: '#f7d56a', base: '#e0b43c', shade: '#b9852a', deep: '#7a5218' } as const;

export type Heirloom = 'crown' | 'chalice' | 'gems';

export interface HoardOptions {
  /** Middle of the foot of the heap. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Treasures lying on top of the coins. */
  heirlooms?: readonly Heirloom[];
  /** Loose coins strewn around the foot. */
  spill?: number;
}

const HEAP_STEPS = 18;
const FRONT_LIP = 0.16;
/** One coin for every this many square pixels of heap. */
const COIN_AREA = 38;
const COIN_RADIUS: readonly [number, number] = [1.7, 2.5];
const UPRIGHT_SHARE = 0.22;
const COIN_FLAT = 0.62;
const GEM_COLORS = ['#d63a4c', '#3f8fd8', '#46b96d'] as const;
const GLOW_COLOR = '#ffd45a';
const SHADOW_COLOR = '#1d160c';

/** Outline of the heap: a lumpy dome with a rounded front lip. */
function heapOutline(rand: Rng, o: HoardOptions): Vec2[] {
  const phase = rand.range(0, TAU);
  const pts: Vec2[] = [];
  for (let i = 0; i <= HEAP_STEPS; i++) {
    const t = i / HEAP_STEPS;
    const lump = 1 + 0.07 * Math.sin(t * 11 + phase) + 0.04 * Math.sin(t * 23 + phase * 1.7);
    pts.push([o.x + (t - 0.5) * o.w, o.y - o.h * Math.pow(Math.sin(Math.PI * t), 0.75) * lump]);
  }
  for (let i = HEAP_STEPS - 1; i > 0; i--) {
    const t = i / HEAP_STEPS;
    pts.push([o.x + (t - 0.5) * o.w, o.y + o.h * FRONT_LIP * Math.sin(Math.PI * t)]);
  }
  return pts;
}

/** One coin, mostly lying flat and sometimes standing on its edge. */
function coin(ctx: Ctx2D, rand: Rng, x: number, y: number, r: number): void {
  const upright = rand.chance(UPRIGHT_SHARE);
  const rx = upright ? r * 0.5 : r;
  const ry = upright ? r : r * COIN_FLAT;
  const rotation = rand.range(-0.6, 0.6);
  ellipse(ctx, x, y, rx, ry, { fill: rand.chance(0.4) ? GOLD.light : GOLD.base, stroke: INK, width: 0.7, rotation });
  ellipse(ctx, x + 0.2, y + 0.1, rx * 0.58, ry * 0.58, { stroke: rgba(GOLD.deep, 0.6), width: 0.45, rotation });
  dot(ctx, x - rx * 0.4, y - ry * 0.4, Math.max(0.5, r * 0.2), GOLD.glint);
}

/** A cut stone with a pale crown facet. */
function gem(ctx: Ctx2D, x: number, y: number, s: number, color: string): void {
  const pts: Vec2[] = [[x - s, y - s * 0.3], [x - s * 0.55, y - s], [x + s * 0.55, y - s], [x + s, y - s * 0.3], [x, y + s]];
  shape(ctx, pts, { fill: INK, stroke: INK, width: 1.5 });
  shape(ctx, pts, { fill: color });
  shape(ctx, [pts[0]!, pts[1]!, pts[2]!, pts[3]!], { fill: lighten(color, 0.4) });
  line(ctx, [[x - s * 0.15, y - s * 0.3], [x, y + s * 0.8]], rgba(INK, 0.45), 0.5);
}

/** A four-pointed glint. */
export function sparkle(ctx: Ctx2D, x: number, y: number, s: number): void {
  softBlob(ctx, x, y, s * 1.7, s * 1.7, GLOW_COLOR, 0.45);
  const waist = s * 0.2;
  const star: Vec2[] = [[x, y - s], [x + waist, y - waist], [x + s, y], [x + waist, y + waist], [x, y + s], [x - waist, y + waist], [x - s, y], [x - waist, y - waist]];
  shape(ctx, star, { fill: '#fffbe6' });
}

function crown(ctx: Ctx2D, x: number, y: number, s: number): void {
  const w = s * 0.5;
  const rim = y + s * 0.18;
  const pts: Vec2[] = [[x - w, rim], [x - w, y - s * 0.62], [x - w * 0.5, y - s * 0.28], [x, y - s * 0.78], [x + w * 0.5, y - s * 0.28], [x + w, y - s * 0.62], [x + w, rim]];
  const band: Vec2[] = [...pts, [x + w * 0.5, rim + s * 0.16], [x - w * 0.5, rim + s * 0.16]];
  shape(ctx, band, { fill: INK, stroke: INK, width: 1.6 });
  shape(ctx, band, { fill: linearGradient(ctx, x - w, y - s, x + w, rim, [GOLD.glint, GOLD.base, GOLD.shade]) });
  line(ctx, [[x - w, rim], [x + w, rim]], rgba(GOLD.deep, 0.7), 0.6);
  for (const [gx, gy, c] of [[x - w, y - s * 0.62, GEM_COLORS[0]], [x, y - s * 0.78, GEM_COLORS[1]], [x + w, y - s * 0.62, GEM_COLORS[2]]] as const) dot(ctx, gx, gy, s * 0.1, c);
}

function chalice(ctx: Ctx2D, x: number, y: number, s: number): void {
  const cup: Vec2[] = [[-1.5, -3.6], [1.5, -3.6], [1.1, -1.3], [0.35, -0.7], [0.35, 0.8], [1.5, 1.5], [-1.5, 1.5], [-0.35, 0.8], [-0.35, -0.7], [-1.1, -1.3]].map(([px, py]): Vec2 => [x + px! * s, y + py! * s]);
  shape(ctx, cup, { fill: INK, stroke: INK, width: 1.6 });
  shape(ctx, cup, { fill: linearGradient(ctx, x - 1.5 * s, y, x + 1.5 * s, y, [GOLD.glint, GOLD.base, GOLD.shade]) });
  ellipse(ctx, x, y - 3.6 * s, 1.5 * s, 0.5 * s, { fill: GOLD.deep, stroke: INK, width: 0.7 });
  dot(ctx, x, y - 2.2 * s, s * 0.32, GEM_COLORS[0]);
}

/** A sack-free heap of coins with a few treasures on top and a glow of warm light around it. */
export function drawHoard(ctx: Ctx2D, rand: Rng, o: HoardOptions): void {
  const outline = heapOutline(rand, o);
  softBlob(ctx, o.x + o.w * 0.08, o.y + o.h * 0.12, o.w * 0.64, o.h * 0.32, SHADOW_COLOR, 0.4);
  softBlob(ctx, o.x, o.y - o.h * 0.45, o.w * 0.8, o.h * 0.95, GLOW_COLOR, 0.22);

  for (let i = 0; i < (o.spill ?? 0); i++) {
    const side = rand.sign();
    coin(ctx, rand, o.x + side * o.w * rand.range(0.4, 0.62), o.y + o.h * rand.range(0.08, 0.38), rand.range(1.4, 1.9));
  }

  shape(ctx, outline, { fill: INK, stroke: INK, width: 2.4, smooth: true });
  shape(ctx, outline, { fill: linearGradient(ctx, o.x - o.w / 2, o.y - o.h, o.x + o.w / 2, o.y + o.h * 0.2, [[0, GOLD.glint], [0.28, GOLD.light], [0.62, GOLD.base], [1, GOLD.shade]]), smooth: true });
  clipped(ctx, outline, () => {
    softBlob(ctx, o.x + o.w * 0.3, o.y - o.h * 0.15, o.w * 0.34, o.h * 0.7, GOLD.deep, 0.34);
    softBlob(ctx, o.x - o.w * 0.2, o.y - o.h * 0.7, o.w * 0.28, o.h * 0.4, GOLD.glint, 0.5);
  }, true);

  const box = bounds(outline);
  const count = Math.round((o.w * o.h) / COIN_AREA);
  const spots: Vec2[] = [];
  const reach = COIN_RADIUS[1];
  for (let guard = 0; spots.length < count && guard < count * 14; guard++) {
    const x = rand.range(box.minX, box.maxX);
    const y = rand.range(box.minY, box.maxY);
    if (pointInPoly(x - reach, y, outline) && pointInPoly(x + reach, y, outline) && pointInPoly(x, y - reach, outline) && pointInPoly(x, y + reach, outline)) spots.push([x, y]);
  }
  spots.sort((a, b) => a[1] - b[1]);
  for (const p of spots) coin(ctx, rand, p[0], p[1], rand.range(COIN_RADIUS[0], COIN_RADIUS[1]));

  const top = (u: number): Vec2 => [o.x + o.w * u, o.y - o.h * 0.78 * Math.pow(Math.sin(Math.PI * (u + 0.5)), 0.75)];
  for (const item of o.heirlooms ?? []) {
    if (item === 'crown') {
      const [cx, cy] = top(-0.08);
      crown(ctx, cx, cy + 1, 9);
    } else if (item === 'chalice') {
      const [cx, cy] = top(0.2);
      chalice(ctx, cx, cy + 1.5, 1.7);
    } else {
      for (const [u, k] of [[-0.28, 0], [0.04, 1], [0.3, 2]] as const) {
        const [gx, gy] = top(u);
        gem(ctx, gx, gy + o.h * 0.22, 2.6, GEM_COLORS[k]);
      }
    }
  }
  for (const [u, v, s] of [[-0.22, 0.86, 2.6], [0.16, 0.62, 2], [0.34, 0.9, 1.6]] as const) sparkle(ctx, o.x + o.w * u, o.y - o.h * v, s);
}
