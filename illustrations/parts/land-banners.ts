import { darken, lighten, mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { TAU, lerp } from '../kit/math';
import { blob } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, quadPts } from './nature-common';
import { OUTLINE, SHADOW, drawSpearHead, lyingShadow, planted } from './land-weapons';
import { WOOD } from './settle-geom';

const POLE = 2.8;
const FLAG_W = 22;
const FLAG_H = 13;
const FLAG_WAVE = 1.3;
const FLAG_DROOP = 0.1;
/** How much narrower a flag gets towards its fly. */
const FLAG_TAPER = 0.25;
const HANG_W = 13;
const HANG_LEN = 22;
const HANG_SWAY = 2.6;
const BAR_W = 16;
const BAR_THICK = 2.2;
const BRASS = '#c5a04a';
const STEPS = 8;
/** Width of the crumpled cloth's folds. */
const FOLD_W = 0.7;

export type Emblem = 'none' | 'band' | 'disc' | 'cross';

export interface StandardStyle {
  /** Foot of the pole. */
  x: number;
  y: number;
  /** Length of the pole. */
  height: number;
  /** Radians from the vertical, positive leaning to the right. */
  lean?: number;
  cloth: string;
  /** Colour of the emblem painted on the cloth. */
  trim?: string;
  emblem?: Emblem;
  /** A flag flying from the pole, or a banner hung from a crossbar. */
  kind: 'flag' | 'hanging';
  /** How shredded the cloth is, from 0 (whole, with a swallow-tail) to 1 (rags). */
  torn?: number;
  /** The pole has broken off short: splinters on top and only a rag left tied to it. */
  snapped?: boolean;
}

/** A piece of cloth: its outline and a map from cloth coordinates to the canvas. */
interface Cloth {
  outline: Vec2[];
  at: (p: number, q: number) => Vec2;
}

/** The part of the cloth between two values of each coordinate, following its waves. */
function strip(at: Cloth['at'], p0: number, p1: number, q0: number, q1: number): Vec2[] {
  const cols = [0, 0.25, 0.5, 0.75, 1].map((k) => lerp(p0, p1, k));
  return [...cols.map((p) => at(p, q0)), ...cols.reverse().map((p) => at(p, q1))];
}

/** A flag that flies to the right from the pole; `p` runs along it from the pole, `q` down it from the top. */
function flagCloth(rand: Rng, y0: number, torn: number, scale: number): Cloth {
  const phase = rand.range(0, TAU);
  const w = FLAG_W * scale;
  const at = (p: number, q: number): Vec2 => {
    const top = y0 + Math.sin(p * 5.2 + phase) * FLAG_WAVE * Math.min(1, p * 2.5) + p * w * FLAG_DROOP;
    return [POLE / 2 + p * w, top + q * FLAG_H * scale * (1 - FLAG_TAPER * p)];
  };
  const tongues = torn > 0.55 ? 3 : 2;
  const cuts = (tongues - 1) * 2;
  const outline: Vec2[] = [];
  for (let i = 0; i <= STEPS; i++) outline.push(at(i / STEPS, 0));
  for (let k = 0; k <= cuts; k++) outline.push(at(k % 2 === 0 ? 1 - torn * rand.range(0, 0.42) : rand.range(0.5, 0.74) - torn * 0.08, k / cuts));
  for (let i = STEPS - 1; i >= 0; i--) outline.push(at(i / STEPS, torn > 0.3 && i > 2 && i % 2 === 0 ? 1 - torn * rand.range(0, 0.18) : 1));
  return { outline, at };
}

/** A banner hung from a crossbar; `p` runs across it from -1 to 1, `q` down it from the bar. */
function hangingCloth(rand: Rng, bar: number, torn: number): Cloth {
  const phase = rand.range(0, TAU);
  const at = (p: number, q: number): Vec2 => [(p * HANG_W) / 2 + HANG_SWAY * q ** 1.4 + Math.sin(q * 4 + phase) * 0.6 * q, bar + 1 + q * HANG_LEN];
  const tip = (): number => 1 - torn * rand.range(0, 0.45);
  const notch = (tipEnd: number): number => tipEnd - 0.22 - torn * 0.12 - rand.range(0, 0.08);
  const [left, middle, right] = [tip(), tip(), tip()];
  const outline: Vec2[] = [
    at(-1, 0), at(0, 0), at(1, 0), at(1, 0.32), at(1, 0.62),
    at(2 / 3, right), at(1 / 3, notch(Math.min(right, middle))), at(0, middle), at(-1 / 3, notch(Math.min(left, middle))), at(-2 / 3, left),
    at(-1, 0.62), at(-1, 0.32),
  ];
  return { outline, at };
}

