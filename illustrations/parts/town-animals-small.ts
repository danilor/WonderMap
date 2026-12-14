import { groundShadow, shades } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Marking, type Pen, bead, child, eye, fillPoly, oval, paintMass, pt, scaled, stroke } from './town-animals';
import { ear, horn } from './town-animals-heads';
import { type Build, type Gait, type NeckPose, quadruped } from './town-animals-rig';

/** Soft contact shadow under a small animal. */
export function shadow(p: Pen, rx: number, ry: number, alpha = 0.32): void {
  const [x, y] = pt(p, 0, 0);
  groundShadow(p.ctx, x, y - 0.5 * p.k, rx * p.k, ry * p.k, alpha);
}

/** Short curved dark strokes across the back: tabby stripes. */
export function stripes(color: string, count: number, depth = 0.7): Marking {
  return (p, a, salt) => {
    const rand = p.rand.fork(`stripes-${salt}`);
    for (let i = 0; i < count; i++) {
      const x = a.x0 + ((i + 0.5) / count) * (a.x1 - a.x0) + rand.range(-0.4, 0.4);
      const y1 = a.y0 + (a.y1 - a.y0) * rand.range(depth - 0.12, depth + 0.1);
      stroke(p, [[x, a.y0 - 1.5], [x + rand.range(-0.9, 0.9), (a.y0 + y1) / 2], [x + rand.range(-0.6, 0.6), y1]], color, 1.25, 0.9);
    }
  };
}

/* ------------------------------------------------------------------------------------ */
/* Cats                                                                                  */
/* ------------------------------------------------------------------------------------ */

export const CAT_BUILD: Build = {
  len: 11,
  depth: 5.4,
  leg: 4.6,
  legW: 1.8,
  hoof: 0.8,
  round: 2.4,
  back: 0.5,
  hip: 0.6,
  tuck: 0.6,
  chest: 0.3,
  bend: 0.9,
  neck: { len: 2.4, w0: 4.6, w1: 4.2, rise: 0.7, at: 0.08 },
};

export interface CatHead {
  coat: string;
  ear: string;
  /** Colour of the eyes. */
  eyes: string;
  muzzle: string;
  /** Marks on the face: a mask, stripes, a blaze. */
  face?: Marking;
  asleep?: boolean;
  size?: number;
}

const CAT_HEAD: Vec2[] = [[-2.4, -1.6], [-1.2, -2.8], [1.4, -3.2], [3.8, -2.6], [5.4, -1.2], [5.8, 0.6], [4.8, 2.2], [2.6, 3.2], [0, 3.2], [-2, 2.2], [-3, 0.2]];

export function catHead(hp: Pen, o: CatHead): void {
  const p = scaled(hp, o.size ?? 1);
  const t = shades(o.coat);
  const inner = '#e9a9a2';
  ear(p, [-1.8, -1.9], -1.78, 4.3, 3.4, t.shade, inner);
  paintMass(p, [CAT_HEAD], {
    base: o.coat,
    belly: 3,
    marks: () => {
      o.face?.(p, { x0: -3, y0: -3.4, x1: 6, y1: 3 }, 'face');
      fillPoly(p, oval(4.2, 1.6, 2.4, 1.7, 10), o.muzzle);
    },
    detail: () => {
      bead(p, 5.6, 0.4, 0.55, '#c9757a');
      stroke(p, [[4.2, 1.8], [5, 2.5], [5.9, 1.9]], '#3a2420', 0.45, 0.85);
    },
  });
  if (o.asleep) {
    stroke(p, [[1.8, -0.9], [2.8, -0.2], [3.9, -0.9]], '#1b130d', 0.7);
  } else {
    bead(p, 3, -0.7, 1.15, o.eyes);
    bead(p, 3.05, -0.7, 0.5, '#1b130d');
    bead(p, 2.7, -1.05, 0.28, 'rgba(255,250,236,0.95)');
  }
  for (const [dy, a] of o.asleep ? ([[1.5, -0.1], [2.1, 0.02]] as const) : ([[1.6, -0.12], [2.2, 0.2]] as const)) {
    stroke(p, [[4.4, dy], [6.2, dy + Math.tan(a) * 1.8], [7.6, dy + Math.tan(a) * 3.6]], 'rgba(255,248,236,0.85)', 0.3);
  }
  ear(p, [1.4, -2.6], -1.2, 4.3, 3.4, o.coat, inner);
}

