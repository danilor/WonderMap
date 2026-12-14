import { darken, lighten, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { convexHull, INK, makeIso } from './settle-geom';
import type { Iso } from './settle-geom';
import { cyc, isoBox, MID, SLOTS, STALL } from './town-market';
import type { StallTrade } from './town-market';
import { ball, basketOf, boxShadow, contact } from './town-market-items';
import type { Item } from './town-market-items';

const TAU = Math.PI * 2;

export interface Fabric {
  color: string;
  accent: string;
}

export const FABRICS: readonly Fabric[] = [
  { color: '#c0453a', accent: '#f0d9a0' },
  { color: '#3f6fa3', accent: '#efe5cc' },
  { color: '#5a9a52', accent: '#f1e3b0' },
  { color: '#e0b03a', accent: '#a8432f' },
  { color: '#7a4a86', accent: '#e8d6a8' },
  { color: '#2f8a86', accent: '#efe5cc' },
  { color: '#d9782f', accent: '#f1e3bf' },
  { color: '#e9e1c9', accent: '#b8443a' },
];

/** A bolt of cloth lying along `u` (across the counter), its rolled end facing the viewer. */
export function boltLying(ctx: Ctx2D, p: Iso, u: number, v: number, z: number, r: number, len: number, f: Fabric, striped: boolean): void {
  const ring = (uu: number, k = 1): Vec2[] =>
    Array.from({ length: 20 }, (_, i): Vec2 => p(uu, v + Math.cos((i / 20) * TAU) * r * k, z + Math.sin((i / 20) * TAU) * r * k));
  const t = shades(f.color);
  const top = p(u, v, z + r);
  const bottom = p(u, v, z - r);
  shape(ctx, convexHull([...ring(u), ...ring(u + len)]), {
    fill: linearGradient(ctx, top[0], top[1], bottom[0], bottom[1], [t.highlight, t.light, t.base, t.shade]),
    stroke: INK,
    width: 0.8,
  });
  if (striped) {
    for (const deg of [85, 125, 165, 205]) {
      const a = (deg / 180) * Math.PI;
      const cy = v + Math.cos(a) * r * 0.92;
      const cz = z + Math.sin(a) * r * 0.92;
      line(ctx, [p(u + 0.6, cy, cz), p(u + len - 0.3, cy, cz)], rgba(f.accent, 0.9), Math.max(0.5, r * 0.2));
    }
  }
  shape(ctx, ring(u), { fill: lighten(f.color, 0.28), stroke: INK, width: 0.8 });
  shape(ctx, ring(u, 0.62), { stroke: rgba(darken(f.color, 0.3), 0.8), width: 0.5 });
  shape(ctx, ring(u, 0.3), { stroke: rgba(darken(f.color, 0.3), 0.8), width: 0.5 });
}

/** A bolt of cloth standing on its end with a loose tail down the front. */
export function boltStanding(ctx: Ctx2D, x: number, y: number, r: number, h: number, f: Fabric, striped: boolean): void {
  const t = shades(f.color);
  const top = y - h;
  contact(ctx, x, y, r * 1.1);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - r, top);
  ctx.lineTo(x + r, top);
  ctx.lineTo(x + r, y);
  ctx.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.light, t.base, t.shade]);
  ctx.fill();
  ctx.clip();
  if (striped) {
    for (const f2 of [-0.6, -0.2, 0.2, 0.6]) line(ctx, [[x + f2 * r, top], [x + f2 * r, y + r]], rgba(f.accent, 0.9), Math.max(0.5, r * 0.16));
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x - r, top);
  ctx.lineTo(x - r, y);
  ctx.ellipse(x, y, r, r * 0.4, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, top);
  ctx.stroke();
  ellipse(ctx, x, top, r, r * 0.4, { fill: lighten(f.color, 0.3), stroke: INK, width: 0.8 });
  ellipse(ctx, x, top, r * 0.6, r * 0.24, { stroke: rgba(darken(f.color, 0.3), 0.8), width: 0.5 });
  ellipse(ctx, x, top, r * 0.25, r * 0.1, { stroke: rgba(darken(f.color, 0.3), 0.8), width: 0.5 });
  shape(ctx, [[x - r * 0.1, top + r * 0.36], [x + r * 0.7, top + r * 0.3], [x + r * 0.75, y - h * 0.3], [x + r * 0.05, y - h * 0.34]], {
    fill: lighten(f.color, 0.12),
    stroke: INK,
    width: 0.6,
  });
}

/** Folded cloths piled on top of each other. */
export function foldedStack(ctx: Ctx2D, x: number, y: number, fabrics: readonly Fabric[], w = 7): void {
  const q = makeIso(x, y);
  boxShadow(ctx, x - w / 2, y + w * 0.3, w, w + 1);
  fabrics.forEach((f, i) => {
    const o = (i % 2) * 0.5;
    isoBox(ctx, q, { u0: -w / 2 + o, v0: -(w + 1) / 2, u1: w / 2 + o, v1: (w + 1) / 2, z0: i * 1.9, z1: (i + 1) * 1.9, color: f.color, ink: 0.7 });
    line(ctx, [q(-w / 2 + o, (w + 1) / 2, i * 1.9 + 1), q(-w / 2 + o, -(w + 1) / 2, i * 1.9 + 1)], rgba(f.accent, 0.8), 0.5);
  });
}

