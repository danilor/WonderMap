import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, WOOD, masonry } from './settle-geom';
import type { Iso } from './settle-geom';
import { bucket, hayHeap, isoBlock } from './town-farm-props';
import { fitted, post } from './town-farm-shell';

/** A watering place: a trough of wood or stone with a hand pump, a hitching post, a bucket or a heap of feed. */
export interface TroughSpec {
  a: number;
  b: number;
  h: number;
  /** Height of the legs under a raised trough. */
  legs: number;
  kind: 'planks' | 'stone';
  color: string;
  fill: 'water' | 'hay' | 'both';
  /** Colour of the cast-iron pump behind the trough, if any. */
  pump: string | null;
  post: boolean;
  bucket: boolean;
}

const SHADOW = '#1d160c';
const PUMP_H = 13;
const REACH = 7;

function planks(ctx: Ctx2D, iso: Iso, s: TroughSpec): void {
  const { a, b, h, legs } = s;
  const t = shades(s.color);
  for (const f of [1 / 3, 2 / 3]) {
    line(ctx, [iso(0, 0, legs + h * f), iso(a, 0, legs + h * f)], rgba(t.deep, 0.65), 0.5);
    line(ctx, [iso(0, 0, legs + h * f), iso(0, b, legs + h * f)], rgba(t.deep, 0.55), 0.5);
  }
  for (const u of [2.2, a - 3.8]) shape(ctx, [iso(u, 0, legs), iso(u + 1.6, 0, legs), iso(u + 1.6, 0, legs + h), iso(u, 0, legs + h)], { fill: '#3b3029' });
  shape(ctx, [iso(0, 2.4, legs), iso(0, 4, legs), iso(0, 4, legs + h), iso(0, 2.4, legs + h)], { fill: '#4b4034' });
}

function stoneJoints(ctx: Ctx2D, iso: Iso, s: TroughSpec, deep: string, rand: Rng): void {
  const [x, y] = iso(0, 0, s.legs);
  ctx.save();
  ctx.transform(K, -0.5, 0, -1, x, y);
  ctx.beginPath();
  ctx.rect(0, 0, s.a, s.h);
  ctx.clip();
  masonry(ctx, s.a, s.h, deep, rand, { row: 3.2, block: 5.4, alpha: 0.45 });
  ctx.restore();
  ctx.save();
  ctx.transform(K, 0.5, 0, -1, x - s.b * K, y - s.b / 2);
  ctx.beginPath();
  ctx.rect(0, 0, s.b, s.h);
  ctx.clip();
  masonry(ctx, s.b, s.h, deep, rand, { row: 3.2, block: 4.4, alpha: 0.45 });
  ctx.restore();
}

/** The open top of a trough: dark inside, with water, feed or both. */
function opening(ctx: Ctx2D, iso: Iso, s: TroughSpec, rand: Rng): void {
  const { a, b } = s;
  const zt = s.legs + s.h;
  const m = 1.4;
  const rim = [iso(m, m, zt), iso(a - m, m, zt), iso(a - m, b - m, zt), iso(m, b - m, zt)];
  shape(ctx, rim, { fill: shades(s.color).deep, stroke: INK, width: 0.8 });
  ctx.save();
  ctx.beginPath();
  rim.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  const wet = (u0: number, u1: number): void => {
    const pts = [iso(u0, 0, zt - 1.8), iso(u1, 0, zt - 1.8), iso(u1, b, zt - 1.8), iso(u0, b, zt - 1.8)];
    shape(ctx, pts, { fill: linearGradient(ctx, pts[3]![0], 0, pts[1]![0], 0, ['#4d7d95', '#8fc0d2']) });
    const mid = iso((u0 + u1) / 2, b / 2, zt - 1.8);
    ellipse(ctx, mid[0] - 1, mid[1], 3.4, 1, { stroke: rgba('#e8f6fb', 0.75), width: 0.5 });
    line(ctx, [[mid[0] + 2, mid[1] - 2], [mid[0] + 5, mid[1] - 3.4]], rgba('#e8f6fb', 0.6), 0.5);
  };
  if (s.fill === 'water') wet(0, a);
  else if (s.fill === 'hay') {
    for (const f of [0.2, 0.5, 0.8]) {
      const [hx, hy] = iso(a * f, b / 2, zt - 0.6);
      hayHeap(ctx, hx, hy, 4.6, rand);
    }
  } else {
    wet(0, a / 2 - 1);
    shape(ctx, [iso(a / 2 - 1, 0, zt - 0.4), iso(a / 2, 0, zt - 0.4), iso(a / 2, b, zt - 0.4), iso(a / 2 - 1, b, zt - 0.4)], { fill: shades(s.color).base, stroke: INK, width: 0.6 });
    for (const [f, g] of [[0.68, 0.3], [0.84, 0.62], [0.74, 0.7]] as const) {
      const [gx, gy] = iso(a * f, b * g, zt - 1.4);
      ellipse(ctx, gx, gy, 3.4, 1.5, { fill: '#d9b24a', stroke: rgba(INK, 0.6), width: 0.4 });
      ellipse(ctx, gx - 0.6, gy - 0.5, 1.6, 0.6, { fill: '#f1d77d' });
    }
  }
  ctx.restore();
}

