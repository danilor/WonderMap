import { groundShadow, shades } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Rng, Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Area, type Marking, type Pen, child, fillPoly, oval, paintMass, pt, stroke } from './town-animals';
import { type Anat, type Build, anatomy, neckPoint } from './town-animals-rig';

/** How a beast carries its head: level with the shoulders, hanging low (stalking), lifted or down to the ground. */
export type Carriage = 'fwd' | 'low' | 'up' | 'graze';

export type Stride = 'stand' | 'halt' | 'walk' | 'trot' | 'prance';

interface Step {
  dx: number;
  up: number;
}

/** Foot offsets (near fore, far fore, near hind, far hind) for a body of 17 units; larger bodies stride further. `halt` keeps the feet close together, like a horse at rest; `prance` lifts one diagonal high. */
const STEPS: Record<Stride, readonly [Step, Step, Step, Step]> = {
  stand: [{ dx: 0.6, up: 0 }, { dx: -1.8, up: 0 }, { dx: -0.4, up: 0 }, { dx: 2, up: 0 }],
  halt: [{ dx: 0.5, up: 0 }, { dx: -0.3, up: 0 }, { dx: -0.2, up: 0 }, { dx: 0.6, up: 0 }],
  walk: [{ dx: 2.8, up: 0 }, { dx: -2.6, up: 1.8 }, { dx: -3, up: 0 }, { dx: 2.6, up: 1.8 }],
  trot: [{ dx: 4, up: 0.6 }, { dx: -3.4, up: 2.6 }, { dx: -4.4, up: 0 }, { dx: 3.4, up: 3 }],
  prance: [{ dx: 2.2, up: 3.6 }, { dx: 0.3, up: 0 }, { dx: -2.2, up: 0 }, { dx: 1.4, up: 3.2 }],
};

const CARRIAGES: Record<Carriage, { rise: number; pitch: number }> = {
  fwd: { rise: 0, pitch: 0.16 },
  low: { rise: -0.55, pitch: 0.45 },
  up: { rise: 0.3, pitch: -0.12 },
  graze: { rise: -1.5, pitch: 1.15 },
};

/** Legs of a beast: how thick they stay down to the foot and what the foot looks like. */
export interface LegStyle {
  /** Width along the leg, root to foot, as a fraction of `Build.legW`. */
  taper: readonly number[];
  /** Size of the paw (length, height) in local units. */
  foot: readonly [number, number];
  /** Radius of the muscle that swells where the fore and hind legs meet the body. */
  bulk: readonly [fore: number, hind: number];
  /** Colour of the claws painted on each paw. */
  claws?: string;
  /** Outline of the foot in units of its size from the ground contact point (default: a paw with toes). */
  paw?: readonly Vec2[];
  /** Colour of a hoof painted over the foot; hooves have no claw marks. */
  hoof?: string;
}

export interface BeastSpec {
  build: Build;
  coat: string;
  legs: LegStyle;
  stride?: Stride;
  carriage?: Carriage;
  /** Extra head pitch in radians, positive lowers the nose. */
  pitch?: number;
  /** Length of the head along its axis, used to centre the figure. */
  headLen: number;
  /** How far the tail trails behind the rump, used to centre the figure. */
  tail: number;
  marks?: Marking;
  farTone?: string;
  /** Polygons merged into the outline of the body: ruffs, humps, fur skirts. `place` moves points from the head frame into the body frame, so that a skull can join the silhouette. */
  extra?: (a: Anat, place: (pts: readonly Vec2[]) => Vec2[]) => Vec2[][];
  /** Painted first, in the body frame, under everything: a tail that hangs behind the legs. */
  under?: (p: Pen, a: Anat) => void;
  /** Painted first, in the head frame, behind everything else: a trunk that comes out from under the face. */
  behind?: (hp: Pen, a: Anat) => void;
  /** Painted over the body and under the head. */
  front?: (p: Pen, a: Anat) => void;
  /** Painted inside the body outline after the light (fur strokes, creases). */
  detail?: (p: Pen, a: Anat) => void;
  head: (hp: Pen, a: Anat) => void;
  /** Painted over the head. */
  after?: (hp: Pen, a: Anat, p: Pen) => void;
  shadow?: { len: number; alpha: number };
}

/** The barrel of a beast: back and belly joined into one polygon. */
export const torsoPoly = (a: Anat): Vec2[] => {
  const steps = 12;
  const xs = Array.from({ length: steps + 1 }, (_, i) => -a.half * Math.cos((Math.PI * i) / steps));
  // A tucked belly would otherwise cross the back at the rump and leave a hole in the outline.
  return [...xs.map((x): Vec2 => [x, a.top(x)]), ...xs.reverse().map((x): Vec2 => [x, Math.max(a.bot(x), a.top(x) + 0.8)])];
};

