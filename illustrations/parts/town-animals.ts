import { parseColor, rgba, rgbToHsl } from '../kit/colors';
import { defineSymbol } from '../kit/define';
import { dot, linearGradient, rect, shades, shape, traceSmooth } from '../kit/draw';
import { bounds, clamp, type Bounds } from '../kit/math';
import { blob } from '../kit/shapes';
import type { Ctx2D, Rng, SymbolDef, Vec2 } from '../kit/types';

/** Warm dark ink shared by the town animals. */
export const INK = '#2a2015';

/** Room between the feet of an animal and the bottom edge of its box: the ground shadow lives there. */
export const FEET = 5;

/** A town animal as a symbol: on land, never rotated (the editor flips it), anchored where it stands. */
export function animalSymbol(def: Omit<SymbolDef, 'category' | 'layer' | 'placement' | 'rotatable'>): SymbolDef {
  return defineSymbol({ category: 'animals', layer: 'object', placement: 'land', rotatable: false, anchor: [0.5, Math.round((1 - FEET / def.size[1]) * 1000) / 1000], ...def });
}

/**
 * A drawing frame for an animal or one of its parts. Local coordinates face right, the ground is y = 0 and up is
 * negative. The frame maps them into the design box (mirrored when the animal faces left), so light and shade are
 * painted in screen space and the light stays on the top-left whichever way the animal looks.
 */
export interface Pen {
  ctx: Ctx2D;
  rand: Rng;
  /** Design-box position of the local origin and the images of the local x and y unit vectors. */
  ox: number;
  oy: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** Size factor: lengths scale with it, the ink keeps its width. */
  k: number;
  ink: string;
  inkW: number;
}

export interface PenOptions {
  x: number;
  y: number;
  /** +1 faces right (default), -1 faces left. */
  dir?: 1 | -1;
  k?: number;
  inkW?: number;
}

export function makePen(ctx: Ctx2D, rand: Rng, o: PenOptions): Pen {
  const k = o.k ?? 1;
  return { ctx, rand, ox: o.x, oy: o.y, ax: (o.dir ?? 1) * k, ay: 0, bx: 0, by: k, k, ink: INK, inkW: o.inkW ?? 1 };
}

export const pt = (p: Pen, x: number, y: number): Vec2 => [p.ox + p.ax * x + p.bx * y, p.oy + p.ay * x + p.by * y];
export const mapPts = (p: Pen, list: readonly Vec2[]): Vec2[] => list.map(([x, y]) => pt(p, x, y));

/** A frame for a part that hangs off this one: origin at `(x, y)`, turned by `rot`, optionally mirrored left to right. */
export function child(p: Pen, x: number, y: number, rot = 0, mirror = false): Pen {
  const [ox, oy] = pt(p, x, y);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const m = mirror ? -1 : 1;
  const [ex, ey, fx, fy] = [c * m, s, -s * m, c];
  return { ...p, ox, oy, ax: p.ax * ex + p.bx * ey, ay: p.ay * ex + p.by * ey, bx: p.ax * fx + p.bx * fy, by: p.ay * fx + p.by * fy };
}

/** The same frame at another size (heads of calves, bulls, donkeys). */
export const scaled = (p: Pen, s: number): Pen => (s === 1 ? p : { ...p, ax: p.ax * s, ay: p.ay * s, bx: p.bx * s, by: p.by * s, k: p.k * s });

/** Local polygon of a leaf (ears, wings, feathers) growing from `base` along `angle`. */
export function leaf(base: Vec2, angle: number, len: number, wid: number, belly = 0.4): Vec2[] {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const at = (along: number, side: number): Vec2 => [base[0] + dx * along - dy * side, base[1] + dy * along + dx * side];
  return [at(0, -wid * 0.28), at(len * belly, -wid * 0.5), at(len, 0), at(len * belly, wid * 0.5), at(0, wid * 0.28)];
}

/** Local polygon of an ellipse. */
export function oval(cx: number, cy: number, rx: number, ry: number, n = 14, rot = 0): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
}

/* ------------------------------------------------------------------------------------ */
/* Painting: one outline around a group of parts, soft light from the top-left          */
/* ------------------------------------------------------------------------------------ */

