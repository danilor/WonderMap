import { shades } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Marking, type Pen, band, bead, fillPoly, makePen, paintMass, scaled, stroke } from './town-animals';
import { ear } from './town-animals-heads';
import { type Anat, type Build, neckPoint } from './town-animals-rig';
import { type Carriage, type LegStyle, type Stride, beast, furTail, ruff } from './creature-beast-rig';
import { type Jaw, openMouth, shutMouth } from './creature-beast-mouth';

/** A lean, long-legged wolf in town-animal units (the pen's `k` scales it up). */
const WOLF_BUILD: Build = {
  len: 19,
  depth: 8.2,
  leg: 7.4,
  legW: 2.7,
  hoof: 0,
  round: 2.3,
  back: 0.15,
  hip: -0.2,
  tuck: 2.4,
  chest: 1.2,
  bend: 1.6,
  hindW: 1.2,
  stance: 0.66,
  hump: 0.6,
  neck: { len: 4.2, w0: 8.4, w1: 6.6, rise: 0.5, arch: 0.05, at: 0.07 },
};

/** A pup: short legs, a round body and a big head. */
const PUP_BUILD: Build = {
  len: 12.5,
  depth: 6.8,
  leg: 5.2,
  legW: 2.5,
  hoof: 0,
  round: 2.2,
  back: 0.1,
  hip: 0,
  tuck: 0.6,
  chest: 0.5,
  bend: 0.9,
  hindW: 1.15,
  stance: 0.64,
  neck: { len: 3, w0: 6, w1: 5.4, rise: 0.55, arch: 0.05, at: 0.08 },
};

const WOLF_LEGS: LegStyle = { taper: [1.5, 1.2, 0.95, 0.78, 0.7, 0.78], foot: [3.3, 1.7], bulk: [2.3, 3] };
const PUP_LEGS: LegStyle = { taper: [1.3, 1.1, 0.95, 0.85, 0.8, 0.85], foot: [3.2, 1.8], bulk: [1.8, 2.2] };

type TailPose = 'down' | 'low' | 'out';

/** What distinguishes one wolf from another. */
export interface WolfLook {
  coat: string;
  /** Darker saddle over the back and neck. */
  dark: string;
  /** Pale muzzle, cheeks, belly and legs. */
  pale: string;
  eyes: string;
  stride?: Stride;
  carriage?: Carriage;
  /** Extra head pitch, positive lowers the nose. */
  pitch?: number;
  /** Jaw opening in radians. */
  jaw?: number;
  tail: TailPose;
  pup?: boolean;
}

/** The skull in the head frame: a long muzzle to the right, fur tufts streaming back from the nape and cheek. */
const SKULL: Vec2[] = [
  [-2.6, -2.8], [-0.8, -3.8], [1.8, -4], [3.9, -3.3], [5.7, -2.5], [8, -2], [10.2, -1.6], [11.4, -1], [11.7, 0], [11, 0.9], [9.2, 1.2], [7.4, 1.5], [6.2, 1.9],
  [5.8, 2.6], [4.6, 3.2], [4.2, 5], [4.2, 5], [3, 3.8], [2, 5.6], [2, 5.6], [0.6, 4.2], [-0.6, 5.6], [-0.6, 5.6], [-1.8, 4], [-3.4, 4.4], [-3.4, 4.4], [-3, 2.6],
  [-4.8, 1.4], [-4.8, 1.4], [-3.2, 0], [-4.4, -1.8], [-4.4, -1.8],
];

/** The wolf's jaw: its hinge sits at the corner of the mouth. */
const JAW: Jaw = {
  outline: [[5.6, 1.6], [8, 1.3], [10.2, 1.1], [11, 1.5], [10.4, 2.5], [8.4, 3.1], [6.2, 3.4], [4.8, 3]],
  hinge: [5.6, 2],
  lip: [[6, 1.9], [8, 1.4], [11, 0.9]],
  edge: [[10.8, 1.5], [8, 1.3], [5.8, 1.6]],
  tongue: [[6.4, 1.3], [8.4, 1.1], [10, 1], [9.4, 0.5], [7.6, 0.2]],
  fang: [[10.1, 1], [10.9, 0.9], [10.5, 2.4]],
};

/** A wolf's head in the head frame: pointed ears, a long muzzle, a shaggy cheek ruff. */
function wolfHead(hp: Pen, o: WolfLook): void {
  const p = scaled(hp, o.pup ? 0.98 : 0.9);
  const open = o.jaw ?? 0;
  ear(p, [-0.2, -3.3], -1.12, 5.2, 2.9, shades(o.coat).shade);
  if (open > 0.05) openMouth(p, JAW, open, o.pale);
  else shutMouth(p, JAW, o.pale);
  paintMass(p, [SKULL], {
    base: o.coat,
    belly: 3.4,
    marks: () => {
      fillPoly(p, [[1, -4.2], [5, -3], [10.6, -2.2], [10.4, -0.6], [6.4, -0.8], [2.6, -1.6], [-2, -2]], o.dark, 0.55);
      fillPoly(p, [[4.4, 0.4], [7.4, -0.5], [10.8, -0.2], [11.8, 0.9], [9, 1.8], [6, 1.9], [6, 7], [-6, 7], [-6, 2.4], [0.4, 1.8]], o.pale);
    },
    detail: () => {
      bead(p, 11.2, -0.5, 0.95, '#1b130d');
      bead(p, 10.9, -0.85, 0.28, 'rgba(255,248,232,0.8)');
    },
  });
  stroke(p, [[6.2, 1.8], [8.2, 1.35], [10.6, 0.9]], '#2a1a16', 0.5, 0.9);
  bead(p, 4.6, -1.1, 1.05, o.eyes);
  bead(p, 4.7, -1.1, 0.5, '#1b130d');
  stroke(p, [[3.2, -2.1], [4.6, -2.1], [6.2, -1.4]], '#2a1a16', 0.55, 0.9);
  ear(p, [1.4, -3.5], -1.26, 5.8, 3.1, o.coat, o.pale);
}

