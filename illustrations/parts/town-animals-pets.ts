import { shades } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Marking, type Pen, band, bead, child, eyeOn, fillPoly, leaf, oval, paintMass, scaled, spot, stroke, together } from './town-animals';
import { ear, horn } from './town-animals-heads';
import { type Build, type Gait, type NeckPose, quadruped } from './town-animals-rig';

/* ------------------------------------------------------------------------------------ */
/* Dogs                                                                                  */
/* ------------------------------------------------------------------------------------ */

export const DOG_BUILD: Build = {
  len: 16,
  depth: 7.4,
  leg: 6.8,
  legW: 2.3,
  hoof: 1.1,
  round: 2.5,
  back: 0.1,
  hip: 0.3,
  tuck: 1.1,
  chest: 0.5,
  bend: 1.2,
  neck: { len: 4.4, w0: 6, w1: 4.8, rise: 0.62, arch: 0.05, at: 0.08 },
};

export type DogEars = 'flop' | 'prick' | 'fold';

export interface DogHead {
  coat: string;
  muzzle: string;
  ear: string;
  kind: DogEars;
  /** A patch of colour round the eye. */
  patch?: string;
  blaze?: string;
  tongue?: boolean;
  asleep?: boolean;
  marks?: Marking;
  size?: number;
}

const DOG_HEAD: Vec2[] = [[-2.6, -2.2], [-0.8, -3.5], [2, -3.8], [4.4, -2.9], [7.2, -2.2], [9.4, -1.5], [10.4, -0.3], [9.9, 1.2], [7.6, 1.9], [5.4, 2.8], [2.6, 3.6], [-0.4, 3.6], [-2.6, 2.2]];

function dogEar(p: Pen, kind: DogEars, color: string, far: boolean): void {
  const dx = far ? -1.3 : 0;
  if (kind === 'flop') ear(p, [0.6 + dx, -2.8], far ? 1.35 : 1.62, far ? 5 : 5.8, 3.8, color);
  else if (kind === 'prick') ear(p, [-0.2 + dx, -3.1], far ? -1.35 : -1.18, far ? 4.6 : 5.2, 3.1, color, shades(color).highlight);
  else ear(p, [0.6 + dx, -3.2], far ? -0.35 : -0.6, 4.4, 3.4, color);
}

export function dogHead(hp: Pen, o: DogHead): void {
  const p = scaled(hp, o.size ?? 1);
  const t = shades(o.coat);
  dogEar(p, o.kind, o.kind === 'flop' ? shades(o.ear).shade : t.shade, true);
  paintMass(p, [DOG_HEAD], {
    base: o.coat,
    belly: 3.2,
    marks: () => {
      o.marks?.(p, { x0: -3, y0: -4, x1: 10, y1: 4 }, 'head');
      if (o.blaze) fillPoly(p, [[1, -3.9], [4.6, -3.1], [8.4, -2.1], [10.6, -0.9], [10.2, 0.6], [7.6, -0.4], [4.4, -1.5], [1.6, -2.4]], o.blaze);
      if (o.patch) fillPoly(p, oval(3.6, -1.1, 3, 2.6, 10), o.patch);
      fillPoly(p, oval(8, 1, 3.2, 2.2, 10), o.muzzle);
    },
    detail: () => {
      bead(p, 10.1, -0.4, 1, '#1b130d');
      bead(p, 9.8, -0.8, 0.3, 'rgba(255,248,232,0.8)');
      stroke(p, [[9.2, 1.1], [7.4, 1.7], [5.6, 1.5]], '#2a1a16', 0.5, 0.85);
    },
  });
  if (o.tongue) paintMass(p, [[[7.2, 1.5], [8.8, 1.9], [8.7, 4.4], [7.3, 4.7], [6.6, 2.6]]], { base: '#e58a8e', relief: 0.5, line: 0.8 });
  if (o.asleep) stroke(p, [[4.2, -1.7], [5.2, -0.9], [6.3, -1.7]], '#1b130d', 0.75);
  else eyeOn(p, 5.2, -1.5, 0.85, o.patch ?? o.coat);
  dogEar(p, o.kind, o.ear, false);
}

export type DogTail = 'down' | 'up' | 'curl' | 'bushy';

