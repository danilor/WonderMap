import type { Rng, Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Marking, type Pen, bead, eyeOn, fillPoly, oval, paintMass, scaled, stroke } from './town-animals';
import { ear, horn } from './town-animals-heads';

/* ------------------------------------------------------------------------------------ */
/* Heads of sheep, goats and pigs                                                        */
/* ------------------------------------------------------------------------------------ */

/** The curl of a ram's or billy's horn: a spiral that sweeps up, back and down. */
function spiralHorn(p: Pen, color: string, size: number, far: boolean): void {
  const c: Vec2 = [-1.6 + (far ? -1 : 0), -1.2];
  const pts: Vec2[] = [];
  for (let i = 0; i <= 6; i++) {
    const a = -1.5 - (i / 6) * 3.3;
    const r = (4.6 - (i / 6) * 2.2) * size;
    pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
  }
  horn(p, pts, 2.3 * size, 0.8, color);
}

/* ------------------------------------------------------------------------------------ */

export interface SheepHead {
  face: string;
  wool: string;
  muzzle: string;
  ear: string;
  /** Colour of a ram's curled horns. */
  horns?: string;
  /** Woolly poll between the ears. */
  tuft?: boolean;
  marks?: Marking;
  size?: number;
}

const SHEEP_HEAD: Vec2[] = [[-2.4, -2.8], [0.4, -3.7], [3.4, -3.4], [6.2, -2.2], [8.2, -0.4], [8.8, 1.4], [7.6, 3], [4.2, 3.8], [0.8, 4], [-2.2, 2.6]];

export function sheepHead(hp: Pen, o: SheepHead): void {
  const p = scaled(hp, o.size ?? 1);
  if (o.horns) spiralHorn(p, o.horns, 1, true);
  ear(p, [0.2, -2], 3.5, 4.4, 2.3, o.ear);
  paintMass(p, [SHEEP_HEAD], {
    base: o.face,
    belly: 3.4,
    marks: () => {
      o.marks?.(p, { x0: -2, y0: -4, x1: 8, y1: 4 }, 'head');
      fillPoly(p, oval(8.2, 1.9, 2.2, 2.2, 9), o.muzzle, 0.9);
    },
    detail: () => {
      bead(p, 8.9, 0.5, 0.5, '#2a1a16');
      stroke(p, [[6.4, 3.4], [8, 3.5]], '#2a1a16', 0.45, 0.7);
    },
  });
  eyeOn(p, 4.5, -0.9, 0.9, o.face);
  ear(p, [0.9, -1.8], 2.7, 4.2, 2.3, o.ear);
  if (o.tuft) {
    paintMass(p, [[[-2.6, -2.4], [-1.6, -4.4], [0.6, -5.1], [2.8, -4.6], [4, -3.4], [2.4, -2.8], [0.8, -3.2], [-0.6, -2.4]]], { base: o.wool, relief: 0.8, line: 0.9 });
  }
  if (o.horns) spiralHorn(p, o.horns, 1.1, false);
}

/* ------------------------------------------------------------------------------------ */

export interface GoatHead {
  coat: string;
  face?: string;
  muzzle: string;
  ear: string;
  horns?: { color: string; size: number };
  beard?: string;
  marks?: Marking;
  size?: number;
}

const GOAT_HEAD: Vec2[] = [[-2.4, -2.8], [0.2, -3.8], [3.4, -3.6], [6.4, -2.4], [9.2, -0.7], [10.2, 0.9], [9.6, 2.6], [6.8, 3.2], [3.6, 3.9], [0.6, 4.1], [-2.2, 2.8]];

