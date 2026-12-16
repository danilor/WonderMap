import { mix, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape, traceSmooth } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Bounds } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, LINE, oval, paintPoly, speckle, TO_LIGHT } from './creature-fiend-paint';

/** Rock of the stone giant and of boulders: inked slabs with a lit facet, cracks and caps of moss. */

export interface SlabStyle {
  color: string;
  /** Number of corners (default 7). */
  sides?: number;
  /** Turns the slab, in radians. */
  rot?: number;
  /** Colour of a cap of moss along the top edge. */
  moss?: string;
  line?: number;
}

/** A cap of moss: a row of lumps centred on `(x, y)` and `w` wide, merged into one inked cushion with a few sprigs on top. */
function drawMossCap(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, color: string): void {
  const n = Math.max(3, Math.round(w / 4));
  const lumps = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1) - 0.5;
    const r = w * rand.range(0.11, 0.17);
    return { x: x + t * w, y: y - (1 - Math.abs(t) * 2) * w * 0.07 + rand.range(-0.8, 0.8), r };
  });
  const outlines = lumps.map((l) => oval(l.x, l.y, l.r * 1.2, l.r, 10));
  const t = shades(color);
  for (const o of outlines) shape(ctx, o, { fill: INK, stroke: INK, width: LINE * 1.6, smooth: true });
  ctx.save();
  ctx.beginPath();
  for (const o of outlines) traceSmooth(ctx, o, true);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(x - w, y - w, w * 2, w * 2);
  ctx.fillStyle = linearGradient(ctx, 0, y - w * 0.2, 0, y + w * 0.16, [[0, rgba(t.highlight, 0.4)], [0.5, rgba(t.base, 0)], [1, rgba(t.deep, 0.5)]]);
  ctx.fillRect(x - w, y - w, w * 2, w * 2);
  for (const l of lumps) ellipse(ctx, l.x - l.r * 0.35, l.y - l.r * 0.35, l.r * 0.5, l.r * 0.34, { fill: rgba(mix(color, '#e6f0a8', 0.5), 0.55) });
  speckle(ctx, rand, { minX: x - w / 2, minY: y - w * 0.12, maxX: x + w / 2, maxY: y + w * 0.1, w, h: w * 0.22 }, Math.round(w / 3), rgba(t.deep, 0.6), [0.3, 0.6]);
  ctx.restore();
  for (const l of lumps) if (rand.chance(0.6)) line(ctx, [[l.x, l.y - l.r * 0.8], [l.x + rand.range(-1.2, 1.6), l.y - l.r * 1.7]], mix(color, INK, 0.45), 1.1);
}

/** Mottled facets and a few cracks over a rocky surface `b`: paint it inside a clipped part. */
export function rockMarks(ctx: Ctx2D, rand: Rng, b: Bounds, color: string): void {
  const t = shades(color);
  const n = Math.round((b.w * b.h) / 55);
  for (let i = 0; i < n; i++) {
    const x = rand.range(b.minX, b.maxX);
    const y = rand.range(b.minY, b.maxY);
    const r = rand.range(3, 7);
    const a = rand.range(0, TAU);
    const corner = (k: number, s: number): Vec2 => [x + Math.cos(a + k) * r * s, y + Math.sin(a + k) * r * s];
    shape(ctx, [corner(0, 1), corner(2.2, 0.9), corner(4.2, 1.1)], { fill: rgba(i % 2 ? t.highlight : t.deep, 0.27) });
  }
  for (let i = 0; i < Math.ceil(n / 5); i++) {
    const x = rand.range(b.minX, b.maxX);
    const y = rand.range(b.minY, b.maxY);
    const a = rand.range(0, TAU);
    const len = rand.range(4, 8);
    const mid: Vec2 = [x + Math.cos(a) * len, y + Math.sin(a) * len];
    line(ctx, [[x, y], mid, [mid[0] + Math.cos(a + 0.9) * len * 0.8, mid[1] + Math.sin(a + 0.9) * len * 0.8]], rgba(INK, 0.45), 0.8);
  }
}

/** Patches of moss crowding the top of a part `b`, for a mossy hide: paint it inside a clipped part. */
export function mossMarks(ctx: Ctx2D, rand: Rng, b: Bounds, color: string): void {
  const t = shades(color);
  const n = Math.round((b.w * b.h) / 120);
  for (let i = 0; i < n; i++) {
    const r = rand.range(2.4, 4.6);
    ellipse(ctx, rand.range(b.minX, b.maxX), b.minY + Math.abs(rand.gauss()) * b.h * 0.2, r * 1.3, r, { fill: rgba(i % 3 ? color : t.light, 0.9) });
  }
  speckle(ctx, rand, b, n * 2, rgba(t.deep, 0.55), [0.3, 0.7]);
}

/** A slab of rock around `(cx, cy)`: jagged polygon, one lit and one shaded facet, a crack, grit and an optional moss cap. */
export function drawSlab(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, o: SlabStyle): void {
  const n = o.sides ?? 7;
  const rot = o.rot ?? 0;
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rot;
    const k = rand.range(0.82, 1.08);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  // The facets whose outward normal faces the light the most and the least.
  const facing = pts.map((p, i) => {
    const q = pts[(i + 1) % n]!;
    const mx = (p[0] + q[0]) / 2 - cx;
    const my = (p[1] + q[1]) / 2 - cy;
    return (mx * TO_LIGHT[0] + my * TO_LIGHT[1]) / (Math.hypot(mx, my) || 1);
  });
  const lit = facing.indexOf(Math.max(...facing));
  const dark = facing.indexOf(Math.min(...facing));
  const t = shades(o.color);
  const core: Vec2 = [cx + rx * 0.08, cy + ry * 0.1];
  const facet = (i: number, color: string): void => shape(ctx, [pts[i]!, pts[(i + 1) % n]!, core], { fill: color });
  paintPoly(ctx, pts, o.color, {
    line: o.line ?? LINE,
    sharp: true,
    marks: (b) => speckle(ctx, rand, b, Math.round(rx), rgba(t.deep, 0.5), [0.4, 0.8], 0.7),
    detail: () => {
      facet(lit, rgba(t.highlight, 0.34));
      facet(dark, rgba(t.deep, 0.3));
      const from = pts[(dark + 2) % n]!;
      line(ctx, [from, [(from[0] + core[0]) / 2 + 1.5, (from[1] + core[1]) / 2 - 1], core], rgba(INK, 0.5), 0.9);
    },
  });
  if (o.moss) drawMossCap(ctx, rand, cx - rx * 0.1, cy - ry * 0.82, rx * 1.1, o.moss);
}
