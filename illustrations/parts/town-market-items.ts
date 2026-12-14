import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient, radialGradient, shades, shape, softBlob } from '../kit/draw';
import { lerp } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import type { Iso } from './settle-geom';
import { isoBox } from './town-market';
import type { Sprite } from './town-market';

/** Small oval shadow under an item. */
export function contact(ctx: Ctx2D, x: number, y: number, rx: number, alpha = 0.3): void {
  softBlob(ctx, x + rx * 0.25, y, rx * 1.15, rx * 0.42, '#1d160c', alpha);
}

/** Shadow of a box whose near corner is at `(x, y)`. */
export function boxShadow(ctx: Ctx2D, x: number, y: number, a: number, b: number): void {
  const p = makeIso(x, y);
  const [cx, cy] = p(a / 2, b / 2);
  softBlob(ctx, cx + 2.5, cy + 1.2, (a + b) * 0.42 + 2, (a + b) * 0.2 + 1.5, '#1d160c', 0.3);
}

/** A glossy round fruit, vegetable or gem centred on `(x, y)`. */
export function ball(ctx: Ctx2D, x: number, y: number, r: number, color: string, ry = r, ink = 0.7, rotation = 0): void {
  const t = shades(color);
  ellipse(ctx, x, y, r, ry, {
    fill: radialGradient(ctx, x, y, 0, r * 1.2, [[0, t.highlight], [0.3, t.light], [0.68, t.base], [1, t.shade]], x - r * 0.35, y - ry * 0.4),
    stroke: INK,
    width: ink,
    rotation,
  });
}

/** Pyramid of round items; the bottom row sits on the contact line at `y`. Rows are painted far to near. */
export function heap(rand: Rng, x: number, y: number, rows: number, r: number, item: (cx: number, cy: number, i: number) => void): void {
  let n = 0;
  for (let row = rows - 1; row >= 0; row--) {
    const count = rows - row;
    for (let i = 0; i < count; i++) {
      const cx = x + (i - (count - 1) / 2) * r * 1.9 + rand.range(-0.25, 0.25);
      const cy = y - r - row * r * 1.35 + rand.range(-0.2, 0.2);
      item(cx, cy, n++);
    }
  }
}

/* ------------------------------------------------------------------------------------ */
/* Tubs: baskets and buckets                                                            */
/* ------------------------------------------------------------------------------------ */

/** Runs `fn` clipped so that it may rise above a rim but never covers the rim's near half. */
export function withinRim(ctx: Ctx2D, x: number, top: number, rx: number, ry: number, fn: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - rx - 8, top - 40);
  ctx.lineTo(x + rx + 8, top - 40);
  ctx.lineTo(x + rx + 8, top);
  ctx.lineTo(x + rx, top);
  ctx.ellipse(x, top, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(x - rx - 8, top);
  ctx.closePath();
  ctx.clip();
  fn();
  ctx.restore();
}

export interface TubSpec {
  /** Width at the rim and total height. */
  w: number;
  h: number;
  /** Width at the bottom relative to the rim. */
  taper?: number;
  color: string;
  style: 'wicker' | 'staves' | 'plain';
  /** Colour of the inside. */
  inner?: string;
  /** Hoop colour for staved tubs. */
  hoop?: string;
  /** Painted inside the tub, between the far and the near rim; receives the middle of the opening. */
  contents?: Sprite;
}

