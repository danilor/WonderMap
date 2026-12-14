import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, radialGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import { blob } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { convexHull } from './settle-geom';
import { INK, drawBox, quadOf, quadPt } from './town-cart';
import type { Box, Proj } from './town-cart';

/** Loads for carts, wagons, sleds and boats: sacks, barrels, crates, hay, logs, produce, furs. */

export const SACK = { burlap: '#c8a76e', flour: '#e6dcc3', grey: '#a29a88', red: '#a9654a', green: '#7f9065' } as const;

/** A tied sack of grain, flour or wool. `lean` shifts the neck sideways (-1..1). */
export function sack(ctx: Ctx2D, x: number, baseY: number, w: number, h: number, color: string, lean = 0): void {
  const t = shades(color);
  const top = baseY - h;
  const nx = x + lean * w * 0.16;
  const neck = w * 0.13;
  const body: Vec2[] = [
    [nx - neck, top + h * 0.13], [x - w * 0.36, top + h * 0.36], [x - w * 0.5, top + h * 0.68], [x - w * 0.4, baseY - 0.3], [x, baseY + 0.2],
    [x + w * 0.4, baseY - 0.3], [x + w * 0.5, top + h * 0.68], [x + w * 0.36, top + h * 0.36], [nx + neck, top + h * 0.13],
  ];
  shape(ctx, [[nx - neck * 1.5, top + h * 0.16], [nx - neck * 2.2, top - h * 0.03], [nx - neck * 0.5, top + h * 0.05], [nx + neck * 0.9, top - h * 0.07], [nx + neck * 2, top + h * 0.03], [nx + neck * 1.5, top + h * 0.16]], { fill: t.light, stroke: INK, width: 0.85, smooth: true });
  shape(ctx, body, { fill: linearGradient(ctx, x - w / 2, top, x + w / 2, baseY, [t.highlight, t.base, t.shade]), stroke: INK, width: 1, smooth: true });
  line(ctx, [[nx - neck * 1.4, top + h * 0.17], [nx + neck * 1.4, top + h * 0.17]], '#6b4a2b', 1.2);
  line(ctx, [[x - w * 0.3, top + h * 0.44], [x - w * 0.36, top + h * 0.7]], rgba(t.highlight, 0.85), 0.8);
  line(ctx, [[x + w * 0.12, top + h * 0.5], [x + w * 0.2, top + h * 0.82]], rgba(t.deep, 0.35), 0.7);
}

export interface BarrelLook {
  wood: string;
  /** What the open top shows (salt, apples, water ...); a closed lid when omitted. */
  fill?: string;
  hoop?: string;
}

/** A hooped barrel standing on its base. */
export function barrel(ctx: Ctx2D, x: number, baseY: number, w: number, h: number, look: BarrelLook): void {
  const t = shades(look.wood);
  const rx = w * 0.42;
  const ry = w * 0.19;
  const top = baseY - h;
  const bulge = w * 0.1;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - rx, top);
  ctx.quadraticCurveTo(x - rx - bulge * 2, baseY - h / 2, x - rx, baseY);
  ctx.ellipse(x, baseY, rx, ry, 0, Math.PI, 0, true);
  ctx.quadraticCurveTo(x + rx + bulge * 2, baseY - h / 2, x + rx, top);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - rx, 0, x + rx, 0, [t.highlight, t.light, t.base, t.shade, t.deep]);
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = rgba(t.deep, 0.5);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (const k of [-0.6, -0.2, 0.2, 0.6]) {
    ctx.moveTo(x + rx * k, top);
    ctx.quadraticCurveTo(x + rx * k * 1.5, baseY - h / 2, x + rx * k, baseY + ry);
  }
  ctx.stroke();
  for (const k of [0.18, 0.78]) {
    const y = baseY - h * k;
    const half = rx + bulge * 1.5 * Math.sin(Math.PI * (1 - k));
    ctx.beginPath();
    ctx.ellipse(x, y, half, ry, 0, 0, Math.PI);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = rgba(INK, 0.55);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = look.hoop ?? '#5a5551';
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - rx, top);
  ctx.quadraticCurveTo(x - rx - bulge * 2, baseY - h / 2, x - rx, baseY);
  ctx.ellipse(x, baseY, rx, ry, 0, Math.PI, 0, true);
  ctx.quadraticCurveTo(x + rx + bulge * 2, baseY - h / 2, x + rx, top);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  ellipse(ctx, x, top, rx, ry, { fill: look.fill ?? t.highlight, stroke: INK, width: 0.9 });
  if (look.fill) ellipse(ctx, x - rx * 0.1, top + ry * 0.1, rx * 0.8, ry * 0.7, { fill: rgba(mix(look.fill, '#fff', 0.35), 0.6) });
  else line(ctx, [[x - rx * 0.6, top], [x + rx * 0.6, top]], rgba(t.deep, 0.5), 0.6);
}