/** A cast-iron hand pump behind the trough, its spout reaching over the water. Returns the spout tip. */
function pump(ctx: Ctx2D, iso: Iso, u: number, v: number, color: string): Vec2 {
  const t = shades(color);
  const [x, y] = iso(u, v);
  softBlob(ctx, x + 2, y + 0.4, 5, 1.6, SHADOW, 0.3);
  shape(ctx, [[x - 3.6, y], [x - 2.6, y - 3.4], [x + 2.6, y - 3.4], [x + 3.6, y]], { fill: t.shade, stroke: INK, width: 0.8 });
  shape(ctx, [[x - 1.7, y - 3], [x - 1.7, y - PUMP_H], [x + 1.7, y - PUMP_H], [x + 1.7, y - 3]], { fill: linearGradient(ctx, x - 1.7, 0, x + 1.7, 0, [t.light, t.base, t.deep]), stroke: INK, width: 0.8 });
  const tip = iso(u, v - REACH, PUMP_H - 3);
  line(ctx, [[x, y - PUMP_H + 1.4], tip], INK, 2.4);
  line(ctx, [[x, y - PUMP_H + 1.4], tip], t.base, 1.2);
  const grip: Vec2 = [x - 7.4, y - PUMP_H - 3];
  line(ctx, [[x, y - PUMP_H], grip], INK, 2.1);
  line(ctx, [[x, y - PUMP_H], grip], t.light, 0.9);
  dot(ctx, grip[0], grip[1], 1.5, INK);
  dot(ctx, grip[0], grip[1], 1, t.highlight);
  ellipse(ctx, x, y - PUMP_H, 2.7, 1.9, { fill: t.light, stroke: INK, width: 0.8 });
  return tip;
}

function hitchingPost(ctx: Ctx2D, x: number, y: number): void {
  post(ctx, x, y, 15, 3.2, WOOD.base);
  line(ctx, [[x - 1.6, y - 12], [x + 1.6, y - 12]], INK, 2.4);
  ellipse(ctx, x + 0.2, y - 9.8, 1.8, 2.2, { stroke: '#7d848a', width: 1.1 });
}

function extent(s: TroughSpec): [number, number, number][] {
  const { a, b } = s;
  const top = s.legs + s.h + 2;
  const pts: [number, number, number][] = [[-3, -4, 0], [a + 7, -4, 0], [a + 7, b + 3, 0], [a, b, top], [0, b, top]];
  if (s.pump) pts.push([a * 0.74, b + 2.5, PUMP_H + 3], [a * 0.74, b + 2.5, 0]);
  if (s.post) pts.push([a + 4, -1, 16]);
  return pts;
}

export function drawTrough(ctx: Ctx2D, w: number, h: number, rand: Rng, s: TroughSpec): void {
  const { a, b } = s;
  const iso = fitted(w, h, extent(s), { dy: 1 });
  const t = shades(s.color);
  const [sx, sy] = iso(a * 0.5, b * 0.5);
  softBlob(ctx, sx + 4, sy + 1, a * 0.62, b * 0.62, SHADOW, 0.3);
  softBlob(ctx, sx - 4, sy + 3, a * 0.5, b * 0.34, '#5d7d8c', 0.3);
  const spout = s.pump ? pump(ctx, iso, a * 0.74, b + 2.5, s.pump) : null;
  if (s.legs) {
    for (const [lu, lv] of [[a - 2, b - 1.5], [1.5, b - 1.5], [a - 2, 1.5], [1.5, 1.5]] as const) {
      const [lx, ly] = iso(lu, lv);
      post(ctx, lx, ly, s.legs + 1, 2.2, WOOD.base);
    }
  }
  const [bx, by] = iso(0, 0, s.legs);
  isoBlock(ctx, bx, by, a, b, s.h, s.color, { top: t.light });
  if (s.kind === 'stone') stoneJoints(ctx, iso, s, t.deep, rand);
  else planks(ctx, iso, s);
  opening(ctx, iso, s, rand);
  if (spout) {
    const [, wy] = iso(a * 0.74, b + 2.5 - REACH, s.legs + s.h - 1.8);
    line(ctx, [[spout[0], spout[1] + 1], [spout[0] - 0.2, wy]], rgba('#bfe0ee', 0.95), 1);
    ellipse(ctx, spout[0] - 0.2, wy, 2.4, 0.8, { stroke: rgba('#eaf7fb', 0.85), width: 0.5 });
  }
  if (s.post) {
    const [px, py] = iso(a + 4, -1);
    hitchingPost(ctx, px, py);
  }
  if (s.bucket) {
    const [kx, ky] = iso(a + 3, 3);
    bucket(ctx, kx, ky, 5.8);
  }
  ctx.lineCap = 'round';
  for (const [u, v, n] of [[-3, b + 1, 0], [a * 0.5, -5, 1], [a + 6, b * 0.9, 0]] as const) {
    const [tx, ty] = iso(u, v);
    line(ctx, [[tx, ty], [tx - 0.8, ty - 3.2]], n ? '#5d7d3a' : '#6f8f45', 0.8);
    line(ctx, [[tx + 1, ty], [tx + 1.6, ty - 2.6]], '#6f8f45', 0.8);
  }
}
