import { darken, lighten, mix, rgba } from '../kit/colors';
import { linearGradient, shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { WALL } from './building';
import { INK } from './settle-geom';

/**
 * Town-scale fortifications seen from the front: the same projection as the `wall.stone` path style, where everything
 * vertical goes straight up the screen. Faces are painted in their own frame (see `onFace`), so the same masonry code
 * serves flat fronts, angled bastion faces and the dimetric faces of keeps.
 */

/** Dimensions of the stone town wall (map px at scale 1). */
export const WALL_H = 52;
export const MERLON = { w: 10, gap: 8, h: 8 } as const;
export const COURSE = 8;
export const BLOCK = 14;
/** Depth of the wall walk on the screen. */
export const WALK = 18;

export interface Stone {
  face: string;
  highlight: string;
  light: string;
  shade: string;
  deep: string;
  /** Mortar between the blocks. */
  joint: string;
  /** Sunlit horizontal surfaces: the wall walk and merlon caps. */
  top: string;
}

export function stoneOf(base: string): Stone {
  const t = shades(base);
  return { face: base, highlight: t.highlight, light: t.light, shade: t.shade, deep: t.deep, joint: darken(base, 0.22), top: lighten(base, 0.32) };
}

/** Masonry tints. `grey` is exactly the color of the `wall.stone` path style. */
export const STONES = {
  grey: stoneOf(WALL.stone),
  warm: stoneOf('#c2b59a'),
  cool: stoneOf('#a9adb2'),
  pale: stoneOf('#cdc5b0'),
  dark: stoneOf('#9a958c'),
} as const;

export type Lit = 'lit' | 'front' | 'shade' | 'side';

/** Base directions of the visible faces: a flat front, and the two faces of a dimetric box. */
export const FRONT: Vec2 = [1, 0];
export const LEFT_FACE: Vec2 = [0.866, 0.5];
export const RIGHT_FACE: Vec2 = [0.866, -0.5];

/**
 * Paint in the frame of a vertical face: x runs along the ground edge that starts at `p0` and points to `dir`
 * (a unit vector on the screen), y is 0 on the ground and negative going up.
 */
export function onFace(ctx: Ctx2D, p0: Vec2, dir: Vec2, fn: () => void): void {
  ctx.save();
  ctx.transform(dir[0], dir[1], 0, 1, p0[0], p0[1]);
  fn();
  ctx.restore();
}

/** Top and bottom tone of a masonry face for the way it faces the light. `side` is the right-hand wall of a dimetric box: shaded, but not as dark as a face in deep shade. */
export function faceTones(stone: Stone, lit: Lit): [string, string] {
  if (lit === 'lit') return [mix(stone.light, stone.highlight, 0.4), mix(stone.face, stone.light, 0.35)];
  if (lit === 'shade') return [mix(stone.face, stone.shade, 0.5), mix(stone.shade, stone.deep, 0.55)];
  if (lit === 'side') return [mix(stone.face, stone.shade, 0.3), mix(stone.shade, stone.deep, 0.3)];
  return [mix(stone.face, stone.light, 0.4), mix(stone.face, stone.shade, 0.3)];
}

export interface Merlons {
  w: number;
  gap: number;
  h: number;
  /** Space the merlons evenly so that one stands at each end. */
  fit?: boolean;
  /** Where the first merlon starts (merlon `i` spans `phase + i * (w + gap)`); lets neighbouring pieces continue the pattern. */
  phase?: number;
}

/** Top outline of a crenellated wall piece as [x, height] from left to right, and the merlon spans. */
export function crenels(len: number, base: number, o: Partial<Merlons> = {}): { top: Vec2[]; merlons: Array<readonly [number, number]> } {
  const m = { ...MERLON, ...o };
  let { w, phase = 0 } = m;
  if (m.fit) {
    const n = Math.max(1, Math.round((len + m.gap) / (w + m.gap)));
    w = n === 1 ? len : (len - (n - 1) * m.gap) / n;
    phase = 0;
  }
  const period = w + m.gap;
  const merlons: Array<readonly [number, number]> = [];
  for (let x = phase - period; x < len; x += period) {
    const a = Math.max(0, x);
    const b = Math.min(len, x + w);
    if (b - a > 0.5) merlons.push([a, b]);
  }
  const top: Vec2[] = [];
  const push = (x: number, y: number) => {
    const last = top[top.length - 1];
    if (!last || last[0] !== x || last[1] !== y) top.push([x, y]);
  };
  // A merlon cut off by an end of the piece starts or ends the outline at its full height, with no edge to ink.
  const first = merlons[0];
  push(0, first && first[0] < 0.01 ? base + m.h : base);
  for (const [a, b] of merlons) {
    if (a > 0.01) {
      push(a, base);
      push(a, base + m.h);
    }
    push(b, base + m.h);
    if (b < len - 0.01) push(b, base);
  }
  const last = merlons[merlons.length - 1];
  if (!last || last[1] < len - 0.01) push(len, base);
  return { top, merlons };
}

export interface FaceOptions {
  stone: Stone;
  rand: Rng;
  lit?: Lit;
  /** Top outline [x, height] from left to right. Default: flat at the face height. */
  top?: readonly Vec2[];
  /** The wall goes on at both ends: no ink on the end edges. */
  open?: boolean;
  /** Block length; pieces that must tile pass `len / n`. */
  block?: number;
  /** 0..1: how much single blocks differ in tone. */
  weather?: number;
  /** Painted inside the face frame, clipped to the masonry (stains, moss, ivy). */
  overlay?: () => void;
}

function blockTints(ctx: Ctx2D, len: number, hMax: number, stone: Stone, rand: Rng, block: number, weather: number): void {
  const rows = Math.ceil(hMax / COURSE);
  for (let k = 0; k < rows; k++) {
    const shift = (k % 2) * (block / 2);
    for (let x = shift - block; x < len; x += block) {
      if (!rand.chance(0.18 + weather * 0.35)) continue;
      ctx.fillStyle = rand.chance(0.5) ? rgba(stone.highlight, rand.range(0.1, 0.22)) : rgba(stone.deep, rand.range(0.07, 0.18) + weather * 0.06);
      ctx.fillRect(x, -(k + 1) * COURSE, block, COURSE);
    }
  }
}

function joints(ctx: Ctx2D, len: number, hMax: number, stone: Stone, rand: Rng, block: number, open: boolean): void {
  const rows = Math.ceil(hMax / COURSE);
  const dark = new Path2D();
  const light = new Path2D();
  for (let k = 1; k <= rows; k++) {
    dark.moveTo(0, -k * COURSE);
    dark.lineTo(len, -k * COURSE);
    light.moveTo(0, -k * COURSE + 1);
    light.lineTo(len, -k * COURSE + 1);
  }
  for (let k = 0; k < rows; k++) {
    for (let x = (k % 2) * (block / 2) || block; x < len - 0.5; x += block) {
      const jx = x + rand.range(-0.7, 0.7);
      dark.moveTo(jx, -k * COURSE);
      dark.lineTo(jx, -(k + 1) * COURSE);
      light.moveTo(jx + 0.9, -k * COURSE - 0.5);
      light.lineTo(jx + 0.9, -(k + 1) * COURSE + 0.5);
    }
    // Where the wall goes on, the joints of the even courses fall on the ends: a neighbouring piece must see them.
    if (open && k % 2 === 0) {
      for (const x of [0, len]) {
        dark.moveTo(x, -k * COURSE);
        dark.lineTo(x, -(k + 1) * COURSE);
      }
    }
  }
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba(stone.highlight, 0.34);
  ctx.stroke(light);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = rgba(stone.joint, 0.92);
  ctx.stroke(dark);
}

/**
 * A masonry face: block courses in running bond (14 x 8 px), shaded towards the ground, with an ink outline.
 * `p0`/`dir` place its ground edge (see `onFace`); `len` and `h` are the size of the face.
 */
export function stoneFace(ctx: Ctx2D, p0: Vec2, dir: Vec2, len: number, h: number, o: FaceOptions): void {
  const top = o.top ?? [[0, h], [len, h]];
  const hMax = Math.max(...top.map((p) => p[1]));
  const block = o.block ?? BLOCK;
  const [lightTone, darkTone] = faceTones(o.stone, o.lit ?? 'front');
  const outline: Vec2[] = top.map(([x, y]) => [x, -y]);

  onFace(ctx, p0, dir, () => {
    const body = new Path2D();
    body.moveTo(0, 0);
    body.lineTo(len, 0);
    for (let i = outline.length - 1; i >= 0; i--) body.lineTo(outline[i]![0], outline[i]![1]);
    body.closePath();

    ctx.fillStyle = linearGradient(ctx, 0, -hMax, 0, 0, [[0, lightTone], [1, darkTone]]);
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    blockTints(ctx, len, hMax, o.stone, o.rand, block, o.weather ?? 0.4);
    joints(ctx, len, hMax, o.stone, o.rand, block, o.open ?? false);
    o.overlay?.();
    ctx.fillStyle = linearGradient(ctx, 0, -12, 0, 0, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.24)]]);
    ctx.fillRect(0, -12, len, 12);
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const edges = new Path2D();
    edges.moveTo(0, 0);
    edges.lineTo(len, 0);
    if (o.open) {
      edges.moveTo(0, outline[0]![1]);
      for (const [x, y] of outline) edges.lineTo(x, y);
    } else {
      edges.lineTo(outline[outline.length - 1]![0], outline[outline.length - 1]![1]);
      for (let i = outline.length - 1; i >= 0; i--) edges.lineTo(outline[i]![0], outline[i]![1]);
      edges.lineTo(0, 0);
    }
    ctx.stroke(edges);
  });
}

