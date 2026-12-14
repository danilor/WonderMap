import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, radialGradient, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, strokeSegs } from './town-regional';

export interface WaterOpts {
  color: string;
  rx: number;
  ry: number;
  /** Lily pads and duckweed. */
  weed?: boolean;
  /** Pale sheet of ice with cracks. */
  ice?: boolean;
  /** Wet mud instead of open water. */
  mud?: boolean;
}

/** An irregular pond (or mud flat) around the foot of a building. */
export function waterPatch(ctx: Ctx2D, rand: Rng, cx: number, cy: number, o: WaterOpts): void {
  const n = 18;
  const blob = (k: number, salt: number): Vec2[] => {
    const pts: Vec2[] = [];
    const jr = rand.fork(salt);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const j = jr.range(0.9, 1.08) * k;
      pts.push([cx + Math.cos(a) * o.rx * j, cy + Math.sin(a) * o.ry * j]);
    }
    return pts;
  };
  const bank = o.mud ? darken(o.color, 0.25) : o.ice ? '#c9d9e6' : '#7b6a45';
  shape(ctx, blob(1.1, 11), { fill: bank, stroke: rgba(INK, 0.5), width: 1, smooth: true });
  const inner = blob(1, 12);
  const rim = o.ice ? '#8eaecb' : darken(o.color, 0.4);
  shape(ctx, inner, {
    fill: radialGradient(ctx, cx - o.rx * 0.2, cy - o.ry * 0.25, 2, Math.max(4, o.rx), [[0, lighten(o.color, o.ice ? 0.12 : 0.18)], [0.7, o.color], [1, rim]]),
    stroke: rgba(darken(o.color, 0.55), 0.85),
    width: 1,
    smooth: true,
  });
  const marks: Array<[number, number, number, number]> = [];
  for (let i = 0; i < Math.round(o.rx / 5); i++) {
    const x = cx + rand.range(-o.rx * 0.75, o.rx * 0.75);
    const y = cy + rand.range(-o.ry * 0.6, o.ry * 0.6);
    const w = rand.range(3, 8);
    marks.push([x - w, y, x + w, y + (o.mud ? 0.2 : 0)]);
  }
  strokeSegs(ctx, marks, o.mud ? rgba('#2a1d10', 0.35) : rgba('#ffffff', o.ice ? 0.7 : 0.4), 0.9);
  if (o.ice) {
    const cracks: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const x = cx + rand.range(-o.rx * 0.6, o.rx * 0.6);
      const y = cy + rand.range(-o.ry * 0.5, o.ry * 0.5);
      cracks.push([x, y, x + rand.range(-9, 9), y + rand.range(-3, 3)]);
    }
    strokeSegs(ctx, cracks, rgba('#5f7fa0', 0.6), 0.7);
  }
  if (o.weed) {
    for (let i = 0; i < 7; i++) {
      const a = rand.range(0, TAU);
      const d = rand.range(0.45, 0.92);
      const x = cx + Math.cos(a) * o.rx * d;
      const y = cy + Math.sin(a) * o.ry * d;
      ellipse(ctx, x, y, rand.range(2.4, 3.8), rand.range(1.2, 1.8), { fill: rand.chance(0.5) ? '#5f8a3a' : '#7aa447', stroke: rgba(INK, 0.6), width: 0.6 });
      if (i % 3 === 0) dot(ctx, x + 0.8, y - 1.2, 1, '#f2d5e0');
    }
  }
}

/** Concentric ripples around a post standing in the water. */
export function ripple(ctx: Ctx2D, x: number, y: number, r: number): void {
  ellipse(ctx, x, y, r * 1.5, r * 0.55, { stroke: rgba('#ffffff', 0.55), width: 0.8 });
  ellipse(ctx, x, y, r * 2.4, r * 0.88, { stroke: rgba('#ffffff', 0.28), width: 0.7 });
}

/** A clump of reeds with cattail heads: `(x, y)` is the foot. */
export function reeds(ctx: Ctx2D, rand: Rng, x: number, y: number, n: number, h: number, color = '#6f8a3c'): void {
  for (let i = 0; i < n; i++) {
    const fx = x + (i - n / 2) * 1.6 + rand.range(-0.6, 0.6);
    const hh = h * rand.range(0.65, 1.1);
    const lean = rand.range(-2, 3);
    line(ctx, [[fx, y + rand.range(-0.5, 0.5)], [fx + lean * 0.4, y - hh * 0.5], [fx + lean, y - hh]], INK, 1.8, { smooth: true });
    line(ctx, [[fx, y], [fx + lean * 0.4, y - hh * 0.5], [fx + lean, y - hh]], rand.chance(0.4) ? lighten(color, 0.2) : color, 1, { smooth: true });
    if (rand.chance(0.45)) {
      line(ctx, [[fx + lean, y - hh - 4.2], [fx + lean, y - hh + 0.6]], INK, 2.8);
      line(ctx, [[fx + lean, y - hh - 3.8], [fx + lean, y - hh + 0.2]], '#7a4a2a', 1.6);
    }
  }
}

/** A dugout canoe lying in the water, bow to the right; `(x, y)` is its middle. */
export function canoe(ctx: Ctx2D, x: number, y: number, len: number, color: string, tilt = -0.3): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const l = len / 2;
  ellipse(ctx, 1, 4.6, l * 1.05, 2.6, { fill: rgba('#10202a', 0.3) });
  const hull: Vec2[] = [[-l, -2.6], [-l * 0.55, -4.6], [0, -5.2], [l * 0.55, -4.6], [l, -3.2], [l * 0.6, 2.2], [0, 3.6], [-l * 0.6, 2.2]];
  shape(ctx, hull, { fill: color, stroke: INK, width: 1, smooth: true });
  ellipse(ctx, 0, -2.6, l * 0.82, 2.2, { fill: darken(color, 0.5), stroke: rgba(INK, 0.8), width: 0.7 });
  line(ctx, [[-l * 0.8, 1.4], [0, 2.6], [l * 0.7, 1.2]], rgba(lighten(color, 0.3), 0.8), 0.8, { smooth: true });
  line(ctx, [[l * 0.1, -4], [l * 0.9, -9]], INK, 2);
  line(ctx, [[l * 0.1, -4], [l * 0.9, -9]], '#c9a26a', 1);
  ellipse(ctx, l * 0.95, -9.6, 2.6, 1.2, { fill: '#c9a26a', stroke: INK, width: 0.6, rotation: -0.5 });
  ctx.restore();
}