/** A slatted crate in vehicle space. */
export function crate(ctx: Ctx2D, P: Proj, rand: Rng, b: Box, wood: string): void {
  drawBox(ctx, P, b, { wood, rand, rows: 2, topRows: 2 });
  const q = quadOf(P, [b.x0, b.y0, b.z0], [b.x1 - b.x0, 0, 0], [0, 0, b.z1 - b.z0]);
  const brace = rgba(shades(wood).deep, 0.75);
  line(ctx, [quadPt(q, 0.07, 0.12), quadPt(q, 0.93, 0.88)], brace, 0.8);
  line(ctx, [quadPt(q, 0.07, 0.04), quadPt(q, 0.07, 0.96)], brace, 0.7);
  line(ctx, [quadPt(q, 0.93, 0.04), quadPt(q, 0.93, 0.96)], brace, 0.7);
}

/** A rounded heap of straw that overflows the bed; its lower part is meant to be hidden by the near board. */
export function hayMound(ctx: Ctx2D, rand: Rng, cx: number, baseY: number, w: number, h: number, straw = '#d9b45a'): void {
  const t = shades(straw);
  const pts = blob(rand, cx, baseY - h * 0.42, w / 2, h * 0.58, { points: 20, jitter: 0.05, lobes: 4, lobeAmp: 0.07 });
  shape(ctx, pts, { fill: radialGradient(ctx, cx, baseY - h * 0.4, 1, w * 0.62, [t.highlight, t.light, t.base, t.shade], cx - w * 0.22, baseY - h * 0.8), smooth: true });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.clip();
  const count = Math.round(w * h * 0.07);
  for (let i = 0; i < count; i++) {
    const x = cx + rand.range(-0.5, 0.5) * w;
    const y = baseY - rand.range(0.05, 0.95) * h;
    const a = rand.range(-1.25, -0.4);
    const len = rand.range(2.4, 5);
    line(ctx, [[x, y], [x + Math.cos(a) * len, y + Math.sin(a) * len]], rgba(rand.chance(0.55) ? t.deep : t.highlight, rand.range(0.3, 0.55)), 0.65);
  }
  ctx.restore();
  shape(ctx, pts, { stroke: INK, width: 1, smooth: true });
  // Loose stalks poking out of the silhouette.
  for (let i = 0; i < 9; i++) {
    const a = rand.range(Math.PI * 1.05, Math.PI * 1.95);
    const p: Vec2 = [cx + Math.cos(a) * (w / 2) * 0.98, baseY - h * 0.42 + Math.sin(a) * h * 0.58 * 0.98];
    line(ctx, [p, [p[0] + Math.cos(a) * 3.2 + rand.range(-1, 1), p[1] + Math.sin(a) * 3.2]], rgba(mix(straw, INK, 0.35), 0.9), 0.7);
  }
}

