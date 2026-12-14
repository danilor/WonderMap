import { groundShadow, shades } from '../kit/draw';
import { clamp } from '../kit/math';
import { ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Area, type Marking, type Pen, child, fillPoly, oval, paintMass, pt } from './town-animals';

/* ------------------------------------------------------------------------------------ */
/* Anatomy of a four-legged animal seen from the side, a little from above               */
/* ------------------------------------------------------------------------------------ */

export interface NeckSpec {
  len: number;
  /** Width at the shoulder and where it meets the head. */
  w0: number;
  w1: number;
  /** Angle above the horizontal, radians. */
  rise: number;
  /** Bow of the crest: positive arches the neck upwards. */
  arch?: number;
  /** Where the neck leaves the body, as a fraction of the body length measured from the chest. */
  at?: number;
}

export interface Build {
  len: number;
  depth: number;
  /** Gap between the ground and the belly. */
  leg: number;
  legW: number;
  hoof: number;
  neck: NeckSpec;
  /** Superellipse exponent of the barrel: 2 is an ellipse, larger is boxier. */
  round?: number;
  /** Arch (positive) or sway (negative) of the back. */
  back?: number;
  /** Height of the rump above the shoulders. */
  hip?: number;
  /** A hump over the shoulders. */
  hump?: number;
  /** How far the belly is tucked up towards the hind legs. */
  tuck?: number;
  /** Extra depth of the chest. */
  chest?: number;
  /** Leg position as a fraction of the half length. */
  stance?: number;
  /** Thickness of the hind legs compared to the forelegs. */
  hindW?: number;
  /** How far the knees and hocks kink. */
  bend?: number;
}

export interface Anat {
  b: Build;
  half: number;
  top: (x: number) => number;
  bot: (x: number) => number;
  tailRoot: Vec2;
  neckRoot: Vec2;
  headBase: Vec2;
  withers: Vec2;
  /** Local y of the belly line, used for shading. */
  belly: number;
  area: Area;
  lie: boolean;
  legs: { foreX: number; hindX: number };
}

export type Gait = 'stand' | 'walk' | 'trot' | 'rear';
export type NeckPose = 'fwd' | 'up' | 'low' | 'graze' | 'back';

interface Step {
  dx: number;
  up: number;
}

/** Foot offsets for the near fore, far fore, near hind and far hind leg. */
const STEPS: Record<Gait, readonly [Step, Step, Step, Step]> = {
  stand: [{ dx: 0.6, up: 0 }, { dx: -1.8, up: 0 }, { dx: -0.4, up: 0 }, { dx: 2, up: 0 }],
  walk: [{ dx: 2.8, up: 0 }, { dx: -2.6, up: 1.8 }, { dx: -3, up: 0 }, { dx: 2.6, up: 1.8 }],
  trot: [{ dx: 4, up: 0.6 }, { dx: -3.4, up: 2.6 }, { dx: -4.4, up: 0 }, { dx: 3.4, up: 3 }],
  rear: [{ dx: 3, up: 2 }, { dx: 0, up: 3.4 }, { dx: -1, up: 0 }, { dx: 1.2, up: 0 }],
};

export function anatomy(b: Build, rise: number, lie: boolean): Anat {
  const n = b.round ?? 2.6;
  const half = b.len / 2;
  const hh = b.depth / 2;
  const cy = -((lie ? 1.6 : b.leg) + hh);
  const prof = (u: number): number => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), n)), 1 / n);
  const uOf = (x: number): number => clamp(x / half, -1, 1);
  const top = (x: number): number => {
    const u = uOf(x);
    const hump = (b.hump ?? 0) * Math.exp(-Math.pow((u - 0.42) / 0.34, 2));
    return cy - hh * prof(u) - (b.back ?? 0) * (1 - u * u) + (b.hip ?? 0) * u * 0.5 - hump;
  };
  const bot = (x: number): number => {
    const u = uOf(x);
    return cy + hh * prof(u) - (b.tuck ?? 0) * hh * 0.6 * Math.pow(Math.max(0, -u), 1.3) + (b.chest ?? 0) * hh * u * u * Math.max(0, u);
  };
  const nk = b.neck;
  const nx = half - (nk.at ?? 0.14) * b.len;
  const neckRoot: Vec2 = [nx, top(nx) + b.depth * 0.22];
  const headBase: Vec2 = [nx + Math.cos(rise) * nk.len, neckRoot[1] - Math.sin(rise) * nk.len];
  const stance = b.stance ?? 0.64;
  return {
    b,
    half,
    top,
    bot,
    tailRoot: [-half + 0.8, top(-half + 1.6) + 1.2],
    neckRoot,
    headBase,
    withers: [half * 0.42, top(half * 0.42)],
    belly: cy + hh,
    area: { x0: -half + 1, y0: cy - hh * 0.8, x1: half + nk.len * Math.cos(rise), y1: cy + hh * 0.8 },
    lie,
    legs: { foreX: half * stance, hindX: -half * stance },
  };
}

