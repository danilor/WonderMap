import type { Vec2 } from '../kit/types';
import { type Pen, fillPoly, paintMass } from './town-animals';

/** A jaw in the head frame, drawn shut; `openMouth` swings the lower jaw about its hinge. */
export interface Jaw {
  outline: readonly Vec2[];
  hinge: Vec2;
  /** The upper lip, from the corner of the mouth to the tip of the snout. */
  lip: readonly Vec2[];
  /** The top edge of the lower jaw, from its tip back to the corner. */
  edge: readonly Vec2[];
  tongue: readonly Vec2[];
  /** A fang hanging from the upper lip. */
  fang?: readonly Vec2[];
}

const THROAT = '#7a2f34';
const TONGUE = '#e58a8e';
const FANG = '#fbf6e8';

const turn = ([x, y]: Vec2, [hx, hy]: Vec2, a: number): Vec2 => [hx + (x - hx) * Math.cos(a) - (y - hy) * Math.sin(a), hy + (x - hx) * Math.sin(a) + (y - hy) * Math.cos(a)];

/** Paints the jaw shut. */
export function shutMouth(p: Pen, j: Jaw, color: string): void {
  paintMass(p, [[...j.outline]], { base: color, relief: 0.8, line: 0.9 });
}

/** Paints the lower jaw dropped by `open` radians: a dark throat behind the lip, the jaw, a pink tongue and a fang if there is one. */
export function openMouth(p: Pen, j: Jaw, open: number, color: string): void {
  const swing = (v: Vec2): Vec2 => turn(v, j.hinge, open);
  paintMass(p, [[...j.lip, ...j.edge.map(swing)]], { base: THROAT, relief: 0.5, line: 0.8 });
  paintMass(p, [j.outline.map(swing)], { base: color, relief: 0.8, line: 0.9 });
  fillPoly(p, j.tongue.map(swing), TONGUE);
  if (j.fang) fillPoly(p, [...j.fang], FANG);
}
