import { lighten, mix, rgba } from '../kit/colors';
import { line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { bounds, lerp } from '../kit/math';
import type { Ctx2D, DrawContext, Rng, Vec2 } from '../kit/types';
import { INK, K, makeIso } from './settle-geom';
import type { Iso } from './settle-geom';

/** Modular lookup that keeps `noUncheckedIndexedAccess` happy. */
export const cyc = <T>(items: readonly T[], i: number): T => items[((i % items.length) + items.length) % items.length] as T;

export const WOODS = ['#b58a58', '#8f6540', '#caa06a', '#7b5a3c', '#a58059', '#9b8467'] as const;

export interface AwningColors {
  a: string;
  b: string;
}

export const AWNINGS: readonly AwningColors[] = [
  { a: '#c2452f', b: '#efe2c3' },
  { a: '#3f72a3', b: '#efe5cc' },
  { a: '#5c9150', b: '#efe5c4' },
  { a: '#dca03a', b: '#a8432f' },
  { a: '#7d4f86', b: '#ecdcb8' },
  { a: '#2f8a86', b: '#efe5cc' },
  { a: '#d9782f', b: '#f1e3bf' },
  { a: '#5a4a3c', b: '#d9c79c' },
  { a: '#c9647a', b: '#f1e0c4' },
  { a: '#2f4f86', b: '#d9a63c' },
  { a: '#8a9a4a', b: '#efe2b8' },
  { a: '#a7332d', b: '#d9a63c' },
];

/* ------------------------------------------------------------------------------------ */
/* Wooden blocks and posts                                                              */
/* ------------------------------------------------------------------------------------ */

export interface BoxSpec {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  z0: number;
  z1: number;
  color: string;
  /** Vertical board seams across the lit face. */
  planks?: number;
  /** Horizontal board seams on both visible faces. */
  slats?: number;
  /** Leave the top out (open crates, tubs). */
  open?: boolean;
  ink?: number;
}

/** A wooden block seen from the front-left: lit left face (u = u0), shaded right face (v = v0) and a light top. */
export function isoBox(ctx: Ctx2D, p: Iso, b: BoxSpec): void {
  const { u0, v0, u1, v1, z0, z1 } = b;
  const t = shades(b.color);
  const w = b.ink ?? 1;
  const seam = rgba(mix(b.color, '#24160b', 0.72), 0.6);
  const xl = p(u0, v1)[0];
  const xm = p(u0, v0)[0];
  const xr = p(u1, v0)[0];
  shape(ctx, [p(u0, v0, z0), p(u0, v1, z0), p(u0, v1, z1), p(u0, v0, z1)], {
    fill: linearGradient(ctx, xl, 0, xm, 0, [t.light, t.base]),
    stroke: INK,
    width: w,
  });
  shape(ctx, [p(u0, v0, z0), p(u1, v0, z0), p(u1, v0, z1), p(u0, v0, z1)], {
    fill: linearGradient(ctx, xm, 0, xr, 0, [t.shade, t.deep]),
    stroke: INK,
    width: w,
  });
  if (!b.open) {
    shape(ctx, [p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1)], {
      fill: linearGradient(ctx, xl, 0, xr, 0, [t.highlight, t.light]),
      stroke: INK,
      width: w,
    });
  }
  const n = b.planks ?? 0;
  for (let i = 1; i < n; i++) {
    const v = lerp(v0, v1, i / n);
    line(ctx, [p(u0, v, z0 + 0.6), p(u0, v, z1 - 0.6)], seam, 0.6);
  }
  if (n > 0) {
    const m = Math.max(1, Math.round((n * (u1 - u0)) / (v1 - v0)));
    for (let i = 1; i < m; i++) {
      const u = lerp(u0, u1, i / m);
      line(ctx, [p(u, v0, z0 + 0.6), p(u, v0, z1 - 0.6)], rgba(t.deep, 0.5), 0.6);
    }
  }
  const s = b.slats ?? 0;
  for (let i = 1; i < s; i++) {
    const z = lerp(z0, z1, i / s);
    line(ctx, [p(u0, v1, z), p(u0, v0, z), p(u1, v0, z)], seam, 0.6);
  }
  line(ctx, [p(u0, v1, z1), p(u0, v0, z1), p(u1, v0, z1)], rgba('#fff4d2', 0.55), 0.7);
}

