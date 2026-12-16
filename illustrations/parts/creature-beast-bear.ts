import { mix } from '../kit/colors';
import { groundShadow, shades } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { type Jaw, openMouth, shutMouth } from './creature-beast-mouth';
import { type Carriage, type LegStyle, type Stride, beast, ruff, tufts } from './creature-beast-rig';
import { quadPts } from './nature-common';
import { type Area, type Marking, type Pen, band, bead, child, fillPoly, makePen, oval, paintMass, pt, scaled, speckles, stroke } from './town-animals';
import type { Build } from './town-animals-rig';

/** Which bear a look describes: it picks the proportions of the body and the head. */
export type BearKind = 'brown' | 'polar' | 'cub';

/** What distinguishes one bear from another. */
export interface BearLook {
  kind: BearKind;
  coat: string;
  /** Darker legs and ears. */
  dark: string;
  /** Pale muzzle. */
  pale: string;
  claws: string;
  /** A pale frost over the back, as on a grizzly. */
  frost?: string;
  /** A pale patch on the chest. */
  blaze?: string;
  /** Reared up on its hind legs with the mouth open, instead of walking on all fours. */
  rear?: boolean;
  stride?: Stride;
  carriage?: Carriage;
  /** Extra head pitch, positive lowers the nose. */
  pitch?: number;
}

interface Proportions {
  build: Build;
  legs: LegStyle;
  /** Size of the head relative to the head frame. */
  head: number;
  /** Strength of the shaggy ruff. */
  fluff: number;
}

const KINDS: Record<BearKind, Proportions> = {
  brown: {
    build: { len: 20, depth: 10.6, leg: 5.4, legW: 4, hoof: 0, round: 2.3, back: 0.2, hip: -1.1, tuck: 0.5, chest: 0.5, bend: 0.6, hindW: 1.12, stance: 0.68, hump: 3.2, neck: { len: 3.6, w0: 11, w1: 9.6, rise: 0.1, arch: 0, at: 0.1 } },
    legs: { taper: [1.12, 1, 0.92, 0.9, 0.96, 1.06], foot: [4.8, 2.4], bulk: [3.8, 4.8] },
    head: 0.85,
    fluff: 0.7,
  },
  polar: {
    build: { len: 21.5, depth: 10, leg: 4.6, legW: 3.8, hoof: 0, round: 2.4, back: 0.1, hip: -0.1, tuck: 0.9, chest: 0.4, bend: 0.7, hindW: 1.1, stance: 0.68, hump: 0.7, neck: { len: 5.4, w0: 8.6, w1: 6.6, rise: 0.15, arch: 0.1, at: 0.08 } },
    legs: { taper: [1.12, 1, 0.92, 0.9, 0.96, 1.06], foot: [5, 2.4], bulk: [3.5, 4.4] },
    head: 0.78,
    fluff: 0.5,
  },
  cub: {
    build: { len: 12, depth: 7.6, leg: 3.2, legW: 3.2, hoof: 0, round: 2.2, back: 0.1, hip: -0.1, tuck: 0.4, chest: 0.3, bend: 0.5, hindW: 1.1, stance: 0.66, hump: 0.4, neck: { len: 2.2, w0: 6.8, w1: 6.2, rise: 0.25, at: 0.08 } },
    legs: { taper: [1.1, 1, 0.94, 0.92, 0.98, 1.08], foot: [3.6, 2], bulk: [2.4, 3] },
    head: 1.1,
    fluff: 0.35,
  },
};

/** The skull in the head frame: a broad dome, a long snout to the right and a shaggy jowl. */
const SKULL: Vec2[] = [
  [-4.4, -2.2], [-3.2, -4.4], [-0.8, -5.6], [2, -5.8], [4.6, -4.9], [6.8, -3.4], [9.4, -2.8], [11.2, -2.5], [12.4, -1.5], [12.6, 0], [11.8, 1.3], [9.6, 1.8], [7.6, 2.2],
  [6.6, 3.4], [5.8, 5], [4.6, 5.4], [4.6, 5.4], [3.4, 4.4], [2.4, 6.2], [2.4, 6.2], [0.8, 4.8], [-0.8, 6.2], [-0.8, 6.2], [-2.2, 4.6], [-3.8, 5.2], [-3.8, 5.2], [-4.6, 3.2], [-5.4, 1.2],
];

const JAW: Jaw = {
  outline: [[6, 2.2], [8.6, 2.1], [11, 1.8], [11.8, 2.6], [10.6, 3.9], [8.2, 4.8], [5.6, 5.2], [4.4, 4.4]],
  hinge: [5.8, 3],
  lip: [[6.8, 2.4], [9.2, 1.9], [11.8, 1.4]],
  edge: [[11, 1.9], [8.6, 2.1], [6, 2.2]],
  tongue: [[6.6, 2.1], [8.6, 1.9], [10.2, 1.7], [9.6, 1.1], [7.6, 1], [6.4, 1.4]],
  fang: [[10.8, 1.5], [11.7, 1.4], [11.3, 3]],
};

