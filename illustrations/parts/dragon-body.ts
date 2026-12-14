import { mix, rgba } from '../kit/colors';
import { clipped, shades, shape, taper } from '../kit/draw';
import { clamp, smoothstep } from '../kit/math';
import { catmullRom, cumulativeLength, normals, resample, ribbon } from '../kit/shapes';
import type { Ctx2D, Vec2 } from '../kit/types';
import type { DragonSkin } from './dragon-skin';
import { INK, quadPts, tube } from './nature-common';

export interface Spine {
  pts: Vec2[];
  /** Fraction of the length: 0 at the tail tip, 1 at the base of the head. */
  t: number[];
  /** Unit direction towards the head. */
  dir: Vec2[];
}

const SPINE_STEP = 3;
const LIGHT: Vec2 = [-0.7, -0.7];
/** Full body width at some fractions of the spine: [t, width in px]. */
export type WidthProfile = readonly (readonly [number, number])[];

const PROFILE: WidthProfile = [[0, 0.9], [0.2, 3.6], [0.4, 6.6], [0.55, 12.5], [0.67, 15], [0.79, 16.5], [0.86, 13], [0.93, 10.5], [1, 10]];
const CHEVRON_STEP = 3.6;
const PLATE_STEP = 3;
/** How far the back plates are tinted towards the scales, so they do not read as a white fishbone. */
const PLATE_TINT = 0.55;

/** A smooth spine through `ctrl` (relative to `origin`), from the tail tip to the base of the head. */
export function makeSpine(ctrl: readonly Vec2[], origin: Vec2): Spine {
  const pts = resample(catmullRom(ctrl.map((p): Vec2 => [origin[0] + p[0], origin[1] + p[1]]), 8), SPINE_STEP);
  const len = cumulativeLength(pts);
  const total = len[len.length - 1]!;
  const dir = pts.map((_, i): Vec2 => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  });
  return { pts, t: len.map((l) => l / total), dir };
}

/** Index of the spine point nearest to the fraction `t`. */
export function spineIndex(sp: Spine, t: number): number {
  let best = 0;
  for (let i = 1; i < sp.t.length; i++) if (Math.abs(sp.t[i]! - t) < Math.abs(sp.t[best]! - t)) best = i;
  return best;
}

/** Full width of the body at every spine point; `bulk` makes the beast stockier or slimmer. */
export function bodyWidths(sp: Spine, bulk: number, profile: WidthProfile = PROFILE): number[] {
  return sp.t.map((t) => {
    let k = 1;
    while (k < profile.length - 1 && profile[k]![0] < t) k++;
    const [t0, w0] = profile[k - 1]!;
    const [t1, w1] = profile[k]!;
    return bulk * (w0 + (w1 - w0) * smoothstep(t0, t1, t));
  });
}

/** Sideways offset towards the light, fading to nothing where the body runs along the light direction. */
function litSide(n: Vec2): number {
  return clamp((n[0] * LIGHT[0] + n[1] * LIGHT[1]) * 3, -1, 1);
}

/** Scaly tube of the neck, body and tail: lit from the upper left, with rows of scale chevrons. */
export function paintBody(ctx: Ctx2D, sp: Spine, widths: readonly number[], skin: DragonSkin): void {
  const tones = shades(skin.body);
  const poly = ribbon(sp.pts, widths);
  const nm = normals(sp.pts);
  const edge = (k: number): Vec2[] => sp.pts.map((p, i): Vec2 => [p[0] + nm[i]![0] * litSide(nm[i]!) * k * widths[i]! * 0.5, p[1] + nm[i]![1] * litSide(nm[i]!) * k * widths[i]! * 0.5]);
  shape(ctx, poly, { fill: INK, stroke: INK, width: 2.6, smooth: true });
  shape(ctx, poly, { fill: tones.base, smooth: true });
  clipped(ctx, poly, () => {
    shape(ctx, ribbon(edge(-0.85), widths.map((w) => w * 0.55)), { fill: rgba(tones.deep, 0.4), smooth: true });
    shape(ctx, ribbon(edge(0.62), widths.map((w) => w * 0.4)), { fill: rgba(tones.highlight, 0.5), smooth: true });
    shape(ctx, ribbon(sp.pts, widths.map((w) => w * 0.34)), { fill: rgba(shades(skin.belly).base, 0.22), smooth: true });
    let carry = 0;
    for (let i = 1; i < sp.pts.length - 1; i++) {
      carry += SPINE_STEP;
      if (carry < CHEVRON_STEP || widths[i]! < 3) continue;
      carry = 0;
      const p = sp.pts[i]!;
      const d = sp.dir[i]!;
      const h = widths[i]! * 0.5;
      const n: Vec2 = [-d[1], d[0]];
      const mid: Vec2 = [p[0] - d[0] * h * 0.3, p[1] - d[1] * h * 0.3];
      const chevron = quadPts([p[0] + n[0] * h * 0.8, p[1] + n[1] * h * 0.8], mid, [p[0] - n[0] * h * 0.8, p[1] - n[1] * h * 0.8], 4);
      shape(ctx, chevron, { stroke: rgba(tones.deep, 0.42), width: 0.8, closed: false });
    }
  });
}