/** A round wooden post with a lit edge. */
export function drawPost(ctx: Ctx2D, a: Vec2, b: Vec2, wood: string, w = 1.5): void {
  line(ctx, [a, b], INK, w + 1.2);
  line(ctx, [a, b], wood, w);
  line(ctx, [[a[0] - w * 0.22, a[1]], [b[0] - w * 0.22, b[1]]], rgba(lighten(wood, 0.45), 0.75), w * 0.32);
}

/** A small triangular pennant on a thin pole; `p` is the foot of the pole. */
export function drawPennant(ctx: Ctx2D, p: Vec2, h: number, color: string): void {
  const top: Vec2 = [p[0], p[1] - h];
  line(ctx, [p, top], INK, 1.8);
  line(ctx, [p, top], '#caa06a', 0.8);
  shape(ctx, [[top[0], top[1] + 0.4], [top[0] + 9, top[1] + 2.4], [top[0] + 1.2, top[1] + 5.2]], { fill: color, stroke: INK, width: 0.9, smooth: false });
}

/* ------------------------------------------------------------------------------------ */
/* The stall                                                                            */
/* ------------------------------------------------------------------------------------ */

/** Ground units (about one pixel each): `u` runs up-right, `v` up-left; the counter faces the lower left. */
export const STALL = { A: 38, B: 18, CD: 9, CH: 11, HF: 37, HB: 43, SAG: 1.6 } as const;
/** Middle of the counter's depth, and four spots along its length where goods stand. */
export const MID = STALL.CD / 2;
export const SLOTS: readonly number[] = [5.5, 14.5, 23.5, 32.5];
/** Design box and the front corner of the stall base inside it. */
export const STALL_BOX = { w: 68, h: 88, ox: 43, oy: 79 } as const;
/** Normalised middle of the counter's front edge on the ground. */
export const STALL_ANCHOR: readonly [number, number] = [
  Math.round(((STALL_BOX.ox - (STALL.A / 2) * K) / STALL_BOX.w) * 1000) / 1000,
  Math.round(((STALL_BOX.oy - STALL.A / 4) / STALL_BOX.h) * 1000) / 1000,
];

const AWN = { u0: -3, u1: STALL.B + 1.5, v0: -3.6, v1: STALL.A + 3.6 } as const;
const POST_V = 1.6;

export interface AwningStyle extends AwningColors {
  stripes: number;
  /** Cloth in the first colour only; the valance keeps both. */
  plain?: boolean;
}

const bell = (t: number) => 4 * t * (1 - t);
const scallop = (s: number) => 0.45 + 0.55 * Math.sin(Math.PI * s);

/** Sagging striped cloth with a scalloped front valance and a shaded side valance. */
function drawAwning(ctx: Ctx2D, p: Iso, s: AwningStyle): void {
  const { u0, u1, v0, v1 } = AWN;
  const { HF, HB, SAG } = STALL;
  const n = s.stripes;
  const vAt = (t: number) => lerp(v0, v1, t);
  const zf = (t: number) => HF - SAG * bell(t);
  const zb = (t: number) => HB - SAG * 0.6 * bell(t);
  const drop = 5;
  const tone = (i: number) => (s.plain || i % 2 === 0 ? s.a : s.b);
  const front = Array.from({ length: n + 1 }, (_, i): Vec2 => p(u0, vAt(i / n), zf(i / n)));
  const back = Array.from({ length: n + 1 }, (_, i): Vec2 => p(u1, vAt(i / n), zb(i / n)));
  const outline = [...front, ...[...back].reverse()];
  const bx = bounds(outline);

  // side valance (shaded, hangs from the right edge)
  const sideTop = (k: number): Vec2 => p(lerp(u0, u1, k), v0, lerp(HF, HB, k));
  const sideHem = (k: number): Vec2 => p(lerp(u0, u1, k), v0, lerp(HF, HB, k) - drop * scallop((k * 3) % 1));
  const sk = Array.from({ length: 13 }, (_, i) => i / 12);
  shape(ctx, [...sk.map(sideTop), ...[...sk].reverse().map(sideHem)], { fill: shades(s.a).shade, stroke: INK, width: 1 });

  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    shape(ctx, [p(u0, vAt(t0), zf(t0)), p(u0, vAt(t1), zf(t1)), p(u1, vAt(t1), zb(t1)), p(u1, vAt(t0), zb(t0))], {
      fill: tone(i),
      stroke: rgba(INK, 0.5),
      width: 0.6,
    });
  }
  shape(ctx, outline, {
    fill: linearGradient(ctx, bx.minX, 0, bx.maxX, 0, [
      [0, rgba('#fff4d2', 0.34)],
      [0.45, rgba('#fff4d2', 0.03)],
      [0.78, rgba('#2b2552', 0.14)],
      [1, rgba('#16122e', 0.36)],
    ]),
  });
  shape(ctx, outline, { stroke: INK, width: 1.4 });

  // front valance, one scallop per stripe
  const m = 5;
  for (let i = 0; i < n; i++) {
    const ts = Array.from({ length: m + 1 }, (_, k) => lerp(i / n, (i + 1) / n, k / m));
    const edge = ts.map((t): Vec2 => p(u0, vAt(t), zf(t)));
    const hem = ts.map((t, k): Vec2 => p(u0, vAt(t), zf(t) - drop * scallop(k / m)));
    shape(ctx, [...edge, ...[...hem].reverse()], { fill: i % 2 ? s.b : s.a, stroke: INK, width: 1 });
  }
  const vb = bounds(front);
  shape(ctx, front.map((q): Vec2 => [q[0], q[1] + drop * 0.5]), {
    fill: linearGradient(ctx, vb.minX, 0, vb.maxX, 0, [[0, rgba('#fff4d2', 0.22)], [1, rgba('#16122e', 0.2)]]),
  });
  line(ctx, front, rgba('#fff4d2', 0.45), 0.7);
}

