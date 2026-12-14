import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, beam } from './town-cart';

/**
 * Draught animals for carts: a horse in harness and an ox under a yoke. Both face right and stand in the middle plane of the
 * vehicle; the legs on the far side are shifted up and to the right like everything else in the oblique view.
 */

/** Where the animal stands: `(gx, gy)` is the ground point under the middle of the body, `k` scales it. */
export interface Stance {
  gx: number;
  gy: number;
  k?: number;
}

const FAR: Vec2 = [4.6, -2.7];
const LEATHER = '#6b4529';
const BRASS = '#d7b04a';

function frame(s: Stance): (x: number, h: number) => Vec2 {
  const k = s.k ?? 1;
  return (x, h) => [s.gx + x * k, s.gy - h * k];
}

const shift = (p: Vec2, by: Vec2): Vec2 => [p[0] + by[0], p[1] + by[1]];

interface Leg {
  joints: Vec2[];
  widths: number[];
  /** Joint where the colour changes from the thigh colour to the lower leg colour. */
  split: number;
  cloven?: boolean;
}

function drawLeg(ctx: Ctx2D, leg: Leg, upper: string, lower: string, hoof: string): void {
  const { joints, widths, split } = leg;
  shape(ctx, ribbon(joints, widths.map((w) => w + 1.6)), { fill: INK, smooth: true });
  const end = joints[joints.length - 1]!;
  const hw = widths[widths.length - 1]! * 0.5 + 0.2;
  const hoofShape: Vec2[] = leg.cloven
    ? [[end[0] - hw, end[1] - 1.2], [end[0] + hw, end[1] - 1.2], [end[0] + hw + 0.5, end[1] + 1.8], [end[0] + 0.2, end[1] + 1], [end[0] - 0.4, end[1] + 1.8], [end[0] - hw - 0.3, end[1] + 1.8]]
    : [[end[0] - hw, end[1] - 1.2], [end[0] + hw, end[1] - 1.2], [end[0] + hw + 0.7, end[1] + 1.6], [end[0] - hw - 0.5, end[1] + 1.6]];
  shape(ctx, ribbon(joints.slice(0, split + 1), widths.slice(0, split + 1)), { fill: upper, smooth: true });
  shape(ctx, ribbon(joints.slice(split), widths.slice(split)), { fill: lower, smooth: true });
  shape(ctx, hoofShape, { fill: hoof, stroke: INK, width: 0.85, join: 'round' });
}

/** Paints the torso: coat gradient, belly shadow, a lit back and haunch, then the outline. */
function torso(ctx: Ctx2D, pts: Vec2[], coat: string, top: number, bottom: number, lit: Vec2): void {
  const t = shades(coat);
  shape(ctx, pts, { fill: linearGradient(ctx, 0, top, 0, bottom, [t.highlight, t.light, t.base, t.shade, t.deep]), smooth: true });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.clip();
  softBlob(ctx, lit[0], lit[1], 11, 7, t.highlight, 0.45);
  ctx.restore();
  shape(ctx, pts, { stroke: INK, width: 1.3, smooth: true, join: 'round' });
}

function dapples(ctx: Ctx2D, rand: Rng, pts: Vec2[], color: string, count: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.clip();
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < count; i++) ellipse(ctx, rand.range(x0, x1), rand.range(y0, y1), rand.range(1.1, 2.1), rand.range(0.8, 1.4), { fill: rgba(color, rand.range(0.25, 0.5)) });
  ctx.restore();
}

/* ------------------------------------------------------------------------------------ */
/* Horse                                                                                 */
/* ------------------------------------------------------------------------------------ */

export interface HorseLook {
  coat: string;
  /** Mane, tail and stockings. */
  dark: string;
  /** Pale socks on the near legs. */
  socks?: string;
  blaze?: boolean;
  dapple?: string;
  /** The near foreleg steps forward (otherwise all four stand). */
  step?: boolean;
  collar?: string;
}

