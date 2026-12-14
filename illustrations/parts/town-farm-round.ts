import { rgba } from '../kit/colors';
import { clipped, ellipse, linearGradient, radialGradient, shades, shape } from '../kit/draw';
import type { Shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';

/**
 * Round farm buildings: a drum (silo, tower, dovecote) with a surface and a cone or dome on top. Everything is
 * addressed by (height, t), where t runs over the visible front half of a ring from the left edge (0) to the right (1).
 */

/** Vertical radius of a ground circle relative to its horizontal radius. */
export const FLAT = 0.5;

export type Surface = 'stone' | 'brick' | 'planks' | 'plaster';

export interface Drum {
  /** Centre of the foot. */
  x: number;
  y: number;
  /** Radius of the foot and of the top. */
  r0: number;
  r1: number;
  h: number;
  color: string;
  surface: Surface;
  /** Iron hoops, as fractions of the height. */
  hoops?: readonly number[];
}

export const radiusAt = (d: Drum, z: number): number => d.r0 + ((d.r1 - d.r0) * z) / d.h;

export function ringPt(d: Drum, z: number, t: number): Vec2 {
  const r = radiusAt(d, z);
  const a = t * Math.PI;
  return [d.x - Math.cos(a) * r, d.y - z + Math.sin(a) * r * FLAT];
}

export function ringArc(d: Drum, z: number, t0 = 0, t1 = 1, steps = 16): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => ringPt(d, z, t0 + ((t1 - t0) * i) / steps));
}

const frontArc = (x: number, y: number, r: number, steps = 16): Vec2[] =>
  Array.from({ length: steps + 1 }, (_, i): Vec2 => {
    const a = (i / steps) * Math.PI;
    return [x - Math.cos(a) * r, y + Math.sin(a) * r * FLAT];
  });

function courses(ctx: Ctx2D, d: Drum, t: Shades, rand: Rng, rowH: number, blockW: number, tint: number): void {
  let z = 0;
  for (let row = 0; z < d.h - 0.5; row++) {
    const z1 = Math.min(d.h, z + rowH * rand.range(0.85, 1.2));
    const n = Math.max(4, Math.round((Math.PI * radiusAt(d, (z + z1) / 2)) / blockW));
    const off = row % 2 ? 0.5 : 0;
    for (let i = -1; i < n; i++) {
      const a = Math.max(0, (i + off) / n);
      const b = Math.min(1, (i + 1 + off) / n);
      if (b <= a) continue;
      const quad = [ringPt(d, z, a), ringPt(d, z, b), ringPt(d, z1, b), ringPt(d, z1, a)];
      shape(ctx, quad, { fill: rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0, tint)), stroke: rgba(t.deep, 0.55), width: 0.5 });
    }
    z = z1;
  }
}

function staves(ctx: Ctx2D, d: Drum, t: Shades, rand: Rng): void {
  const n = Math.max(8, Math.round(d.r0 * 0.95));
  for (let k = 0; k < n; k++) {
    const a = k / n;
    const b = (k + 1) / n;
    shape(ctx, [ringPt(d, 0, a), ringPt(d, 0, b), ringPt(d, d.h, b), ringPt(d, d.h, a)], { fill: rgba(rand.chance(0.5) ? t.deep : t.highlight, rand.range(0.03, 0.17)) });
    if (k) shape(ctx, [ringPt(d, 0, a), ringPt(d, d.h, a)], { stroke: rgba(t.deep, 0.5), width: 0.55, closed: false });
    if (rand.chance(0.22)) {
      const [x, y] = ringPt(d, rand.range(4, d.h - 4), (a + b) / 2);
      ellipse(ctx, x, y, 0.6, 1.3, { stroke: rgba(t.deep, 0.55), width: 0.5 });
    }
  }
}

function plaster(ctx: Ctx2D, d: Drum, t: Shades, rand: Rng): void {
  for (let i = 0; i < 9; i++) {
    const [x, y] = ringPt(d, rand.range(0, d.h), rand.range(0.1, 0.9));
    ellipse(ctx, x, y, rand.range(2, 6), rand.range(3, 9), { fill: rgba(rand.chance(0.5) ? t.deep : t.highlight, rand.range(0.05, 0.13)) });
  }
  for (let i = 0; i < 4; i++) {
    const t0 = rand.range(0.15, 0.85);
    const z = rand.range(d.h * 0.2, d.h * 0.9);
    const p = ringPt(d, z, t0);
    shape(ctx, [p, [p[0] + rand.range(-2, 2), p[1] + 3], [p[0] + rand.range(-3, 3), p[1] + 7]], { stroke: rgba(t.deep, 0.5), width: 0.5, closed: false });
  }
}

function hoop(ctx: Ctx2D, d: Drum, f: number): void {
  const z = d.h * f;
  const arc = ringArc(d, z);
  shape(ctx, arc, { stroke: INK, width: 2.3, closed: false });
  shape(ctx, arc, { stroke: '#6d7075', width: 1.3, closed: false });
  shape(ctx, ringArc(d, z + 0.3, 0.06, 0.4, 6), { stroke: rgba('#ffffff', 0.4), width: 0.5, closed: false });
}