function dogTail(p: Pen, root: Vec2, kind: DogTail, color: string): void {
  const [x, y] = root;
  if (kind === 'up') horn(p, quadPts([x, y], [x - 3.6, y - 0.4], [x - 3.2, y - 5.6], 5), 2.1, 1.1, color);
  else if (kind === 'curl') horn(p, quadPts([x, y], [x - 1.8, y - 4.4], [x + 1.4, y - 6.2], 5), 2.1, 1.1, color);
  else if (kind === 'bushy') paintMass(p, [leaf([x + 0.8, y - 0.2], 2.6, 9.4, 5.2, 0.42)], { base: color, relief: 0.8, line: 0.9 });
  else horn(p, quadPts([x, y], [x - 3.6, y + 0.8], [x - 5, y + 4.6], 5), 2.1, 1.1, color);
}

export interface DogLook {
  coat: string;
  muzzle?: string;
  ear?: string;
  kind: DogEars;
  tail: DogTail;
  tailColor?: string;
  marks?: Marking;
  /** Socks and stockings. */
  legs?: Marking;
  patch?: string;
  blaze?: string;
  tongue?: boolean;
  asleep?: boolean;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  size?: number;
}

export function drawDog(p0: Pen, o: DogLook): void {
  const p = scaled(p0, o.size ?? 1);
  const t = shades(o.coat);
  quadruped(p, {
    build: DOG_BUILD,
    coat: o.coat,
    hoof: '#3a2c22',
    marks: o.marks,
    legMarks: o.legs,
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    pitch: -0.2,
    headLen: 10 * 0.95,
    farTone: t.shade,
    centre: true,
    tail: 4,
    behind: (q, a) => dogTail(q, a.tailRoot, o.tail, o.tailColor ?? o.coat),
    head: (hp) =>
      dogHead(hp, {
        coat: o.coat,
        muzzle: o.muzzle ?? t.light,
        ear: o.ear ?? t.shade,
        kind: o.kind,
        patch: o.patch,
        blaze: o.blaze,
        tongue: o.tongue,
        asleep: o.asleep,
        size: 0.95,
      }),
  });
}

/* ------------------------------------------------------------------------------------ */
/* A dog sitting upright                                                                 */
/* ------------------------------------------------------------------------------------ */

const SIT_BODY: Vec2[] = [[-6.2, -1.2], [-6.8, -4.6], [-5.6, -8.2], [-3, -11], [-0.2, -12.6], [2.6, -13], [4.8, -11.2], [5.6, -8.4], [5.8, -4.4], [5.2, -1.2], [2, -0.3], [-3, -0.3]];

export function drawSittingDog(p0: Pen, o: DogLook): void {
  const p = scaled(p0, o.size ?? 1);
  const t = shades(o.coat);
  const far = ribbon([[1.8, -8], [2.2, -4], [2.4, -0.8]], [2.4, 2.1, 2.1]);
  dogTail(p, [-5.6, -2.4], o.tail === 'bushy' ? 'bushy' : 'down', o.tailColor ?? o.coat);
  paintMass(p, [far, oval(2.8, -0.6, 1.9, 0.9, 8)], { base: t.shade, relief: 0.6, belly: -1 });
  paintMass(p, [SIT_BODY, ribbon([[3.6, -8], [4.2, -4], [4.5, -0.8]], [2.6, 2.2, 2.2]), oval(4.9, -0.6, 2, 0.95, 8), oval(-1.4, -0.9, 3.4, 1.2, 10)], {
    base: o.coat,
    belly: -1,
    marks: () => o.marks?.(p, { x0: -7, y0: -14, x1: 6, y1: 0 }, 'body'),
    detail: () => stroke(p, quadPts([-5.4, -7.6], [-1.6, -9], [-0.4, -3.6], 5), t.deep, 0.7, 0.55),
  });
  const hp = child(p, 3.6, -13.2, -0.08, false);
  dogHead(hp, { coat: o.coat, muzzle: o.muzzle ?? t.light, ear: o.ear ?? t.shade, kind: o.kind, patch: o.patch, blaze: o.blaze, tongue: o.tongue, size: 0.95 });
}

/* ------------------------------------------------------------------------------------ */
/* Deer                                                                                  */
/* ------------------------------------------------------------------------------------ */

export const DEER_BUILD: Build = {
  len: 25,
  depth: 10.6,
  leg: 12.4,
  legW: 2.4,
  hoof: 1.3,
  round: 2.4,
  back: 0.3,
  hip: 0.5,
  tuck: 1.3,
  chest: 0.5,
  bend: 1.5,
  hindW: 1.25,
  neck: { len: 9.4, w0: 7.6, w1: 4.8, rise: 0.9, arch: 0.07, at: 0.1 },
};