/** The neck of a beast, from the shoulder to the head, as one polygon. */
export function neckPoly(a: Anat): Vec2[] {
  const samples = Array.from({ length: 7 }, (_, i) => neckPoint(a, i / 6));
  return ribbon(samples.map((q) => q.c), samples.map((q) => q.w));
}

/** A paw outline in units of the paw size from the ground contact point: toes forward, heel back. */
const PAW: readonly Vec2[] = [[-0.3, -1.1], [0.15, -1.25], [0.55, -0.9], [0.8, -0.3], [0.7, 0], [-0.3, 0]];

interface LegShape {
  parts: Vec2[][];
  /** Where the paw touches the ground. */
  foot: Vec2;
  /** The foot alone, in local units. */
  paw: Vec2[];
}

function legShape(a: Anat, style: LegStyle, x: number, st: Step, hind: boolean, far: boolean, scale: number): LegShape {
  const { b } = a;
  const [fw, fh] = style.foot;
  const w = b.legW * (hind ? (b.hindW ?? 1.14) : 1) * (far ? 0.94 : 1);
  const root: Vec2 = [x, a.bot(x) - w * 0.9];
  const foot: Vec2 = [x + st.dx * scale, -(st.up * scale + (far ? 1.1 : 0))];
  const ankle: Vec2 = [foot[0] + fw * 0.05, foot[1] - fh * 0.8];
  const kink = (b.bend ?? 1.2) * (hind ? -1 : 1) * (1 + st.up * scale * 0.18);
  const ctrl: Vec2 = [(root[0] + ankle[0]) / 2 + kink * 1.5, (root[1] + ankle[1]) / 2];
  const leg = ribbon(quadPts(root, ctrl, ankle, 5), style.taper.map((t) => w * t));
  const paw = (style.paw ?? PAW).map(([dx, dy]): Vec2 => [foot[0] + fw * dx, foot[1] + fh * dy]);
  const reach = style.bulk[hind ? 1 : 0];
  const muscle = far ? [] : [oval(x + (hind ? 0.6 : 0.3), a.bot(x) - reach * 0.5, reach * 0.85, reach * 1.1, 12)];
  return { parts: [leg, paw, ...muscle], foot, paw };
}

/** A ribbon along `path` whose width eases from `w0` at its first point to `w1` at its last. */
export function strand(path: readonly Vec2[], w0: number, w1: number, ease = 1): Vec2[] {
  const last = Math.max(1, path.length - 1);
  return ribbon(path, path.map((_, i) => w0 + (w1 - w0) * Math.pow(i / last, ease)));
}

/** Pointed tufts of fur along `path`: one small polygon per segment, its tip pushed along `lean`; `spread` sets how much their lengths vary. Add them to a mass to give its outline a shaggy edge. */
export function tufts(path: readonly Vec2[], depth: number, lean: Vec2, rand: Rng, spread: readonly [number, number] = [0.7, 1.25]): Vec2[][] {
  return path.slice(0, -1).map(([ax, ay], i) => {
    const [bx, by] = path[i + 1]!;
    const d = depth * rand.range(spread[0], spread[1]);
    const tip: Vec2 = [ax + (bx - ax) * 0.6 + lean[0] * d, ay + (by - ay) * 0.6 + lean[1] * d];
    const inward = (x: number, y: number): Vec2 => [x - lean[0] * depth * 0.8, y - lean[1] * depth * 0.8];
    // A doubled tip stays crisp when the outline is smoothed.
    return [[ax, ay], tip, tip, [bx, by], inward(bx, by), inward(ax, ay)];
  });
}

/** A furry tail: a ribbon along `pts` with tufts leaning towards the tip along both edges. */
export function furTail(pts: readonly Vec2[], widths: readonly number[], depth: number, rand: Rng): Vec2[][] {
  const n = pts.length;
  const poly = ribbon(pts, widths);
  const [fx, fy] = pts[0]!;
  const [lx, ly] = pts[n - 1]!;
  const len = Math.hypot(lx - fx, ly - fy) || 1;
  const [tx, ty] = [(lx - fx) / len, (ly - fy) / len];
  const lean = (side: number): Vec2 => [tx * 0.9 - ty * 0.4 * side, ty * 0.9 + tx * 0.4 * side];
  return [poly, ...tufts(poly.slice(0, n), depth, lean(1), rand), ...tufts(poly.slice(n), depth, lean(-1), rand)];
}