/** Shafts reach back from the horse's collar to these two points on the cart (near and far side). */
export interface Hitch {
  near: Vec2;
  far: Vec2;
}

const HORSE_BODY: readonly (readonly [number, number])[] = [
  [-19.5, 25.5], [-15, 27.2], [-6, 26.2], [6, 28.2], [11, 31.5], [15.5, 36.5], [19.4, 41], [21.8, 42.2], [22.6, 38.6], [20.6, 33.8], [17.8, 28.4], [17.4, 23], [16.6, 19], [11.5, 15.4], [1, 14.4], [-8, 15.2], [-13.5, 17],
  [-19, 20], [-20.8, 23],
];

function horseLegs(step: boolean): { near: Leg[]; far: Leg[] } {
  const fore = (x: number, bend: boolean): Leg => ({
    joints: bend ? [[x, 18], [x + 3.8, 11.6], [x + 6.2, 9], [x + 3.6, 5.6], [x + 4.4, 2.2]] : [[x, 18], [x + 0.4, 11.4], [x + 0.7, 8.4], [x + 0.5, 3.2], [x + 0.7, 1.4]],
    widths: bend ? [6.4, 4, 3.3, 2.8, 3.1] : [6.4, 4, 3.3, 2.8, 3.1],
    split: 2,
  });
  const hind = (x: number, back: boolean): Leg => ({
    joints: back ? [[x, 20.5], [x + 4, 14], [x - 3, 10], [x - 5.4, 4], [x - 5.8, 1.4]] : [[x, 20.5], [x + 4, 14], [x - 2.2, 9.6], [x - 1.6, 3.2], [x - 1.4, 1.4]],
    widths: [7.6, 4.8, 3.4, 2.8, 3.2],
    split: 2,
  });
  return step ? { near: [hind(-14, true), fore(12, true)], far: [hind(-12, false), fore(13, false)] } : { near: [hind(-14, false), fore(12, false)], far: [hind(-11.5, true), fore(14, false)] };
}

/** Draws a harnessed horse; `hitch` gives the cart ends of the shafts. */
export function drawHorse(ctx: Ctx2D, rand: Rng, s: Stance, look: HorseLook, hitch: Hitch): void {
  const f = frame(s);
  const k = s.k ?? 1;
  const t = shades(look.coat);
  const dark = shades(look.dark);
  const lowerNear = look.socks ?? look.dark;
  const legs = horseLegs(look.step ?? false);
  const mapLeg = (l: Leg, by: Vec2 = [0, 0]): Leg => ({ ...l, joints: l.joints.map((j) => shift(f(j[0], j[1]), by)), widths: l.widths.map((w) => w * k) });
  const body = HORSE_BODY.map(([x, h]) => f(x, h));
  const collar = f(17.4, 25.4);
  const shaftEnd = f(21.2, 19.4);

  softBlob(ctx, s.gx + 2.5 * k, s.gy + 0.8, 25 * k, 4.2 * k, '#1d160c', 0.34);
  // far shaft and legs, then the near legs, whose tops the torso covers
  beam(ctx, hitch.far, shift(shaftEnd, FAR), 2, '#8d6a44');
  for (const leg of legs.far) drawLeg(ctx, mapLeg(leg, FAR), mix(t.shade, '#000', 0.2), mix(look.dark, '#000', 0.3), '#2a2218');
  for (const leg of legs.near) drawLeg(ctx, mapLeg(leg), mix(t.base, t.shade, 0.3), lowerNear, '#2f261c');

  // tail
  const tail = [f(-19.5, 25), f(-23.5, 21.5), f(-24.6, 15), f(-23.2, 8.5)];
  shape(ctx, ribbon(tail, [3, 4.6, 5, 2.2].map((w) => w * k)), { fill: dark.base, stroke: INK, width: 1, smooth: true });
  line(ctx, [f(-20.2, 24), f(-23.4, 18), f(-23.6, 11)], rgba(dark.highlight, 0.55), 0.7, { smooth: true });

  torso(ctx, body, look.coat, f(0, 42)[1], f(0, 12)[1], f(-9, 25));
  if (look.dapple) dapples(ctx, rand, body, look.dapple, 16);
  // shoulder and haunch definition
  line(ctx, [f(9, 23), f(11.5, 19.6)], rgba(t.deep, 0.5), 0.8, { smooth: true });
  line(ctx, [f(-13, 22), f(-9, 17.5), f(-10.5, 15)], rgba(t.deep, 0.45), 0.8, { smooth: true });
  // mane
  const mane = [f(21, 41.6), f(17, 37.5), f(13.5, 33), f(9.5, 29.8)];
  shape(ctx, ribbon(mane, [4, 4.4, 3.8, 2.4].map((w) => w * k)), { fill: dark.base, stroke: INK, width: 0.9, smooth: true });
  line(ctx, [f(19.8, 41), f(15.5, 36.4), f(11.5, 31.6)], rgba(dark.highlight, 0.6), 0.7, { smooth: true });

  drawHorseHead(ctx, f, k, look);
  drawHarness(ctx, f, k, look, hitch.near, shaftEnd, collar);
}

