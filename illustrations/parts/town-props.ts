import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import { blob, resample } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawTuft } from './nature-common';
import { INK, STONE, WOOD } from './settle-geom';

/**
 * Shared bits of the street furniture, graves, wells and training-ground props: palettes, timber, rope, buckets,
 * mugs, moss, ivy and flowers. Bigger families live in `town-props-stone`, `-fx`, `-roof`, `-gear` and `-figures`.
 * Everything is painted in screen space; (x, y) of an upright thing is its ground contact.
 */

export { INK };

/** Ellipse flattening of a round footprint on the ground. */
export const RATIO = 0.5;

export const STONES = {
  gray: STONE.gray,
  warm: STONE.warm,
  pale: STONE.pale,
  cold: STONE.cold,
  dark: '#8f8c84',
  slate: STONE.slate,
  marble: '#e6e1d4',
  rose: '#c8a898',
} as const;

export const TIMBER = {
  pine: WOOD.light,
  oak: WOOD.base,
  dark: WOOD.dark,
  gray: WOOD.gray,
  birch: '#ded5bf',
  red: '#a9523a',
  blue: '#4d7ca0',
  green: '#5f8a52',
} as const;

export const METALS = { iron: '#43434c', dark: '#2f2f36', rust: '#8f5a3a', bronze: '#b8894a', patina: '#6aa493', steel: '#b9c0c8', gold: '#e0b04a' } as const;

export const WATER = { deep: '#2d6784', mid: '#4e9bb6', light: '#9fd8e4', foam: '#eefafa' } as const;

export const CLOTHS = {
  red: '#c0392b',
  blue: '#3f6fa5',
  green: '#4f8a4a',
  gold: '#d9a441',
  white: '#efe6d2',
  purple: '#7a4a8a',
  orange: '#d9772c',
  black: '#34303a',
  teal: '#3f8a85',
} as const;

export const LEAF = { dark: '#3f6a2e', base: '#5f8f3c', light: '#8dba52', moss: '#6f9a4a' } as const;

/* ------------------------------------------------------------------------------------ */
/* Timber                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface TimberOpts {
  /** Adds grain strokes. */
  rand?: Rng;
  ink?: string;
  inkW?: number;
}

/** A straight timber of constant width between two points: lit on the top-left, shaded on the bottom-right. */
export function beam(ctx: Ctx2D, a: Vec2, b: Vec2, w: number, color: string, o: TimberOpts = {}): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (nx + ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const hx = (nx * w) / 2;
  const hy = (ny * w) / 2;
  const t = shades(color);
  shape(ctx, [[a[0] + hx, a[1] + hy], [b[0] + hx, b[1] + hy], [b[0] - hx, b[1] - hy], [a[0] - hx, a[1] - hy]], {
    fill: linearGradient(ctx, a[0] + hx, a[1] + hy, a[0] - hx, a[1] - hy, [[0, t.light], [0.42, t.base], [1, t.shade]]),
    stroke: o.ink ?? INK,
    width: o.inkW ?? 1,
    join: 'miter',
  });
  const rand = o.rand;
  if (!rand || w < 2.2) return;
  for (let i = 0; i < Math.round(w / 2.4); i++) {
    const off = rand.range(-0.34, 0.34) * 2;
    const s0 = rand.range(0.04, 0.5) * len;
    const s1 = s0 + rand.range(0.25, 0.5) * len;
    const p = (s: number): Vec2 => [a[0] + (dx / len) * s + hx * off, a[1] + (dy / len) * s + hy * off];
    line(ctx, [p(s0), p(Math.min(len - 0.5, s1))], rgba(t.deep, 0.45), 0.5);
  }
}

/** An upright post from its foot (`yBase`) to its top (`yTop`). */
export function post(ctx: Ctx2D, x: number, yBase: number, yTop: number, w: number, color: string, o: TimberOpts = {}): void {
  beam(ctx, [x, yBase], [x, yTop], w, color, o);
}