/** A cylinder or tapered tower standing on the ground. */
export function drum(ctx: Ctx2D, d: Drum, rand: Rng): void {
  const t = shades(d.color);
  const out = [...ringArc(d, 0), ...ringArc(d, d.h).reverse()];
  const R = Math.max(d.r0, d.r1);
  shape(ctx, out, {
    fill: linearGradient(ctx, d.x - R, 0, d.x + R, 0, [[0, t.highlight], [0.2, t.light], [0.5, t.base], [0.82, t.shade], [1, t.deep]]),
  });
  clipped(ctx, out, () => {
    if (d.surface === 'planks') staves(ctx, d, t, rand);
    else if (d.surface === 'plaster') plaster(ctx, d, t, rand);
    else courses(ctx, d, t, rand, d.surface === 'brick' ? 3.1 : 6.4, d.surface === 'brick' ? 4.4 : 8, d.surface === 'brick' ? 0.1 : 0.2);
    ctx.fillStyle = linearGradient(ctx, 0, d.y + 3, 0, d.y - d.h * 0.3, [rgba(t.deep, 0.45), rgba(t.deep, 0)]);
    ctx.fillRect(d.x - R, d.y - d.h, R * 2, d.h + 8);
  });
  d.hoops?.forEach((f) => hoop(ctx, d, f));
  shape(ctx, out, { stroke: INK, width: 1.1 });
}

export type CapCover = 'tile' | 'shingle' | 'slate' | 'thatch' | 'metal' | 'plank';

export interface Cap {
  /** Centre of the ring the cap stands on. */
  x: number;
  y: number;
  /** Radius of that ring, overhang included. */
  r: number;
  h: number;
  color: string;
  cover: CapCover;
}

/** Point on the cap's surface: k from the base ring (0) to the tip (1). */
function capPt(c: Cap, dome: boolean, k: number, t: number): Vec2 {
  const rr = dome ? c.r * Math.cos((k * Math.PI) / 2) : c.r * (1 - k);
  const z = dome ? c.h * Math.sin((k * Math.PI) / 2) : c.h * k;
  const a = t * Math.PI;
  return [c.x - Math.cos(a) * rr, c.y - z + Math.sin(a) * rr * FLAT];
}

function capCover(ctx: Ctx2D, c: Cap, dome: boolean, t: Shades, rand: Rng): void {
  const pt = (k: number, u: number): Vec2 => capPt(c, dome, k, u);
  const rows = c.cover === 'metal' ? 0 : Math.max(4, Math.round(c.h / (c.cover === 'thatch' ? 4.5 : c.cover === 'slate' ? 3.2 : 4)));
  const ticks = Math.max(5, Math.round(c.r / (c.cover === 'tile' ? 2.6 : 3.2)));
  ctx.lineWidth = 0.55;
  for (let i = 0; i < rows; i++) {
    const k0 = i / rows;
    const k1 = (i + 1) / rows;
    if (c.cover === 'thatch') {
      for (let j = 0; j < ticks; j++) {
        const u = (j + rand.range(0, 1)) / ticks;
        shape(ctx, [pt(k0, u), pt(k1 + 0.02, u + rand.range(-0.02, 0.02))], { stroke: rgba(rand.chance(0.5) ? t.deep : t.highlight, 0.4), width: 0.7, closed: false });
      }
    } else {
      const n = Math.max(4, Math.round(ticks * (1 - k0 * 0.8)));
      for (let j = 0; j <= n; j++) {
        const u = (j + (i % 2 ? 0.5 : 0)) / n;
        if (u > 1) continue;
        shape(ctx, [pt(k0, u), pt(k1, u)], { stroke: rgba(t.deep, 0.45), width: 0.5, closed: false });
        if (rand.chance(0.3)) shape(ctx, [pt(k0, u), pt(k1, u), pt(k1, u + 0.05), pt(k0, u + 0.05)], { fill: rgba(t.highlight, 0.12) });
      }
    }
    const arc = Array.from({ length: 12 }, (_, j) => pt(k1, j / 11));
    shape(ctx, arc, { stroke: rgba(t.deep, c.cover === 'thatch' ? 0.5 : 0.7), width: c.cover === 'thatch' ? 0.9 : 0.6, closed: false });
  }
  if (c.cover === 'metal') {
    for (let j = 1; j < 10; j++) shape(ctx, [pt(0, j / 10), pt(1, j / 10)], { stroke: rgba(t.deep, 0.4), width: 0.5, closed: false });
  }
}

function capOutline(c: Cap, dome: boolean): Vec2[] {
  const side = (t: number): Vec2[] => Array.from({ length: 10 }, (_, i) => capPt(c, dome, i / 9, t));
  return [...side(0), ...side(1).reverse().slice(1), ...frontArc(c.x, c.y, c.r).reverse()];
}

