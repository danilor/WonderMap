import { shades } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { quadPts, tube } from './nature-common';
import { type Marking, type Pen, bead, eyeOn, fillPoly, leaf, mapPts, oval, paintMass, pt, scaled, stroke } from './town-animals';

/** A curved horn, antler tine or beak drawn as an inked tube (local points). */
export function horn(p: Pen, pts: readonly Vec2[], w0: number, w1: number, color: string): void {
  tube(p.ctx, mapPts(p, pts), w0 * p.k, w1 * p.k, color, { ink: p.ink, inkW: p.inkW * 0.9, shaded: w0 > 1.3 });
}

/** A ear drawn from a leaf polygon. */
export function ear(p: Pen, base: Vec2, angle: number, len: number, wid: number, color: string, inner?: string): void {
  const poly = leaf(base, angle, len, wid, 0.45);
  paintMass(p, [poly], {
    base: color,
    relief: 0.7,
    line: 0.9,
    detail: inner ? () => fillPoly(p, leaf([base[0] + Math.cos(angle) * len * 0.12, base[1] + Math.sin(angle) * len * 0.12], angle, len * 0.7, wid * 0.52, 0.45), inner, 0.85) : undefined,
  });
}

/* ------------------------------------------------------------------------------------ */
/* Cattle                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface CowHead {
  coat: string;
  /** Colour of the face where it differs from the coat (a white face, a pale blaze). */
  face?: string;
  marks?: Marking;
  muzzle: string;
  ear: string;
  horns?: { color: string; size: number; curve: number };
  ring?: boolean;
  /** Scale of the head. */
  size?: number;
}

const COW_HEAD: Vec2[] = [[-2.4, -3.4], [0.2, -4.6], [3.4, -4.7], [6.4, -3.7], [9.2, -3.1], [11.4, -1.9], [12.3, 0.4], [11.6, 3.3], [9, 4.3], [4.6, 5], [0.6, 4.8], [-2, 2.6]];

export function cowHead(hp: Pen, o: CowHead): void {
  const s = o.size ?? 1;
  const p = scaled(hp, s);
  const h = o.horns;
  if (h) hornPair(p, h, true);
  ear(p, [0, -2.6], Math.PI * 1.08, 5, 2.8, o.ear, '#e8a9a0');
  paintMass(p, [COW_HEAD], {
    base: o.face ?? o.coat,
    belly: 3.4,
    marks: () => {
      o.marks?.(p, { x0: -2, y0: -5, x1: 8, y1: 4 }, 'head');
      fillPoly(p, oval(11, 1.2, 2.6, 3.4, 10), o.muzzle);
      fillPoly(p, [[11.4, -1.4], [13.2, -0.4], [13.2, 2.8], [10.6, 3.6]], o.muzzle);
    },
    detail: () => {
      bead(p, 12, 0.3, 0.6, '#7a4a44');
      stroke(p, [[9.2, 3], [10.8, 3.5], [12, 3]], '#5a3a34', 0.55, 0.8);
    },
  });
  eyeOn(p, 4.7, -1.6, 1, o.face ?? o.coat);
  ear(p, [0.4, -2.4], Math.PI * 0.94, 4.6, 2.7, o.ear, '#e8a9a0');
  if (h) hornPair(p, h, false);
  if (o.ring) {
    const [x, y] = pt(p, 12.5, 2);
    p.ctx.save();
    p.ctx.beginPath();
    p.ctx.arc(x, y + 1.2 * p.k, 1.7 * p.k, 0, Math.PI * 2);
    p.ctx.strokeStyle = '#d6b23a';
    p.ctx.lineWidth = 0.9;
    p.ctx.stroke();
    p.ctx.restore();
  }
}

function hornPair(p: Pen, h: NonNullable<CowHead['horns']>, farSide: boolean): void {
  const z = h.size;
  const shift = farSide ? -1.2 : 0;
  const c = h.curve;
  horn(p, quadPts([0.6 + shift, -4.2], [-0.6 + shift + c * 2.6, -4.6 - z * 1.2], [1.6 + shift + c * 5, -4.4 - z * 3.2], 5), 1.9, 0.7, h.color);
}

/* ------------------------------------------------------------------------------------ */
/* Horses and donkeys                                                                    */
/* ------------------------------------------------------------------------------------ */

