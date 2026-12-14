import { rgba } from '../kit/colors';
import { tracePoly } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { boxFootprint, makeIso, shadowOf } from './settle-geom';
import type { Iso } from './settle-geom';

export { INK, K } from './settle-geom';
export type { Iso } from './settle-geom';

/**
 * Geometry shared by the town houses: a ground grid with `u` to the right/back, `v` to the left/back and `z` up,
 * flat planes that carry painted textures, and a small "rig" that sorts the parts of a building, fits them into the
 * design box and paints them far to near.
 */

export type V3 = readonly [u: number, v: number, z: number];

export interface Box {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  z0: number;
  z1: number;
}

export function boxCorners(b: Box): V3[] {
  const out: V3[] = [];
  for (const u of [b.u0, b.u1]) for (const v of [b.v0, b.v1]) for (const z of [b.z0, b.z1]) out.push([u, v, z]);
  return out;
}

export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const scale3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export function unit3(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/* ------------------------------------------------------------------------------------ */
/* Planes: local (x, y) painted with a skewed transform                                  */
/* ------------------------------------------------------------------------------------ */

/** A flat surface in the sprite: local `(x, y)` lands at `o + x·ex + y·ey`; one local unit is one world unit. */
export interface Plane {
  o: Vec2;
  ex: Vec2;
  ey: Vec2;
}

/** The plane through `p0` spanned by the directions towards `px` and `py`. */
export function planeOf(iso: Iso, p0: V3, px: V3, py: V3): Plane {
  const o = iso(p0[0], p0[1], p0[2]);
  const x = iso(px[0], px[1], px[2]);
  const y = iso(py[0], py[1], py[2]);
  const lx = Math.hypot(px[0] - p0[0], px[1] - p0[1], px[2] - p0[2]) || 1;
  const ly = Math.hypot(py[0] - p0[0], py[1] - p0[1], py[2] - p0[2]) || 1;
  return { o, ex: [(x[0] - o[0]) / lx, (x[1] - o[1]) / lx], ey: [(y[0] - o[0]) / ly, (y[1] - o[1]) / ly] };
}

export const planePt = (p: Plane, x: number, y: number): Vec2 => [p.o[0] + p.ex[0] * x + p.ey[0] * y, p.o[1] + p.ex[1] * x + p.ey[1] * y];

export const planePoly = (p: Plane, pts: readonly Vec2[]): Vec2[] => pts.map(([x, y]) => planePt(p, x, y));

/** Paint in the local frame of a plane. Strokes get slightly sheared, which is fine for texture and details. */
export function inPlane(ctx: Ctx2D, p: Plane, fn: () => void): void {
  ctx.save();
  ctx.transform(p.ex[0], p.ex[1], p.ey[0], p.ey[1], p.o[0], p.o[1]);
  fn();
  ctx.restore();
}

/** Same as `inPlane`, clipped to a polygon given in local coordinates. */
export function inPlaneClip(ctx: Ctx2D, p: Plane, poly: readonly Vec2[], fn: () => void): void {
  inPlane(ctx, p, () => {
    ctx.beginPath();
    tracePoly(ctx, poly, true);
    ctx.clip();
    fn();
  });
}

/* ------------------------------------------------------------------------------------ */
/* Walls: the two faces of a block that the camera sees                                  */
/* ------------------------------------------------------------------------------------ */

export type Side = 'left' | 'right';

/** One visible face of a block. Local x runs left to right on screen, local y up. */
export interface Wall {
  side: Side;
  plane: Plane;
  len: number;
  h: number;
  /** Left faces face the light. */
  lit: boolean;
  /** The world point at local `(x, y)`, pushed `out` units away from the wall. */
  at(x: number, y: number, out?: number): V3;
}

/** The face a block shows on `side`, as a function `(x, y, out)` -> world point (see `Wall.at`). */
export function faceAt(side: Side, u0: number, v0: number, b: number, z0 = 0): Wall['at'] {
  if (side === 'left') return (x, y, out = 0) => [u0 - out, v0 + b - x, z0 + y];
  return (x, y, out = 0) => [u0 + x, v0 - out, z0 + y];
}

/** The left face is the plane `u = u0` (x runs along `-v`), the right face the plane `v = v0` (x runs along `+u`). */
export function makeWall(iso: Iso, side: Side, u0: number, v0: number, a: number, b: number, z0: number, h: number): Wall {
  const at = faceAt(side, u0, v0, b, z0);
  return { side, plane: planeOf(iso, at(0, 0), at(1, 0), at(0, 1)), len: side === 'left' ? b : a, h, lit: side === 'left', at };
}

/* ------------------------------------------------------------------------------------ */
/* Soft ground shadow without ctx.filter                                                  */
/* ------------------------------------------------------------------------------------ */

function grow(poly: readonly Vec2[], by: number): Vec2[] {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return poly.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / d) * by, y + ((y - cy) / d) * by];
  });
}

