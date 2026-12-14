import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, METALS, RATIO, WATER } from './town-props';

/** Fire, glow, lanterns and water: the shining things of the street props. */

/* ------------------------------------------------------------------------------------ */
/* Fire                                                                                  */
/* ------------------------------------------------------------------------------------ */

/** One flame: base centre `(x, y)`, width `w`, height `h`; `lean` pushes the tip sideways. */
export function flame(ctx: Ctx2D, x: number, y: number, w: number, h: number, lean: number, fill: string, stroke?: string): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.bezierCurveTo(x - w * 0.62, y - h * 0.4, x - w * 0.05 + lean * 0.4, y - h * 0.55, x + lean, y - h);
  ctx.bezierCurveTo(x + w * 0.1 + lean * 0.6, y - h * 0.5, x + w * 0.62, y - h * 0.45, x + w / 2, y);
  ctx.quadraticCurveTo(x, y + h * 0.16, x - w / 2, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export interface FireOpts {
  /** How many tongues of flame (default 3); the middle one is the tallest. */
  tongues?: number;
  /** Outer, middle and core colours. */
  tones?: readonly [string, string, string];
}

/** A cluster of layered flames over a base `w` wide and up to `h` high. */
export function fire(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, o: FireOpts = {}): void {
  const n = o.tongues ?? 3;
  const [outer, mid, core] = o.tones ?? ['#e8601c', '#ffa530', '#ffe58a'];
  const tongues = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    const k = 1 - Math.abs(t) * 0.95 + rand.range(-0.06, 0.06);
    return { x: x + t * w * 0.78, w: w * (0.5 - Math.abs(t) * 0.22) * rand.range(0.9, 1.1), h: h * k, lean: t * w * 0.5 + rand.range(-0.8, 0.8) * w * 0.08 };
  });
  tongues.sort((p, q) => q.h - p.h).reverse();
  for (const f of tongues) flame(ctx, f.x, y, f.w, f.h, f.lean, outer, '#6e2a10');
  for (const f of tongues) flame(ctx, f.x + 0.3, y, f.w * 0.68, f.h * 0.74, f.lean * 0.8, mid);
  for (const f of tongues.slice(-Math.max(1, Math.ceil(n / 2)))) flame(ctx, f.x + 0.4, y, f.w * 0.36, f.h * 0.46, f.lean * 0.5, core);
}

/** Embers rising: a handful of bright specks and short streaks. */
export function sparks(ctx: Ctx2D, rand: Rng, x: number, y: number, rx: number, ry: number, n: number, color = '#ffcf5a'): void {
  for (let i = 0; i < n; i++) {
    const px = x + rand.range(-rx, rx);
    const py = y - rand.next() * ry;
    const r = rand.range(0.45, 0.95);
    ctx.globalAlpha = 0.55 + 0.45 * (1 - (y - py) / Math.max(ry, 1));
    dot(ctx, px, py, r, color);
    if (rand.chance(0.35)) line(ctx, [[px, py], [px - 0.3, py + r * 3]], rgba(color, 0.6), 0.45);
  }
  ctx.globalAlpha = 1;
}

/** Warm light pooled on the ground or around a lamp: a wide faint blob and a brighter core. */
export function glow(ctx: Ctx2D, x: number, y: number, rx: number, ry: number, strength = 1, color = '#ffb347'): void {
  softBlob(ctx, x, y, rx, ry, color, 0.3 * strength);
  softBlob(ctx, x, y, rx * 0.5, ry * 0.5, '#fff0b0', 0.32 * strength);
}

/* ------------------------------------------------------------------------------------ */
/* Lanterns                                                                              */
/* ------------------------------------------------------------------------------------ */

export interface LanternOpts {
  lit?: boolean;
  /** Frame colour. */
  frame?: string;
  /** `box` has a pyramid hat, `round` is a bulb with a dome. */
  kind?: 'box' | 'round';
  /** Draw a hanging ring and short chain on top. */
  hang?: boolean;
}