export interface HorseHead {
  coat: string;
  muzzle: string;
  ear: string;
  mane: string;
  /** Colour of a white blaze down the face. */
  blaze?: string;
  marks?: Marking;
  donkey?: boolean;
  bridle?: boolean;
  /** Reins and bridle leather. */
  leather?: string;
  /** Ears laid back (galloping, angry) or the default pricked ears. */
  earsBack?: boolean;
  size?: number;
}

const HORSE_HEAD: Vec2[] = [[-2.8, -2.6], [-0.4, -3.9], [3, -3.7], [7, -2.4], [11, -0.6], [14.4, 0.6], [15.4, 2.4], [13.8, 3.8], [10.6, 3.6], [7.4, 3.8], [4, 4.8], [0.6, 4.6], [-2.6, 2.8]];
const DONKEY_HEAD: Vec2[] = [[-2.8, -3], [-0.4, -4.3], [3, -4.1], [7, -2.9], [10.8, -1.4], [13.4, 0], [14.2, 2.2], [12.8, 3.8], [10, 3.8], [7, 4.2], [4, 5.2], [0.6, 5], [-2.6, 3]];

export function horseHead(hp: Pen, o: HorseHead): void {
  const p = scaled(hp, o.size ?? 1);
  const d = o.donkey === true;
  const tone = shades(o.coat);
  const earLen = d ? 8.6 : 4.6;
  const earW = d ? 3.4 : 2.3;
  const a1 = o.earsBack ? -2.5 : d ? -1.38 : -1.28;
  const a0 = o.earsBack ? -2.7 : d ? -1.0 : -1.5;
  ear(p, [-0.6, -3.4], a0, earLen * 0.94, earW * 0.92, tone.shade);
  paintMass(p, [d ? DONKEY_HEAD : HORSE_HEAD], {
    base: o.coat,
    belly: 3.6,
    marks: () => {
      o.marks?.(p, { x0: -2, y0: -4, x1: 14, y1: 4 }, 'head');
      if (o.blaze) fillPoly(p, [[0.6, -3.8], [4, -3.2], [10, -1], [14.2, 0.2], [14.6, 1.8], [10.8, 0.6], [5, -1.4], [1.4, -2.3]], o.blaze);
      fillPoly(p, oval(d ? 12.6 : 13.6, 2.6, 2.7, 2.5, 10), o.muzzle);
    },
    detail: () => {
      bead(p, d ? 13.2 : 14.2, 1.3, 0.55, '#2a1c16');
      stroke(p, [[d ? 11 : 12, 3.7], [d ? 12.8 : 14, 3.5]], '#2a1c16', 0.5, 0.8);
      if (d) {
        const ring = shades(o.muzzle).highlight;
        fillPoly(p, oval(4.5, -1.5, 2.1, 1.8, 9), ring, 0.8);
      }
    },
  });
  eyeOn(p, d ? 4.8 : 4.5, -1.3, 1.05, o.coat);
  if (o.bridle) bridle(p, o.leather ?? '#4a2f1c', d);
  ear(p, [0.9, -3.5], a1, earLen, earW, o.coat, '#e3a9a0');
}

function bridle(p: Pen, color: string, donkey: boolean): void {
  const e = donkey ? 12.4 : 13.4;
  stroke(p, [[0.4, -3.6], [3.4, -0.6], [e - 1.2, 3.6]], p.ink, 1.9);
  stroke(p, [[0.4, -3.6], [3.4, -0.6], [e - 1.2, 3.6]], color, 0.95);
  stroke(p, [[e - 2.6, -0.8], [e - 2, 3.7]], p.ink, 1.9);
  stroke(p, [[e - 2.6, -0.8], [e - 2, 3.7]], color, 0.95);
  bead(p, e - 0.6, 3.6, 0.85, '#d6b23a');
}

/** Forelock between the ears. */
export function forelock(hp: Pen, color: string, size = 1): void {
  paintMass(hp, [[[-0.8, -4.2], [2.4, -4.6], [4.4 * size, -2 * size], [3 * size, -0.4], [1.2, -2.2], [-0.4, -3]]], { base: color, relief: 0.9, line: 0.85 });
}