/** Stacked, slightly growing passes of one merged path: the rim fades out like a blur would. */
export function softShadow(ctx: Ctx2D, polys: readonly (readonly Vec2[])[], alpha = 0.36, color = '#1d160c'): void {
  const passes = [3.4, 2.4, 1.4, 0.4, -0.6];
  ctx.save();
  ctx.fillStyle = rgba(color, alpha / passes.length);
  for (const by of passes) {
    ctx.beginPath();
    for (const p of polys) tracePoly(ctx, grow(p, by), true);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------------------------ */
/* Rig: sorting, fitting, painting                                                        */
/* ------------------------------------------------------------------------------------ */

export interface Part {
  box: Box;
  paint(ctx: Ctx2D, iso: Iso): void;
  /** Screen points beyond the box corners that must stay inside the sprite (smoke, overhangs). */
  reach?(iso: Iso): readonly Vec2[];
}

interface Cast {
  foot: Box;
  height: number;
}

export interface Rig {
  add(part: Part): void;
  /** Ground shadow of a block of the given height standing on `foot`. */
  shadow(foot: Box, height: number): void;
  /** Painted after the shadow and before every part: dirt, paving and the like. `reach` lists the screen points it covers. */
  under(paint: (ctx: Ctx2D, iso: Iso) => void, reach?: (iso: Iso) => readonly Vec2[]): void;
  /** Sort the parts, shrink the picture if needed to fit the design box and paint it. `lean` shears the house sideways (px per px of height). */
  draw(ctx: Ctx2D, w: number, h: number, lean?: number): void;
}

const EPS = 0.6;

/** `a` lies behind `b` (further from the camera), so it must be painted first. */
function behind(a: Box, b: Box): boolean {
  return a.u0 >= b.u1 - EPS || a.v0 >= b.v1 - EPS;
}

/** Painter's order of boxes on the grid; unrelated parts keep the order in which they were added. */
export function sortParts(parts: readonly Part[]): Part[] {
  const n = parts.length;
  const before: boolean[][] = parts.map((a) =>
    parts.map((b) => {
      if (a === b) return false;
      const ab = behind(a.box, b.box);
      const ba = behind(b.box, a.box);
      if (ab !== ba) return ab;
      return !ab && a.box.z1 <= b.box.z0 + EPS && b.box.z1 > a.box.z1;
    }),
  );
  const done = new Array<boolean>(n).fill(false);
  const out: Part[] = [];
  while (out.length < n) {
    let pick = -1;
    for (let i = 0; i < n && pick < 0; i++) {
      if (done[i]) continue;
      if (parts.every((_, j) => done[j] || j === i || !before[j]![i])) pick = i;
    }
    if (pick < 0) pick = done.indexOf(false);
    done[pick] = true;
    out.push(parts[pick]!);
  }
  return out;
}

interface Under {
  paint(ctx: Ctx2D, iso: Iso): void;
  reach?(iso: Iso): readonly Vec2[];
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export function createRig(): Rig {
  const parts: Part[] = [];
  const casts: Cast[] = [];
  const unders: Under[] = [];
  return {
    add: (part) => void parts.push(part),
    shadow: (foot, height) => void casts.push({ foot, height }),
    under: (paint, reach) => void unders.push({ paint, reach }),
    draw(ctx, w, h, lean = 0) {
      const iso = makeIso(0, 0);
      const shadows = casts.map((c) => shadowOf(boxFootprint(iso, c.foot.u0, c.foot.v0, c.foot.u1 - c.foot.u0, c.foot.v1 - c.foot.v0), c.height, 0.34));
      const pts: Vec2[] = unders.flatMap((u) => u.reach?.(iso) ?? []);
      let base = -Infinity;
      for (const p of parts) {
        for (const c of boxCorners(p.box)) {
          const q = iso(c[0], c[1], c[2]);
          pts.push(q);
          if (c[2] <= p.box.z0 + 0.01 && p.box.z0 <= 0.01 && q[1] > base) base = q[1];
        }
        pts.push(...(p.reach?.(iso) ?? []));
      }
      if (!Number.isFinite(base)) base = Math.max(...pts.map((q) => q[1]));
      const xs = pts.map((q) => q[0] + lean * (base - q[1]));
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...pts.map((q) => q[1]));
      const maxY = Math.max(...pts.map((q) => q[1]));
      const anchorY = h * 0.92;
      const pad = 2.5;
      const s = Math.min(1, (w - 2 * pad) / (maxX - minX), (anchorY - pad) / (base - minY), maxY > base ? (h - anchorY - 1) / (maxY - base) : 1);
      const tx = w / 2 - (s * (minX + maxX)) / 2;
      const ty = anchorY - s * base;
      // Shadows are painted in sprite space and kept inside the box instead of shrinking the house.
      softShadow(ctx, shadows.map((poly) => poly.map(([x, y]): Vec2 => [clamp(s * x + tx, 2, w - 2), clamp(s * y + ty, 2, h - 1.5)])));
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(s, s);
      if (lean) ctx.transform(1, 0, -lean, 1, lean * base, 0);
      for (const u of unders) u.paint(ctx, iso);
      for (const p of sortParts(parts)) p.paint(ctx, iso);
      ctx.restore();
    },
  };
}
