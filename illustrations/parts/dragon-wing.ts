import { rgba } from '../kit/colors';
import { clipped, linearGradient, shades, shape, softBlob, taper } from '../kit/draw';
import { DEG, TAU, bounds, lerp2 } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import type { DragonSkin } from './dragon-skin';
import { INK, quadPts, tube } from './nature-common';

/** Frame a wing is built in: origin at the shoulder, `fwd` points to the head and `out` away from the body. */
export interface WingFrame {
  origin: Vec2;
  fwd: Vec2;
  out: Vec2;
}

export interface WingShape {
  /** Reach of the longest finger away from the body. */
  span: number;
  /** Shear of the tips: positive pushes them toward the head (raised wing), negative sweeps them back. */
  sweep: number;
  /** Squeezes the reach to fake a raised wing seen from above (1 = flat). */
  reach: number;
  /** Four fingers for a dragon, three for the leaner bat wing of a wyvern. */
  fingers: 3 | 4;
  /** How deep the trailing edge is scalloped between the finger tips. */
  scallop: number;
}

export interface WingBones {
  shoulder: Vec2;
  elbow: Vec2;
  wrist: Vec2;
  /** Finger tips from the leading finger to the trailing one. */
  tips: Vec2[];
  /** Where the trailing edge rejoins the body. */
  hip: Vec2;
}

/** Skeleton in units of the span: [forward, outward]. */
const SHOULDER: Vec2 = [0.05, 0.08];
const ELBOW: Vec2 = [-0.05, 0.3];
const WRIST: Vec2 = [0.2, 0.54];
const HIP: Vec2 = [-0.46, 0.1];
/** Each finger: [angle back from straight outward in degrees, length in spans]. */
const FINGERS_4: readonly (readonly [number, number])[] = [[12, 0.46], [38, 0.52], [62, 0.6], [86, 0.54]];
const FINGERS_3: readonly (readonly [number, number])[] = [[16, 0.46], [50, 0.58], [82, 0.56]];
const SCALLOP_STEPS = 6;
const BOW = 0.05;
const THUMB_LEN = 6.5;
const MEMBRANE_INK = 1.3;
/** Folded wings: the secondary fingers only show through the membrane; creases open towards the hem. */
const FOLDED_RIB = 1.2;
const CREASE_WIDTH = 3.2;
const FOLDED_THUMB = 4.8;

/** Joints of one wing for a given pose. */
export function wingBones(f: WingFrame, w: WingShape): WingBones {
  const at = (b: number, a: number): Vec2 => {
    const fwd = (b + w.sweep * Math.max(0, a - SHOULDER[1])) * w.span;
    const out = a * w.span * w.reach;
    return [f.origin[0] + f.fwd[0] * fwd + f.out[0] * out, f.origin[1] + f.fwd[1] * fwd + f.out[1] * out];
  };
  const fingers = w.fingers === 3 ? FINGERS_3 : FINGERS_4;
  return {
    shoulder: at(SHOULDER[0], SHOULDER[1]),
    elbow: at(ELBOW[0], ELBOW[1]),
    wrist: at(WRIST[0], WRIST[1]),
    tips: fingers.map(([angle, len]) => at(WRIST[0] - len * Math.sin(angle * DEG), WRIST[1] + len * Math.cos(angle * DEG))),
    hip: at(HIP[0], HIP[1]),
  };
}

export interface FoldedShape {
  /** Length of the folded wing along the back. */
  length: number;
  /** How high the wrist stands above the back. */
  rise: number;
}

/** Skeleton of a folded wing in units of its size: [along the back away from the head, above the back]. */
const FOLD_ELBOW: Vec2 = [0.3, 0.3];
const FOLD_WRIST: Vec2 = [0.04, 1];
const FOLD_TIPS: readonly Vec2[] = [[1, 0.16], [0.8, -0.18], [0.56, -0.34]];
const FOLD_HIP: Vec2 = [0.3, -0.3];

/** Joints of a wing folded on the back: the wrist stands up at the front and the bunched fingers trail back along the body. */
export function foldedBones(f: WingFrame, w: FoldedShape): WingBones {
  const at = ([along, above]: Vec2): Vec2 => [
    f.origin[0] - f.fwd[0] * along * w.length + f.out[0] * above * w.rise,
    f.origin[1] - f.fwd[1] * along * w.length + f.out[1] * above * w.rise,
  ];
  return { shoulder: f.origin, elbow: at(FOLD_ELBOW), wrist: at(FOLD_WRIST), tips: FOLD_TIPS.map(at), hip: at(FOLD_HIP) };
}

/** Curved trailing-edge segment between two finger tips, pulled towards `toward`. */
function scallopCurve(a: Vec2, b: Vec2, toward: Vec2, depth: number): Vec2[] {
  return quadPts(a, lerp2(lerp2(a, b, 0.5), toward, depth), b, SCALLOP_STEPS);
}

/** Closed outline of the membrane. */
export function wingOutline(wing: WingBones, scallop: number): Vec2[] {
  const out: Vec2[] = [wing.shoulder, wing.elbow, wing.wrist, wing.tips[0]!];
  const n = wing.tips.length;
  const body = lerp2(wing.wrist, wing.shoulder, 0.5);
  for (let k = 0; k < n; k++) {
    const last = k === n - 1;
    const curve = scallopCurve(wing.tips[k]!, last ? wing.hip : wing.tips[k + 1]!, last ? body : wing.wrist, last ? scallop * 0.5 : scallop);
    out.push(...curve.slice(1));
  }
  return out;
}