export interface CatLook {
  coat: string;
  ear?: string;
  eyes?: string;
  muzzle?: string;
  marks?: Marking;
  /** Socks and a pale tail tip. */
  legs?: Marking;
  face?: Marking;
  tail?: string;
  gait?: Gait;
  neck?: NeckPose;
  size?: number;
  /** A curl of the tail while sitting. */
  wrap?: boolean;
}

function catFace(o: CatLook, t = shades(o.coat)): CatHead {
  return { coat: o.coat, ear: o.ear ?? t.shade, eyes: o.eyes ?? '#d6c24a', muzzle: o.muzzle ?? t.light, face: o.face };
}

export function drawCat(p0: Pen, o: CatLook): void {
  const p = scaled(p0, o.size ?? 1);
  const t = shades(o.coat);
  quadruped(p, {
    build: CAT_BUILD,
    coat: o.coat,
    hoof: t.deep,
    marks: o.marks,
    legMarks: o.legs,
    gait: o.gait,
    neck: o.neck,
    pitch: -0.12,
    headLen: 5.8,
    farTone: t.shade,
    centre: true,
    tail: 4,
    shadowLen: 0.7,
    behind: (q, a) => {
      const [x, y] = a.tailRoot;
      horn(q, quadPts([x, y], [x - 4.4, y - 0.8], [x - 3.6, y - 7.6], 6), 1.8, 1.1, o.tail ?? o.coat);
    },
    head: (hp) => catHead(hp, catFace(o, t)),
  });
}

const CAT_SIT: Vec2[] = [[-4.4, -0.6], [-5, -3.2], [-3.8, -6.4], [-1.6, -8.8], [0.8, -9.6], [2.8, -8.2], [3.6, -5.4], [3.8, -2.6], [3.2, -0.6], [0.6, 0], [-2.4, 0]];

export function drawSittingCat(p0: Pen, o: CatLook): void {
  const p = scaled(p0, o.size ?? 1);
  const t = shades(o.coat);
  shadow(p, 6.4, 2.2);
  const tail = quadPts([-4.2, -1.4], [-7.2, 1.6], [-1.4, 1], 6);
  if (!o.wrap) horn(p, quadPts([-4, -1.2], [-8.4, -1.4], [-8.4, -6.6], 6), 2, 1.2, o.tail ?? o.coat);
  paintMass(p, [CAT_SIT, oval(-2.2, -2.8, 3.2, 2.9, 12), ribbon([[2.2, -5], [2.8, -2.4], [3, -0.4]], [1.9, 1.8, 1.8]), oval(3.6, -0.4, 1.8, 0.85, 8)], {
    base: o.coat,
    belly: -1,
    marks: () => {
      o.marks?.(p, { x0: -5, y0: -10, x1: 4, y1: 0 }, 'body');
      o.legs?.(p, { x0: -5, y0: -10, x1: 4, y1: 0 }, 'legs');
    },
    detail: () => stroke(p, quadPts([-4.6, -5.6], [-1.2, -6.6], [-0.4, -2.4], 5), t.deep, 0.6, 0.5),
  });
  if (o.wrap) horn(p, tail, 1.9, 1.2, o.tail ?? o.coat);
  catHead(child(p, 0.4, -9.2, -0.04), catFace(o, t));
}

/** A cat asleep in a ring: head tucked on its paws, tail round the front. */
export function drawSleepingCat(p0: Pen, o: CatLook): void {
  const p = scaled(p0, o.size ?? 1);
  const t = shades(o.coat);
  shadow(p, 8, 2.6);
  const body: Vec2[] = [[-6.2, -1], [-6.8, -3.4], [-5.2, -5.6], [-2, -6.6], [1.8, -6.2], [4.4, -4.6], [5, -2], [3.6, -0.4], [0, 0.1], [-4, 0]];
  paintMass(p, [body, oval(-3.6, -3, 3.4, 2.8, 12)], {
    base: o.coat,
    belly: -1.5,
    marks: () => o.marks?.(p, { x0: -7, y0: -7, x1: 5, y1: 0 }, 'body'),
    detail: () => stroke(p, quadPts([-6, -3.4], [-3.4, -5.4], [0.6, -5.8], 5), t.highlight, 0.5, 0.6),
  });
  catHead(child(p, 1.8, -2.6, 0.5), { ...catFace(o, t), asleep: true });
  horn(p, quadPts([-6, -1.4], [-7, 1.2], [2.8, 0.9], 6), 1.8, 1.2, o.tail ?? o.coat);
}