/** Tufts under the throat and chest and along the crest and the back, merged into the body outline; `shape` makes the tufts (`tufts` or the softer `locks`). */
export function ruff(a: Anat, rand: Rng, fluff = 1, shape: typeof tufts = tufts): Vec2[][] {
  const fx = a.legs.foreX;
  const side = (ts: number[], s: number): Vec2[] => ts.map((t) => neckPoint(a, t)).map((q): Vec2 => [q.c[0] + q.up[0] * q.w * s * 0.5, q.c[1] + q.up[1] * q.w * s * 0.5]);
  const chest = [3.2, 2.1, 1, -0.1, -1.2, -2.3].map((dx): Vec2 => [fx + dx, a.bot(fx + dx) - 0.6]);
  const ridge = [1.4, -0.2, -1.8, -3.4, -5, -6.6, -8.2].map((dx): Vec2 => [a.withers[0] + dx, a.top(a.withers[0] + dx) + 0.4]);
  const mid = neckPoint(a, 0.5);
  const mane: Vec2 = [-mid.dir[0] * 0.85 + mid.up[0] * 0.5, -mid.dir[1] * 0.85 + mid.up[1] * 0.5];
  return [
    ...shape([...side([0.97, 0.88, 0.79, 0.7, 0.61, 0.52], -1), ...chest], 1.9 * fluff, [-0.2, 1], rand.fork('under')),
    ...shape([...side([0.9, 0.78, 0.66, 0.54, 0.42, 0.3, 0.18, 0.06], 1), ...ridge], 1.7 * fluff, mane, rand.fork('crest')),
  ];
}

/** Paints a beast in the pen frame: one merged silhouette for body, neck, near legs and `extra` fur. Returns its anatomy. */
export function beast(p: Pen, spec: BeastSpec): Anat {
  const pose = CARRIAGES[spec.carriage ?? 'fwd'];
  const b = spec.build;
  const a = anatomy(b, b.neck.rise + pose.rise, false);
  const pitch = pose.pitch + (spec.pitch ?? 0);
  const nose = a.headBase[0] + spec.headLen * Math.cos(pitch);
  const x0 = Math.min(-a.half - spec.tail, a.headBase[0]);
  const mid = (x0 + Math.max(a.half + 1, nose)) / 2;
  p.ox -= p.ax * mid;
  p.oy -= p.ay * mid;

  const shadow = spec.shadow ?? { len: 0.62, alpha: 0.34 };
  const [sx, sy] = pt(p, 0, 0);
  groundShadow(p.ctx, sx, sy - 0.6 * p.k, b.len * shadow.len * p.k, (b.depth * 0.3 + 2) * p.k, shadow.alpha);

  const [hx, hy] = a.headBase;
  const hp = child(p, hx, hy, pitch);
  const place = (pts: readonly Vec2[]): Vec2[] => pts.map(([x, y]): Vec2 => [hx + Math.cos(pitch) * x - Math.sin(pitch) * y, hy + Math.sin(pitch) * x + Math.cos(pitch) * y]);
  spec.under?.(p, a);
  spec.behind?.(hp, a);

  const far = spec.farTone ?? shades(spec.coat).shade;
  const scale = b.len / 17;
  const steps = STEPS[spec.stride ?? 'stand'];
  const farLegs = [legShape(a, spec.legs, a.legs.foreX - 1.6 * scale, steps[1], false, true, scale), legShape(a, spec.legs, a.legs.hindX + 1.8 * scale, steps[3], true, true, scale)];
  for (const l of farLegs) paintMass(p, l.parts, { base: far, relief: 0.6, belly: -1, marks: () => spec.marks?.(p, a.area, 'legs'), detail: () => toes(p, l, spec.legs, shades(far).deep, true) });
  const nearLegs = [legShape(a, spec.legs, a.legs.foreX, steps[0], false, false, scale), legShape(a, spec.legs, a.legs.hindX, steps[2], true, false, scale)];

  const area: Area = a.area;
  paintMass(p, [torsoPoly(a), neckPoly(a), ...nearLegs.flatMap((l) => l.parts), ...(spec.extra?.(a, place) ?? [])], {
    base: spec.coat,
    belly: a.belly,
    marks: () => spec.marks?.(p, area, 'body'),
    detail: () => {
      for (const l of nearLegs) toes(p, l, spec.legs, shades(spec.coat).deep, false);
      spec.detail?.(p, a);
    },
  });

  spec.front?.(p, a);
  spec.head(hp, a);
  spec.after?.(hp, a, p);
  return a;
}

function toes(p: Pen, l: LegShape, style: LegStyle, tone: string, far: boolean): void {
  if (style.hoof) {
    fillPoly(p, l.paw, far ? shades(style.hoof).shade : style.hoof);
    return;
  }
  const [fx, fy] = l.foot;
  const [fw, fh] = style.foot;
  for (const dy of [0.3, 0.62]) stroke(p, [[fx + fw * 0.28, fy - fh * dy * 1.3], [fx + fw * 0.52, fy - fh * dy * 0.9]], tone, 0.35, 0.8);
  if (style.claws) for (const dy of [0.28, 0.62]) fillPoly(p, [[fx + fw * 0.64, fy - fh * dy - 0.3], [fx + fw * 0.95, fy - fh * dy + 0.1], [fx + fw * 0.64, fy - fh * dy + 0.3]], style.claws);
}