export function drawTub(ctx: Ctx2D, x: number, y: number, s: TubSpec): void {
  const t = shades(s.color);
  const rx = s.w / 2;
  const ry = rx * 0.4;
  const bw = rx * (s.taper ?? 0.78);
  const top = y - s.h;
  contact(ctx, x, y, rx * 1.05);
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(x - rx, top);
    ctx.lineTo(x + rx, top);
    ctx.lineTo(x + bw, y);
    ctx.ellipse(x, y, bw, bw * 0.4, 0, 0, Math.PI);
    ctx.closePath();
  };
  ctx.save();
  body();
  ctx.fillStyle = linearGradient(ctx, x - rx, 0, x + rx, 0, [t.highlight, t.light, t.base, t.shade]);
  ctx.fill();
  ctx.clip();
  const arc = (f: number, color: string, width: number) => {
    const rr = lerp(rx, bw, f);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(x, top + s.h * f, rr, rr * 0.4, 0, 0, Math.PI);
    ctx.stroke();
  };
  if (s.style === 'wicker') {
    const bands = Math.max(3, Math.round(s.h / 1.7));
    for (let i = 1; i < bands; i++) arc(i / bands, rgba(i % 2 ? t.deep : t.highlight, 0.55), 0.6);
  } else if (s.style === 'staves') {
    ctx.strokeStyle = rgba(t.deep, 0.55);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let k = -3; k <= 3; k++) {
      const f = k / 3.4;
      const c = Math.sqrt(1 - f * f);
      ctx.moveTo(x + f * rx, top + ry * c);
      ctx.lineTo(x + f * bw, y + bw * 0.4 * c);
    }
    ctx.stroke();
    for (const f of [0.22, 0.78]) arc(f, s.hoop ?? '#4f4a44', 1);
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  body();
  ctx.stroke();
  ellipse(ctx, x, top, rx, ry, { fill: s.inner ?? t.deep, stroke: INK, width: 0.8 });
  const fill = s.contents;
  if (fill) withinRim(ctx, x, top, rx, ry, () => fill(x, top + ry * 0.3));
  ctx.beginPath();
  ctx.ellipse(x, top, rx, ry, 0, 0, Math.PI);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = t.highlight;
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

/* ------------------------------------------------------------------------------------ */
/* Crates                                                                               */
/* ------------------------------------------------------------------------------------ */

export interface CrateSpec {
  /** Footprint along `u` (up-right) and `v` (up-left), and height. */
  a: number;
  b: number;
  h: number;
  color: string;
  /** Painted inside an open crate; receives the middle of the opening and the crate's own iso mapping. Without it the crate is closed. */
  contents?: (cx: number, cy: number, p: Iso) => void;
}

/** A slatted crate; `(x, y)` is its nearest ground corner. */
export function drawCrate(ctx: Ctx2D, x: number, y: number, c: CrateSpec): void {
  const p = makeIso(x, y);
  const { a, b, h } = c;
  const t = shades(c.color);
  boxShadow(ctx, x, y, a, b);
  if (!c.contents) {
    isoBox(ctx, p, { u0: 0, v0: 0, u1: a, v1: b, z0: 0, z1: h, color: c.color, slats: 3 });
    return;
  }
  shape(ctx, [p(a - 0.6, 0.6, 0.4), p(a - 0.6, b - 0.6, 0.4), p(a - 0.6, b - 0.6, h), p(a - 0.6, 0.6, h)], { fill: t.base, stroke: INK, width: 0.8 });
  shape(ctx, [p(0.6, b - 0.6, 0.4), p(a - 0.6, b - 0.6, 0.4), p(a - 0.6, b - 0.6, h), p(0.6, b - 0.6, h)], { fill: t.deep, stroke: INK, width: 0.8 });
  c.contents(...p(a / 2, b / 2, h - 1.6), p);
  isoBox(ctx, p, { u0: 0, v0: 0, u1: a, v1: b, z0: 0, z1: h, color: c.color, slats: 3, open: true });
  line(ctx, [p(a, 0, h), p(a, b, h), p(0, b, h)], INK, 0.9);
}

/* ------------------------------------------------------------------------------------ */
/* Fruit                                                                                */
/* ------------------------------------------------------------------------------------ */

export type FruitKind = 'apple' | 'green' | 'pear' | 'orange' | 'lemon' | 'plum' | 'peach';

export const FRUIT_COLOR: Record<FruitKind, string> = {
  apple: '#c8362b',
  green: '#93b844',
  pear: '#bfc548',
  orange: '#e8892a',
  lemon: '#ecd13e',
  plum: '#6d3a7c',
  peach: '#eb9a5c',
};

function drawPear(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  const t = shades(color);
  const pts: Vec2[] = [
    [x, y - r * 1.35], [x + r * 0.5, y - r * 0.8], [x + r * 0.6, y - r * 0.1], [x + r, y + r * 0.5], [x + r * 0.6, y + r],
    [x, y + r * 1.05], [x - r * 0.6, y + r], [x - r, y + r * 0.5], [x - r * 0.6, y - r * 0.1], [x - r * 0.5, y - r * 0.8],
  ];
  shape(ctx, pts, { fill: linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.7, smooth: true });
  line(ctx, [[x, y - r * 1.3], [x + r * 0.2, y - r * 1.75]], INK, 0.6);
}

