import { darken, lighten } from '../kit/colors';
import { clipped, dot, ellipse, line, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, box, drawBox, extent, lighting, onFace, paintWall, strokeSegs, wallFace, type Box, type Cam, type Pt3, type Side, type Wall } from './town-regional';
import { flatLid } from './town-regional-adobe-props';
import { hipRoof } from './town-regional-hip';
import { gableRoof, planeSurf, ridgeCap, roofSurface, type Roof, type Surf } from './town-regional-roof';

/* Building blocks shared by the stable, the warehouse, the barracks and the gaol. */

export type RoofShape = 'gable' | 'hip' | 'gambrel' | 'flat';

/** One rectangular volume with its roof. Walls are painted in the plane of the wall by `paintL` / `paintR`. */
export interface Vol {
  bx: Box;
  ridge: 'u' | 'v';
  rise: number;
  shape: RoofShape;
  wall: Wall;
  roof: Roof;
  over?: number;
  /** Colour of the boards along the gable edges. */
  barge?: string;
  /** Flat roofs: colour of the parapet and of the terrace, and whether the parapet is crenellated. */
  lid?: { top: string; floor: string; battle?: boolean };
  eave?: number;
  paintL?: (w: number, h: number) => void;
  paintR?: (w: number, h: number) => void;
}

export interface RoofInfo {
  zTop: number;
  zAt: (u: number, v: number) => number;
  ridgeFrom: Vec2;
  ridgeTo: Vec2;
  /** The roof edge above the gable end that faces the viewer (eave, apex, eave). */
  edge: Vec2[];
}

/** Points that must fit into the design box for this volume (its roof included). */
export function volExtent(v: Vol): Pt3[] {
  const { bx } = v;
  const o = v.over ?? 4.5;
  const top = bx.z + bx.h + v.rise;
  const pts = extent(bx, 0, o);
  if (v.shape === 'flat') return [...pts, [bx.u, bx.v, top + 6], [bx.u + bx.a, bx.v + bx.b, top + 6]];
  if (v.shape === 'hip') {
    const k = Math.max(bx.a, bx.b) - Math.min(bx.a, bx.b) / 2;
    return [...pts, [bx.u + bx.a / 2, bx.v + bx.b / 2, top], bx.b >= bx.a ? [bx.u + bx.a / 2, bx.v + k, top] : [bx.u + k, bx.v + bx.b / 2, top]];
  }
  if (v.ridge === 'v') return [...pts, [bx.u + bx.a / 2, bx.v - o, top], [bx.u + bx.a / 2, bx.v + bx.b + o, top]];
  return [...pts, [bx.u - o, bx.v + bx.b / 2, top], [bx.u + bx.a + o, bx.v + bx.b / 2, top]];
}

/* ------------------------------------------------------------------------------------ */
/* Roofs                                                                                */
/* ------------------------------------------------------------------------------------ */

const KNEE_RUN = 0.3;
const KNEE_RISE = 0.64;

/** A thick board along a roof edge. */
export function boards(ctx: Ctx2D, pts: readonly Vec2[], color: string, width = 3.2): void {
  line(ctx, pts, INK, width + 1.8, { join: 'miter' });
  line(ctx, pts, color, width, { join: 'miter' });
  line(ctx, pts.map((p): Vec2 => [p[0], p[1] - 0.9]), lighten(color, 0.3), 0.9, { join: 'miter' });
}

interface Gam {
  zE: number;
  zK: number;
  zR: number;
  half: number;
  run: number;
  kd: number;
  mid: number;
  zAtD: (d: number) => number;
  /** Distance from the middle of the gable and height above the base, from the wall edge up to the ridge. */
  prof: Array<[number, number]>;
}