function drawHorseHead(ctx: Ctx2D, f: (x: number, h: number) => Vec2, k: number, look: HorseLook): void {
  const t = shades(look.coat);
  const head = ([[21.2, 42.6], [24.8, 41.6], [28.6, 37.2], [32.2, 31.8], [33.4, 29.6], [32.4, 28.1], [30.2, 28.6], [27.6, 31.4], [24.4, 35.4], [21.4, 38.4]] as const).map(([x, h]) => f(x, h));
  shape(ctx, [f(21.2, 42), f(20.6, 46), f(23.2, 43)], { fill: t.base, stroke: INK, width: 0.9, smooth: false });
  shape(ctx, head, { fill: linearGradient(ctx, ...f(22, 43), ...f(32, 29), [t.light, t.base, t.shade]), stroke: INK, width: 1.2, smooth: true, join: 'round' });
  if (look.blaze) shape(ctx, [f(24.8, 41), f(28.4, 36.8), f(31.8, 31.8), f(31.2, 31), f(27.6, 35.6), f(24.2, 39.8)], { fill: rgba('#f2ecdc', 0.9), smooth: true });
  // blinker, nostril, bridle
  ellipse(ctx, ...f(24.6, 38.8), 2.2 * k, 2.5 * k, { fill: '#2b2119', stroke: INK, width: 0.7, rotation: -0.4 });
  dot(ctx, ...f(32.2, 29.9), 0.7 * k, rgba(INK, 0.8));
  const bridle = rgba('#3a2a1c', 0.95);
  line(ctx, [f(22.5, 41.2), f(25.6, 37.6), f(29.2, 31.4)], bridle, 0.9 * k, { smooth: true });
  line(ctx, [f(28.2, 33.4), f(32.2, 31)], bridle, 1.5 * k);
  dot(ctx, ...f(29.6, 29.2), 0.9 * k, BRASS);
}