const DEER_HEAD: Vec2[] = [[-2.2, -2.4], [-0.2, -3.5], [2.6, -3.3], [5.6, -2.2], [8.6, -1.1], [10.8, 0], [11.4, 1.1], [10.4, 1.9], [8, 2.2], [5.4, 2.8], [2.6, 3.7], [-0.2, 3.6], [-2.2, 2.2]];

function antler(p: Pen, color: string, tines: number, size: number, far: boolean): void {
  const dx = far ? -1.8 : 0;
  const c = far ? shades(color).shade : color;
  const s = size;
  const beam = quadPts([0.4 + dx, -3.2], [-3.4 * s + dx, -9 * s], [2.2 * s + dx, -14.4 * s], 7);
  const at = (t: number): Vec2 => beam[Math.round(t * (beam.length - 1))]!;
  const tine = (f: Vec2, tx: number, ty: number): void => horn(p, quadPts(f, [f[0] + tx * 0.2, f[1] + ty * 0.7], [f[0] + tx, f[1] + ty], 3), 1.3, 0.5, c);
  [0.3, 0.55, 0.78].slice(0, tines).forEach((t, i) => tine(at(t), (3.6 - i * 0.5) * s, -(3 + i * 0.5) * s));
  tine(at(1), 3.4 * s, -2 * s);
  horn(p, beam, 1.9, 0.8, c);
}

export interface DeerHead {
  coat: string;
  muzzle: string;
  ear: string;
  antlers?: { color: string; tines: number; size: number };
  size?: number;
}

export function deerHead(hp: Pen, o: DeerHead): void {
  const p = scaled(hp, o.size ?? 1);
  const t = shades(o.coat);
  const a = o.antlers;
  if (a) antler(p, a.color, a.tines, a.size, true);
  ear(p, [-0.8, -2.6], -2.2, 5.8, 3.4, t.shade);
  paintMass(p, [DEER_HEAD], {
    base: o.coat,
    belly: 3.4,
    marks: () => fillPoly(p, oval(9.6, 1.4, 3, 2, 10), o.muzzle),
    detail: () => {
      bead(p, 11, 0.2, 0.95, '#1b130d');
      stroke(p, [[9.6, 1.8], [7.6, 2], [5.6, 1.9]], '#2a1a16', 0.45, 0.8);
    },
  });
  eyeOn(p, 5.2, -1.4, 1, o.coat);
  if (a) antler(p, a.color, a.tines, a.size, false);
  ear(p, [0, -2.8], -1.9, 6.2, 3.6, o.coat, o.ear);
}

export interface DeerLook {
  coat: string;
  /** Pale belly and chin. */
  pale: string;
  /** Lower legs. */
  socks?: string;
  antlers?: { color: string; tines: number; size: number };
  fawn?: boolean;
  /** White dapples. */
  dapples?: Marking;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  size?: number;
}

export function drawDeer(p0: Pen, o: DeerLook): void {
  const fawn = o.fawn === true;
  const p = scaled(p0, (fawn ? 0.66 : 1) * (o.size ?? 1));
  const t = shades(o.coat);
  const build: Build = fawn ? { ...DEER_BUILD, leg: 11.2, depth: 11, neck: { ...DEER_BUILD.neck, len: 7.6 } } : DEER_BUILD;
  quadruped(p, {
    build,
    coat: o.coat,
    hoof: '#2e2420',
    marks: together(...(o.dapples ? [o.dapples] : []), band(o.pale, -(build.leg + build.depth * 0.25), -build.leg + 1.4), spot('#f6eee0', -build.len / 2 + 2.2, -(build.leg + build.depth * 0.5), 2.6, 3.4)),
    legMarks: o.socks ? band(o.socks, -5.6, 3) : undefined,
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    headLen: (fawn ? 11.4 * 1.2 : 11.4 * 1.12),
    farTone: t.shade,
    centre: true,
    tail: 3,
    behind: (q, a) => {
      const [x, y] = a.tailRoot;
      paintMass(q, [leaf([x + 0.6, y + 0.4], -2.2, 4.2, 2.8, 0.5)], { base: '#f6eee0', relief: 0.7, line: 0.9 });
    },
    head: (hp) => deerHead(hp, { coat: o.coat, muzzle: o.pale, ear: '#e8b9a6', antlers: o.antlers, size: fawn ? 1.2 : 1.12 }),
  });
}