export interface MassStyle {
  base: string;
  /** Coat markings, painted inside the outline before the light. */
  marks?: () => void;
  /** Painted last inside the outline (rim light, creases). */
  detail?: () => void;
  /** Local y of the line where the belly shade starts (default: three quarters of the way down). */
  belly?: number;
  /** Strength of light and shade (1 = default). */
  relief?: number;
  /** Ink width multiplier. */
  line?: number;
}

const signedArea = (poly: readonly Vec2[]): number => {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
};

/** Soft light and shade over a clipped region: lit back and left, cool shaded belly and right side. */
function relief(ctx: Ctx2D, b: Bounds, base: string, belly: number, amount: number): void {
  const t = shades(base);
  const low = clamp(belly, 0.68, 0.95);
  const down = linearGradient(ctx, b.minX + b.w * 0.3, b.minY, b.minX + b.w * 0.6, b.maxY, [
    [0, rgba(t.highlight, 0.5 * amount)],
    [0.25, rgba(t.light, 0.16 * amount)],
    [0.5, rgba(t.base, 0)],
    [low - 0.14, rgba(t.shade, 0.08 * amount)],
    [low, rgba(t.shade, 0.32 * amount)],
    [1, rgba(t.deep, 0.4 * amount)],
  ]);
  rect(ctx, b.minX - 1, b.minY - 1, b.w + 2, b.h + 2, { fill: down });
  const across = linearGradient(ctx, b.minX, 0, b.maxX, 0, [
    [0, rgba(t.highlight, 0.2 * amount)],
    [0.45, rgba(t.base, 0)],
    [1, rgba(t.deep, 0.26 * amount)],
  ]);
  rect(ctx, b.minX - 1, b.minY - 1, b.w + 2, b.h + 2, { fill: across });
}

/** Paints local polygons as ONE merged silhouette: a single ink outline, a flat coat, markings, then light. */
export function paintMass(p: Pen, polys: readonly (readonly Vec2[])[], st: MassStyle): void {
  const { ctx } = p;
  const mapped = polys.map((poly) => {
    const m = mapPts(p, poly);
    return signedArea(m) < 0 ? m.reverse() : m;
  });
  const w = p.inkW * (st.line ?? 1);
  for (const m of mapped) shape(ctx, m, { fill: p.ink, stroke: p.ink, width: w * 2, smooth: true });
  const b = bounds(mapped.flat());
  ctx.save();
  ctx.beginPath();
  for (const m of mapped) traceSmooth(ctx, m, true);
  ctx.clip();
  rect(ctx, b.minX - 1, b.minY - 1, b.w + 2, b.h + 2, { fill: st.base });
  st.marks?.();
  const bellyAt = st.belly === undefined ? 0.78 : (pt(p, 0, st.belly)[1] - b.minY) / Math.max(1, b.h);
  relief(ctx, b, st.base, bellyAt, st.relief ?? 1);
  st.detail?.();
  ctx.restore();
}

/** A small ink-outlined part (an ear, a comb, a hoof) with default light. */
export function sticker(p: Pen, poly: readonly Vec2[], base: string, o: { relief?: number; line?: number } = {}): void {
  paintMass(p, [poly], { base, relief: o.relief ?? 0.8, line: o.line });
}

/** A flat filled local polygon without outline (details painted inside a mass). */
export function fillPoly(p: Pen, poly: readonly Vec2[], fill: string, alpha?: number): void {
  shape(p.ctx, mapPts(p, poly), { fill, smooth: true, alpha });
}

/** Thin stroke through local points (creases, rim light, whiskers). */
export function stroke(p: Pen, list: readonly Vec2[], color: string, width: number, alpha?: number): void {
  shape(p.ctx, mapPts(p, list), { stroke: color, width: width * Math.max(0.7, p.k), closed: false, smooth: list.length > 2, alpha });
}

/** The eye: a dark bead with a tiny glint. */
export function eye(p: Pen, x: number, y: number, r = 0.9): void {
  const [sx, sy] = pt(p, x, y);
  dot(p.ctx, sx, sy, r * p.k, '#1b130d');
  dot(p.ctx, sx - r * p.k * 0.3, sy - r * p.k * 0.35, r * p.k * 0.32, 'rgba(255,248,232,0.9)');
}

/** A small round dot in local units. */
export function bead(p: Pen, x: number, y: number, r: number, color: string): void {
  const [sx, sy] = pt(p, x, y);
  dot(p.ctx, sx, sy, r * p.k, color);
}