/** A glass lantern, nominally 7 wide and 11 high at `s = 1`; `(x, y)` is the middle of its bottom. */
export function lantern(ctx: Ctx2D, x: number, y: number, s: number, o: LanternOpts = {}): void {
  const lit = o.lit ?? true;
  const frame = o.frame ?? METALS.dark;
  const round = o.kind === 'round';
  const hw = (round ? 3.6 : 3.1) * s;
  const gh = 7.6 * s;
  const top = y - 1.2 * s - gh;
  const glass = new Path2D();
  if (round) {
    glass.moveTo(x - hw * 0.62, y - 1.2 * s);
    glass.bezierCurveTo(x - hw * 1.25, y - gh * 0.4, x - hw * 1.1, top + gh * 0.1, x - hw * 0.55, top);
    glass.lineTo(x + hw * 0.55, top);
    glass.bezierCurveTo(x + hw * 1.1, top + gh * 0.1, x + hw * 1.25, y - gh * 0.4, x + hw * 0.62, y - 1.2 * s);
  } else {
    glass.moveTo(x - hw * 0.85, y - 1.2 * s);
    glass.lineTo(x - hw, top);
    glass.lineTo(x + hw, top);
    glass.lineTo(x + hw * 0.85, y - 1.2 * s);
  }
  glass.closePath();
  ctx.save();
  ctx.fillStyle = lit
    ? linearGradient(ctx, x, top, x, y, [[0, '#ffd873'], [0.5, '#fff1b8'], [1, '#ffc24a']])
    : linearGradient(ctx, x - hw, 0, x + hw, 0, ['#c3d4da', '#8ea4ae', '#6c8490']);
  ctx.fill(glass);
  ctx.restore();
  if (lit) {
    flame(ctx, x, y - 1.4 * s, 2.4 * s, 5 * s, 0.3 * s, '#ff9a22');
    flame(ctx, x, y - 1.4 * s, 1.3 * s, 3 * s, 0.2 * s, '#fff6c8');
  } else {
    line(ctx, [[x - hw * 0.5, top + 1.2 * s], [x - hw * 0.62, y - 3 * s]], 'rgba(255,255,255,0.55)', 0.7 * s);
  }
  ctx.save();
  ctx.strokeStyle = frame;
  ctx.lineWidth = 0.9 * s;
  ctx.stroke(glass);
  ctx.restore();
  if (!round) line(ctx, [[x - hw * 0.1, top], [x - hw * 0.1, y - 1.2 * s]], frame, 0.6 * s);
  shape(ctx, [[x - hw * 1.12, y - 1.2 * s], [x + hw * 1.12, y - 1.2 * s], [x + hw * 0.95, y + 0.3 * s], [x - hw * 0.95, y + 0.3 * s]], { fill: frame, stroke: INK, width: 0.8 });
  const cap: Vec2[] = round
    ? [[x - hw * 0.8, top + 0.4 * s], [x - hw * 0.45, top - 1.6 * s], [x, top - 2.4 * s], [x + hw * 0.45, top - 1.6 * s], [x + hw * 0.8, top + 0.4 * s]]
    : [[x - hw * 1.3, top + 0.4 * s], [x - hw * 0.35, top - 2.6 * s], [x + hw * 0.35, top - 2.6 * s], [x + hw * 1.3, top + 0.4 * s]];
  shape(ctx, cap, { fill: frame, stroke: INK, width: 0.8, smooth: round });
  line(ctx, [[x - hw * 0.6, top - 0.3 * s], [x - hw * 0.28, top - 2 * s]], rgba('#ffffff', 0.25), 0.5);
  if (o.hang) {
    ellipse(ctx, x, top - 3.4 * s, 1.1 * s, 1.5 * s, { stroke: frame, width: 0.9 });
    ellipse(ctx, x, top - 3.4 * s, 1.1 * s, 1.5 * s, { stroke: INK, width: 0.35 });
  } else {
    dot(ctx, x, top - 2.9 * s, 0.8 * s, frame);
  }
}

/* ------------------------------------------------------------------------------------ */
/* Water                                                                                 */
/* ------------------------------------------------------------------------------------ */

/** Concentric flattened rings spreading from a point; the outer ones fade. */
export function rippleRings(ctx: Ctx2D, x: number, y: number, r: number, n: number, color: string = WATER.foam, alpha = 0.7): void {
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    ellipse(ctx, x, y, r * k, r * k * RATIO, { stroke: rgba(color, alpha * (1.05 - k * 0.75)), width: 0.6 });
  }
}

export interface PoolOpts {
  /** Deep, middle and light tones of the water. */
  tones?: readonly [string, string, string];
  ripples?: number;
  glints?: number;
}

/** The surface of a pool: depth gradient, soft shadow under the far rim, ripples and glints. Clip it yourself if needed. */
export function waterPool(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, o: PoolOpts = {}): void {
  const [deep, mid, light] = o.tones ?? [WATER.deep, WATER.mid, WATER.light];
  ellipse(ctx, cx, cy, rx, ry, { fill: linearGradient(ctx, 0, cy - ry, 0, cy + ry, [[0, deep], [0.45, mid], [1, light]]) });
  softBlob(ctx, cx - rx * 0.05, cy - ry * 0.55, rx * 0.8, ry * 0.4, '#102a3a', 0.35);
  for (let i = 0; i < (o.ripples ?? 3); i++) {
    const a = rand.range(0, TAU);
    const d = Math.sqrt(rand.next()) * 0.62;
    rippleRings(ctx, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rx * rand.range(0.14, 0.3), rand.int(2, 3), WATER.foam, 0.65);
  }
  for (let i = 0; i < (o.glints ?? 4); i++) {
    const gx = cx + rand.range(-0.65, 0.5) * rx;
    const gy = cy + rand.range(-0.2, 0.7) * ry;
    line(ctx, [[gx, gy], [gx + rx * rand.range(0.1, 0.22), gy - 0.2]], rgba('#ffffff', 0.7), 0.6);
  }
}