/** Lathe-turned look: a post with a rounded cap and a small finial ball. */
export function finialPost(ctx: Ctx2D, x: number, yBase: number, yTop: number, w: number, color: string, o: TimberOpts = {}): void {
  post(ctx, x, yBase, yTop, w, color, o);
  const t = shades(color);
  dot(ctx, x, yTop - w * 0.45, w * 0.78, o.ink ?? INK);
  dot(ctx, x, yTop - w * 0.45, w * 0.6, t.light);
  dot(ctx, x - w * 0.18, yTop - w * 0.62, w * 0.2, rgba(t.highlight, 0.9));
}

/** Cut log end seen from the side: wood rings in a ring-shaped slice. */
export function logEnd(ctx: Ctx2D, rand: Rng, x: number, y: number, r: number, color: string, ink = INK, inkW = 0.9): void {
  const t = shades(color);
  ellipse(ctx, x, y, r, r * 0.92, { fill: ink, stroke: ink, width: inkW * 2 });
  ellipse(ctx, x, y, r, r * 0.92, { fill: t.light });
  const rings = Math.max(1, Math.round(r / 1.6));
  for (let i = 1; i <= rings; i++) {
    const k = i / (rings + 0.6);
    ellipse(ctx, x + rand.range(-0.2, 0.2), y + rand.range(-0.2, 0.2), r * k, r * 0.92 * k, { stroke: rgba(t.deep, 0.55), width: 0.45 });
  }
  dot(ctx, x, y, Math.max(0.5, r * 0.12), rgba(t.deep, 0.8));
}

/* ------------------------------------------------------------------------------------ */
/* Rope, chain, bucket                                                                   */
/* ------------------------------------------------------------------------------------ */

export function rope(ctx: Ctx2D, pts: readonly Vec2[], w = 1.2, color = '#cdb487'): void {
  const smooth = pts.length > 2;
  line(ctx, pts, INK, w + 1.1, { smooth });
  line(ctx, pts, color, w, { smooth });
  line(ctx, pts, rgba(mix(color, INK, 0.55), 0.65), w * 0.5, { smooth, dash: [0.9, 1.5], cap: 'butt' });
}

/** Chain of small oval links from `a` to `b`. */
export function chain(ctx: Ctx2D, a: Vec2, b: Vec2, link = 1.8, color: string = METALS.iron): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.round(len / link));
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    ellipse(ctx, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, link * 0.7, link * (i % 2 ? 0.28 : 0.42), { stroke: color, width: 0.7, rotation: ang });
  }
}

export interface BucketOpts {
  wood?: string;
  /** Colour of the water inside; the bucket looks empty without it. */
  water?: string;
  /** Draw the bail (handle) arching over the top. */
  bail?: boolean;
}

/** A hooped wooden bucket; (x, y) is the middle of its bottom. */
export function bucket(ctx: Ctx2D, x: number, y: number, w: number, h: number, o: BucketOpts = {}): void {
  const t = shades(o.wood ?? TIMBER.oak);
  const bw = w * 0.78;
  const ry = w * 0.2;
  if (o.bail !== false) {
    line(ctx, [[x - w / 2, y - h], [x - w * 0.34, y - h - w * 0.62], [x + w * 0.34, y - h - w * 0.62], [x + w / 2, y - h]], INK, 1.5, { smooth: true });
    line(ctx, [[x - w / 2, y - h], [x - w * 0.34, y - h - w * 0.62], [x + w * 0.34, y - h - w * 0.62], [x + w / 2, y - h]], METALS.iron, 0.7, { smooth: true });
  }
  const body = new Path2D();
  body.moveTo(x - w / 2, y - h);
  body.lineTo(x + w / 2, y - h);
  body.lineTo(x + bw / 2, y);
  body.ellipse(x, y, bw / 2, ry * 0.8, 0, 0, Math.PI, false);
  body.closePath();
  ctx.save();
  ctx.fillStyle = linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [[0, t.light], [0.45, t.base], [1, t.deep]]);
  ctx.fill(body);
  ctx.clip(body);
  ctx.strokeStyle = rgba(t.deep, 0.65);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (const k of [-0.5, 0, 0.5]) {
    ctx.moveTo(x + k * w * 0.8, y - h);
    ctx.lineTo(x + k * bw * 0.8, y + ry);
  }
  ctx.stroke();
  ctx.strokeStyle = METALS.iron;
  ctx.lineWidth = Math.max(0.8, h * 0.1);
  ctx.beginPath();
  for (const k of [0.25, 0.72]) {
    const r = bw / 2 + (w / 2 - bw / 2) * k;
    ctx.moveTo(x - r, y - h * k);
    ctx.ellipse(x, y - h * k, r, ry * 0.9, 0, Math.PI, 0, true);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ellipse(ctx, x, y - h, w / 2, ry, { fill: o.water ? mix(o.water, '#1d3a4a', 0.35) : '#2b2118', stroke: INK, width: 0.9 });
  if (o.water) ellipse(ctx, x - w * 0.08, y - h - 0.2, w * 0.3, ry * 0.5, { fill: rgba('#d8f2f6', 0.6) });
}