function gamGeom(v: Vol): Gam {
  const { bx } = v;
  const o = v.over ?? 4.5;
  const alongV = v.ridge === 'v';
  const zE = bx.z + bx.h;
  const zR = zE + v.rise;
  const half = (alongV ? bx.a : bx.b) / 2;
  const run = half + o;
  const kd = run * (1 - KNEE_RUN);
  const zK = zE + v.rise * KNEE_RISE;
  const zAtD = (d0: number): number => {
    const d = Math.abs(d0);
    if (d >= run) return zE;
    if (d >= kd) return zE + ((zK - zE) * (run - d)) / (run - kd);
    return zK + ((zR - zK) * (kd - d)) / kd;
  };
  return { zE, zK, zR, half, run, kd, mid: (alongV ? bx.u : bx.v) + half, zAtD, prof: [[half, zAtD(half) - bx.z], [kd, zK - bx.z], [0, zR - bx.z]] };
}

function gambrelRoof(ctx: Ctx2D, c: Cam, v: Vol, g: Gam, rand: Rng): RoofInfo {
  const { bx } = v;
  const o = v.over ?? 4.5;
  const alongV = v.ridge === 'v';
  const { zE, zK, zR, run, kd, mid } = g;
  const p0 = (alongV ? bx.v : bx.u) - o;
  const p1 = (alongV ? bx.v + bx.b : bx.u + bx.a) + o;
  const pt = (e: number, p: number, z: number): Vec2 => (alongV ? at(c, e, p, z) : at(c, p, e, z));
  const strip = (e0: number, z0: number, e1: number, z1: number): Surf => planeSurf(pt(e0, p0, z0), pt(e0, p1, z0), pt(e1, p1, z1), pt(e1, p0, z1));
  const seen = (f: Surf): boolean => f(0.5, 0)[1] < f(0.5, 1)[1] - 1;
  const back = [strip(mid + run, zE, mid + kd, zK), strip(mid + kd, zK, mid, zR)];
  for (const [i, f] of back.entries()) if (seen(f)) roofSurface(ctx, f, v.roof, !alongV, rand, i ? 1.6 : 3.2, false);
  const low = strip(mid - run, zE, mid - kd, zK);
  const up = strip(mid - kd, zK, mid, zR);
  roofSurface(ctx, low, v.roof, alongV, rand, 3.2);
  roofSurface(ctx, up, v.roof, alongV, rand, 1.6, false);
  line(ctx, [low(0, 1), low(1, 1)], INK, 3.2);
  line(ctx, [low(0, 1), low(1, 1)], darken(v.roof.color, 0.3), 1.8);
  ridgeCap(ctx, up(0, 1), up(1, 1), v.roof, rand);
  const edge: Vec2[] = [pt(mid - run, p0, zE), pt(mid - kd, p0, zK), pt(mid, p0, zR), pt(mid + kd, p0, zK), pt(mid + run, p0, zE)];
  return { zTop: zR, zAt: (u, w) => g.zAtD((alongV ? u : w) - mid), ridgeFrom: up(0, 1), ridgeTo: up(1, 1), edge };
}

/** The gable-end wall under a gambrel roof (a seven-sided outline). */
function gambrelFace(ctx: Ctx2D, c: Cam, bx: Box, side: Side, rand: Rng, wall: Wall, prof: Gam['prof'], paint?: (w: number, h: number) => void): void {
  const W = side === 'R' ? bx.a : bx.b;
  const half = W / 2;
  const to = (x: number, y: number): Vec2 => (side === 'R' ? at(c, bx.u + x, bx.v, bx.z + y) : at(c, bx.u, bx.v + bx.b - x, bx.z + y));
  const right = prof.map(([d, y]): Vec2 => [half + d, y]);
  const left = [...prof].reverse().slice(1).map(([d, y]): Vec2 => [half - d, y]);
  const poly = [to(0, 0), to(W, 0), ...right.map(([x, y]) => to(x, y)), ...left.map(([x, y]) => to(x, y))];
  const full = prof[prof.length - 1]![1];
  clipped(ctx, poly, () => {
    onFace(ctx, c, bx, side, (w, h) => {
      paintWall(ctx, wall, w, full, rand);
      paint?.(w, h);
      lighting(ctx, w, full, side === 'L', 0);
    });
  });
  shape(ctx, poly, { stroke: INK, width: 1.1 });
}