const EYE = '#1b130d';
const NOSE = '#1c1713';

/** A round ear with a pale inside, centred at `(x, y)`. */
function roundEar(p: Pen, x: number, y: number, r: number, coat: string, inner: string): void {
  paintMass(p, [oval(x, y, r, r * 0.95, 12)], { base: coat, relief: 0.8 });
  fillPoly(p, oval(x + 0.1, y + 0.2, r * 0.55, r * 0.5, 10), inner, 0.85);
}

/** A bear's head in the head frame: round ears, a broad skull, a long snout with a black nose. */
function bearHead(hp: Pen, o: BearLook, size: number, open = 0): void {
  const p = scaled(hp, size);
  const { shade } = shades(o.coat);
  roundEar(p, -3.4, -4.6, 2, mix(o.coat, shade, 0.4), o.dark);
  if (open > 0.05) openMouth(p, JAW, open, o.pale);
  else shutMouth(p, JAW, o.pale);
  paintMass(p, [SKULL], {
    base: o.coat,
    belly: 3.6,
    marks: () => {
      fillPoly(p, [[6.8, -1.6], [9.6, -2.6], [13, -2.2], [13.4, 1.8], [9.6, 2.4], [7.2, 3]], o.pale, 0.9);
      fillPoly(p, [[-6, -2], [-3, -6], [2, -6.4], [4, -5], [-1, -2.6], [-6, 2]], o.dark, 0.4);
    },
    detail: () => {
      bead(p, 11.8, -0.8, 1.45, NOSE);
      bead(p, 11.3, -1.3, 0.4, 'rgba(255,255,255,0.45)');
    },
  });
  stroke(p, [[11.6, 0.4], [10.6, 1.4], [8.4, 1.9], [6.6, 2.5]], '#2a1a16', 0.5, 0.9);
  bead(p, 6.2, -2.1, 0.85, EYE);
  bead(p, 6.45, -2.4, 0.28, 'rgba(255,248,232,0.9)');
  stroke(p, [[4.6, -3.3], [6.2, -3.6], [7.6, -2.9]], '#2a1a16', 0.6, 0.85);
  roundEar(p, -0.2, -5.7, 2.3, o.coat, o.dark);
}

/** Frost over the back, pale socks and a dark underside: the coat of a bear in the body area. */
const coatMarks = (o: BearLook): Marking => (p, a, salt) => {
  if (o.frost) speckles({ color: o.frost, count: 150, size: [0.12, 0.26], alpha: 0.5 })(p, { ...a, y1: a.y0 + (a.y1 - a.y0) * 0.6 }, salt);
  band(o.dark, a.y1 - 0.6, 30)(p, a, salt);
};

/** A bear on all fours in the pen frame. */
function drawWalker(p0: Pen, o: BearLook): void {
  const k = KINDS[o.kind];
  const rand = p0.rand.fork('fur');
  beast(p0, {
    build: k.build,
    coat: o.coat,
    legs: { ...k.legs, claws: o.claws },
    stride: o.stride,
    carriage: o.carriage,
    pitch: o.pitch,
    headLen: 12.6 * k.head,
    tail: 0.6,
    farTone: shades(o.coat).shade,
    marks: coatMarks(o),
    extra: (a) => ruff(a, rand, k.fluff),
    detail: (q, a) => {
      if (o.blaze) fillPoly(q, oval(a.legs.foreX + 2.2, a.bot(a.legs.foreX) - 3.4, 1.4, 2.4, 10, 0.2), o.blaze, 0.9);
    },
    head: (hp) => bearHead(hp, o, k.head),
  });
}

const SPINE: [Vec2, Vec2, Vec2] = [[-1.8, -8], [-2.8, -14], [1.2, -19.2]];
const TORSO_WIDTHS = [12, 13.4, 14, 13.6, 12, 10.4, 9];
const NECK: [Vec2, Vec2, Vec2] = [[1.2, -18.4], [2.4, -21.4], [3.4, -24.4]];
const NEAR_ARM: [Vec2, Vec2, Vec2] = [[2.6, -17.4], [8.4, -13.2], [11.4, -15.6]];
const FAR_ARM: [Vec2, Vec2, Vec2] = [[0.4, -17.2], [4.4, -12.2], [8.2, -12.4]];
const ARM_WIDTHS = [5.6, 5, 4.4, 4.2, 4.4, 4.8];
const HIP: Vec2 = [-3.4, -8];
const HEAD_AT: Vec2 = [3.4, -24.4];
const ROAR = 0.6;