/** Tiny four-point glint. */
export function glint(ctx: Ctx2D, x: number, y: number, r: number, color = '#ffffff'): void {
  shape(ctx, [[x, y - r], [x + r * 0.22, y - r * 0.22], [x + r, y], [x + r * 0.22, y + r * 0.22], [x, y + r], [x - r * 0.22, y + r * 0.22], [x - r, y], [x - r * 0.22, y - r * 0.22]], { fill: color });
}

export interface JetOpts {
  /** Apex height above the nozzle. */
  h: number;
  /** Horizontal distance from nozzle to where the water lands (negative flies left). */
  reach: number;
  w?: number;
  /** The water lands this many px lower than the nozzle. */
  drop?: number;
  /** Draw a splash with rings where it lands. */
  splash?: boolean;
}

/** An arching jet of water, drawn nozzle to landing point. */
export function jet(ctx: Ctx2D, rand: Rng, x: number, y: number, o: JetOpts): void {
  const w = o.w ?? 1.5;
  const drop = o.drop ?? 0;
  const at = (t: number): Vec2 => [x + o.reach * t, y - 4 * o.h * t * (1 - t) + drop * t * t];
  const pts: Vec2[] = [];
  for (let i = 0; i <= 10; i++) pts.push(at(i / 10));
  line(ctx, pts, rgba(WATER.deep, 0.55), w + 0.9, { smooth: true });
  line(ctx, pts, WATER.mid, w, { smooth: true });
  line(ctx, pts, WATER.light, w * 0.5, { smooth: true });
  line(ctx, pts.slice(1, 6), rgba('#ffffff', 0.85), w * 0.2, { smooth: true });
  for (let i = 0; i < 3; i++) {
    const p = at(rand.range(0.55, 0.95));
    dot(ctx, p[0] + rand.range(-0.6, 0.6), p[1] + rand.range(0, 1.4), rand.range(0.4, 0.7), WATER.light);
  }
  if (o.splash !== false) {
    const lx = x + o.reach;
    const ly = y + drop + 0.6;
    ellipse(ctx, lx, ly, 2.6, 1.2, { fill: rgba(WATER.foam, 0.65) });
    rippleRings(ctx, lx, ly, 4.2, 2);
  }
}

/** A straight spout shooting up from `(x, y)`, thick at the base, with a bubbling head and falling drops. */
export function plume(ctx: Ctx2D, rand: Rng, x: number, y: number, h: number, w: number): void {
  const tip = y - h;
  shape(ctx, [[x - w / 2, y], [x - w * 0.22, tip + h * 0.18], [x - w * 0.05, tip], [x + w * 0.05, tip], [x + w * 0.22, tip + h * 0.18], [x + w / 2, y]], {
    fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [WATER.foam, WATER.light, WATER.mid]),
    stroke: rgba(WATER.deep, 0.6),
    width: 0.5,
  });
  dot(ctx, x, tip - 0.4, w * 0.42, rgba(WATER.foam, 0.95));
  dot(ctx, x - w * 0.4, tip + 1.2, w * 0.3, WATER.foam);
  dot(ctx, x + w * 0.42, tip + 1.6, w * 0.3, WATER.foam);
  for (let i = 0; i < 4; i++) dot(ctx, x + rand.range(-w * 1.3, w * 1.3), tip + rand.range(1, h * 0.5), rand.range(0.4, 0.7), WATER.light);
}

/** A thin sheet of water falling from `(x, y)` down `h`, `w` wide, leaving the lip sideways by `lean` px, with streaks and a foamy foot. */
export function cascade(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, lean = 0): void {
  const sx = (t: number): number => x + lean * (1 - (1 - t) * (1 - t));
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const half = (w / 2) * (1 + 0.2 * t);
    left.push([sx(t) - half, y + h * t]);
    right.push([sx(t) + half, y + h * t]);
  }
  shape(ctx, [...left, ...right.reverse()], {
    fill: linearGradient(ctx, 0, y, 0, y + h, [[0, rgba(WATER.foam, 0.95)], [0.45, rgba(WATER.light, 0.85)], [1, rgba(WATER.mid, 0.78)]]),
    stroke: rgba(WATER.deep, 0.42),
    width: 0.5,
  });
  for (let i = 0; i < Math.max(2, Math.round(w / 2.2)); i++) {
    const f = rand.range(-0.36, 0.36);
    const t0 = rand.range(0.05, 0.3);
    const t1 = rand.range(0.6, 0.95);
    line(ctx, [[sx(t0) + f * w, y + h * t0], [sx((t0 + t1) / 2) + f * w, y + h * (t0 + t1) / 2], [sx(t1) + f * w * 1.1, y + h * t1]], rgba('#ffffff', 0.7), 0.45);
  }
  ellipse(ctx, sx(1), y + h, w * 0.7, 1.2, { fill: rgba(WATER.foam, 0.8) });
  dot(ctx, sx(1) - w * 0.7, y + h - 0.6, 0.5, WATER.foam);
  dot(ctx, sx(1) + w * 0.6, y + h - 0.9, 0.45, WATER.foam);
}