/** Ink, shaded cloth, whatever is painted on it (clipped to it) and a crisp edge. */
function paintCloth(ctx: Ctx2D, c: Cloth, color: string, from: Vec2, to: Vec2, detail: () => void): void {
  shape(ctx, c.outline, { fill: INK, stroke: INK, width: OUTLINE * 2 });
  shape(ctx, c.outline, { fill: linearGradient(ctx, from[0], from[1], to[0], to[1], [lighten(color, 0.2), color, darken(color, 0.3)]) });
  clipped(ctx, c.outline, detail);
  shape(ctx, c.outline, { stroke: INK, width: OUTLINE * 0.8 });
}

function fold(ctx: Ctx2D, pts: readonly Vec2[], color: string): void {
  line(ctx, pts, rgba(darken(color, 0.55), 0.4), FOLD_W);
}

/** A standard: a pole planted in the ground with a flag or a banner, from whole to in rags. */
export function drawStandard(ctx: Ctx2D, rand: Rng, o: StandardStyle): void {
  const lean = o.lean ?? 0;
  const torn = o.torn ?? 0;
  const wood = shades(WOOD.base);
  const trim = o.trim ?? mix(o.cloth, '#f0e0b0', 0.6);
  const top = -o.height;
  planted(ctx, o.x, o.y, () => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(lean);
    line(ctx, [[0, 0], [0, top]], INK, POLE + OUTLINE * 2);
    line(ctx, [[0, 0], [0, top]], wood.base, POLE);
    line(ctx, [[-POLE * 0.22, -1], [-POLE * 0.22, top + 1]], wood.highlight, POLE * 0.3);
    line(ctx, [[POLE * 0.3, -1], [POLE * 0.3, top + 1]], wood.shade, POLE * 0.25);
    if (o.snapped) {
      shape(ctx, [[-1.4, top + 0.4], [-1, top - 2.8], [-0.1, top - 0.8], [0.7, top - 3.8], [1.4, top + 0.4]], { fill: wood.light, stroke: INK, width: OUTLINE });
    } else {
      ctx.save();
      ctx.translate(0, top);
      drawSpearHead(ctx, 'leaf', 7);
      ctx.restore();
    }
    if (o.kind === 'flag') {
      const scale = o.snapped ? 0.55 : 1;
      const flag = flagCloth(rand, top + (o.snapped ? 1 : 4.5), torn, scale);
      const emblem = o.emblem ?? 'none';
      paintCloth(ctx, flag, o.cloth, flag.at(0, 0), flag.at(1, 1), () => {
        for (const q of [0.33, 0.66]) fold(ctx, [0.04, 0.3, 0.55, 0.8].map((p) => flag.at(p, q)), o.cloth);
        if (emblem === 'band' || emblem === 'cross') shape(ctx, strip(flag.at, 0, 1, emblem === 'band' ? 0.36 : 0.4, emblem === 'band' ? 0.64 : 0.6), { fill: trim });
        if (emblem === 'cross') shape(ctx, strip(flag.at, 0.3, 0.46, 0, 1), { fill: trim });
        if (emblem === 'disc') {
          const [dx, dy] = flag.at(0.42, 0.5);
          ellipse(ctx, dx, dy, FLAG_H * 0.22, FLAG_H * 0.22, { fill: trim, stroke: rgba(INK, 0.4), width: 0.5 });
        }
      });
    } else {
      const bar = top + 9;
      const banner = hangingCloth(rand, bar, torn);
      const emblem = o.emblem ?? 'none';
      paintCloth(ctx, banner, o.cloth, banner.at(-1, 0), banner.at(1, 1), () => {
        for (const p of [-0.35, 0.35]) fold(ctx, [0.1, 0.4, 0.7, 0.95].map((q) => banner.at(p, q)), o.cloth);
        if (emblem === 'band' || emblem === 'cross') shape(ctx, strip(banner.at, -0.24, 0.24, 0, 1.1), { fill: trim });
        if (emblem === 'cross') shape(ctx, strip(banner.at, -1.1, 1.1, 0.26, 0.42), { fill: trim });
        if (emblem === 'disc') {
          const [dx, dy] = banner.at(0, 0.36);
          ellipse(ctx, dx, dy, HANG_W * 0.24, HANG_W * 0.24, { fill: trim, stroke: rgba(INK, 0.4), width: 0.5 });
        }
      });
      line(ctx, [[-BAR_W / 2, bar], [BAR_W / 2, bar]], INK, BAR_THICK + OUTLINE * 2);
      line(ctx, [[-BAR_W / 2, bar], [BAR_W / 2, bar]], wood.base, BAR_THICK);
      line(ctx, [[-BAR_W / 2 + 1, bar - 0.6], [BAR_W / 2 - 1, bar - 0.6]], wood.highlight, 0.6);
      for (const s of [-1, 1]) {
        dot(ctx, (s * BAR_W) / 2, bar, 1.9 + OUTLINE * 0.5, INK);
        dot(ctx, (s * BAR_W) / 2, bar, 1.9, BRASS);
      }
    }
    ctx.restore();
  });
}