/** One piece of fruit centred on `(x, y)`; `r` is the radius (about 2 px for a heap). */
export function drawFruit(ctx: Ctx2D, kind: FruitKind, x: number, y: number, r: number): void {
  const c = FRUIT_COLOR[kind];
  if (kind === 'pear') return drawPear(ctx, x, y, r, c);
  if (kind === 'lemon') ball(ctx, x, y, r * 1.2, c, r * 0.86);
  else ball(ctx, x, y, r, c);
  if (kind === 'apple' || kind === 'green' || kind === 'peach' || kind === 'plum') {
    line(ctx, [[x, y - r * 0.8], [x + r * 0.15, y - r * 1.35]], INK, 0.6);
  }
  if (kind === 'apple' || kind === 'green') ellipse(ctx, x + r * 0.55, y - r * 1.15, r * 0.5, r * 0.22, { fill: '#5f9a3a', stroke: INK, width: 0.4, rotation: -0.5 });
  if (kind === 'orange') ellipse(ctx, x + r * 0.1, y - r * 0.1, r * 0.14, r * 0.1, { fill: rgba('#8a4310', 0.6) });
  if (kind === 'lemon') line(ctx, [[x + r * 1.1, y], [x + r * 1.35, y - r * 0.1]], INK, 0.6);
}

export const fruitItem =
  (kind: FruitKind): Item =>
  (ctx, x, y, r) =>
    drawFruit(ctx, kind, x, y, r);

/* ------------------------------------------------------------------------------------ */
/* Containers filled with a heap of identical items                                     */
/* ------------------------------------------------------------------------------------ */

/** One small item (fruit, vegetable, egg, gem...) centred on `(x, y)`. */
export type Item = (ctx: Ctx2D, x: number, y: number, r: number) => void;

/** What the containers need from a drawing context; a `StallKit` qualifies. */
export interface Gfx {
  readonly ctx: Ctx2D;
  readonly rand: Rng;
  readonly variant: number;
}

const WICKER = ['#c99a55', '#b98a4c', '#d4a965', '#a77a45'] as const;
const CRATE_WOOD = ['#c19a64', '#a98150', '#d2b27c', '#8f6c45'] as const;

export const wickerTone = (i: number): string => WICKER[((i % 4) + 4) % 4] as string;
export const crateTone = (i: number): string => CRATE_WOOD[((i % 4) + 4) % 4] as string;

/** A wicker basket heaped with items; `r` defaults to a fifth of the width. */
export function basketOf(g: Gfx, item: Item, w: number, h: number, rows = 2, r = w * 0.19): Sprite {
  const { ctx, rand, variant } = g;
  return (x, y) =>
    drawTub(ctx, x, y, {
      w,
      h,
      color: wickerTone(variant + Math.round(w)),
      style: 'wicker',
      contents: (cx, cy) => heap(rand, cx, cy + w * 0.2, rows, r, (ix, iy) => item(ctx, ix, iy, r * rand.range(0.92, 1.06))),
    });
}

/** An open wooden crate full of items. */
export function crateOf(g: Gfx, item: Item, a: number, b: number, h: number, rows = 2, r = 1.9): Sprite {
  const { ctx, rand, variant } = g;
  return (x, y) =>
    drawCrate(ctx, x, y, {
      a,
      b,
      h,
      color: crateTone(variant + Math.round(b)),
      contents: (cx, cy) => heap(rand, cx, cy + 1.6, rows, r, (ix, iy) => item(ctx, ix, iy, r * rand.range(0.92, 1.06))),
    });
}

/** A loose heap standing on a surface. */
export function pileOf(g: Gfx, item: Item, rows: number, r: number): Sprite {
  const { ctx, rand } = g;
  return (x, y) => {
    contact(ctx, x, y, rows * r * 1.3, 0.3);
    heap(rand, x, y, rows, r, (ix, iy) => item(ctx, ix, iy, r * rand.range(0.92, 1.06)));
  };
}

/** A wooden board on the counter; `fill` lays out goods in the board's own grid (u across, v along) at height `z`. */
export function board(g: Gfx, len: number, fill: (q: Iso, z: number) => void): Sprite {
  const { ctx, variant } = g;
  return (x, y) => {
    const q = makeIso(x, y);
    contact(ctx, x + 1, y, len * 0.4, 0.18);
    isoBox(ctx, q, { u0: -3.4, v0: -len / 2, u1: 3.4, v1: len / 2, z0: 0, z1: 1.3, color: crateTone(variant + 1) });
    fill(q, 1.3);
  };
}

