import { mix, rgba } from '../kit/colors';
import { groundShadow, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds, lerp2 } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { bodyWidths, makeSpine, paintTailTip } from './dragon-body';
import type { TailTip } from './dragon-body';
import type { DragonSkin } from './dragon-skin';
import { drawWing } from './dragon-wing';
import type { WingBones } from './dragon-wing';
import { drawSideHead } from './creature-wing-dragon-head';
import type { SideHead } from './creature-wing-dragon-head';
import { paintSideBody, sideProfile } from './creature-wing-dragon-body';
import { bendPoint, paintLimb, paintPaw } from './creature-wing-limbs';
import type { Joint } from './creature-wing-limbs';
import { INK } from './nature-common';

/** A standing dragon seen from the side, facing +x, with its feet at the origin. */

interface LegSpec {
  kind: 'hind' | 'fore';
  /** Hip or shoulder, inside the body. */
  root: Vec2;
  /** Where the toes start. */
  foot: Vec2;
  /** Heading of the toes in radians: 0 points forward, negative lifts them. */
  toes?: number;
  /** Which way the knee or elbow points: 1 forward (or down for a raised arm), -1 back. */
  bend?: 1 | -1;
  /** Thickness multiplier (default 1). */
  bulk?: number;
  /** On the far side of the body: darker, behind it. */
  far?: boolean;
}

interface WingSpec {
  shoulder: Vec2;
  wrist: Vec2;
  /** Finger tips from the leading finger to the trailing one. */
  tips: readonly Vec2[];
  /** Where the trailing edge meets the back. */
  hip: Vec2;
  far?: boolean;
  /** Folded against the back instead of spread. */
  folded?: boolean;
}

export interface GroundDragon {
  skin: DragonSkin;
  /** Spine control points from the tail tip to the base of the head. */
  spine: readonly Vec2[];
  /** Where the torso starts and ends along the spine, as fractions. */
  torso: readonly [number, number];
  /** Depth of the chest. */
  girth: number;
  tail: TailTip;
  /** Size of the spikes along the back (0 for none). */
  spikes: number;
  legs: readonly LegSpec[];
  wings: readonly WingSpec[];
  head: SideHead;
  /** Head angle relative to the end of the neck, in radians. */
  headTilt: number;
  /** Height of the boulder the dragon stands on, if any. */
  perch?: number;
}

const WING_BONE = 4.6;
const WING_SCALLOP = 0.3;
const FOLD_SCALLOP = 0.16;
/** How far the elbow bows towards the tail, as a fraction of the arm. */
const ELBOW_BOW = 0.22;
const FAR_TINT = '#2b2552';
const FAR_SHADE = 0.32;
/** Segment lengths and widths from the hip or shoulder: root, middle of the thigh or arm, knee or elbow, ankle or wrist, toes. */
const HIND = { upper: 30, lower: 29, foot: 14, widths: [22, 27, 13, 8, 8.5] };
const FORE = { upper: 24, lower: 24, foot: 10, widths: [14, 15, 9, 6.5, 7.5] };
const FOOT_SLOPE = 0.3;
const PAW = { toes: 3, toeLen: 6.5, toeWidth: 5.2, spread: 0.5, clawLen: 8 };
const MID_THIGH = 0.45;
const ROCK = '#9b9183';

/** Colours of the far side of the body, in the shade. */
function shadowed(skin: DragonSkin): DragonSkin {
  const dim = (c: string): string => mix(c, FAR_TINT, FAR_SHADE);
  return { ...skin, body: dim(skin.body), belly: dim(skin.belly), membrane: dim(skin.membrane), bone: dim(skin.bone), horn: dim(skin.horn) };
}