const isDark = (c: string): boolean => rgbToHsl(parseColor(c))[2] < 0.3;

/** The eye of a creature with this face colour: dark faces get a pale ring so the pupil still shows. */
export function eyeOn(p: Pen, x: number, y: number, r: number, face: string): void {
  if (isDark(face)) {
    bead(p, x, y, r * 1.3, '#d8c9a2');
    eye(p, x + 0.05, y, r * 0.8);
  } else eye(p, x, y, r);
}

/* ------------------------------------------------------------------------------------ */
/* Coat markings                                                                        */
/* ------------------------------------------------------------------------------------ */

/** The part of the animal (in local units) a marking may cover. */
export interface Area {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Paints coat markings; called inside the clipped outline, so anything spilling over is cut off. */
export type Marking = (p: Pen, a: Area, salt: string) => void;

export interface PatchOptions {
  color: string;
  count: number;
  /** Radius range in local units. */
  size: readonly [number, number];
  /** Height / width of a patch. */
  squash?: number;
}

/** Large irregular patches (cow, goat, pig, pinto horse, tabby blotches). */
export function patches(o: PatchOptions): Marking {
  return (p, a, salt) => {
    const rand = p.rand.fork(`patch-${salt}`);
    for (let i = 0; i < o.count; i++) {
      const rx = rand.range(o.size[0], o.size[1]);
      const ry = rx * (o.squash ?? 0.8) * rand.range(0.8, 1.2);
      const [cx, cy] = pt(p, rand.range(a.x0, a.x1), rand.range(a.y0, a.y1));
      const poly = blob(rand, cx, cy, rx * p.k, ry * p.k, { points: 12, jitter: 0.16, lobes: 3, lobeAmp: 0.16, rotation: rand.range(-0.5, 0.5) });
      shape(p.ctx, poly, { fill: o.color, smooth: true });
    }
  };
}

/** Several markings painted one after the other. */
export const together = (...list: Marking[]): Marking => (p, a, salt) => list.forEach((m) => m(p, a, salt));

export interface SpeckleOptions {
  color: string;
  count: number;
  /** Radius range in local units. */
  size: readonly [number, number];
  alpha?: number;
}

/** Many small spots: dapples, roan hair, freckles. */
export function speckles(o: SpeckleOptions): Marking {
  return (p, a, salt) => {
    const rand = p.rand.fork(`speckle-${salt}`);
    const { ctx } = p;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.fillStyle = o.color;
    ctx.beginPath();
    for (let i = 0; i < o.count; i++) {
      const [x, y] = pt(p, rand.range(a.x0, a.x1), rand.range(a.y0, a.y1));
      const r = rand.range(o.size[0], o.size[1]) * p.k;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  };
}

/** A horizontal band between two local heights with a ragged top edge: socks, stockings, a pale belly. */
export function band(color: string, y0: number, y1: number): Marking {
  return (p, _a, salt) => {
    const rand = p.rand.fork(`band-${salt}`);
    const pts: Vec2[] = [[-90, y1], [-90, y0]];
    for (let x = -60; x <= 60; x += 3) pts.push([x, y0 + rand.range(-0.8, 0.8)]);
    pts.push([90, y0], [90, y1]);
    shape(p.ctx, mapPts(p, pts), { fill: color });
  };
}

/** A vertical band with ragged edges between two local x positions: the belt of a belted cow or pig. */
export function belt(color: string, x0: number, x1: number): Marking {
  return (p, _a, salt) => {
    const rand = p.rand.fork(`belt-${salt}`);
    const left: Vec2[] = [];
    const right: Vec2[] = [];
    for (let y = -42; y <= 6; y += 3) {
      left.push([x0 + rand.range(-0.7, 0.7), y]);
      right.push([x1 + rand.range(-0.7, 0.7), y]);
    }
    shape(p.ctx, mapPts(p, [...left, ...right.reverse()]), { fill: color });
  };
}

/** One soft oval of another colour: a bib, a rump patch, a mask. */
export const spot = (color: string, x: number, y: number, rx: number, ry: number, rot = 0, alpha?: number): Marking => (p) => fillPoly(p, oval(x, y, rx, ry, 12, rot), color, alpha);