/** Row of plates down the back, drawn tail first so each one overlaps the next behind it. */
export function paintPlates(ctx: Ctx2D, sp: Spine, widths: readonly number[], skin: DragonSkin): void {
  const tones = shades(mix(skin.horn, skin.body, PLATE_TINT));
  for (let i = Math.round(sp.pts.length * 0.12); i < sp.pts.length - 4; i += PLATE_STEP) {
    const size = clamp(widths[i]! * 0.17, 1, 2.8);
    const p = sp.pts[i]!;
    const d = sp.dir[i]!;
    const n: Vec2 = [-d[1], d[0]];
    const left: Vec2 = [p[0] + n[0] * size * 0.75 + d[0] * size * 0.4, p[1] + n[1] * size * 0.75 + d[1] * size * 0.4];
    const right: Vec2 = [p[0] - n[0] * size * 0.75 + d[0] * size * 0.4, p[1] - n[1] * size * 0.75 + d[1] * size * 0.4];
    const tip: Vec2 = [p[0] - d[0] * size * 1.7, p[1] - d[1] * size * 1.7];
    const lit = litSide(n) >= 0 ? left : right;
    shape(ctx, [left, tip, right], { fill: INK, stroke: INK, width: 1.3 });
    shape(ctx, [left, tip, right], { fill: tones.shade });
    shape(ctx, [lit, tip, p], { fill: tones.light });
  }
}

export type TailTip = 'arrow' | 'barb' | 'leaf' | 'icicles';

/** Tail-tip outlines in tail units: [outward along the tail, sideways]. */
const SPADES: Record<'arrow' | 'barb' | 'leaf', readonly Vec2[]> = {
  arrow: [[-1, 0], [1.5, -2.2], [0.5, -8], [9, -5.2], [19, 0], [9, 5.2], [0.5, 8], [1.5, 2.2]],
  barb: [[-1, 0], [1.5, -2], [2.5, -6], [8, -2.6], [23, 0], [8, 2.6], [2.5, 6], [1.5, 2]],
  leaf: [[-1, 0], [2, -3], [7, -7.5], [13, -6.5], [21, 0], [13, 6.5], [7, 7.5], [2, 3]],
};
const ICICLES: readonly (readonly [angle: number, length: number])[] = [[-0.55, 12], [0, 20], [0.55, 12]];
/** How far the barb of a wyvern is tinted from bone towards its scales. */
const BARB_TINT = 0.4;

/** Spade, barb or cluster of icicles at the end of the tail. Draw it before the body so the tail overlaps its root. */
export function paintTailTip(ctx: Ctx2D, sp: Spine, kind: TailTip, skin: DragonSkin): void {
  const base = sp.pts[0]!;
  const d = sp.dir[0]!;
  const out: Vec2 = [-d[0], -d[1]];
  const n: Vec2 = [-out[1], out[0]];
  const at = (u: number, v: number): Vec2 => [base[0] + out[0] * u + n[0] * v, base[1] + out[1] * u + n[1] * v];
  if (kind === 'icicles') {
    const tones = shades(skin.horn);
    for (const [angle, len] of ICICLES) {
      const dir: Vec2 = [Math.cos(angle) * out[0] - Math.sin(angle) * out[1], Math.sin(angle) * out[0] + Math.cos(angle) * out[1]];
      const pts: Vec2[] = [at(0, 0), [base[0] + dir[0] * len, base[1] + dir[1] * len]];
      taper(ctx, pts, 6.2, 1.4, INK, false);
      taper(ctx, pts, 4.4, 0.2, tones.light, false);
      taper(ctx, [pts[0]!, [pts[0]![0] + (pts[1]![0] - pts[0]![0]) * 0.8, pts[0]![1] + (pts[1]![1] - pts[0]![1]) * 0.8]], 1.8, 0.2, tones.highlight, false);
    }
    return;
  }
  const tones = shades(kind === 'barb' ? mix(skin.horn, skin.body, BARB_TINT) : skin.membrane);
  const outline = SPADES[kind].map(([u, v]) => at(u, v));
  shape(ctx, outline, { fill: INK, stroke: INK, width: 2.2 });
  shape(ctx, outline, { fill: tones.base });
  const shadeHalf = SPADES[kind].filter(([, v]) => v * litSide(n) > 0 || v === 0).map(([u, v]) => at(u, v));
  shape(ctx, shadeHalf, { fill: rgba(tones.deep, 0.5) });
  shape(ctx, [at(0, 0), at(SPADES[kind][4]![0] * 0.82, 0)], { stroke: rgba(tones.deep, 0.7), width: 0.8, closed: false });
}

export interface Leg {
  root: Vec2;
  knee: Vec2;
  foot: Vec2;
  /** Unit direction the claws point to. */
  toes: Vec2;
  /** Thickness of the shin; the thigh is heavier. */
  width: number;
}

const CLAW_SPREAD = 0.5;
const CLAW_LEN = 6;
const THIGH = 1.5;

/** A folded, clawed leg: heavy thigh, slim shin and three talons. */
export function paintLeg(ctx: Ctx2D, leg: Leg, skin: DragonSkin): void {
  const tones = shades(skin.horn);
  const heading = Math.atan2(leg.toes[1], leg.toes[0]);
  const w = leg.width;
  for (const k of [-1, 0, 1]) {
    const a = heading + k * CLAW_SPREAD;
    const start: Vec2 = [leg.foot[0] + Math.cos(a) * w * 0.4, leg.foot[1] + Math.sin(a) * w * 0.4];
    const curl = a + k * 0.35;
    const tip: Vec2 = [start[0] + Math.cos(curl) * CLAW_LEN, start[1] + Math.sin(curl) * CLAW_LEN];
    const mid: Vec2 = [start[0] + Math.cos(a) * CLAW_LEN * 0.55, start[1] + Math.sin(a) * CLAW_LEN * 0.55];
    const pts = quadPts(start, mid, tip, 3);
    taper(ctx, pts, 3.6, 1.1, INK);
    taper(ctx, pts, 2.2, 0.2, tones.light);
  }
  tube(ctx, [leg.root, leg.knee], w * THIGH, w, skin.body, { ink: INK, inkW: 0.9 });
  tube(ctx, [leg.knee, leg.foot], w, w * 0.72, skin.body, { ink: INK, inkW: 0.9 });
}