/** A pile of lying bolts: two below, one on top. */
export function boltPile(ctx: Ctx2D, x: number, y: number, fabrics: readonly Fabric[], len: number, r = 2, striped = false): void {
  const q = makeIso(x, y);
  boxShadow(ctx, x - 1, y + 1, len, r * 4);
  boltLying(ctx, q, -len / 2, r, r, r, len, cyc(fabrics, 0), striped);
  boltLying(ctx, q, -len / 2, -r, r, r, len, cyc(fabrics, 1), !striped);
  boltLying(ctx, q, -len / 2, 0, r + r * 1.73, r, len, cyc(fabrics, 2), striped);
}

/** Cloth hanging from a rod at `(x, y)`. */
export function drape(ctx: Ctx2D, x: number, y: number, f: Fabric, len: number, w = 4): void {
  const t = shades(f.color);
  const hem = (i: number): Vec2 => [x + w - (i * w) / 2, y + len + (i % 2 ? 1.4 : 0)];
  const body: Vec2[] = [[x - w, y + 0.8], [x + w, y + 0.8], [x + w + 0.4, y + len * 0.5], hem(0), hem(1), hem(2), hem(3), hem(4), [x - w - 0.4, y + len * 0.5]];
  shape(ctx, body, { fill: linearGradient(ctx, x - w, 0, x + w, 0, [t.light, t.base, t.shade]), stroke: INK, width: 0.8, smooth: false });
  for (const dx of [-0.45, 0.3]) line(ctx, [[x + dx * w, y + 1.5], [x + dx * w * 1.05, y + len - 0.5]], rgba(t.deep, 0.45), 0.6);
  line(ctx, [[x - w * 0.8, y + len * 0.62], [x + w * 0.8, y + len * 0.62]], rgba(f.accent, 0.9), 1);
  line(ctx, [[x - w * 0.8, y + len * 0.72], [x + w * 0.8, y + len * 0.72]], rgba(f.accent, 0.9), 0.6);
  line(ctx, [[x - w - 1, y + 0.6], [x + w + 1, y + 0.6]], INK, 1.8);
  line(ctx, [[x - w - 1, y + 0.6], [x + w + 1, y + 0.6]], '#a58059', 0.9);
}

const yarn =
  (f: Fabric): Item =>
  (ctx, x, y, r) => {
    ball(ctx, x, y, r, f.color, r * 0.95);
    line(ctx, [[x - r * 0.7, y - r * 0.2], [x, y + r * 0.3], [x + r * 0.7, y - r * 0.4]], rgba(f.accent, 0.8), 0.5, { smooth: true });
    line(ctx, [[x - r * 0.5, y + r * 0.5], [x + r * 0.2, y - r * 0.6]], rgba(darken(f.color, 0.35), 0.6), 0.45);
  };

export const clothStall: StallTrade = {
  shift: 4,
  fill(k) {
    const { ctx, variant } = k;
    const fab = (i: number) => cyc(FABRICS, variant * 3 + i);
    const striped = variant % 2 === 0;
    const layout = variant % 4;

    if (layout === 0) {
      SLOTS.forEach((v, i) => k.top(MID, v, (x, y) => boltPile(ctx, x, y, [fab(i), fab(i + 2), fab(i + 5)], 8, 1.9, striped)));
    } else if (layout === 1) {
      [3.5, 9, 14.5, 20, 25.5, 31, 36].forEach((v, i) => k.top(MID + (i % 2) * 0.8, v, (x, y) => boltStanding(ctx, x, y, 2.3, 8 + (i % 3) * 2, fab(i), striped)));
    } else if (layout === 2) {
      SLOTS.forEach((v, i) => k.top(MID, v, (x, y) => foldedStack(ctx, x, y, [fab(i), fab(i + 3), fab(i + 1), fab(i + 6)].slice(0, 3 + (i % 2)))));
    } else {
      k.top(MID, SLOTS[0] ?? 5.5, (x, y) => boltPile(ctx, x, y, [fab(0), fab(3), fab(5)], 8, 1.9, striped));
      k.top(MID, SLOTS[1] ?? 14.5, (x, y) => foldedStack(ctx, x, y, [fab(1), fab(4), fab(2)]));
      [23, 28, 33].forEach((v, i) => k.top(MID, v, (x, y) => boltStanding(ctx, x, y, 2.3, 9 + i, fab(i + 2), striped)));
    }

    k.back(STALL.B - 3, 3.5, (x, y) => {
      boltStanding(ctx, x - 3, y + 1, 3, 20, fab(1), !striped);
      boltStanding(ctx, x + 3, y - 1, 3, 17, fab(4), striped);
    });
    k.back(STALL.B - 3, STALL.A - 4.5, (x, y) => {
      boltStanding(ctx, x - 2, y + 1, 3, 18, fab(2), striped);
      boltStanding(ctx, x + 3.5, y - 1, 3, 21, fab(6), !striped);
    });
    if (variant % 2 === 0) k.front(-6, 30, basketOf(k, yarn(fab(3)), 12, 7, 3, 2.3));
    else k.front(-6, 6, (x, y) => foldedStack(ctx, x, y, [fab(5), fab(0), fab(7), fab(2)], 8));

    k.hang(1.4, 3.5, STALL.HF - 3, (x, y) => {
      drape(ctx, x - 1.4, y, fab(0), 12, 3.4);
      drape(ctx, x + 2, y + 0.4, fab(3), 15, 3.4);
    });
    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, (x, y) => {
      drape(ctx, x + 1.4, y, fab(4), 13, 3.4);
      drape(ctx, x - 2, y + 0.4, fab(1), 16, 3.4);
    });
  },
};
