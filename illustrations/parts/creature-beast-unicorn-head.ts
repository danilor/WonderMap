import { shades } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { type Pen, bead, eye, fillPoly, oval, paintMass, stroke } from './town-animals';
import { ear } from './town-animals-heads';

/** The colours of one unicorn. */
export interface UnicornColors {
  coat: string;
  /** Mane and tail: three tones that alternate from lock to lock. */
  hair: readonly [string, string, string];
  hoof: string;
}

const GOLD = '#eab948';
const BLUSH = '#f19bb4';

/** Length of the head along its axis, from the poll to the nose. */
export const HEAD_LEN = 14.4;

const HEAD: readonly Vec2[] = [[-2.6, -3], [-0.2, -3.9], [3.2, -3.6], [7, -2.5], [10.6, -1.2], [13.2, -0.2], [14.3, 1.2], [13.9, 2.7], [12, 3.3], [9.6, 3.1], [7.2, 3.4], [4.6, 4.4], [1.4, 4.6], [-1.8, 3.2]];

const HORN_LEN = 12.5;
const HORN_WIDTH = 2.3;
const HORN_ANGLE = -1.02;
const HORN_ROOT: Vec2 = [3.4, -3];

/** The spiral horn, in the head frame; it grows out from behind the forehead. */
function horn(hp: Pen): void {
  const [ax, ay] = [Math.cos(HORN_ANGLE), Math.sin(HORN_ANGLE)];
  const at = (s: number, side: number): Vec2 => {
    const half = HORN_WIDTH * 0.5 * (1 - s) * side;
    return [HORN_ROOT[0] + ax * HORN_LEN * s - ay * half, HORN_ROOT[1] + ay * HORN_LEN * s + ax * half];
  };
  const tone = shades(GOLD);
  paintMass(hp, [[at(-0.1, -1), at(1, 0), at(1, 0), at(-0.1, 1)]], {
    base: GOLD,
    relief: 1.1,
    line: 0.95,
    detail: () => {
      for (const s of [0.12, 0.3, 0.48, 0.65, 0.8]) stroke(hp, [at(s, -1.2), at(s + 0.11, 1.2)], tone.deep, 0.6, 0.85);
      stroke(hp, [at(0.05, -0.6), at(0.9, -0.05)], tone.highlight, 0.55, 0.9);
    },
  });
}

/** The head of a unicorn in its own frame, the nose along +x: far ear, spiral horn, face with a blush, near ear. */
export function unicornHead(hp: Pen, c: UnicornColors): void {
  const tone = shades(c.coat);
  ear(hp, [-0.6, -3.4], -1.55, 4.2, 2.1, tone.shade);
  horn(hp);
  paintMass(hp, [HEAD], {
    base: c.coat,
    belly: 3.2,
    detail: () => {
      fillPoly(hp, oval(3.6, 2.2, 1.9, 1.3, 10), BLUSH, 0.4);
      fillPoly(hp, oval(13, 2.1, 2.2, 1.7, 10), tone.shade, 0.35);
      bead(hp, 13.3, 1.1, 0.5, '#6b4a56');
      stroke(hp, [[11.8, 3.1], [13.4, 2.7]], '#8a6670', 0.45, 0.9);
    },
  });
  eye(hp, 4.7, -1.1, 1.15);
  stroke(hp, [[3, -1.9], [4.5, -2.5], [6, -1.8]], hp.ink, 0.65);
  stroke(hp, [[3, -1.9], [2.3, -2.7]], hp.ink, 0.5);
  ear(hp, [0.9, -3.5], -1.3, 4.6, 2.2, c.coat, '#efb1b8');
}

/** A four-pointed glint of light. */
export function sparkle(p: Pen, x: number, y: number, r: number): void {
  const n = r * 0.3;
  const star: Vec2[] = [[x, y - r], [x, y - r], [x + n, y - n], [x + r, y], [x + r, y], [x + n, y + n], [x, y + r], [x, y + r], [x - n, y + n], [x - r, y], [x - r, y], [x - n, y - n]];
  paintMass(p, [star], { base: '#fff3b4', relief: 0.4, line: 0.55 });
}