/** Lit caps on the merlons of a face (call after `stoneFace`, frame of the same face): a slim sunlit top of `depth` px. `len` marks open ends: merlons cut by an end get no ink there. */
export function merlonCaps(
  ctx: Ctx2D,
  p0: Vec2,
  dir: Vec2,
  merlons: ReadonlyArray<readonly [number, number]>,
  baseH: number,
  stone: Stone,
  o: { depth?: number; len?: number } = {},
): void {
  const depth = o.depth ?? 3;
  onFace(ctx, p0, dir, () => {
    const y = -(baseH + MERLON.h);
    for (const [a, b] of merlons) {
      const cap = new Path2D();
      cap.rect(a, y - depth, b - a, depth);
      ctx.fillStyle = lighten(stone.top, 0.1);
      ctx.fill(cap);
      const openL = o.len !== undefined && a < 0.01;
      const openR = o.len !== undefined && b > o.len - 0.01;
      const edge = new Path2D();
      edge.moveTo(a, openL ? y - depth : y);
      edge.lineTo(a, y - depth);
      edge.lineTo(b, y - depth);
      if (!openR) edge.lineTo(b, y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.lineJoin = 'round';
      ctx.stroke(edge);
    }
  });
}

export interface WalkOptions {
  /** The wall goes on: no ink on the end edges. */
  open?: boolean;
  /** Floor tone; default the sunlit stone top. */
  floor?: string;
}

/** The sunlit top of a wall seen from the front: a strip reaching `depth` px up from the front edge at `y`. */
export function walkway(ctx: Ctx2D, x0: number, x1: number, y: number, depth: number, stone: Stone, o: WalkOptions = {}): void {
  const floor = o.floor ?? mix(stone.top, stone.face, 0.12);
  ctx.fillStyle = linearGradient(ctx, 0, y - depth, 0, y, [[0, mix(floor, stone.face, 0.4)], [1, floor]]);
  ctx.fillRect(x0, y - depth, x1 - x0, depth);
  ctx.strokeStyle = rgba(stone.joint, 0.5);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let x = x0 + BLOCK; x < x1 - 1; x += BLOCK * 1.6) {
    ctx.moveTo(x, y - depth);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = rgba(stone.highlight, 0.55);
  ctx.fillRect(x0, y - depth + 1, x1 - x0, 1.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.open) {
    ctx.moveTo(x0, y - depth);
    ctx.lineTo(x1, y - depth);
  } else {
    ctx.moveTo(x0, y);
    ctx.lineTo(x0, y - depth);
    ctx.lineTo(x1, y - depth);
    ctx.lineTo(x1, y);
  }
  ctx.stroke();
}

/** Contact shadow along the foot of a straight wall: it falls to the lower right and fades without a horizontal edge. */
export function footShadow(ctx: Ctx2D, x0: number, x1: number, y: number, reach = 7): void {
  ctx.fillStyle = linearGradient(ctx, 0, y - 1, 0, y + reach, [[0, rgba('#1d160c', 0.34)], [1, rgba('#1d160c', 0)]]);
  ctx.fillRect(x0, y - 1, x1 - x0, reach + 1);
}

export interface RunOptions {
  stone: Stone;
  rand: Rng;
  /** Ground line of the front face. */
  y: number;
  /** Height of the masonry (default: the height of the town wall). */
  height?: number;
  /** The wall goes on at both ends: no ink on the ends and the joints of the courses meet a neighbouring piece. Default true. */
  open?: boolean;
  /** Merlon layout, or `false` for a flat top. */
  merlons?: Partial<Merlons> | false;
  /** Replaces the crenellated outline (e.g. a broken top); give the `merlons` that stand on it. */
  outline?: { top: readonly Vec2[]; merlons: ReadonlyArray<readonly [number, number]> };
  block?: number;
  weather?: number;
  /** Painted in the face frame (x from `x0`, y up is negative), clipped to the masonry. */
  overlay?: () => void;
  /** Draw the wall walk behind the merlons (default true). */
  walk?: boolean;
}

/** A straight stretch of wall from `x0` to `x1`: front face, merlons, sunlit wall walk and foot shadow. Returns the merlon spans. */
export function wallRun(ctx: Ctx2D, x0: number, x1: number, o: RunOptions): ReadonlyArray<readonly [number, number]> {
  const len = x1 - x0;
  const height = o.height ?? WALL_H;
  const open = o.open ?? true;
  const cren = o.outline ?? (o.merlons === false ? undefined : crenels(len, height, o.merlons ?? {}));
  const front = o.y - height;
  footShadow(ctx, x0, x1, o.y);
  if (o.walk ?? true) {
    walkway(ctx, x0, x1, front, WALK, o.stone, { open });
    // Each merlon throws a short shadow to its right across the walk.
    ctx.fillStyle = rgba('#1d160c', 0.17);
    for (const [, b] of cren?.merlons ?? []) ctx.fillRect(x0 + b, front - MERLON.h - 3, Math.min(3.2, len - b), MERLON.h + 3);
  }
  stoneFace(ctx, [x0, o.y], FRONT, len, height, {
    stone: o.stone,
    rand: o.rand,
    top: cren?.top,
    open,
    block: o.block,
    weather: o.weather,
    overlay: o.overlay,
  });
  if (cren) merlonCaps(ctx, [x0, o.y], FRONT, cren.merlons, height, o.stone, { len: open ? len : undefined });
  return cren?.merlons ?? [];
}
