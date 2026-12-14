import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { dist, lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Iso } from './settle-geom';
import { STRAW } from './town-farm-props';
import { softPoly } from './town-farm-shell';

/** Fences and ground of small animal pens (coops, pigsties). A pen is a grid rectangle; far sides are painted before its animals, near sides after. */

export type FenceKind = 'pickets' | 'rails' | 'mesh' | 'wattle' | 'stone';

export interface FenceStyle {
  kind: FenceKind;
  color: string;
  h: number;
}

export interface Pen {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

const rail = (ctx: Ctx2D, a: Vec2, b: Vec2, color: string, w: number): void => {
  line(ctx, [a, b], INK, w + 1.2);
  line(ctx, [a, b], color, w);
};

function fencePost(ctx: Ctx2D, p: Vec2, h: number, color: string): void {
  const t = shades(color);
  shape(ctx, [[p[0] - 1.3, p[1] + 0.4], [p[0] + 1.3, p[1] + 0.4], [p[0] + 1.2, p[1] - h], [p[0] - 1.2, p[1] - h]], { fill: t.base, stroke: INK, width: 0.8 });
  line(ctx, [[p[0] - 0.5, p[1] - 0.4], [p[0] - 0.45, p[1] - h + 0.8]], rgba(t.highlight, 0.9), 0.6);
}

function stoneWall(ctx: Ctx2D, a: Vec2, b: Vec2, h: number, color: string): void {
  const t = shades(color);
  const up = (p: Vec2, k = 1): Vec2 => [p[0], p[1] - h * k];
  shape(ctx, [a, b, up(b), up(a)], { fill: linearGradient(ctx, a[0], 0, b[0], 0, [t.light, t.base, t.shade]), stroke: INK, width: 0.85 });
  const len = dist(a, b);
  const n = Math.max(2, Math.round(len / 4.2));
  for (const [k0, k1, off] of [[0, 0.5, 0], [0.5, 1, 0.5]] as const) {
    line(ctx, [up(a, k1), up(b, k1)], rgba(t.deep, 0.7), 0.6);
    for (let i = 1; i < n; i++) {
      const s = (i + off) / n;
      if (s >= 1) continue;
      line(ctx, [up(lerp2(a, b, s), k0), up(lerp2(a, b, s), k1)], rgba(t.deep, 0.55), 0.55);
    }
  }
  line(ctx, [up(a), up(b)], rgba(t.highlight, 0.9), 1);
}

function weave(ctx: Ctx2D, a: Vec2, b: Vec2, h: number, color: string): void {
  const t = shades(color);
  const n = Math.max(3, Math.round(dist(a, b) / 3.6));
  const at = (s: number, k: number): Vec2 => [lerp2(a, b, s)[0], lerp2(a, b, s)[1] - h * k];
  for (let i = 0; i <= n; i++) line(ctx, [at(i / n, 0), at(i / n, 1.12)], INK, 1.5);
  for (let r = 0; r < 4; r++) {
    const k = 0.14 + r * 0.22;
    const band: Vec2[] = [];
    for (let i = 0; i <= n * 3; i++) {
      const p = at(i / (n * 3), k);
      band.push([p[0], p[1] + Math.sin(i * 2.1 + r * Math.PI) * 0.9]);
    }
    line(ctx, band, INK, 2.5);
    line(ctx, band, r % 2 ? t.light : t.base, 1.5);
  }
  for (let i = 0; i <= n; i++) line(ctx, [at(i / n, 0), at(i / n, 1.12)], t.deep, 0.7);
}

/** One straight run of fence from `a` to `b` (ground points). */
export function fenceRun(ctx: Ctx2D, a: Vec2, b: Vec2, st: FenceStyle): void {
  const { kind, h } = st;
  const t = shades(st.color);
  const len = dist(a, b);
  const at = (s: number, k: number): Vec2 => [lerp2(a, b, s)[0], lerp2(a, b, s)[1] - h * k];
  if (kind === 'stone') return stoneWall(ctx, a, b, h * 0.8, st.color);
  if (kind === 'wattle') return weave(ctx, a, b, h, st.color);
  const bays = Math.max(1, Math.round(len / 10));
  if (kind === 'pickets') {
    for (const k of [0.28, 0.7]) rail(ctx, at(0, k), at(1, k), t.deep, 1.4);
    const n = Math.max(2, Math.round(len / 3.2));
    for (let i = 0; i <= n; i++) {
      const p = at(i / n, 0);
      const y = p[1] - h;
      shape(ctx, [[p[0] - 1.15, p[1]], [p[0] - 1.15, y + 1.3], [p[0], y - 0.5], [p[0] + 1.15, y + 1.3], [p[0] + 1.15, p[1]]], { fill: i % 2 ? t.light : t.base, stroke: INK, width: 0.55 });
    }
    for (let i = 0; i <= bays; i++) fencePost(ctx, lerp2(a, b, i / bays), h * 1.1, st.color);
    return;
  }
  if (kind === 'mesh') {
    shape(ctx, [at(0, 0.04), at(1, 0.04), at(1, 1), at(0, 1)], { fill: rgba('#dfe5e8', 0.16) });
    const m = Math.max(3, Math.round(len / 3.4));
    for (let i = 0; i < m; i++) {
      line(ctx, [at(i / m, 0.04), at((i + 1) / m, 1)], rgba('#7d868b', 0.9), 0.45);
      line(ctx, [at(i / m, 1), at((i + 1) / m, 0.04)], rgba('#7d868b', 0.9), 0.45);
    }
    rail(ctx, at(0, 1), at(1, 1), t.base, 1.2);
    rail(ctx, at(0, 0.04), at(1, 0.04), t.base, 1);
  } else {
    for (const k of [0.3, 0.64, 0.98]) rail(ctx, at(0, k), at(1, k), t.light, 1.1);
  }
  for (let i = 0; i <= bays; i++) fencePost(ctx, lerp2(a, b, i / bays), h * 1.08, st.color);
}

/** A gap in a side, from `from` to `to` along it (grid units). */
export interface Gap {
  side: 'u0' | 'v0' | 'u1' | 'v1';
  from: number;
  to: number;
}

/** The far sides of a pen (`u1`, `v1`) or its near sides (`u0`, `v0`). */
export function fencePen(ctx: Ctx2D, iso: Iso, pen: Pen, st: FenceStyle, part: 'far' | 'near', gaps: readonly Gap[] = []): void {
  const sides: Record<Gap['side'], [Vec2, Vec2]> = {
    u0: [iso(pen.u0, pen.v0), iso(pen.u0, pen.v1)],
    v0: [iso(pen.u0, pen.v0), iso(pen.u1, pen.v0)],
    u1: [iso(pen.u1, pen.v0), iso(pen.u1, pen.v1)],
    v1: [iso(pen.u0, pen.v1), iso(pen.u1, pen.v1)],
  };
  const spans: Record<Gap['side'], number> = { u0: pen.v1 - pen.v0, v0: pen.u1 - pen.u0, u1: pen.v1 - pen.v0, v1: pen.u1 - pen.u0 };
  const origin: Record<Gap['side'], number> = { u0: pen.v0, v0: pen.u0, u1: pen.v0, v1: pen.u0 };
  for (const side of part === 'far' ? (['u1', 'v1'] as const) : (['u0', 'v0'] as const)) {
    const [p, q] = sides[side];
    let from = 0;
    const cuts = gaps.filter((g) => g.side === side).sort((m, n) => m.from - n.from);
    for (const g of cuts) {
      const s0 = (g.from - origin[side]) / spans[side];
      const s1 = (g.to - origin[side]) / spans[side];
      if (s0 > from) fenceRun(ctx, lerp2(p, q, from), lerp2(p, q, s0), st);
      from = s1;
    }
    if (from < 1) fenceRun(ctx, lerp2(p, q, from), q, st);
  }
}

/** The trampled floor of a pen: a soft rounded patch with specks, and optionally puddles or straw. */
export function penGround(ctx: Ctx2D, iso: Iso, pen: Pen, color: string, rand: Rng, o: { puddles?: number; straw?: boolean } = {}): void {
  const t = shades(color);
  const m = (s: number): number => s * 0.5;
  const mid = (u: number, v: number): Vec2 => iso(u, v);
  const ring: Vec2[] = [
    mid(pen.u0, pen.v0), mid(pen.u0 + m(pen.u1 - pen.u0), pen.v0 - 0.6), mid(pen.u1, pen.v0),
    mid(pen.u1 + 0.6, pen.v0 + m(pen.v1 - pen.v0)), mid(pen.u1, pen.v1),
    mid(pen.u0 + m(pen.u1 - pen.u0), pen.v1 + 0.6), mid(pen.u0, pen.v1), mid(pen.u0 - 0.6, pen.v0 + m(pen.v1 - pen.v0)),
  ];
  softPoly(ctx, ring, 0.3, t.deep);
  shape(ctx, ring, { fill: linearGradient(ctx, ring[7]![0], 0, ring[3]![0], 0, [t.light, t.base, t.shade]), smooth: true, alpha: 0.95 });
  const area = (pen.u1 - pen.u0) * (pen.v1 - pen.v0);
  for (let i = 0; i < area / 16; i++) {
    const [x, y] = iso(rand.range(pen.u0 + 2, pen.u1 - 2), rand.range(pen.v0 + 2, pen.v1 - 2));
    if (o.straw) line(ctx, [[x, y], [x + rand.range(-2.4, 2.4), y + rand.range(-0.8, 0.8)]], rand.chance(0.5) ? STRAW.base : STRAW.light, 0.6);
    else dot(ctx, x, y, rand.range(0.4, 0.9), rgba(rand.chance(0.5) ? t.deep : t.highlight, 0.55));
  }
  for (let i = 0; i < (o.puddles ?? 0); i++) {
    const [x, y] = iso(rand.range(pen.u0 + 5, pen.u1 - 5), rand.range(pen.v0 + 5, pen.v1 - 5));
    const rx = rand.range(4, 7);
    ellipse(ctx, x, y, rx + 0.8, rx * 0.5 + 0.5, { fill: rgba(t.deep, 0.8) });
    ellipse(ctx, x, y, rx, rx * 0.5, { fill: '#5d5140' });
    ellipse(ctx, x - rx * 0.2, y - rx * 0.12, rx * 0.55, rx * 0.2, { fill: rgba('#a9bcc2', 0.7) });
  }
}