export interface CrumpledStyle {
  x: number;
  y: number;
  rx: number;
  ry: number;
  cloth: string;
  trim?: string;
}

/** Cloth lying in a heap on the ground: a trampled banner, a fallen tent. */
export function drawCrumpledCloth(ctx: Ctx2D, rand: Rng, o: CrumpledStyle): void {
  const outline = blob(rand, o.x, o.y, o.rx, o.ry, { points: 16, jitter: 0.24, lobes: 3, lobeAmp: 0.12 });
  softBlob(ctx, o.x + 1, o.y + 1.2, o.rx * 1.1, o.ry * 1.25, SHADOW, 0.3);
  const cloth: Cloth = { outline, at: (p, q) => [o.x + p * o.rx, o.y + q * o.ry] };
  paintCloth(ctx, cloth, o.cloth, [o.x - o.rx, o.y - o.ry], [o.x + o.rx, o.y + o.ry], () => {
    if (o.trim) shape(ctx, strip(cloth.at, -1.2, 1.2, -0.3, 0.2), { fill: o.trim });
    for (let i = 0; i < 3; i++) {
      const a: Vec2 = [o.x + rand.range(-0.8, 0) * o.rx, o.y + rand.range(-0.7, 0.7) * o.ry];
      const b: Vec2 = [o.x + rand.range(0.1, 0.9) * o.rx, o.y + rand.range(-0.7, 0.7) * o.ry];
      fold(ctx, quadPts(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + rand.range(-2, 2)], b, 6), o.cloth);
    }
  });
}

export interface FallenStandardStyle {
  /** The butt of the pole. */
  x: number;
  y: number;
  length: number;
  /** Direction of the pole in radians: 0 points right, a small negative angle rises to the right. */
  angle: number;
  cloth: string;
  trim?: string;
}

/** A standard that has fallen: the pole and its spearhead on the ground and the cloth in a heap beside it. */
export function drawFallenStandard(ctx: Ctx2D, rand: Rng, o: FallenStandardStyle): void {
  const dir: Vec2 = [Math.cos(o.angle), Math.sin(o.angle)];
  const head: Vec2 = [o.x + dir[0] * o.length, o.y + dir[1] * o.length];
  const wood = shades(WOOD.base);
  drawCrumpledCloth(ctx, rand, {
    x: o.x + dir[0] * o.length * 0.7,
    y: o.y + dir[1] * o.length * 0.7 + 3.5,
    rx: 12,
    ry: 4.6,
    cloth: o.cloth,
    ...(o.trim ? { trim: o.trim } : {}),
  });
  lyingShadow(ctx, [o.x, o.y], head, POLE + 1);
  line(ctx, [[o.x, o.y], head], INK, POLE + OUTLINE * 2);
  line(ctx, [[o.x, o.y], head], wood.base, POLE);
  line(ctx, [[o.x, o.y - 0.7], [head[0], head[1] - 0.7]], wood.highlight, 0.8);
  ctx.save();
  ctx.translate(head[0], head[1]);
  ctx.rotate(o.angle + Math.PI / 2);
  drawSpearHead(ctx, 'leaf', 7);
  ctx.restore();
}