/** A log lying along x; its right end shows the rings. */
export function log(ctx: Ctx2D, P: Proj, x0: number, x1: number, y: number, z: number, r: number, bark = '#6f4c2d'): void {
  const t = shades(bark);
  const cap = (x: number, k = 1): Vec2[] => Array.from({ length: 14 }, (_, i): Vec2 => P(x, y + Math.cos((i / 14) * TAU) * r * k, z + Math.sin((i / 14) * TAU) * r * k));
  const body = convexHull([...cap(x0), ...cap(x1)]);
  const ys = body.map((p) => p[1]);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  shape(ctx, body, { fill: linearGradient(ctx, 0, top, 0, bottom, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.9 });
  for (const k of [0.3, 0.62]) {
    const a = P(x0 + 1, y, z + r * (0.9 - k * 1.5));
    const b = P(x1 - 1.5, y, z + r * (0.9 - k * 1.5));
    line(ctx, [a, b], rgba(t.deep, 0.5), 0.6);
  }
  const end = cap(x1);
  const c = P(x1, y, z);
  shape(ctx, end, { fill: radialGradient(ctx, c[0], c[1], 0.5, r * 1.2, ['#ecd0a0', '#d6b27c', '#b98d58']), stroke: INK, width: 0.8 });
  shape(ctx, cap(x1, 0.55), { stroke: rgba('#7b5632', 0.65), width: 0.5 });
  dot(ctx, c[0], c[1], Math.max(0.4, r * 0.1), rgba('#7b5632', 0.8));
}

export type Produce = 'cabbage' | 'pumpkin' | 'apple' | 'turnip' | 'onion' | 'carrot';

const PRODUCE_COLOR: Record<Produce, string> = { cabbage: '#7fa457', pumpkin: '#d98a2f', apple: '#b7432f', turnip: '#e5dbe0', onion: '#d6a257', carrot: '#e07a2a' };

/** Garden produce for baskets and carts. */
export function produce(ctx: Ctx2D, kind: Produce, x: number, y: number, r: number): void {
  const t = shades(PRODUCE_COLOR[kind]);
  if (kind === 'carrot') {
    shape(ctx, [[x - r * 0.9, y - r * 0.5], [x + r * 0.9, y - r * 0.2], [x - r * 0.3, y + r * 0.6]], { fill: linearGradient(ctx, x - r, y - r, x + r, y + r, [t.light, t.base, t.shade]), stroke: INK, width: 0.8, smooth: false });
    line(ctx, [[x - r * 0.9, y - r * 0.5], [x - r * 1.6, y - r * 1.1]], '#5f8a3d', 1.1);
    return;
  }
  const ry = kind === 'pumpkin' ? r * 0.78 : r * 0.92;
  ellipse(ctx, x, y, r, ry, { fill: radialGradient(ctx, x, y, r * 0.1, r * 1.2, [t.highlight, t.base, t.shade], x - r * 0.35, y - ry * 0.4), stroke: INK, width: 0.85 });
  if (kind === 'cabbage') {
    for (const a of [-0.9, 0.1, 1.1]) line(ctx, [[x, y + ry * 0.6], [x + Math.sin(a) * r * 0.85, y - ry * 0.55 * Math.cos(a)]], rgba(t.highlight, 0.7), 0.6, { smooth: true });
  } else if (kind === 'pumpkin') {
    for (const k of [-0.45, 0.45]) line(ctx, [[x + r * k, y - ry * 0.85], [x + r * k * 1.25, y], [x + r * k, y + ry * 0.85]], rgba(t.deep, 0.55), 0.7, { smooth: true });
    line(ctx, [[x, y - ry], [x + r * 0.15, y - ry - r * 0.4]], '#4f6b2b', 1.2);
  } else if (kind === 'apple') {
    dot(ctx, x - r * 0.35, y - ry * 0.4, r * 0.22, rgba('#fff', 0.55));
    line(ctx, [[x, y - ry * 0.8], [x + r * 0.2, y - ry - r * 0.35]], '#4f3a22', 0.8);
  } else if (kind === 'turnip') {
    ellipse(ctx, x, y - ry * 0.45, r * 0.95, ry * 0.5, { fill: rgba('#8e4f82', 0.5) });
    line(ctx, [[x, y - ry], [x - r * 0.3, y - ry - r * 0.7]], '#5f8a3d', 1);
    line(ctx, [[x, y - ry], [x + r * 0.35, y - ry - r * 0.6]], '#5f8a3d', 1);
  } else {
    line(ctx, [[x, y - ry], [x + r * 0.12, y - ry - r * 0.5]], '#8a6a3a', 0.9);
  }
}

export const FUR = { brown: '#7a5434', white: '#e7e1d4', grey: '#8b8780', black: '#3f3a38', tan: '#b58b5a' } as const;

/** A fluffy pelt. */
export function fur(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, color: string): void {
  const t = shades(color);
  const pts = blob(rand, cx, cy, rx, ry, { points: 22, jitter: 0.1, lobes: 9, lobeAmp: 0.07 });
  shape(ctx, pts, { fill: radialGradient(ctx, cx, cy, 1, rx * 1.1, [t.highlight, t.base, t.shade], cx - rx * 0.3, cy - ry * 0.4), stroke: INK, width: 0.95, smooth: true });
  for (let i = 0; i < Math.round(rx * 1.4); i++) {
    const x = cx + rand.range(-0.8, 0.8) * rx;
    const y = cy + rand.range(-0.7, 0.7) * ry;
    line(ctx, [[x, y], [x + 1.6, y + 2.2]], rgba(rand.chance(0.5) ? t.deep : t.highlight, 0.5), 0.6);
  }
}

/** A pitchfork stuck into a load: `head` is where the tines vanish, the handle runs to `end`. */
export function pitchfork(ctx: Ctx2D, head: Vec2, end: Vec2): void {
  const dx = end[0] - head[0];
  const dy = end[1] - head[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const wood = '#a87b4a';
  line(ctx, [head, end], INK, 2.1);
  line(ctx, [head, end], wood, 1.1);
  line(ctx, [[head[0] - 0.3, head[1] - 0.3], [end[0] - 0.3, end[1] - 0.3]], rgba('#f3d9a4', 0.7), 0.4);
  const bar: Vec2[] = [[head[0] + uy * 3, head[1] - ux * 3], [head[0] - uy * 3, head[1] + ux * 3]];
  line(ctx, bar, INK, 1.9);
  line(ctx, bar, '#6d6a66', 1);
  for (const k of [-1, 0, 1]) {
    const base: Vec2 = [head[0] - uy * k * 2.6, head[1] + ux * k * 2.6];
    line(ctx, [base, [base[0] - ux * 5, base[1] - uy * 5]], '#6d6a66', 0.9);
  }
}