/** A cone (`dome` false) or a dome standing on the ring (x, y, r). */
export function cap(ctx: Ctx2D, c: Cap, dome: boolean, rand: Rng): void {
  const t = shades(c.color);
  const out = capOutline(c, dome);
  const rim = frontArc(c.x, c.y, c.r);
  const th = c.cover === 'thatch' ? 2.4 : 1.6;
  shape(ctx, [...rim, ...rim.map((p): Vec2 => [p[0], p[1] + th]).reverse()], { fill: t.deep, stroke: INK, width: 0.9 });
  shape(ctx, out, {
    fill: linearGradient(ctx, c.x - c.r, 0, c.x + c.r, 0, [[0, t.highlight], [0.25, t.light], [0.55, t.base], [0.85, t.shade], [1, t.deep]]),
  });
  clipped(ctx, out, () => {
    capCover(ctx, c, dome, t, rand);
    if (dome || c.cover === 'metal') {
      ctx.fillStyle = radialGradient(ctx, c.x - c.r * 0.38, c.y - c.h * 0.6, 0, c.r * 0.55, [rgba('#ffffff', 0.4), rgba('#ffffff', 0)]);
      ctx.fillRect(c.x - c.r, c.y - c.h - 2, c.r * 2, c.h + 4);
    }
  });
  shape(ctx, out, { stroke: INK, width: 1.1 });
}

/** Ball-and-spike finial or a flagged pole on top of a roof. */
export function finial(ctx: Ctx2D, x: number, y: number, h: number, color: string, flag?: string): void {
  shape(ctx, [[x, y], [x, y - h]], { stroke: INK, width: 1.7, closed: false });
  shape(ctx, [[x, y], [x, y - h]], { stroke: '#5b5148', width: 0.8, closed: false });
  if (flag) shape(ctx, [[x, y - h], [x + 6.5, y - h + 1.6], [x, y - h + 3.4]], { fill: flag, stroke: INK, width: 0.6 });
  else ellipse(ctx, x, y - h, 1.5, 1.5, { fill: color, stroke: INK, width: 0.7 });
}

/** Arched door standing on (x, y). */
export function archDoor(ctx: Ctx2D, x: number, y: number, w: number, h: number, wood: string, frame: string): void {
  const r = w / 2;
  const arch = (e: number): Vec2[] => [
    [x - r - e, y],
    [x - r - e, y - h + r],
    ...Array.from({ length: 7 }, (_, i): Vec2 => {
      const a = Math.PI - (i / 6) * Math.PI;
      return [x + Math.cos(a) * (r + e), y - h + r - Math.sin(a) * (r + e)];
    }),
    [x + r + e, y],
  ];
  shape(ctx, arch(1.3), { fill: frame, stroke: INK, width: 0.8 });
  shape(ctx, arch(0), { fill: wood, stroke: INK, width: 0.7 });
  const t = shades(wood);
  clipped(ctx, arch(0), () => {
    for (let i = 1; i < 4; i++) shape(ctx, [[x - r + (w * i) / 4, y - h], [x - r + (w * i) / 4, y]], { stroke: rgba(t.deep, 0.7), width: 0.6, closed: false });
    shape(ctx, [[x - r, y - h * 0.3], [x + r, y - h * 0.3]], { stroke: rgba(t.deep, 0.8), width: 0.9, closed: false });
  });
  ellipse(ctx, x + r * 0.45, y - h * 0.42, 0.8, 0.8, { fill: '#3a2d1f' });
}

/** Small dark opening with a lighter frame; `lit` fills it with a warm glow. */
export function slit(ctx: Ctx2D, x: number, y: number, w: number, h: number, frame: string, lit = false): void {
  shape(ctx, [[x - w / 2 - 1, y], [x - w / 2 - 1, y - h - 1], [x + w / 2 + 1, y - h - 1], [x + w / 2 + 1, y]], { fill: frame, stroke: INK, width: 0.6 });
  shape(ctx, [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], { fill: lit ? '#e2b865' : '#1f150e' });
}

/** Mushroom-shaped stone, `h` tall and `w` across its cap, that carries a granary or a hutch above the damp and the mice. */
export function staddle(ctx: Ctx2D, x: number, y: number, h: number, w: number, color = '#a8a090'): void {
  const t = shades(color);
  const stem = w * 0.5;
  const neck = h * 0.8;
  shape(ctx, [[x - stem, y], [x - stem * 0.74, y - neck], [x + stem * 0.74, y - neck], [x + stem, y]], {
    fill: linearGradient(ctx, x - stem, 0, x + stem, 0, [t.light, t.base, t.deep]),
    stroke: INK,
    width: 0.8,
  });
  const rim = Array.from({ length: 9 }, (_, i): Vec2 => {
    const a = (i / 8) * Math.PI;
    return [x - Math.cos(a) * w, y - h * 0.8 + Math.sin(a) * w * FLAT];
  });
  shape(ctx, [[x - w, y - h], ...rim, [x + w, y - h]], { fill: linearGradient(ctx, x - w, 0, x + w, 0, [t.light, t.base, t.shade]), stroke: INK, width: 0.8 });
  ellipse(ctx, x, y - h, w, w * FLAT, { fill: t.light, stroke: INK, width: 0.8 });
}
