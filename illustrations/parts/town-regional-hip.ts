import { darken, lighten } from '../kit/colors';
import { line, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, type Box, type Cam } from './town-regional';
import { ridgeCap, roofSurface, type Roof, type Surf } from './town-regional-roof';

export interface HipSpec {
  roof: Roof;
  rise: number;
  over?: number;
  th?: number;
  /** Profile exponent: 1 keeps the slopes straight, 1.6 and more gives the swept look of eastern roofs. */
  sweep?: number;
  /** How far the eave corners are lifted. */
  curl?: number;
  /** Colour of the hip and ridge tiles (defaults to a darker roof colour). */
  edge?: string;
  /** How far the eaves hang below the wall top. */
  drop?: number;
  /** Little upturned spurs at the three visible eave corners. */
  tips?: boolean;
}

export interface HipGeom {
  ridgeFrom: Vec2;
  ridgeTo: Vec2;
  zTop: number;
  /** Height of the roof above a grid position. */
  zAt: (u: number, v: number) => number;
  /** Screen point of the eave corner nearest to the viewer, lifted by the curl. */
  corner: Vec2;
  /** Left, front and right eave corners on the screen. */
  tips: [Vec2, Vec2, Vec2];
}

type UV = readonly [number, number];

/** Upturned spur at an eave corner; `k` says where it points (-1 left, 0 up, 1 right). */
function spur(ctx: Ctx2D, p: Vec2, k: number, color: string): void {
  const [x, y] = p;
  const pts: Vec2[] = k === 0
    ? [[x - 2.6, y + 1.4], [x - 0.4, y - 3.2], [x, y - 5.6], [x + 0.6, y - 3.2], [x + 2.6, y + 1.4]]
    : [[x - 2.4 * k, y + 2], [x + 0.6 * k, y - 0.6], [x + 4.4 * k, y - 4.6], [x + 3.2 * k, y - 0.4], [x + 1.4 * k, y + 2.6]];
  shape(ctx, pts, { fill: color, stroke: INK, width: 0.9, smooth: true });
  line(ctx, pts.slice(1, 3), lighten(color, 0.35), 0.7);
}

/** Hip roof (pyramid on a square plan) over a box: swept and curled when `sweep` and `curl` are set. */
export function hipRoof(ctx: Ctx2D, c: Cam, bx: Box, sp: HipSpec, rand: Rng): HipGeom {
  const o = sp.over ?? 4;
  const th = sp.th ?? 3;
  const sweep = sp.sweep ?? 1;
  const curl = sp.curl ?? 0;
  const zE = bx.z + bx.h - (sp.drop ?? 0);
  const zR = bx.z + bx.h + sp.rise;
  const uC = bx.u + bx.a / 2;
  const vC = bx.v + bx.b / 2;
  const au = bx.a / 2 + o;
  const bv = bx.b / 2 + o;
  const alongU = au >= bv;
  const k = Math.abs(au - bv);
  const r0: UV = alongU ? [uC - k, vC] : [uC, vC - k];
  const r1: UV = alongU ? [uC + k, vC] : [uC, vC + k];
  const p00: UV = [uC - au, vC - bv];
  const p10: UV = [uC + au, vC - bv];
  const p01: UV = [uC - au, vC + bv];
  const p11: UV = [uC + au, vC + bv];

  const plane = (e0: UV, e1: UV, q0: UV, q1: UV): Surf => (s, t) => {
    const u = (e0[0] + (e1[0] - e0[0]) * s) * (1 - t) + (q0[0] + (q1[0] - q0[0]) * s) * t;
    const v = (e0[1] + (e1[1] - e0[1]) * s) * (1 - t) + (q0[1] + (q1[1] - q0[1]) * s) * t;
    const tt = Math.max(0, t);
    const lift = curl * Math.abs(2 * s - 1) ** 2.2 * Math.max(0, 1 - tt) ** 2.5;
    return at(c, u, v, zE + sp.rise * tt ** sweep + lift);
  };

  const left = plane(p00, p01, r0, alongU ? r0 : r1);
  const right = plane(p00, p10, r0, alongU ? r1 : r0);
  const backU = plane(p10, p11, alongU ? r1 : r0, r1);
  const backV = plane(p01, p11, alongU ? r0 : r1, r1);
  roofSurface(ctx, backU, sp.roof, false, rand, th, false);
  roofSurface(ctx, backV, sp.roof, true, rand, th, false);
  roofSurface(ctx, left, sp.roof, true, rand, th);
  roofSurface(ctx, right, sp.roof, false, rand, th);

  const edge = sp.edge ?? darken(sp.roof.color, 0.3);
  const hip = (f: Surf, s: number): void => {
    const pts: Vec2[] = [];
    for (let i = 0; i <= 6; i++) pts.push(f(s, i / 6));
    line(ctx, pts, INK, 4.2, { smooth: true });
    line(ctx, pts, edge, 2.6, { smooth: true });
    line(ctx, pts.map(([x, y]): Vec2 => [x - 0.5, y - 0.8]), lighten(edge, 0.3), 0.8, { smooth: true });
  };
  hip(left, 0);
  hip(left, 1);
  hip(right, 1);
  const ridgeFrom = at(c, r0[0], r0[1], zR);
  const ridgeTo = at(c, r1[0], r1[1], zR);
  if (k > 0.5) ridgeCap(ctx, ridgeFrom, ridgeTo, { ...sp.roof, color: edge }, rand);

  const s = Math.min(au, bv);
  const zAt = (u: number, v: number): number => {
    const du = Math.max(0, Math.abs(u - uC) - (alongU ? k : 0));
    const dv = Math.max(0, Math.abs(v - vC) - (alongU ? 0 : k));
    return zE + sp.rise * Math.max(0, 1 - Math.max(du, dv) / s) ** sweep;
  };
  const tips: [Vec2, Vec2, Vec2] = [left(1, 0), left(0, 0), right(1, 0)];
  if (sp.tips) tips.forEach((p, i) => spur(ctx, p, i - 1, edge));
  return { ridgeFrom, ridgeTo, zTop: zR, zAt, corner: left(0, 0), tips };
}