function stallShadow(ctx: Ctx2D, p: Iso): void {
  const [x, y] = p(STALL.B * 0.5, STALL.A * 0.5);
  ctx.save();
  ctx.translate(x + 7, y + 3);
  ctx.rotate(Math.PI / 6);
  softBlob(ctx, 0, 0, STALL.A * 0.66 + 7, STALL.B * 0.62 + 4, '#1d160c', 0.36);
  ctx.restore();
}

export type Facing = 'planks' | 'cloth' | 'panels';

function drawSkirt(ctx: Ctx2D, p: Iso, color: string): void {
  const { A, CD, CH } = STALL;
  const t = shades(color);
  const zTop = CH - 2;
  const hem = (v: number) => 2.6 + 1.5 * Math.sin((v / A) * Math.PI * 7);
  const vs = Array.from({ length: 29 }, (_, i) => (i / 28) * A);
  shape(ctx, [...vs.map((v) => p(-0.4, v, zTop)), ...[...vs].reverse().map((v) => p(-0.4, v, hem(v)))], {
    fill: linearGradient(ctx, p(0, A)[0], 0, p(0, 0)[0], 0, [t.light, t.base]),
    stroke: INK,
    width: 1,
  });
  for (let i = 1; i < 7; i++) {
    const v = (A * i) / 7;
    line(ctx, [p(-0.4, v, zTop), p(-0.4, v, hem(v) + 0.4)], rgba(t.deep, 0.35), 0.7);
  }
  const us = Array.from({ length: 6 }, (_, i) => (i / 5) * CD);
  shape(ctx, [p(0, -0.4, zTop), p(CD, -0.4, zTop), ...[...us].reverse().map((u) => p(u, -0.4, 2.8 + 1.2 * Math.sin(u))), p(-0.4, 0, 2.8)], {
    fill: t.shade,
    stroke: INK,
    width: 1,
  });
}

function drawPanels(ctx: Ctx2D, p: Iso, wood: string): void {
  const { A, CH } = STALL;
  const dark = mix(wood, '#2a190c', 0.38);
  const n = 4;
  const w = A / n;
  for (let i = 0; i < n; i++) {
    const va = i * w + 2;
    const vb = (i + 1) * w - 2;
    shape(ctx, [p(-0.1, va, 1.6), p(-0.1, vb, 1.6), p(-0.1, vb, CH - 3.6), p(-0.1, va, CH - 3.6)], { fill: rgba(dark, 0.55), stroke: rgba(INK, 0.8), width: 0.7 });
    line(ctx, [p(-0.1, va, 1.6), p(-0.1, vb, CH - 3.6)], rgba(INK, 0.45), 0.6);
    line(ctx, [p(-0.1, va, CH - 3.6), p(-0.1, vb, 1.6)], rgba(INK, 0.45), 0.6);
  }
}