/** Crenellations along the parapet of a flat roof. */
export function battlements(ctx: Ctx2D, c: Cam, rand: Rng, bx: Box, color: string, top: string, hm = 5): void {
  const m = 7.5;
  const gap = 4.6;
  const t = 3.6;
  const zt = bx.z + bx.h;
  const spots: Array<[number, number, number, number]> = [];
  const along = (len: number): number[] => {
    const n = Math.max(2, Math.round((len + gap) / (m + gap)));
    return Array.from({ length: n }, (_, i) => (i * (len - m)) / (n - 1));
  };
  for (const p of along(bx.b).slice(1, -1)) spots.push([bx.u, bx.v + p, t, m], [bx.u + bx.a - t, bx.v + p, t, m]);
  for (const p of along(bx.a).slice(1, -1)) spots.push([bx.u + p, bx.v, m, t], [bx.u + p, bx.v + bx.b - t, m, t]);
  for (const cu of [bx.u, bx.u + bx.a - t - 1]) for (const cv of [bx.v, bx.v + bx.b - t - 1]) spots.push([cu, cv, t + 1, t + 1]);
  spots.sort((p, q) => q[0] + q[1] + q[2] / 2 + q[3] / 2 - (p[0] + p[1] + p[2] / 2 + p[3] / 2));
  const wall = { kind: 'plain', color } as const;
  for (const [u, w, a, b] of spots) drawBox(ctx, c, box(u, w, a, b, hm, zt), rand, { left: { wall }, right: { wall }, top });
}

/** One volume: its two walls and its roof. Returns the roof geometry so that chimneys and the like can sit on it. */
export function volume(ctx: Ctx2D, c: Cam, rand: Rng, v: Vol): RoofInfo {
  const { bx } = v;
  const o = v.over ?? 4.5;
  const alongV = v.ridge === 'v';
  const zE = bx.z + bx.h;
  if (v.shape === 'flat') {
    const lid = v.lid ?? { top: lighten(v.wall.color, 0.08), floor: darken(v.wall.color, 0.1) };
    wallFace(ctx, c, bx, 'R', rand, { wall: v.wall, eave: 3, paint: v.paintR });
    wallFace(ctx, c, bx, 'L', rand, { wall: v.wall, eave: 3, paint: v.paintL });
    flatLid(ctx, c, bx, rand, { top: lid.top, wall: v.wall.color, floor: lid.floor });
    if (lid.battle) battlements(ctx, c, rand, bx, lighten(v.wall.color, 0.04), lid.top);
    const from = at(c, bx.u, bx.v, zE);
    return { zTop: zE, zAt: () => zE, ridgeFrom: from, ridgeTo: at(c, bx.u + bx.a, bx.v + bx.b, zE), edge: [from] };
  }
  if (v.shape === 'hip') {
    wallFace(ctx, c, bx, 'R', rand, { wall: v.wall, eave: 5, paint: v.paintR });
    wallFace(ctx, c, bx, 'L', rand, { wall: v.wall, eave: 5, paint: v.paintL });
    const g = hipRoof(ctx, c, bx, { roof: v.roof, rise: v.rise, over: o, th: 3.2, edge: v.barge }, rand);
    return { zTop: g.zTop, zAt: g.zAt, ridgeFrom: g.ridgeFrom, ridgeTo: g.ridgeTo, edge: [g.tips[0], g.tips[1], g.tips[2]] };
  }
  const gR = alongV ? v.rise : 0;
  const gL = alongV ? 0 : v.rise;
  if (v.shape === 'gambrel') {
    const g = gamGeom(v);
    gambrelFace(ctx, c, bx, alongV ? 'R' : 'L', rand, v.wall, g.prof, alongV ? v.paintR : v.paintL);
    wallFace(ctx, c, bx, alongV ? 'L' : 'R', rand, { wall: v.wall, eave: 5, paint: alongV ? v.paintL : v.paintR });
    return gambrelRoof(ctx, c, v, g, rand);
  }
  wallFace(ctx, c, bx, 'R', rand, { wall: v.wall, gable: gR, eave: gR ? 0 : 5, paint: v.paintR });
  wallFace(ctx, c, bx, 'L', rand, { wall: v.wall, gable: gL, eave: gL ? 0 : 5, paint: v.paintL });
  const g = gableRoof(ctx, c, bx, { roof: v.roof, ridge: v.ridge, rise: v.rise, over: o, th: 3.2 }, rand);
  const eA = at(c, bx.u - o, bx.v - o, zE);
  const eB = alongV ? at(c, bx.u + bx.a + o, bx.v - o, zE) : at(c, bx.u - o, bx.v + bx.b + o, zE);
  const edge = [eA, g.ridgeFrom, eB];
  if (v.barge) boards(ctx, edge, v.barge, 3);
  return { zTop: g.zRidge, zAt: g.zAt, ridgeFrom: g.ridgeFrom, ridgeTo: g.ridgeTo, edge };
}