/** Deepest point of each scallop: where the membrane ribs end. */
function valleys(wing: WingBones, scallop: number): Vec2[] {
  const out: Vec2[] = [];
  for (let k = 0; k < wing.tips.length - 1; k++) {
    const curve = scallopCurve(wing.tips[k]!, wing.tips[k + 1]!, wing.wrist, scallop);
    out.push(curve[Math.floor(curve.length / 2)]!);
  }
  return out;
}

/** A bone that bows a little towards the trailing edge. */
function bonePath(a: Vec2, b: Vec2, back: Vec2, bow: number): Vec2[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let px = -dy / len;
  let py = dx / len;
  if (px * back[0] + py * back[1] < 0) {
    px = -px;
    py = -py;
  }
  return quadPts(a, [(a[0] + b[0]) / 2 + px * len * bow, (a[1] + b[1]) / 2 + py * len * bow], b, 5);
}

export interface WingPaint {
  skin: DragonSkin;
  /** Thickness of the arm bone at the shoulder. */
  bone: number;
  /** Colour of the ribs in the membrane (default: a dark tone of the membrane). */
  rib?: string;
  /** Bones and ribs glow (embers). */
  glow?: boolean;
  /** Wing folded on the back: slim finger bones and a membrane creased between them. */
  folded?: boolean;
}

/** One wing: membrane with scalloped edge, ribs, finger bones, wrist knuckle and thumb claw. */
export function drawWing(ctx: Ctx2D, wing: WingBones, scallop: number, o: WingPaint): void {
  const { skin } = o;
  const poly = wingOutline(wing, scallop);
  const tones = shades(skin.membrane);
  const b = bounds(poly);
  const back = [wing.hip[0] - wing.wrist[0], wing.hip[1] - wing.wrist[1]] as const;

  shape(ctx, poly, { stroke: INK, width: MEMBRANE_INK * 2 });
  shape(ctx, poly, {
    fill: linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [[0, tones.light], [0.5, tones.base], [1, tones.shade]]),
    alpha: skin.membraneAlpha,
  });

  clipped(ctx, poly, () => {
    softBlob(ctx, wing.shoulder[0], wing.shoulder[1], b.w * 0.42, b.h * 0.42, tones.deep, 0.34);
    const rib = o.rib ?? rgba(tones.deep, 0.5);
    for (const v of valleys(wing, scallop)) {
      const line = bonePath(wing.wrist, v, back, BOW);
      if (o.folded) taper(ctx, line.slice(1), 0.3, CREASE_WIDTH, rgba(tones.deep, 0.34));
      if (o.glow && skin.glow) shape(ctx, line, { stroke: rgba(skin.glow, 0.4), width: 2.6, closed: false });
      shape(ctx, line, { stroke: o.glow && skin.glow ? skin.glow : rib, width: o.glow ? 0.9 : 0.7, closed: false });
    }
  });

  const fingers = wing.tips.map((tip) => bonePath(wing.wrist, tip, back, BOW));
  const arm = [wing.shoulder, wing.elbow, wing.wrist];
  const w0 = o.bone;
  if (o.folded) {
    fingers.slice(1).forEach((pts) => taper(ctx, pts, FOLDED_RIB, FOLDED_RIB * 0.3, rgba(skin.bone, 0.55)));
    paintBone(ctx, fingers[0]!, w0 * 0.62, w0 * 0.16, o, 0.9);
    paintBone(ctx, arm, w0 * 0.72, w0 * 0.46, o, 0.9);
  } else {
    fingers.forEach((pts, i) => paintBone(ctx, pts, w0 * 0.52 * (1 - i * 0.06), w0 * 0.16, o, 0.9));
    paintBone(ctx, arm, w0, w0 * 0.6, o, 0.9);
  }
  ctx.save();
  ctx.fillStyle = skin.bone;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(wing.wrist[0], wing.wrist[1], w0 * 0.42, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  paintThumb(ctx, wing, skin.horn, o.folded ? FOLDED_THUMB : THUMB_LEN);
}

function paintBone(ctx: Ctx2D, pts: readonly Vec2[], w0: number, w1: number, o: WingPaint, ink: number): void {
  if (o.glow && o.skin.glow) taper(ctx, pts, w0 + 3.4, w1 + 2.4, rgba(o.skin.glow, 0.3));
  tube(ctx, pts, w0, w1, o.skin.bone, { ink: INK, inkW: ink });
  if (o.glow && o.skin.glow) taper(ctx, pts, w0 * 0.34, w1 * 0.3, o.skin.glow);
}

/** The claw on the wrist continues the line of the forearm. */
function paintThumb(ctx: Ctx2D, wing: WingBones, color: string, reach: number): void {
  const dx = wing.wrist[0] - wing.elbow[0];
  const dy = wing.wrist[1] - wing.elbow[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tip: Vec2 = [wing.wrist[0] + ux * reach - uy * 1.6, wing.wrist[1] + uy * reach + ux * 1.6];
  const mid: Vec2 = [wing.wrist[0] + ux * reach * 0.5 + uy * 0.8, wing.wrist[1] + uy * reach * 0.5 - ux * 0.8];
  const pts = quadPts(wing.wrist, mid, tip, 4);
  taper(ctx, pts, 4.2, 1.6, INK);
  taper(ctx, pts, 2.6, 0.3, color);
}