function drawCounter(ctx: Ctx2D, p: Iso, wood: string, facing: Facing, cloth: string): void {
  const { A, CD, CH } = STALL;
  isoBox(ctx, p, { u0: 0, v0: 0, u1: CD, v1: A, z0: 0, z1: CH - 2, color: mix(wood, '#5a3b22', 0.18), planks: facing === 'planks' ? 8 : 0 });
  if (facing === 'cloth') drawSkirt(ctx, p, cloth);
  if (facing === 'panels') drawPanels(ctx, p, wood);
  isoBox(ctx, p, { u0: -0.8, v0: -0.8, u1: CD + 0.8, v1: A + 0.8, z0: CH - 2, z1: CH, color: lighten(wood, 0.1) });
}

/* ------------------------------------------------------------------------------------ */
/* Goods placement                                                                      */
/* ------------------------------------------------------------------------------------ */

/** Draws something with its contact point at `(x, y)`. */
export type Sprite = (x: number, y: number) => void;

interface Queued {
  depth: number;
  x: number;
  y: number;
  fn: Sprite;
}

export interface StallKit {
  readonly ctx: Ctx2D;
  readonly rand: Rng;
  readonly variant: number;
  /** Ground grid to sprite coordinates. */
  readonly at: Iso;
  /** Behind the counter, on the ground. */
  back(u: number, v: number, fn: Sprite): void;
  /** On the counter top; `z` lifts the item (steps, crates). */
  top(u: number, v: number, fn: Sprite, z?: number): void;
  /** On the ground in front of or beside the counter. */
  front(u: number, v: number, fn: Sprite): void;
  /** Hanging from the awning frame at height `z`; `fn` receives the attachment point. */
  hang(u: number, v: number, z: number, fn: Sprite): void;
}

export interface StallTrade {
  /** Rotates the colour sequences so trades do not share a colour for the same variant. */
  shift: number;
  facing?: (variant: number) => Facing;
  fill(k: StallKit): void;
}

function flush(queue: Queued[]): void {
  queue.sort((a, b) => b.depth - a.depth);
  for (const it of queue) it.fn(it.x, it.y);
}

/** Paints one market stall; the seller stands behind the back edge of the counter (see `STALL`). */
export function drawStall(d: DrawContext, trade: StallTrade): void {
  const { ctx, rand, variant } = d;
  const p = makeIso(STALL_BOX.ox, STALL_BOX.oy);
  const queues = { back: [] as Queued[], top: [] as Queued[], front: [] as Queued[], hang: [] as Queued[] };
  const add = (q: Queued[], u: number, v: number, z: number, fn: Sprite) => {
    const [x, y] = p(u, v, z);
    q.push({ depth: u + v, x, y, fn });
  };
  trade.fill({
    ctx,
    rand,
    variant,
    at: p,
    back: (u, v, fn) => add(queues.back, u, v, 0, fn),
    top: (u, v, fn, z = 0) => add(queues.top, u, v, STALL.CH + z, fn),
    front: (u, v, fn) => add(queues.front, u, v, 0, fn),
    hang: (u, v, z, fn) => add(queues.hang, u, v, z, fn),
  });

  const wood = cyc(WOODS, variant + trade.shift);
  const colors = cyc(AWNINGS, variant * 5 + trade.shift * 3);
  const awning: AwningStyle = { ...colors, stripes: variant % 3 === 2 ? 9 : 7, plain: variant % 4 === 3 };
  const facing = trade.facing?.(variant) ?? cyc<Facing>(['planks', 'cloth', 'panels'], variant + trade.shift);
  const { A, B, HF } = STALL;

  stallShadow(ctx, p);
  flush(queues.back);
  for (const v of [-POST_V, A + POST_V]) drawPost(ctx, p(B - 1, v), p(B - 1, v, HF + 3), wood);
  drawCounter(ctx, p, wood, facing, colors.b);
  flush(queues.top);
  for (const v of [-POST_V, A + POST_V]) drawPost(ctx, p(0.8, v), p(0.8, v, HF), wood);
  flush(queues.front);
  flush(queues.hang);
  drawAwning(ctx, p, awning);
  if (variant % 2 === 1) drawPennant(ctx, p(B - 1, A + POST_V, HF + 3), 12, colors.a);
}
