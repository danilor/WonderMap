import { darken, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { lerp } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import { cyc, isoBox, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { contact } from './town-market-items';

export interface Glaze {
  color: string;
  accent: string;
}

export const GLAZES: readonly Glaze[] = [
  { color: '#c9693a', accent: '#f0d9a0' },
  { color: '#e5d6b4', accent: '#3f6fa3' },
  { color: '#4f7fb0', accent: '#efe5cc' },
  { color: '#8f5a3a', accent: '#e0b03a' },
  { color: '#d9a64a', accent: '#8a3d28' },
  { color: '#5f8f5a', accent: '#efe5c4' },
  { color: '#3a3430', accent: '#d9782f' },
  { color: '#b44a3a', accent: '#2a2015' },
];

/** Radius at a fraction of the height, bottom to top (radius 1 is the widest point). */
export type Profile = readonly (readonly [number, number])[];
export type Decor = 'plain' | 'bands' | 'dots' | 'zigzag' | 'waves' | 'stripes';
export type Ware = 'jug' | 'pitcher' | 'pot' | 'amphora' | 'vase' | 'urn' | 'bowl';

interface Shape {
  /** Widest radius relative to the height. */
  r: number;
  profile: Profile;
  handles?: 'loop' | 'pair' | 'ears';
  decor: Decor;
}

const SHAPES: Record<Ware, Shape> = {
  jug: { r: 0.36, profile: [[0.55, 0], [0.92, 0.14], [1, 0.4], [0.88, 0.62], [0.48, 0.8], [0.4, 0.9], [0.56, 1]], handles: 'loop', decor: 'bands' },
  pitcher: { r: 0.4, profile: [[0.62, 0], [0.95, 0.18], [1, 0.45], [0.86, 0.75], [0.7, 0.92], [0.78, 1]], handles: 'loop', decor: 'zigzag' },
  pot: { r: 0.58, profile: [[0.66, 0], [0.98, 0.2], [1, 0.55], [0.84, 0.86], [0.88, 1]], handles: 'ears', decor: 'bands' },
  amphora: { r: 0.27, profile: [[0.2, 0], [0.55, 0.1], [1, 0.42], [0.86, 0.68], [0.4, 0.84], [0.34, 0.93], [0.5, 1]], handles: 'pair', decor: 'waves' },
  vase: { r: 0.3, profile: [[0.5, 0], [0.85, 0.2], [1, 0.5], [0.7, 0.8], [0.45, 0.9], [0.62, 1]], decor: 'dots' },
  urn: { r: 0.46, profile: [[0.6, 0], [0.9, 0.12], [1, 0.45], [0.8, 0.8], [0.56, 0.92], [0.62, 1]], handles: 'pair', decor: 'stripes' },
  bowl: { r: 1.5, profile: [[0.5, 0], [0.8, 0.4], [1, 1]], decor: 'bands' },
};

const at = (prof: Profile, i: number): readonly [number, number] => prof[i] ?? [0, 0];

export function radiusAt(prof: Profile, t: number): number {
  for (let i = 1; i < prof.length; i++) {
    const a = at(prof, i - 1);
    const b = at(prof, i);
    if (t <= b[1]) return lerp(a[0], b[0], (t - a[1]) / Math.max(1e-6, b[1] - a[1]));
  }
  return at(prof, prof.length - 1)[0];
}

interface Vessel {
  h: number;
  profile: Profile;
  color: string;
  accent: string;
  decor: Decor;
  handles?: Shape['handles'];
  inner?: string;
}

/** The outline of a surface of revolution standing on `(x, y)`: up the left side, down the right and round the foot. */
export function outline(x: number, y: number, profile: Profile, h: number): Vec2[] {
  const ts = Array.from({ length: 13 }, (_, i) => i / 12);
  const left = ts.map((t): Vec2 => [x - radiusAt(profile, t), y - t * h]);
  const right = ts.map((t): Vec2 => [x + radiusAt(profile, t), y - t * h]).reverse();
  const r0 = radiusAt(profile, 0);
  const belly = [0.25, 0.5, 0.75].map((f): Vec2 => [x + r0 * Math.cos(Math.PI * f), y + r0 * 0.42 * Math.sin(Math.PI * f)]);
  return [...left, ...right, ...belly];
}

function handles(ctx: Ctx2D, x: number, y: number, v: Vessel): void {
  const { profile: pr, h } = v;
  const rTop = radiusAt(pr, 1);
  const loop = (side: number, t0: number, t1: number, out: number) => {
    const a: Vec2 = [x + side * radiusAt(pr, t0) * 0.9, y - t0 * h];
    const b: Vec2 = [x + side * radiusAt(pr, t1) * 0.9, y - t1 * h];
    const c: Vec2 = [x + side * (Math.max(radiusAt(pr, t0), radiusAt(pr, t1)) + out), y - ((t0 + t1) / 2) * h];
    for (const [w, col] of [[2.6, INK], [1.4, v.color]] as const) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(c[0], c[1] - 1, b[0], b[1]);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };
  if (v.handles === 'loop') loop(1, 0.82, 0.36, h * 0.2);
  else if (v.handles === 'pair') for (const s of [-1, 1]) loop(s, 0.88, 0.62, h * 0.17);
  else if (v.handles === 'ears') for (const s of [-1, 1]) ellipse(ctx, x + s * (rTop + 0.4), y - h * 0.86, 1.5, 1.8, { stroke: INK, width: 1.4 });
}

function decorate(ctx: Ctx2D, x: number, y: number, v: Vessel): void {
  const pt = (t: number, a: number): Vec2 => {
    const r = radiusAt(v.profile, t) * 0.99;
    return [x + r * Math.cos(a), y - t * v.h + r * 0.42 * Math.sin(a)];
  };
  const ring = (t: number, w: number) => line(ctx, Array.from({ length: 9 }, (_, i) => pt(t, (i / 8) * Math.PI)), v.accent, w, { smooth: false });
  const wave = (n: number, base: number, amp: number, k: number) =>
    Array.from({ length: n + 1 }, (_, i) => pt(base + amp * Math.sin(i * k), (i / n) * Math.PI));
  if (v.decor === 'bands') [[0.28, 1.1], [0.35, 0.6], [0.72, 0.8]].forEach(([t, w]) => ring(t ?? 0, w ?? 1));
  else if (v.decor === 'stripes') [0.25, 0.35, 0.45, 0.55, 0.65].forEach((t) => ring(t, 0.7));
  else if (v.decor === 'dots') for (let i = 0; i < 6; i++) ellipse(ctx, ...pt(0.52, ((i + 0.5) / 6) * Math.PI), 0.8, 0.8, { fill: v.accent });
  else if (v.decor === 'zigzag') line(ctx, Array.from({ length: 13 }, (_, i) => pt(0.46 + (i % 2) * 0.12, (i / 12) * Math.PI)), v.accent, 0.9, { smooth: false });
  else if (v.decor === 'waves') {
    line(ctx, wave(24, 0.5, 0.04, 0.9), v.accent, 0.9, { smooth: true });
    ring(0.3, 0.9);
  }
}

/** A glazed vessel: a surface of revolution with painted bands, `(x, y)` is the middle of its foot. */
export function drawVessel(ctx: Ctx2D, x: number, y: number, v: Vessel): void {
  const t = shades(v.color);
  const rMax = Math.max(...v.profile.map(([r]) => r));
  contact(ctx, x, y, rMax * 1.05);
  handles(ctx, x, y, v);
  const pts = outline(x, y, v.profile, v.h);
  shape(ctx, pts, { smooth: true, fill: linearGradient(ctx, x - rMax, 0, x + rMax, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 1 });
  ctx.save();
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.clip();
  decorate(ctx, x, y, v);
  ctx.restore();
  const hl = (tt: number): Vec2 => [x - radiusAt(v.profile, tt) * 0.62, y - tt * v.h];
  line(ctx, [hl(0.3), hl(0.5), hl(0.7)], rgba('#fff4d2', 0.5), 0.9, { smooth: true });
  const rx = radiusAt(v.profile, 1);
  const ry = rx * 0.42;
  ellipse(ctx, x, y - v.h, rx, ry, { fill: t.highlight, stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - v.h + ry * 0.12, rx * 0.72, ry * 0.68, { fill: v.inner ?? darken(v.color, 0.55) });
}

/** One of the standard clay shapes, `h` high. */
export function ware(ctx: Ctx2D, kind: Ware, x: number, y: number, h: number, f: Glaze, decor?: Decor): void {
  const s = SHAPES[kind];
  drawVessel(ctx, x, y, {
    h,
    profile: s.profile.map(([r, t]): [number, number] => [r * s.r * h, t]),
    color: f.color,
    accent: f.accent,
    decor: decor ?? s.decor,
    handles: s.handles,
  });
}

export const wareSprite =
  (ctx: Ctx2D, kind: Ware, h: number, f: Glaze, decor?: Decor): Sprite =>
  (x, y) =>
    ware(ctx, kind, x, y, h, f, decor);

/** Nested bowls, `r` is the radius of one bowl. */
export function bowlStack(ctx: Ctx2D, x: number, y: number, n: number, r: number, a: Glaze, b: Glaze = a): void {
  const h = (r / 1.5) * 0.9;
  for (let i = 0; i < n; i++) ware(ctx, 'bowl', x, y - i * h * 0.55, h, i % 2 ? b : a);
}

/** A ware hanging by two ropes; `(x, y)` is where the ropes meet. */
export function hungWare(ctx: Ctx2D, kind: Ware, x: number, y: number, drop: number, h: number, f: Glaze): void {
  const s = SHAPES[kind];
  const rim = radiusAt(s.profile, 1) * s.r * h;
  for (const dx of [-rim, rim]) line(ctx, [[x, y], [x + dx, y + drop]], '#7a5a36', 0.8);
  ware(ctx, kind, x, y + drop + h, h, f);
}

/** A little wooden step that lifts a ware above the counter. */
function plinth(ctx: Ctx2D, x: number, y: number, w: number): void {
  const q = makeIso(x, y);
  isoBox(ctx, q, { u0: -w / 2, v0: -w / 2, u1: w / 2, v1: w / 2, z0: 0, z1: 2.6, color: '#b58a58', ink: 0.8 });
}

export const potteryStall: StallTrade = {
  shift: 6,
  fill(k) {
    const { ctx, variant } = k;
    const g = (i: number) => cyc(GLAZES, variant * 2 + i);
    const layout = variant % 4;
    const spr = (kind: Ware, h: number, i: number) => wareSprite(ctx, kind, h, g(i));
    const slot = (i: number) => cyc(SLOTS, i);
    const wide = (x: number, y: number, kind: Ware, h: number, i: number) => {
      plinth(ctx, x, y, 8);
      ware(ctx, kind, x, y - 2.6, h, g(i));
    };

    if (layout === 0) {
      k.top(MID, slot(0), spr('amphora', 16, 0));
      k.top(MID, slot(1), spr('jug', 11, 1));
      k.top(MID, slot(2), (x, y) => bowlStack(ctx, x, y, 4, 6.5, g(2), g(3)));
      k.top(MID, slot(3), spr('pot', 9, 4));
      k.front(-7, 29, spr('urn', 15, 5));
      k.front(-6, 7, spr('jug', 9, 6));
      k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, (x, y) => hungWare(ctx, 'pot', x, y, 4, 6, g(1)));
    } else if (layout === 1) {
      k.top(MID, slot(0), (x, y) => bowlStack(ctx, x, y, 5, 6, g(0), g(1)));
      k.top(MID, slot(1), spr('vase', 14, 2));
      k.top(MID, slot(2), (x, y) => bowlStack(ctx, x, y, 3, 7, g(3)));
      k.top(MID, slot(3), spr('pitcher', 12, 4));
      k.front(-6.5, 11, spr('pot', 8, 5));
      k.front(-7, 21, spr('pot', 10, 6));
      k.front(-6, 31, spr('pot', 7, 7));
    } else if (layout === 2) {
      [0, 1, 2, 3].forEach((i) => k.top(MID, slot(i), (x, y) => wide(x, y, cyc<Ware>(['jug', 'vase', 'pitcher', 'amphora'], i + variant), 9 + (i % 2) * 3, i)));
      k.front(-7, 31, spr('urn', 16, 2));
      k.hang(1.4, 3.5, STALL.HF - 3, (x, y) => hungWare(ctx, 'pitcher', x, y, 4, 7, g(5)));
    } else {
      [4, 11, 18, 25, 32].forEach((v, i) => k.top(MID, v, spr(cyc<Ware>(['jug', 'pot', 'vase', 'pitcher', 'pot'], i), 7 + (i % 3) * 2, i)));
      k.front(-7, 9, spr('urn', 15, 1));
      k.front(-7, 27, spr('pot', 13, 6));
    }
    k.back(STALL.B - 3, 3.5, spr('amphora', 24, 0));
    k.back(STALL.B - 3, STALL.A - 4.5, spr(layout % 2 ? 'urn' : 'amphora', layout % 2 ? 18 : 22, 3));
  },
};
