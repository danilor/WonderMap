import { rgba } from '../kit/colors';
import { dot, shades, shape, taper } from '../kit/draw';
import { clamp } from '../kit/math';
import { catmullRom, normals, ribbon } from '../kit/shapes';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, quadPts } from './nature-common';

/** Legs and talons for the winged creatures: limbs are smooth tapering tubes through a few joints. */

/** One joint of a limb: where it is and how thick the limb is there. */
export interface Joint {
  at: Vec2;
  width: number;
}

const LIMB_INK = 1.7;
const SAMPLES = 6;
/** Unit vector towards the light, which comes from the top-left. */
const LIGHT: Vec2 = [-0.6, -0.8];
const TOE_CURL = 0.22;
const CLAW_CURL = 0.5;

/** A limb through `joints`: ink outline, a lit upper edge and a shaded lower edge that slide across as the limb bends. */
export function paintLimb(ctx: Ctx2D, joints: readonly Joint[], color: string, ink = LIMB_INK): void {
  const tones = shades(color);
  const path = catmullRom(joints.map((j) => j.at), SAMPLES);
  const widths = path.map((_, i) => {
    const k = Math.min(joints.length - 2, Math.floor(i / SAMPLES));
    const f = Math.min(1, (i - k * SAMPLES) / SAMPLES);
    return joints[k]!.width + (joints[k + 1]!.width - joints[k]!.width) * f;
  });
  const poly = ribbon(path, widths);
  const nm = normals(path);
  const toward = (i: number): number => clamp((nm[i]![0] * LIGHT[0] + nm[i]![1] * LIGHT[1]) * 3, -1, 1);
  const edge = (k: number): Vec2[] => path.map((p, i): Vec2 => [p[0] + nm[i]![0] * toward(i) * k * widths[i]! * 0.5, p[1] + nm[i]![1] * toward(i) * k * widths[i]! * 0.5]);
  const first = joints[0]!;
  const last = joints[joints.length - 1]!;

  shape(ctx, poly, { fill: INK, stroke: INK, width: ink * 2, smooth: true });
  dot(ctx, first.at[0], first.at[1], first.width / 2 + ink, INK);
  dot(ctx, last.at[0], last.at[1], last.width / 2 + ink, INK);
  shape(ctx, poly, { fill: color, smooth: true });
  dot(ctx, first.at[0], first.at[1], first.width / 2, color);
  dot(ctx, last.at[0], last.at[1], last.width / 2, color);
  shape(ctx, [...edge(-1), ...edge(-0.2).reverse()], { fill: rgba(tones.deep, 0.32), smooth: true });
  shape(ctx, [...edge(1), ...edge(0.45).reverse()], { fill: rgba(tones.highlight, 0.32), smooth: true });
}

interface PawStyle {
  toes: number;
  toeLen: number;
  toeWidth: number;
  /** Angle between neighbouring toes. */
  spread: number;
  clawLen: number;
  color: string;
  clawColor: string;
}

/** A foot: toes fan out from `at` along `heading` and end in hooked claws. */
export function paintPaw(ctx: Ctx2D, at: Vec2, heading: number, p: PawStyle): void {
  const claw = shades(p.clawColor);
  const toe = shades(p.color);
  const along = (a: number, d: number, from: Vec2 = at): Vec2 => [from[0] + Math.cos(a) * d, from[1] + Math.sin(a) * d];
  for (let k = 0; k < p.toes; k++) {
    const a = heading + (k - (p.toes - 1) / 2) * p.spread;
    const end = along(a + TOE_CURL, p.toeLen);
    const toePts = quadPts(at, along(a, p.toeLen * 0.55), end, 4);
    const clawPts = quadPts(end, along(a + TOE_CURL, p.clawLen * 0.55, end), along(a + CLAW_CURL, p.clawLen, end), 4);
    taper(ctx, clawPts, p.toeWidth * 0.55 + 1.6, 1.2, INK);
    taper(ctx, clawPts, p.toeWidth * 0.55, 0.2, claw.light);
    taper(ctx, toePts, p.toeWidth + 2, p.toeWidth * 0.8 + 1.6, INK);
    taper(ctx, toePts, p.toeWidth, p.toeWidth * 0.8, k === 0 ? toe.light : p.color);
  }
}

/** Joint between two bones of lengths `l1` and `l2` reaching from `root` to `end`; the elbow or knee bulges towards `bulge` (+1 forward, -1 back). */
export function bendPoint(root: Vec2, end: Vec2, l1: number, l2: number, bulge: 1 | -1): Vec2 {
  const dx = end[0] - root[0];
  const dy = end[1] - root[1];
  const len = Math.hypot(dx, dy) || 1;
  const d = Math.min(Math.max(len, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const reach = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - reach * reach)) * (dy * bulge <= 0 ? 1 : -1);
  return [root[0] + (dx * reach - dy * off) / len, root[1] + (dy * reach + dx * off) / len];
}