function drawHarness(ctx: Ctx2D, f: (x: number, h: number) => Vec2, k: number, look: HorseLook, near: Vec2, shaftEnd: Vec2, collarAt: Vec2): void {
  const leather = shades(look.collar ?? LEATHER);
  // back pad with a girth strap down the side
  line(ctx, [f(-1, 27), f(-0.4, 12.6)], INK, 2.4 * k);
  line(ctx, [f(-1, 27), f(-0.4, 12.6)], leather.base, 1.3 * k);
  shape(ctx, [f(-5, 26.6), f(3, 26.8), f(2.4, 24.6), f(-4.4, 24.4)], { fill: leather.base, stroke: INK, width: 0.9, smooth: true });
  ellipse(ctx, ...f(-1, 28.6), 1.4 * k, 1.1 * k, { stroke: BRASS, width: 1 });
  // the near shaft rides over the flank
  beam(ctx, near, shaftEnd, 2.2, '#9b7548');
  // collar
  ellipse(ctx, collarAt[0], collarAt[1], 3.7 * k, 7.2 * k, { fill: leather.deep, rotation: -0.28 });
  ellipse(ctx, collarAt[0] + 0.2, collarAt[1] + 0.2, 3.1 * k, 6.6 * k, { fill: linearGradient(ctx, collarAt[0] - 4, collarAt[1] - 7, collarAt[0] + 4, collarAt[1] + 7, [leather.light, leather.base, leather.shade]), stroke: INK, width: 1, rotation: -0.28 });
  line(ctx, [f(18.4, 31.4), f(20, 27.4), f(19.8, 22)], rgba(BRASS, 0.9), 0.9, { smooth: true });
  dot(ctx, ...f(18.4, 31.8), 1.1 * k, BRASS);
  dot(ctx, ...f(16.4, 31), 1 * k, BRASS);
  // trace from the collar to the shaft
  line(ctx, [f(17.4, 22), shaftEnd], leather.deep, 1.1 * k);
  line(ctx, [shaftEnd, f(21.8, 19.2)], leather.base, 2 * k);
}

/* ------------------------------------------------------------------------------------ */
/* Ox                                                                                    */
/* ------------------------------------------------------------------------------------ */

export interface OxLook {
  coat: string;
  /** Pale face and belly, or dark patches (a colour with alpha is fine). */
  patch?: string;
  horn: string;
  wood: string;
  step?: boolean;
}

const OX_BODY: readonly (readonly [number, number])[] = [
  [-17.6, 21], [-16, 23], [-8, 23], [0, 24], [6.6, 26], [11.5, 25.4], [15.5, 23.4], [20, 22], [22.8, 20.6], [22.2, 15.4], [20.2, 11.8], [16, 9.6], [10, 9.8], [0, 9.4], [-8, 10], [-13.6, 12], [-18.4, 15.6], [-18.8, 19.2],
];

function oxLegs(step: boolean): { near: Leg[]; far: Leg[] } {
  const fore = (x: number, fwd: number): Leg => ({ joints: [[x, 13], [x + fwd * 0.5, 7.4], [x + fwd, 3.2], [x + fwd + 0.2, 1]], widths: [7.4, 4.8, 4, 4.2], split: 1, cloven: true });
  const hind = (x: number, back: number): Leg => ({ joints: [[x, 14], [x + 2.4, 9.8], [x - 1.6 - back * 0.5, 6.2], [x - 1.8 - back, 1]], widths: [8, 5.2, 4, 4.2], split: 1, cloven: true });
  return step ? { near: [hind(-13, 4), fore(11, 3.6)], far: [hind(-11, -1), fore(13.5, 0)] } : { near: [hind(-13, 0), fore(11, 0)], far: [hind(-11, 3), fore(13.5, 0.4)] };
}

