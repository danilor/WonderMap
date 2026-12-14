import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { convexHull } from './settle-geom';
import { INK } from './town-cart';
import type { Proj } from './town-cart';

/** Gear carried on the outside of wagons and boats: a cask on its side and a wooden bucket. */

/** Circle of radius `r` around the axis (y, z) in the plane `x`, as a polygon on the sprite. */
const ring = (P: Proj, x: number, y: number, z: number, r: number, from = 0, to = TAU): Vec2[] =>
  Array.from({ length: 16 }, (_, i): Vec2 => {
    const a = from + ((to - from) * i) / 15;
    return P(x, y + Math.cos(a) * r, z + Math.sin(a) * r);
  });

/** A hooped cask lying along x; `r` is its radius at the ends, its belly is wider. */
export function cask(ctx: Ctx2D, P: Proj, x0: number, x1: number, y: number, z: number, r: number, wood: string): void {
  const t = shades(wood);
  const belly = r * 1.14;
  const mid = (x0 + x1) / 2;
  const body = convexHull([...ring(P, x0, y, z, r), ...ring(P, mid, y, z, belly), ...ring(P, x1, y, z, r)]);
  const ys = body.map((p) => p[1]);
  shape(ctx, body, { fill: linearGradient(ctx, 0, Math.min(...ys), 0, Math.max(...ys), [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 1, join: 'round' });
  // hoops and staves, only on the half of the surface that faces the viewer
  for (const f of [0.16, 0.84]) {
    const x = x0 + (x1 - x0) * f;
    const hoop = ring(P, x, y, z, r + (belly - r) * (1 - Math.pow(2 * f - 1, 2)), 1.25, 4.4);
    line(ctx, hoop, INK, 2.1, { smooth: true });
    line(ctx, hoop, '#6a6561', 1.2, { smooth: true });
  }
  for (const a of [1.7, 2.3, 2.9, 3.5]) line(ctx, [P(x0 + 0.8, y + Math.cos(a) * r * 0.96, z + Math.sin(a) * r * 0.96), P(mid, y + Math.cos(a) * belly, z + Math.sin(a) * belly), P(x1 - 0.8, y + Math.cos(a) * r * 0.96, z + Math.sin(a) * r * 0.96)], rgba(t.deep, 0.45), 0.6, { smooth: true });
  const end = ring(P, x1, y, z, r);
  shape(ctx, end, { fill: t.light, stroke: INK, width: 0.9 });
  shape(ctx, ring(P, x1, y, z, r * 0.8), { stroke: rgba(t.deep, 0.7), width: 0.6 });
  const [a, b] = [P(x1, y - r * 0.8, z), P(x1, y + r * 0.8, z)];
  line(ctx, [a, b], rgba(t.deep, 0.7), 0.6);
}

/** A hanging wooden bucket, wider at the rim; `hook` is where the bail is hung. */
export function bucket(ctx: Ctx2D, hook: Vec2, r: number, wood: string): void {
  const t = shades(wood);
  const [x, top] = [hook[0], hook[1] + r * 0.9];
  const bottom = top + r * 1.5;
  line(ctx, [[x - r * 0.9, top], hook, [x + r * 0.9, top]], INK, 1.1);
  shape(ctx, [[x - r, top], [x + r, top], [x + r * 0.78, bottom], [x - r * 0.78, bottom]], { fill: linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 0.9 });
  for (const f of [0.3, 0.75]) line(ctx, [[x - r * (1 - f * 0.22), top + (bottom - top) * f], [x + r * (1 - f * 0.22), top + (bottom - top) * f]], '#5d5955', 0.9);
  ellipse(ctx, x, top, r, r * 0.3, { fill: '#2a1d12', stroke: INK, width: 0.8 });
}