/** Small ventilating lantern on a ridge. */
export function cupola(ctx: Ctx2D, c: Cam, rand: Rng, u: number, v: number, z: number, wall: string, roof: Roof, s = 9): void {
  const bx = box(u - s / 2, v - s / 2, s, s, 7, z);
  const slats = (w: number, h: number): void => {
    rect(ctx, 1.6, 1.2, w - 3.2, h - 2.4, { fill: '#1a130d' });
    const segs: Array<[number, number, number, number]> = [];
    for (let y = 2.6; y < h - 1; y += 1.9) segs.push([1.4, y, w - 1.4, y]);
    strokeSegs(ctx, segs, lighten(wall, 0.15), 1);
  };
  const w = { kind: 'plain', color: wall } as const;
  drawBox(ctx, c, bx, rand, { left: { wall: w, paint: slats }, right: { wall: w, paint: slats } });
  hipRoof(ctx, c, bx, { roof, rise: s * 0.75, over: 1.9, th: 1.6 }, rand);
}

/** A timber beam jutting out of the wall with a pulley, a rope and a hook; `from` sits in the wall, `to` is the tip. */
export function hoist(ctx: Ctx2D, from: Vec2, to: Vec2, rope: number, color = '#8b6a45', load?: string): void {
  const mid: Vec2 = [from[0] + (to[0] - from[0]) * 0.62, from[1] + (to[1] - from[1]) * 0.62];
  line(ctx, [[from[0], from[1] + 8], mid], INK, 3);
  line(ctx, [[from[0], from[1] + 8], mid], darken(color, 0.15), 1.5);
  line(ctx, [from, to], INK, 5);
  line(ctx, [from, to], color, 3.2);
  line(ctx, [[from[0], from[1] - 0.9], [to[0], to[1] - 0.9]], lighten(color, 0.3), 0.9);
  const px = to[0];
  const py = to[1] + 3;
  const sway = rope * 0.04;
  line(ctx, [[px, py], [px + sway, py + rope * 0.5], [px - sway * 0.4, py + rope]], '#d9c48f', 1.2, { smooth: true });
  ellipse(ctx, px, py - 0.4, 2.6, 2.6, { fill: '#59606a', stroke: INK, width: 0.8 });
  dot(ctx, px, py - 0.4, 0.8, '#c2c8cf');
  const hy = py + rope;
  if (load) {
    shape(ctx, [[px - 5, hy + 8], [px - 6, hy + 2.5], [px - 3.4, hy], [px + 3.4, hy], [px + 6, hy + 2.5], [px + 5, hy + 8]], { fill: load, stroke: INK, width: 0.9, smooth: true });
    line(ctx, [[px - 3, hy + 0.6], [px, hy + 3.2], [px + 3, hy + 0.6]], darken(load, 0.45), 1);
  } else {
    line(ctx, [[px - 0.4, hy - 0.4], [px - 0.4, hy + 3.4], [px + 1.8, hy + 5.4], [px + 3.6, hy + 3.4]], '#4b5058', 1.5, { smooth: true });
  }
}