/* ------------------------------------------------------------------------------------ */
/* Rabbits                                                                               */
/* ------------------------------------------------------------------------------------ */

const BUN_BODY: Vec2[] = [[-4.8, -0.6], [-5.6, -3.2], [-4.8, -5.8], [-2.4, -7.6], [0.8, -7.8], [3, -6.2], [3.8, -3.6], [3.6, -1.2], [1.8, -0.2], [-1.8, 0]];
const BUN_HEAD: Vec2[] = [[-2.4, -1.8], [-0.8, -3.2], [1.8, -3.3], [3.8, -2], [4.8, -0.2], [4.6, 1.6], [2.8, 2.6], [0.2, 2.8], [-2, 2], [-2.8, 0.2]];

export type BunPose = 'sit' | 'graze' | 'hop' | 'loaf';

export interface BunLook {
  coat: string;
  /** Pale chest, belly and cheeks. */
  pale?: string;
  /** Inside of the ears. */
  inner?: string;
  marks?: Marking;
  lop?: boolean;
  pose: BunPose;
  size?: number;
}

function bunHead(hp: Pen, o: BunLook, back: boolean): void {
  const t = shades(o.coat);
  const inner = o.inner ?? '#e9a9a2';
  const lop = o.lop === true;
  const flat = back || o.pose === 'loaf';
  const a0 = lop ? 2 : flat ? -2.75 : -1.95;
  const a1 = lop ? 1.7 : flat ? -2.95 : -1.5;
  const len = lop ? 6 : 7.6;
  ear(hp, [-0.8, -2.7], a0, len * 0.96, 2.8, t.shade, lop ? undefined : inner);
  paintMass(hp, [BUN_HEAD], {
    base: o.coat,
    belly: 2.6,
    marks: () => {
      o.marks?.(hp, { x0: -3, y0: -3.4, x1: 5, y1: 3 }, 'head');
      fillPoly(hp, oval(3.4, 1.3, 2.2, 1.5, 10), o.pale ?? t.light);
    },
    detail: () => {
      bead(hp, 4.7, 0.3, 0.55, '#c9757a');
      stroke(hp, [[3.4, 1.6], [4.3, 2.1], [4.8, 1.4]], '#3a2420', 0.4, 0.8);
    },
  });
  eye(hp, 2.3, -0.7, 0.85);
  ear(hp, [0.6, -2.9], a1, len, 2.8, o.coat, lop ? undefined : inner);
}

export function drawBunny(p0: Pen, o: BunLook): void {
  const p = scaled(p0, o.size ?? 1);
  const t = shades(o.coat);
  const hop = o.pose === 'hop';
  const q = hop ? child(p, 0, -2.2, -0.2) : p;
  shadow(p, 6.4, 2);
  const white = '#f6f2ea';
  paintMass(q, [oval(-5.4, o.pose === 'loaf' ? -2 : -3.2, 1.8, 1.7, 9)], { base: white, relief: 0.6, line: 0.9 });
  const body = o.pose === 'loaf' ? LOAF : BUN_BODY;
  const polys: Vec2[][] = [body, oval(-2.2, o.pose === 'loaf' ? -2 : -2.8, 3.4, o.pose === 'loaf' ? 2.4 : 3, 12), oval(3.4, -0.7, 1.6, 0.8, 8)];
  if (o.pose !== 'loaf') polys.push(oval(-1.2, -0.7, 3, 1, 10));
  paintMass(q, polys, {
    base: o.coat,
    belly: -1,
    marks: () => {
      o.marks?.(q, { x0: -6, y0: -8, x1: 4, y1: 0 }, 'body');
      fillPoly(q, oval(2.6, -2.2, 1.5, 2.2, 8), o.pale ?? t.light, 0.7);
    },
    detail: () => stroke(q, quadPts([-5.4, -4.6], [-2, -6.4], [-0.6, -2.2], 5), t.deep, 0.5, 0.45),
  });
  if (o.pose === 'graze') bunHead(child(q, 3.2, -4.6, 0.95), o, false);
  else if (o.pose === 'loaf') bunHead(child(q, 3.2, -3.4, 0.12), o, true);
  else bunHead(child(q, 2.6, -7, 0.05), o, false);
}

const LOAF: Vec2[] = [[-5.4, -0.6], [-5.6, -2.6], [-3.8, -4.4], [-0.6, -4.8], [2.8, -4], [4.2, -2.2], [3.8, -0.4], [0.8, 0], [-3, 0]];