export function goatHead(hp: Pen, o: GoatHead): void {
  const p = scaled(hp, o.size ?? 1);
  const h = o.horns;
  const sweep = (far: boolean): void => {
    if (!h) return;
    const s = h.size;
    const dx = far ? -1.1 : 0;
    horn(p, quadPts([0.8 + dx, -3.5], [-1.4 + dx, -5.6 - s * 1.6], [-5.2 + dx - s * 1.2, -4.8 - s * 1.7], 6), 1.9, 0.6, h.color);
  };
  sweep(true);
  ear(p, [0.1, -2], 3.1, 4, 2.2, o.ear, '#e8a9a0');
  if (o.beard) paintMass(p, [[[8.4, 2.4], [8.6, 4.4], [7.6, 7.4], [6.2, 4.8], [6, 3]]], { base: o.beard, relief: 0.8, line: 0.9 });
  paintMass(p, [GOAT_HEAD], {
    base: o.face ?? o.coat,
    belly: 3.6,
    marks: () => {
      o.marks?.(p, { x0: -2, y0: -4, x1: 9, y1: 4 }, 'head');
      fillPoly(p, oval(9.2, 1.9, 2.2, 2.2, 9), o.muzzle, 0.9);
    },
    detail: () => {
      bead(p, 10.2, 0.8, 0.5, '#3a2a24');
      stroke(p, [[7.4, 3.2], [9.6, 3.2]], '#3a2a24', 0.45, 0.7);
    },
  });
  eyeOn(p, 4.9, -1, 0.95, o.face ?? o.coat);
  ear(p, [0.9, -1.8], 2.8, 4, 2.3, o.ear, '#e8a9a0');
  sweep(false);
}

/* ------------------------------------------------------------------------------------ */

export interface PigHead {
  coat: string;
  face?: string;
  snout: string;
  ear: string;
  marks?: Marking;
  size?: number;
}

const PIG_HEAD: Vec2[] = [[-3, -3.6], [0, -5], [3.6, -4.8], [7, -3.6], [9.8, -2.6], [11, -0.8], [11, 2.4], [10, 4], [7, 4.9], [3, 5.6], [-1, 5.4], [-3.4, 3]];

export function pigHead(hp: Pen, o: PigHead): void {
  const p = scaled(hp, o.size ?? 1);
  ear(p, [-0.2, -4.3], 0.3, 4.6, 3.6, o.ear, '#e9a6a0');
  paintMass(p, [PIG_HEAD], {
    base: o.face ?? o.coat,
    belly: 4.6,
    marks: () => o.marks?.(p, { x0: -3, y0: -5, x1: 8, y1: 5 }, 'head'),
  });
  paintMass(p, [oval(11.1, 1.4, 1.9, 3.2, 12)], {
    base: o.snout,
    relief: 0.8,
    line: 0.9,
    detail: () => {
      bead(p, 11.8, 0.3, 0.55, '#6a3a38');
      bead(p, 11.8, 2.7, 0.55, '#6a3a38');
    },
  });
  eyeOn(p, 6.2, -1.9, 0.85, o.face ?? o.coat);
  stroke(p, [[3.4, 3.8], [6.8, 4.1], [9.6, 3.6]], '#7a4a44', 0.45, 0.65);
  ear(p, [1.4, -4.2], 0.5, 4.8, 3.8, o.ear, '#e9a6a0');
}

/* ------------------------------------------------------------------------------------ */
/* Wool                                                                                  */
/* ------------------------------------------------------------------------------------ */

/** A fluffy outline: an ellipse with a ring of rounded bumps. */
export function fleeceOutline(rand: Rng, cx: number, cy: number, rx: number, ry: number, bumps: number, amp: number, turn = 0): Vec2[] {
  const out: Vec2[] = [];
  for (let b = 0; b < bumps; b++) {
    const k = 1 + rand.range(-0.2, 0.2);
    for (let s = 0; s < 4; s++) {
      const a = turn + ((b + s / 4) / bumps) * Math.PI * 2;
      const q = Math.sin((Math.PI * s) / 4);
      const r = 1 + amp * (q * k - 0.55);
      out.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
    }
  }
  return out;
}

/** Short curls scattered over a fleece, in screen-space ink-brown. */
export function curls(p: Pen, cx: number, cy: number, rx: number, ry: number, count: number, color: string): void {
  const rand = p.rand.fork('curls');
  for (let i = 0; i < count; i++) {
    const a = rand.range(0, Math.PI * 2);
    const d = Math.sqrt(rand.range(0.1, 0.8));
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d * 0.9;
    const r = rand.range(0.9, 1.5);
    const turn = rand.range(0, Math.PI);
    const pts: Vec2[] = [];
    for (let j = 0; j <= 4; j++) {
      const t = turn + (j / 4) * 3.4;
      pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]);
    }
    stroke(p, pts, color, 0.5, 0.55);
  }
}
