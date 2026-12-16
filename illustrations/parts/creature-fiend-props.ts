import { rgba } from '../kit/colors';
import { ellipse, line, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { bump, INK, LINE, oval, paintPoly, scratches, tube } from './creature-fiend-paint';

/** Hand-held things of the brutes: clubs, axes, bones and sacks. Each is drawn at a given grip or butt point. */

/** Point `len` px from `p` along `angle`. */
const along = (p: Vec2, angle: number, len: number): Vec2 => [p[0] + Math.cos(angle) * len, p[1] + Math.sin(angle) * len];

export interface ClubStyle {
  /** Wood colour. */
  wood: string;
  /** Length from the grip to the tip, and the width of the fat end. */
  len: number;
  head: number;
  /** Iron studs in the head. */
  studs?: boolean;
}

/** A knobbly club held at `grip`, pointing along `angle`. */
export function drawClub(ctx: Ctx2D, rand: Rng, grip: Vec2, angle: number, o: ClubStyle): void {
  const t = shades(o.wood);
  const pommel = along(grip, angle, -o.len * 0.16);
  const shaft = along(grip, angle, o.len * 0.45);
  const neck = along(grip, angle, o.len * 0.72);
  const tip = along(grip, angle, o.len);
  tube(ctx, [pommel, grip, shaft, neck, tip], [6.5, 5.5, 8, o.head, o.head * 0.82], o.wood, {
    relief: 0.9,
    marks: (b) => scratches(ctx, rand, b, 14, o.len * 0.16, angle, rgba(t.deep, 0.5), 0.8),
  });
  for (let i = 0; i < 2; i++) {
    const [kx, ky] = along(grip, angle, o.len * (0.5 + i * 0.28));
    ellipse(ctx, kx + 1, ky - 1, 1.6, 1, { fill: rgba(t.deep, 0.8), rotation: angle });
  }
  if (o.studs) {
    for (const [d, side] of [[0.78, 1], [0.88, -1], [0.95, 1], [0.7, -1]] as const) {
      const [sx, sy] = along(grip, angle, o.len * d);
      const n: Vec2 = [-Math.sin(angle) * side, Math.cos(angle) * side];
      bump(ctx, sx + n[0] * o.head * 0.28, sy + n[1] * o.head * 0.28, 2, '#9a958c');
    }
  }
}

export interface AxeStyle {
  haft: string;
  blade: string;
  /** Length of the haft. */
  len: number;
}

/** Corners of the blade, in px along the haft and sideways from its top: a fan that flares from the haft to a curved edge. */
const BLADE: readonly Vec2[] = [[5, 2.5], [10, 6], [15, 14], [15, 21], [8, 25], [0, 26], [-8, 25], [-15, 21], [-15, 14], [-10, 6], [-5, 2.5]];
const SPIKE: readonly Vec2[] = [[4, -2.5], [-1, -11], [-6, -2.5]];

/** A two-handed axe whose haft starts at `butt` and points along `angle`; the blade swings out to the right of that direction. */
export function drawAxe(ctx: Ctx2D, rand: Rng, butt: Vec2, angle: number, o: AxeStyle): void {
  const top = along(butt, angle, o.len);
  const t = shades(o.haft);
  const b = shades(o.blade);
  const at = (u: number, v: number): Vec2 => [top[0] + Math.cos(angle) * u - Math.sin(angle) * v, top[1] + Math.sin(angle) * u + Math.cos(angle) * v];
  tube(ctx, [butt, along(butt, angle, o.len * 0.5), top], [6.5, 6, 6], o.haft, {
    relief: 0.8,
    marks: (box) => scratches(ctx, rand, box, 10, o.len * 0.14, angle, rgba(t.deep, 0.5), 0.8),
  });
  paintPoly(ctx, SPIKE.map(([u, v]) => at(u, v)), o.blade, { sharp: true, line: LINE * 0.9 });
  paintPoly(ctx, BLADE.map(([u, v]) => at(u, v)), o.blade, {
    sharp: true,
    detail: () => {
      shape(ctx, [at(15, 14), at(15, 21), at(8, 25), at(7, 16)], { fill: rgba(b.highlight, 0.6) });
      line(ctx, [at(1, 5), at(-2, 21)], rgba(b.deep, 0.55), 0.9);
      line(ctx, [at(-9, 7), at(-7, 20)], rgba(b.deep, 0.35), 0.8);
    },
  });
}

/** A cartoon bone from `a` to `b`: a shaft with a pair of knobs at each end. */
export function drawBone(ctx: Ctx2D, a: Vec2, b: Vec2, color: string): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const lw = LINE * 0.8;
  tube(ctx, [a, b], [4.8, 4.8], color, { line: lw, relief: 0.7 });
  for (const [end, s] of [[a, -1], [b, 1]] as const) {
    for (const side of [-1, 1]) {
      paintPoly(ctx, oval(end[0] + ux * s * 0.8 - uy * side * 2.5, end[1] + uy * s * 0.8 + ux * side * 2.5, 3.2, 3.2, 9), color, { line: lw, relief: 0.8 });
    }
  }
}

export interface SackStyle {
  cloth: string;
  rope: string;
  /** Width and height of the sack. */
  w: number;
  h: number;
}

const GOLD = '#e2b43c';

/** A lumpy sack gathered at the neck `top` and hanging down, with a few gold coins at its foot. */
export function drawSack(ctx: Ctx2D, rand: Rng, top: Vec2, o: SackStyle): void {
  const at = (u: number, v: number): Vec2 => [top[0] + u * o.w, top[1] + v * o.h];
  const t = shades(o.cloth);
  paintPoly(ctx, [at(-0.12, 0), at(-0.2, 0.15), at(-0.46, 0.36), at(-0.52, 0.66), at(-0.36, 0.93), at(0.02, 1), at(0.4, 0.95), at(0.54, 0.66), at(0.46, 0.38), at(0.2, 0.15), at(0.12, 0)], o.cloth, {
    detail: (b) => {
      scratches(ctx, rand, b, 9, o.h * 0.3, Math.PI / 2, rgba(t.deep, 0.45), 0.8);
      shape(ctx, [at(0.02, 0.5), at(0.3, 0.47), at(0.32, 0.74), at(0.05, 0.76)], { fill: rgba(t.light, 0.85), stroke: rgba(INK, 0.7), width: 0.8 });
      line(ctx, [at(0.08, 0.56), at(0.26, 0.54)], rgba(INK, 0.6), 0.7);
    },
  });
  line(ctx, [at(-0.19, 0.17), at(0.19, 0.17)], INK, 4.4);
  line(ctx, [at(-0.19, 0.17), at(0.19, 0.17)], o.rope, 2.6);
  for (const [u, v] of [[0.66, 0.99], [0.84, 1], [0.74, 0.9]] as const) ellipse(ctx, ...at(u, v), 3.4, 2.3, { fill: GOLD, stroke: INK, width: 0.9 });
}