/** Four claws fanned over the front of a paw centred at `(x, y)`. */
function pawClaws(p: Pen, [x, y]: Vec2, r: number, from: number, color: string): void {
  for (let i = 0; i < 4; i++) {
    const a = from + i * 0.42;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const base = (d: number): Vec2 => [x + c * r * 0.85 - s * d, y + s * r * 0.85 + c * d];
    fillPoly(p, [base(-0.35), [x + c * (r + 1.5), y + s * (r + 1.5)], base(0.35)], color);
  }
}

/** A grizzly reared up on its hind legs, roaring, with both forelegs raised. */
function drawReared(p0: Pen, o: BearLook): void {
  const rand = p0.rand.fork('fur');
  const p = p0;
  const [sx, sy] = pt(p, 0, 0);
  groundShadow(p.ctx, sx + p.k, sy - 0.6 * p.k, 9 * p.k, 2.8 * p.k, 0.34);

  const far = shades(o.coat).shade;
  const arm = (pts: [Vec2, Vec2, Vec2]): Vec2[] => ribbon(quadPts(...pts, 6), ARM_WIDTHS);
  const farFoot: Vec2[] = [[2.6, 0], [2.4, -1.6], [4, -2.6], [7, -2.8], [9.6, -2.2], [10.2, -1], [9.8, 0]];
  paintMass(p, [arm(FAR_ARM), oval(8.8, -12.6, 2.3, 2.1, 12), ribbon(quadPts([2, -6.6], [4.6, -5], [4.8, -2.2], 5), [5.6, 4.6, 3.8, 3.4, 3.6]), farFoot], { base: far, relief: 0.6, belly: -1 });
  pawClaws(p, [8.8, -12.6], 2.1, -0.8, o.claws);

  const torso = ribbon(quadPts(...SPINE, TORSO_WIDTHS.length), TORSO_WIDTHS);
  const n = TORSO_WIDTHS.length;
  const foot: Vec2[] = [[-2.6, 0], [-2.8, -1.6], [-1.4, -2.6], [1.4, -2.8], [4.4, -2.2], [5.2, -1], [4.8, 0]];
  const area: Area = { x0: -9, y0: -22, x1: 6, y1: -2 };
  paintMass(
    p,
    [
      torso,
      ribbon(quadPts(...NECK, 4), [10, 9.4, 8.8, 8.2]),
      ...tufts(torso.slice(0, n), 1.5, [0.25, 0.95], rand.fork('chest')),
      ...tufts(torso.slice(n), 1.5, [-0.3, 0.95], rand.fork('back')),
      oval(HIP[0], HIP[1], 5, 5.6, 14),
      ribbon(quadPts([-2.6, -8.4], [1.8, -5.6], [0.6, -2.2], 5), [6, 5.2, 4.4, 3.8, 3.6]),
      foot,
      oval(-8, -8.6, 1.5, 1.6, 8),
      arm(NEAR_ARM),
      oval(11.8, -16.2, 2.4, 2.2, 12),
    ],
    {
      base: o.coat,
      belly: -9,
      marks: () => {
        if (o.frost) speckles({ color: o.frost, count: 140, size: [0.12, 0.26], alpha: 0.5 })(p, area, 'frost');
        band(o.dark, -4.2, 6)(p, area, 'socks');
        fillPoly(p, ribbon(quadPts([6.2, -14.4], [9.4, -13.4], [11.4, -15.6], 4), [4.6, 4.2, 4, 4.2]), o.dark, 0.75);
      },
    },
  );
  pawClaws(p, [11.8, -16.2], 2.3, -1.1, o.claws);
  for (const dy of [0.5, 1.3]) stroke(p, [[2.2 + dy, -1.6], [3.4 + dy, -0.7]], shades(o.dark).deep, 0.35, 0.8);

  bearHead(child(p, HEAD_AT[0], HEAD_AT[1], -0.3), o, 0.95, ROAR);
}

/** One bear of a scene: where its feet stand, how big it is and which way it faces. */
export interface BearFigure {
  x: number;
  y: number;
  k: number;
  dir?: 1 | -1;
  look: BearLook;
}

/** Paints the bears in list order, so the later ones stand in front. */
export function drawBears(ctx: Ctx2D, rand: Rng, figures: readonly BearFigure[]): void {
  figures.forEach(({ x, y, k, dir, look }, i) => {
    const pen = makePen(ctx, rand.fork(`bear-${i}`), { x, y, dir, k, inkW: 1.5 });
    if (look.rear) drawReared(pen, look);
    else drawWalker(pen, look);
  });
}