/** Draws an ox under a neck yoke; the shafts of the cart end at the yoke. */
export function drawOx(ctx: Ctx2D, rand: Rng, s: Stance, look: OxLook, hitch: Hitch): void {
  const f = frame(s);
  const k = s.k ?? 1;
  const t = shades(look.coat);
  const horn = shades(look.horn);
  const legs = oxLegs(look.step ?? false);
  const mapLeg = (l: Leg, by: Vec2 = [0, 0]): Leg => ({ ...l, joints: l.joints.map((j) => shift(f(j[0], j[1]), by)), widths: l.widths.map((w) => w * k) });
  const body = OX_BODY.map(([x, h]) => f(x, h));
  const yoke = f(15.2, 24.4);
  const a: Vec2 = [yoke[0] - 4.6, yoke[1] + 2.6];
  const b: Vec2 = [yoke[0] + 4.4, yoke[1] - 2.5];

  softBlob(ctx, s.gx + 2.5 * k, s.gy + 0.8, 24 * k, 4.4 * k, '#1d160c', 0.34);
  beam(ctx, hitch.far, b, 2.2, mix(look.wood, '#1b1209', 0.2));
  for (const leg of legs.far) drawLeg(ctx, mapLeg(leg, FAR), mix(t.shade, '#000', 0.2), mix(t.deep, '#000', 0.2), '#2a2218');
  for (const leg of legs.near) drawLeg(ctx, mapLeg(leg), mix(t.base, t.shade, 0.3), mix(t.base, t.shade, 0.6), '#2f261c');

  // tail with a tuft
  const tail = [f(-17.8, 20.6), f(-20.6, 17), f(-21, 11), f(-20.2, 7)];
  line(ctx, tail, INK, 2.6 * k, { smooth: true });
  line(ctx, tail, t.shade, 1.3 * k, { smooth: true });
  ellipse(ctx, ...f(-20.2, 5.4), 1.9 * k, 3.1 * k, { fill: shades(mix(look.coat, '#1f1710', 0.45)).base, stroke: INK, width: 0.9 });

  torso(ctx, body, look.coat, f(0, 27)[1], f(0, 9)[1], f(-4, 20));
  if (look.patch) dapples(ctx, rand, body, look.patch, 9);
  line(ctx, [f(10, 21), f(12.4, 15)], rgba(t.deep, 0.5), 0.8, { smooth: true });
  line(ctx, [f(-12.6, 19), f(-9.4, 14), f(-11.6, 11)], rgba(t.deep, 0.45), 0.8, { smooth: true });
  // dewlap fold
  line(ctx, [f(21, 14), f(18.4, 11.6), f(14.4, 10.6)], rgba(t.deep, 0.5), 0.8, { smooth: true });

  // head, horns, ears
  const hornPts = [f(22.2, 22.2), f(24.6, 25.6), f(27.8, 27), f(30, 26.6)];
  shape(ctx, ribbon(hornPts, [3.2, 2.4, 1.6, 0.6].map((w) => w * k)), { fill: horn.light, stroke: INK, width: 0.9, smooth: true });
  line(ctx, [f(28, 26.8), f(30, 26.6)], rgba(horn.deep, 0.9), 1.1);
  const head = ([[21.6, 22.2], [25, 21.4], [28.4, 17.8], [31.2, 13.6], [31.2, 11.2], [29, 10.2], [25.8, 12], [22.8, 14.8]] as const).map(([x, h]) => f(x, h));
  shape(ctx, [f(21.4, 21.4), f(17.4, 23.4), f(18.2, 20.4)], { fill: t.shade, stroke: INK, width: 0.9, smooth: true });
  shape(ctx, head, { fill: linearGradient(ctx, ...f(22, 22), ...f(30, 10), [t.light, t.base, t.shade]), stroke: INK, width: 1.2, smooth: true, join: 'round' });
  ellipse(ctx, ...f(30.4, 11.6), 2.1 * k, 1.8 * k, { fill: mix('#d9a8a0', look.coat, 0.2), stroke: INK, width: 0.7 });
  dot(ctx, ...f(30.8, 12), 0.6 * k, rgba(INK, 0.85));
  dot(ctx, ...f(26.2, 18.8), 0.85 * k, INK);
  dot(ctx, ...f(26.5, 19.2), 0.3 * k, '#fff4d2');

  // yoke across the neck; the shafts of the cart end at its two ends
  const bow: Vec2[] = [shift(a, [1.4, 1.2]), [yoke[0] - 0.4, yoke[1] + 8.6], [yoke[0] + 3.4, yoke[1] + 8], shift(b, [-1, 0.6])];
  beam(ctx, hitch.near, a, 2.4, look.wood);
  line(ctx, bow, INK, 1.9, { smooth: true });
  line(ctx, bow, LEATHER, 1, { smooth: true });
  beam(ctx, a, b, 3, look.wood);
}