/** Where the tail goes, relative to its root: the middle and the tip of its curve. */
const TAIL_ROUTES: Record<TailPose, { mid: Vec2; end: Vec2 }> = {
  down: { mid: [-3, 3.6], end: [-3.6, 12.6] },
  low: { mid: [-4.6, 2.4], end: [-8.4, 10] },
  out: { mid: [-6.4, -1], end: [-13, 3] },
};
const TAIL_WIDTHS = [3.8, 4.8, 5.4, 5.6, 5.2, 4.4, 3.4, 2, 0.5];

/** The centre line of the tail, and how far behind the rump it ends. */
function tailPath(a: Anat, o: WolfLook): { pts: Vec2[]; scale: number } {
  const [x, y] = a.tailRoot;
  const scale = o.pup ? 0.7 : 1;
  const route = TAIL_ROUTES[o.tail];
  const at = ([dx, dy]: Vec2): Vec2 => [x + dx * scale, y + dy * scale];
  return { pts: quadPts([x + 2.4, y + 0.6], at(route.mid), at(route.end), 8), scale };
}

/** The tail is a thick brush, part of the body outline; its tip is dipped in dark fur with a ragged edge. */
function tailMarks(p: Pen, a: Anat, o: WolfLook): void {
  const { pts, scale } = tailPath(a, o);
  const sized = (list: number[]): number[] => list.map((w) => w * scale);
  fillPoly(p, ribbon(pts.slice(0, 7), sized([4.6, 5.8, 6.2, 6, 5.6, 4.8, 4])), o.dark, 0.35);
  const tip = pts.slice(6);
  const tipPoly = ribbon(tip, sized([5.6, 4.4, 2.8]));
  const [l, r] = [tipPoly[0]!, tipPoly[tipPoly.length - 1]!];
  const [px, py] = pts[5]!;
  const [cx, cy] = tip[0]!;
  const reach = Math.hypot(cx - px, cy - py) || 1;
  const [dx, dy] = [((cx - px) / reach) * scale, ((cy - py) / reach) * scale];
  const teeth = [0.25, 0.5, 0.75].map((t, i): Vec2 => [r[0] + (l[0] - r[0]) * t + dx * (i % 2 ? -2 : 0.6), r[1] + (l[1] - r[1]) * t + dy * (i % 2 ? -2 : 0.6)]);
  fillPoly(p, [...tipPoly, ...teeth], shades(o.dark).deep);
}

/** Pale throat and chest along the underside of the neck. */
function throat(p: Pen, a: Anat, o: WolfLook): void {
  const pts: Vec2[] = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const q = neckPoint(a, t);
    return [q.c[0] - q.up[0] * q.w * 0.3, q.c[1] - q.up[1] * q.w * 0.3];
  });
  fillPoly(p, ribbon(pts, [4.6, 4.8, 4.6, 4.2, 3.6]), o.pale, 0.9);
}

/** Dark saddle over the back with a ragged lower edge. */
const saddle = (color: string): Marking => (p, a, salt) => {
  const rand = p.rand.fork(`saddle-${salt}`);
  const edge = a.y0 + (a.y1 - a.y0) * 0.36;
  const pts: Vec2[] = [[a.x0 - 4, a.y0 - 6]];
  for (let x = a.x0 - 3; x <= a.x1 + 4; x += 2.4) pts.push([x, edge + rand.range(-0.9, 0.9)]);
  pts.push([a.x1 + 4, a.y0 - 6]);
  fillPoly(p, pts, color, 0.85);
};

/** A wolf in the pen frame. */
function drawWolf(p0: Pen, o: WolfLook): void {
  const rand = p0.rand.fork('fur');
  beast(p0, {
    build: o.pup ? PUP_BUILD : WOLF_BUILD,
    coat: o.coat,
    legs: o.pup ? PUP_LEGS : WOLF_LEGS,
    stride: o.stride,
    carriage: o.carriage,
    pitch: o.pitch,
    headLen: 10.5,
    tail: -TAIL_ROUTES[o.tail].end[0] * (o.pup ? 0.7 : 1),
    farTone: shades(o.coat).shade,
    marks: (p, a, salt) => {
      saddle(o.dark)(p, a, salt);
      band(o.pale, a.y1 - 1.8, 30)(p, a, salt);
    },
    extra: (a) => [...ruff(a, rand, o.pup ? 0.5 : 1), ...furTail(tailPath(a, o).pts, TAIL_WIDTHS.map((w) => w * (o.pup ? 0.7 : 1)), o.pup ? 0.8 : 1.1, rand.fork('tail'))],
    detail: (q, a) => {
      throat(q, a, o);
      tailMarks(q, a, o);
    },
    head: (hp) => wolfHead(hp, o),
  });
}

/** One wolf of a scene: where its feet stand, how big it is and which way it faces. */
export interface WolfFigure {
  x: number;
  y: number;
  k: number;
  dir?: 1 | -1;
  look: WolfLook;
}

/** Paints the wolves in list order, so the later ones stand in front. */
export function drawWolves(ctx: Ctx2D, rand: Rng, figures: readonly WolfFigure[]): void {
  figures.forEach(({ x, y, k, dir, look }, i) => drawWolf(makePen(ctx, rand.fork(`wolf-${i}`), { x, y, dir, k, inkW: 1.4 }), look));
}