function torsoPoly(a: Anat): Vec2[] {
  const steps = 12;
  const xs = Array.from({ length: steps + 1 }, (_, i) => -a.half * Math.cos((Math.PI * i) / steps));
  return [...xs.map((x): Vec2 => [x, a.top(x)]), ...xs.reverse().map((x): Vec2 => [x, a.bot(x)])];
}

function neckPath(a: Anat): { pts: Vec2[]; widths: number[] } {
  const { neckRoot: r, headBase: e, b } = a;
  const nk = b.neck;
  const dx = e[0] - r[0];
  const dy = e[1] - r[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const start: Vec2 = [r[0] - ux * 2.4, r[1] - uy * 2.4];
  const bow = (nk.arch ?? 0) * nk.len;
  const mid: Vec2 = [(start[0] + e[0]) / 2 + uy * bow, (start[1] + e[1]) / 2 - ux * bow];
  const pts = quadPts(start, mid, e, 6);
  return { pts, widths: pts.map((_, i) => nk.w0 + (nk.w1 - nk.w0) * Math.pow(i / (pts.length - 1), 0.8)) };
}

function neckPoly(a: Anat): Vec2[] {
  const { pts, widths } = neckPath(a);
  return ribbon(pts, widths);
}

/** A spot along the neck: `t` runs from the shoulder (0) to the head (1). `up` is the unit vector across the neck, towards the crest. */
export function neckPoint(a: Anat, t: number): { c: Vec2; dir: Vec2; up: Vec2; w: number } {
  const { pts, widths } = neckPath(a);
  const f = clamp(t, 0, 1) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const r = f - i;
  const p0 = pts[i]!;
  const p1 = pts[i + 1]!;
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
  const dir: Vec2 = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
  return {
    c: [p0[0] + (p1[0] - p0[0]) * r, p0[1] + (p1[1] - p0[1]) * r],
    dir,
    up: [dir[1], -dir[0]],
    w: (widths[i] ?? 1) * (1 - r) + (widths[i + 1] ?? 1) * r,
  };
}

const LEG_TAPER = [1, 0.94, 0.8, 0.66, 0.6, 0.66] as const;

function legPoly(a: Anat, x: number, st: Step, hind: boolean, far: boolean): { poly: Vec2[]; foot: Vec2; w: number } {
  const { b } = a;
  const w = b.legW * (hind ? (b.hindW ?? 1.14) : 1) * (far ? 0.94 : 1);
  const root: Vec2 = [x, a.bot(x) - w * 0.9];
  const foot: Vec2 = [x + st.dx, -(st.up + (far ? 1.1 : 0))];
  const kink = (b.bend ?? 1.2) * (hind ? -1 : 1) * (1 + st.up * 0.18);
  const ctrl: Vec2 = [(root[0] + foot[0]) / 2 + kink * 1.5, (root[1] + foot[1]) / 2];
  const pts = quadPts(root, ctrl, foot, 5);
  return { poly: ribbon(pts, LEG_TAPER.map((t) => w * t)), foot, w };
}

const hoofPoly = (foot: Vec2, w: number, h: number): Vec2[] => [
  [foot[0] - w * 0.46, foot[1] - h],
  [foot[0] + w * 0.46, foot[1] - h],
  [foot[0] + w * 0.62, foot[1] + 0.2],
  [foot[0] - w * 0.58, foot[1] + 0.2],
];

/** The legs of a lying animal: folded under the body. */
function lyingLegs(a: Anat): { near: Vec2[][]; far: Vec2[][]; hooves: Vec2[][] } {
  const { b } = a;
  const w = b.legW;
  const fx = a.legs.foreX;
  const hx = a.legs.hindX;
  const foreLeg = (dx: number, dy: number): Vec2[] => ribbon(quadPts([fx + dx - 1, -w * 1.2 + dy], [fx + dx + 2, -w * 0.5 + dy], [fx + dx + b.len * 0.2, -w * 0.45 + dy], 4), [w * 1.1, w * 0.9, w * 0.74, w * 0.7, w * 0.7]);
  const near = [foreLeg(0, 0), oval(hx + 1, -w * 1.5, b.len * 0.2, w * 2.1, 14)];
  const far = [foreLeg(3, -1)];
  const hooves = [hoofPoly([fx + b.len * 0.2 + 0.4, -w * 0.45], w * 0.8, b.hoof * 0.8), hoofPoly([hx + b.len * 0.2 + 1.5, -1.2], w * 0.8, b.hoof * 0.8)];
  return { near, far, hooves };
}

/* ------------------------------------------------------------------------------------ */
/* The quadruped painter                                                                 */
/* ------------------------------------------------------------------------------------ */

export interface QuadSpec {
  build: Build;
  coat: string;
  hoof: string;
  marks?: Marking;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  /** Length of the head, used to put a grazing muzzle on the ground. */
  headLen: number;
  /** Extra head pitch in radians, positive lowers the nose. */
  pitch?: number;
  head: (hp: Pen, a: Anat) => void;
  /** Painted over the legs only (socks, stockings), on both sides. */
  legMarks?: Marking;
  /** Painted first, behind the legs (tails, udders, far-side gear). */
  behind?: (p: Pen, a: Anat) => void;
  /** Painted over the body, under the head (manes, saddles, yokes). */
  front?: (p: Pen, a: Anat) => void;
  /** Painted over the head (forelocks, reins); also gets the body frame. */
  after?: (hp: Pen, a: Anat, p: Pen) => void;
  /** Extra clipped detail inside the body outline after the light. */
  detail?: (p: Pen, a: Anat) => void;
  farTone?: string;
  shadow?: number;
  /** Shadow reach as a fraction of the body length. */
  shadowLen?: number;
  /** How far the tail trails behind the rump. */
  tail?: number;
  /** Centre the figure (tail to nose) on the pen origin instead of the middle of the body. */
  centre?: boolean;
}

function neckPlan(spec: QuadSpec): { rise: number; pitch: number; mirror: boolean } {
  const rise = spec.build.neck.rise;
  const extra = spec.pitch ?? 0;
  switch (spec.neck ?? 'fwd') {
    case 'up':
      return { rise: rise + 0.3, pitch: -0.12 + extra, mirror: false };
    case 'low':
      return { rise: rise - 0.55, pitch: 0.45 + extra, mirror: false };
    case 'graze':
      return { rise: -0.88, pitch: 99, mirror: false };
    case 'back':
      return { rise: rise * 0.9, pitch: 0.38 + extra, mirror: true };
    default:
      return { rise, pitch: 0.16 + extra, mirror: false };
  }
}

export function quadruped(p: Pen, spec: QuadSpec): Anat {
  const { ctx } = p;
  const plan = neckPlan(spec);
  const lie = spec.lie ?? false;
  const a = anatomy(spec.build, plan.rise, lie);
  const b = spec.build;

  let pitch = plan.pitch;
  if (pitch === 99) {
    const reachY = a.headBase[1] + 0.5;
    pitch = Math.asin(clamp((-1.2 - reachY) / spec.headLen, 0.35, 0.97)) + (spec.pitch ?? 0);
  }
  if (spec.centre) {
    const nose = a.headBase[0] + (plan.mirror ? -1 : 1) * spec.headLen * Math.cos(pitch);
    const x0 = Math.min(-a.half - (spec.tail ?? 4), nose);
    const x1 = Math.max(a.half + 1, nose);
    const mid = (x0 + x1) / 2;
    p.ox -= p.ax * mid;
    p.oy -= p.ay * mid;
  }
  const [sx, sy] = pt(p, 0, 0);
  const reach = b.len * (spec.shadowLen ?? 0.62) * p.k;
  groundShadow(ctx, sx, sy - 0.6 * p.k, reach, (b.depth * 0.3 + 2) * p.k, spec.shadow ?? 0.34);

  spec.behind?.(p, a);

  const far = spec.farTone ?? shades(spec.coat).shade;
  const gait = STEPS[spec.gait ?? 'stand'];
  const nearPolys: Vec2[][] = [];
  const hooves: Vec2[][] = [];
  if (lie) {
    const legs = lyingLegs(a);
    paintMass(p, legs.far, { base: far, relief: 0.6, belly: -1 });
    nearPolys.push(...legs.near);
    hooves.push(...legs.hooves);
  } else {
    const parts = [
      { x: a.legs.foreX - 1.6, st: gait[1], hind: false, far: true },
      { x: a.legs.hindX + 1.8, st: gait[3], hind: true, far: true },
    ].map((l) => legPoly(a, l.x, l.st, l.hind, true));
    for (const l of parts) paintMass(p, [l.poly], { base: far, relief: 0.6, belly: -1, marks: () => spec.legMarks?.(p, a.area, 'legs'), detail: () => fillPoly(p, hoofPoly(l.foot, l.w * 0.7, b.hoof), shades(spec.hoof).deep) });
    for (const l of [legPoly(a, a.legs.foreX, gait[0], false, false), legPoly(a, a.legs.hindX, gait[2], true, false)]) {
      nearPolys.push(l.poly);
      hooves.push(hoofPoly(l.foot, l.w * 0.7, b.hoof));
    }
  }

  const area: Area = a.area;
  paintMass(p, [torsoPoly(a), neckPoly(a), ...nearPolys], {
    base: spec.coat,
    belly: a.belly,
    marks: () => {
      spec.marks?.(p, area, 'body');
      spec.legMarks?.(p, area, 'legs');
    },
    detail: () => {
      for (const h of hooves) fillPoly(p, h, spec.hoof);
      spec.detail?.(p, a);
    },
  });

  spec.front?.(p, a);

  const hp = child(p, a.headBase[0], a.headBase[1], pitch, plan.mirror);
  spec.head(hp, a);
  spec.after?.(hp, a, p);
  return a;
}