/** A foaming mug: (x, y) is the middle of its bottom. */
export function mug(ctx: Ctx2D, x: number, y: number, s = 1, color = '#b8a07c'): void {
  const t = shades(color);
  const w = 3.4 * s;
  const h = 4.2 * s;
  line(ctx, [[x + w / 2 - 0.2 * s, y - h * 0.8], [x + w * 0.95, y - h * 0.7], [x + w * 0.95, y - h * 0.3], [x + w / 2 - 0.2 * s, y - h * 0.2]], INK, 1.5 * s, { smooth: true });
  line(ctx, [[x + w / 2 - 0.2 * s, y - h * 0.8], [x + w * 0.95, y - h * 0.7], [x + w * 0.95, y - h * 0.3], [x + w / 2 - 0.2 * s, y - h * 0.2]], t.base, 0.7 * s, { smooth: true });
  shape(ctx, [[x - w / 2, y - h], [x + w / 2, y - h], [x + w * 0.46, y], [x - w * 0.46, y]], {
    fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [t.highlight, t.base, t.deep]),
    stroke: INK,
    width: 0.8,
  });
  ellipse(ctx, x, y - h, w / 2, w * 0.2, { fill: '#e8c15a', stroke: INK, width: 0.7 });
  ellipse(ctx, x - 0.2 * s, y - h - 0.2 * s, w * 0.4, w * 0.15, { fill: '#fbf4dc' });
}

export type Dish = 'bread' | 'fruit' | 'cheese' | 'fish' | 'none';