function paintLeg(ctx: Ctx2D, leg: LegSpec, skin: DragonSkin): void {
  const g = leg.kind === 'hind' ? HIND : FORE;
  const heading = (leg.toes ?? 0) + FOOT_SLOPE;
  const ankle: Vec2 = [leg.foot[0] - Math.cos(heading) * g.foot, leg.foot[1] - Math.sin(heading) * g.foot];
  const bend = bendPoint(leg.root, ankle, g.upper, g.lower, leg.bend ?? (leg.kind === 'hind' ? 1 : -1));
  const bulk = leg.bulk ?? 1;
  const joints: Joint[] = [leg.root, lerp2(leg.root, bend, MID_THIGH), bend, ankle, leg.foot].map((at, i) => ({ at, width: g.widths[i]! * bulk }));
  paintPaw(ctx, leg.foot, heading + 0.1, { ...PAW, color: skin.body, clawColor: skin.horn });
  paintLimb(ctx, joints, skin.body);
}

/** A boulder `h` tall with a flat top and its foot at the origin. */
function paintRock(ctx: Ctx2D, h: number): void {
  const tones = shades(ROCK);
  const poly: Vec2[] = [[-44, 2], [-47, -h * 0.5], [-41, 2 - h], [-24, -h - 2], [2, -h - 3], [26, -h], [42, 1 - h], [47, -h * 0.45], [44, 2]];
  const b = bounds(poly);
  shape(ctx, poly, { fill: linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [tones.highlight, tones.light, ROCK, tones.shade]), stroke: INK, width: 2.2, smooth: true });
  line(ctx, [[-30, 4 - h], [-22, -h * 0.55], [-26, -4]], rgba(tones.deep, 0.5), 1.1);
  line(ctx, [[18, 2 - h], [24, -h * 0.5], [14, -3]], rgba(tones.deep, 0.5), 1.1);
  line(ctx, [[-40, -h * 0.6], [-36, 6 - h], [-22, -h - 0.5]], rgba(tones.highlight, 0.7), 1.4);
}

/** Bones of a wing whose elbow bows towards the tail. */
function wingBones(w: WingSpec): WingBones {
  const dx = w.wrist[0] - w.shoulder[0];
  const dy = w.wrist[1] - w.shoulder[1];
  const sign = dy < 0 ? 1 : -1;
  const mid = lerp2(w.shoulder, w.wrist, 0.5);
  return { shoulder: w.shoulder, elbow: [mid[0] + dy * sign * ELBOW_BOW, mid[1] - dx * sign * ELBOW_BOW], wrist: w.wrist, tips: [...w.tips], hip: w.hip };
}

function paintWing(ctx: Ctx2D, w: WingSpec, skin: DragonSkin): void {
  const paint = { skin: w.far ? shadowed(skin) : skin, bone: WING_BONE, folded: w.folded, glow: !w.folded && !!skin.glow };
  drawWing(ctx, wingBones(w), w.folded ? FOLD_SCALLOP : WING_SCALLOP, paint);
}

/** Draws the dragon with its feet at the origin. */
export function drawGroundDragon(ctx: Ctx2D, d: GroundDragon): void {
  const sp = makeSpine(d.spine, [0, 0]);
  const widths = bodyWidths(sp, 1, sideProfile(d.torso, d.girth));
  const end = sp.pts.length - 1;
  const neck = sp.dir[end]!;
  const dark = shadowed(d.skin);

  groundShadow(ctx, 0, 1, 74, 10, 0.34);
  if (d.perch) {
    paintRock(ctx, d.perch);
    ctx.translate(0, 3 - d.perch);
  }
  for (const w of d.wings) if (w.far) paintWing(ctx, w, d.skin);
  for (const leg of d.legs) if (leg.far) paintLeg(ctx, leg, dark);
  paintTailTip(ctx, sp, d.tail, d.skin);
  paintSideBody(ctx, sp, widths, d.skin, d.spikes);
  for (const leg of d.legs) if (!leg.far) paintLeg(ctx, leg, d.skin);
  for (const w of d.wings) if (!w.far) paintWing(ctx, w, d.skin);
  drawSideHead(ctx, sp.pts[end]!, Math.atan2(neck[1], neck[0]) + d.headTilt, d.skin, d.head);
}