/** A pewter plate with a little food. */
export function plate(ctx: Ctx2D, x: number, y: number, s = 1, food: Dish = 'none'): void {
  ellipse(ctx, x, y, 4.4 * s, 2.1 * s, { fill: '#c7c9cc', stroke: INK, width: 0.8 });
  ellipse(ctx, x, y, 3.1 * s, 1.4 * s, { fill: '#e2e3e3' });
  if (food === 'bread') {
    ellipse(ctx, x, y - 0.8 * s, 2.5 * s, 1.5 * s, { fill: '#c58a45', stroke: INK, width: 0.6 });
    line(ctx, [[x - 0.9 * s, y - 1.9 * s], [x - 0.3 * s, y - 0.5 * s]], '#f0d29a', 0.6 * s);
    line(ctx, [[x + 0.3 * s, y - 2 * s], [x + 0.9 * s, y - 0.6 * s]], '#f0d29a', 0.6 * s);
  } else if (food === 'fruit') {
    for (const [dx, dy, c] of [[-1.3, -0.4, '#b8372f'], [1.2, -0.5, '#c94a35'], [0, -1.4, '#8dba52']] as const) {
      dot(ctx, x + dx * s, y + dy * s, 1.2 * s, INK);
      dot(ctx, x + dx * s, y + dy * s, 0.95 * s, c);
    }
  } else if (food === 'cheese') {
    shape(ctx, [[x - 2.2 * s, y + 0.2 * s], [x + 2.2 * s, y - 0.4 * s], [x + 1.4 * s, y - 2.2 * s], [x - 1.8 * s, y - 1.6 * s]], { fill: '#e8c15a', stroke: INK, width: 0.6 });
    dot(ctx, x - 0.4 * s, y - 1 * s, 0.4 * s, '#b8902f');
  } else if (food === 'fish') {
    ellipse(ctx, x, y - 0.6 * s, 2.7 * s, 1 * s, { fill: '#9aa8b4', stroke: INK, width: 0.6 });
    shape(ctx, [[x + 2.4 * s, y - 0.6 * s], [x + 3.6 * s, y - 1.5 * s], [x + 3.6 * s, y + 0.3 * s]], { fill: '#9aa8b4', stroke: INK, width: 0.5 });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Plants                                                                                */
/* ------------------------------------------------------------------------------------ */

/** Lumpy moss cushion. */
export function mossPatch(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, color: string = LEAF.moss): void {
  const t = shades(color);
  shape(ctx, blob(rand, cx, cy, rx, ry, { points: 9, jitter: 0.22 }), { fill: rgba(t.shade, 0.92), smooth: true });
  shape(ctx, blob(rand, cx - rx * 0.12, cy - ry * 0.2, rx * 0.82, ry * 0.7, { points: 8, jitter: 0.2 }), { fill: t.base, smooth: true });
  shape(ctx, blob(rand, cx - rx * 0.24, cy - ry * 0.4, rx * 0.4, ry * 0.3, { points: 7, jitter: 0.2 }), { fill: rgba(t.highlight, 0.8), smooth: true });
}

/** One small leaf. */
export function leaf(ctx: Ctx2D, x: number, y: number, r: number, angle: number, color: string): void {
  ellipse(ctx, x, y, r, r * 0.55, { fill: color, stroke: rgba('#243a1a', 0.7), width: 0.4, rotation: angle });
}

/** A vine with leaves running along `path`. */
export function ivy(ctx: Ctx2D, rand: Rng, path: readonly Vec2[], size = 1.7): void {
  line(ctx, path, rgba('#2f4a22', 0.9), 0.7, { smooth: path.length > 2 });
  const tones = [LEAF.base, LEAF.dark, LEAF.light];
  resample(path, size * 1.5).forEach((p, i) => {
    const side = i % 2 ? 1 : -1;
    leaf(ctx, p[0] + side * size * 0.45, p[1] + rand.range(-0.5, 0.5), size * rand.range(0.8, 1.15), rand.range(0, TAU), tones[i % 3]!);
  });
}

/** Tiny wild flowers scattered over an ellipse. */
export function flowers(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, n: number, palette: readonly string[], s = 1): void {
  const spots: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = rand.range(0, TAU);
    const d = Math.sqrt(rand.next());
    spots.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]);
  }
  spots.sort((p, q) => p[1] - q[1]);
  for (const [x, y] of spots) {
    const c = rand.pick(palette);
    line(ctx, [[x, y + 2.6 * s], [x, y]], LEAF.dark, 0.6 * s);
    for (let k = 0; k < 4; k++) dot(ctx, x + Math.cos(k * (TAU / 4) + 0.6) * 0.95 * s, y + Math.sin(k * (TAU / 4) + 0.6) * 0.8 * s, 0.85 * s, c);
    dot(ctx, x, y, 0.6 * s, '#f2d45c');
  }
}

/** A clump of long grass with an ink outline. */
export function grassClump(ctx: Ctx2D, rand: Rng, x: number, y: number, h: number, count = 7, wild = false): void {
  drawTuft(ctx, rand, {
    x,
    y,
    h,
    spread: h * (wild ? 0.8 : 0.55),
    count,
    dark: wild ? '#6b7d36' : LEAF.dark,
    base: wild ? '#8a9c45' : LEAF.base,
    light: wild ? '#b5c25a' : LEAF.light,
    ink: INK,
    inkW: 0.6,
  });
}
