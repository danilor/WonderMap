import { mix, rgba } from '../kit/colors';
import { clipped, groundShadow, linearGradient, shades, shape, taper } from '../kit/draw';
import { bounds, clamp, dist, lerp2, smoothstep } from '../kit/math';
import { catmullRom, cumulativeLength, normals } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { bodyWidths, makeSpine } from './dragon-body';
import type { Spine, WidthProfile } from './dragon-body';
import { paintFeather, paintFeatherWing } from './creature-wing-feather';
import type { FeatherPalette, FeatherWing } from './creature-wing-feather';
import { drawEagleHead } from './creature-wing-griffin-head';
import type { EagleHead } from './creature-wing-griffin-head';
import { bendPoint, paintLimb, paintPaw } from './creature-wing-limbs';
import type { Joint } from './creature-wing-limbs';
import { INK } from './nature-common';

/** A griffin seen from the side, facing +x, with its feet at the origin: lion body and tail, eagle head, wings and forelegs. */

export interface GriffinLook {
  /** Lion body, legs and tail. */
  fur: string;
  belly: string;
  /** Feathers of the chest and shoulders. */
  feather: string;
  /** Head and neck feathers. */
  head: string;
  /** Tuft at the end of the tail. */
  tuft: string;
  beak: string;
  eye: string;
  /** The scaly legs and feet of the eagle forelegs. */
  talon: string;
  claw: string;
  wing: FeatherPalette;
}

interface GriffinLeg {
  kind: 'hind' | 'fore';
  /** Hip or shoulder, inside the body. */
  root: Vec2;
  /** Where the toes start. */
  foot: Vec2;
  /** Heading of the toes in radians: 0 points forward, positive digs them down. */
  toes?: number;
  /** Which way the knee or elbow points: 1 forward, -1 back. */
  bend?: 1 | -1;
  /** On the far side of the body: darker, behind it. */
  far?: boolean;
}

interface GriffinWing {
  wing: FeatherWing;
  far?: boolean;
}

export interface GriffinPose {
  look: GriffinLook;
  /** Spine control points from the rump to the base of the head. */
  spine: readonly Vec2[];
  /** Where the neck starts along the spine, as a fraction. */
  neck: number;
  /** Depth of the chest. */
  girth: number;
  legs: readonly GriffinLeg[];
  wings: readonly GriffinWing[];
  /** Control points of the tail, from the rump to the tuft. */
  tail: readonly Vec2[];
  head: EagleHead;
  /** Head angle relative to the end of the neck, in radians. */
  headTilt: number;
  /** Length of the shadow on the ground. */
  shadow?: number;
}

const BODY_INK = 2.4;
const FAR_TINT = '#4a3550';
const FAR_SHADE = 0.2;
/** Segment lengths and widths from the hip or shoulder: root, middle of the thigh or arm, knee or elbow, ankle or wrist, toes. */
const HIND = { upper: 26, lower: 24, foot: 12, widths: [20, 25, 11, 7.5, 9.5] };
const FORE = { upper: 18, lower: 26, foot: 10, widths: [16, 18, 8, 5.5, 6] };
/** The feathers hanging from the shoulder of an eagle leg: their turn from the upper arm in radians and their reach as a multiple of its length. */
const SLEEVE: readonly Vec2[] = [[-0.34, 1.1], [0.34, 1.05], [0, 1.3]];
const SLEEVE_WIDTH = 9;
const FOOT_SLOPE = 0.25;
const MID_THIGH = 0.45;
const LION_PAW = { toes: 3, toeLen: 6, toeWidth: 6.2, spread: 0.45, clawLen: 4.4 };
const TALON = { toes: 3, toeLen: 11, toeWidth: 5, spread: 0.5, clawLen: 10 };
/** Feather rows across the body as fractions of its width, and the arc length between feathers. */
const ROWS: readonly number[] = [-0.32, -0.04, 0.24];
const FEATHER_STEP = 5;
const FEATHERED_FROM = 0.48;
const BELLY_SHARE = 0.34;
const TUFT: readonly Vec2[] = [[0, -3.4], [5, -6.4], [10, -6.2], [15, -9.4], [14, -3.6], [21, 0], [14, 3.6], [15, 9.4], [10, 6.2], [5, 6.4], [0, 3.4]];
const TAIL_WIDTH: Vec2 = [5.4, 3.2];

/** Width profile of the torso and neck: narrow at the rump and waist, deep at the chest, a stout feathered neck. */
function profile(girth: number, neck: number): WidthProfile {
  return [[0, girth * 0.5], [0.08, girth * 0.82], [0.2, girth * 0.9], [0.36, girth * 0.74], [neck * 0.88, girth], [neck, girth * 0.9], [neck + (1 - neck) * 0.4, girth * 0.74], [1, girth * 0.66]];
}

function shadowed(c: string): string {
  return mix(c, FAR_TINT, FAR_SHADE);
}

/** The look of parts on the far side of the body: the same colours, dimmed. */
function shadowedLook(look: GriffinLook): GriffinLook {
  const w = look.wing;
  return {
    ...look,
    fur: shadowed(look.fur),
    feather: shadowed(look.feather),
    talon: shadowed(look.talon),
    claw: shadowed(look.claw),
    wing: { ...w, flight: w.flight.map(shadowed), covert: shadowed(w.covert), lead: shadowed(w.lead) },
  };
}

function paintLeg(ctx: Ctx2D, leg: GriffinLeg, look: GriffinLook): void {
  const hind = leg.kind === 'hind';
  const g = hind ? HIND : FORE;
  const dim = leg.far ? shadowed : (c: string): string => c;
  const heading = (leg.toes ?? 0) + FOOT_SLOPE;
  const ankle: Vec2 = [leg.foot[0] - Math.cos(heading) * g.foot, leg.foot[1] - Math.sin(heading) * g.foot];
  const knee = bendPoint(leg.root, ankle, g.upper, g.lower, leg.bend ?? (hind ? 1 : -1));
  const joints: Joint[] = [leg.root, lerp2(leg.root, knee, MID_THIGH), knee, ankle, leg.foot].map((at, i) => ({ at, width: g.widths[i]! }));
  if (hind) {
    paintPaw(ctx, leg.foot, heading + 0.1, { ...LION_PAW, color: dim(look.fur), clawColor: dim(look.claw) });
    paintLimb(ctx, joints, dim(look.fur));
    return;
  }
  paintPaw(ctx, leg.foot, heading + 0.1, { ...TALON, color: dim(look.talon), clawColor: dim(look.claw) });
  paintLimb(ctx, joints.slice(2), dim(look.talon));
  const tones = shades(dim(look.feather));
  const arm = Math.atan2(knee[1] - leg.root[1], knee[0] - leg.root[0]);
  const length = dist(leg.root, knee);
  for (const [turn, reach] of SLEEVE) {
    const tip: Vec2 = [leg.root[0] + Math.cos(arm + turn) * length * reach, leg.root[1] + Math.sin(arm + turn) * length * reach];
    paintFeather(ctx, leg.root, tip, SLEEVE_WIDTH, [tones.light, dim(look.feather), tones.shade], { point: 0.7 });
  }
}

/** The lion's tail: a slim S-curve that ends in a tuft. */
function paintTail(ctx: Ctx2D, ctrl: readonly Vec2[], look: GriffinLook): void {
  const path = catmullRom(ctrl, 6);
  const end = path[path.length - 1]!;
  const before = path[path.length - 3]!;
  const angle = Math.atan2(end[1] - before[1], end[0] - before[0]);
  const tones = shades(look.fur);
  taper(ctx, path, TAIL_WIDTH[0] + 2.8, TAIL_WIDTH[1] + 2.8, INK);
  taper(ctx, path, TAIL_WIDTH[0], TAIL_WIDTH[1], look.fur);
  taper(ctx, path, TAIL_WIDTH[0] * 0.4, TAIL_WIDTH[1] * 0.3, rgba(tones.highlight, 0.4));
  const tuft = shades(look.tuft);
  ctx.save();
  ctx.translate(end[0], end[1]);
  ctx.rotate(angle);
  ctx.translate(-2, 0);
  shape(ctx, TUFT, { fill: linearGradient(ctx, 0, -8, 18, 8, [tuft.light, look.tuft, tuft.shade]), stroke: INK, width: 1.5, join: 'round' });
  shape(ctx, [[2, -2], [10, -3], [16, 0]], { stroke: rgba(tuft.highlight, 0.6), width: 0.9, closed: false });
  ctx.restore();
}

/** The torso and neck: fur at the rear, a belly band, and rows of feather scallops from the chest to the head. */
function paintBody(ctx: Ctx2D, sp: Spine, widths: readonly number[], look: GriffinLook, neck: number, rand: Rng): void {
  const nm = normals(sp.pts);
  const arc = cumulativeLength(sp.pts);
  const fur = shades(look.fur);
  const idx = sp.pts.map((_, i) => i);
  const pos = (i: number, k: number): Vec2 => [sp.pts[i]![0] + nm[i]![0] * widths[i]! * k, sp.pts[i]![1] + nm[i]![1] * widths[i]! * k];
  const curve = (f: (i: number) => number): Vec2[] => idx.map((i) => pos(i, f(i)));
  const band = (f0: (i: number) => number, f1: (i: number) => number): Vec2[] => [...curve(f0), ...curve(f1).reverse()];
  const poly = band(() => -0.5, () => 0.5);
  const b = bounds(poly);
  const share = (i: number): number => BELLY_SHARE * smoothstep(0.04, 0.3, sp.t[i]!) * (1 - smoothstep(FEATHERED_FROM - 0.1, FEATHERED_FROM + 0.08, sp.t[i]!));
  const featherColor = (t: number): string => mix(look.feather, look.head, smoothstep(neck * 0.85, 1, t));

  shape(ctx, poly, { fill: INK, stroke: INK, width: BODY_INK, smooth: true });
  shape(ctx, poly, { fill: linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [fur.light, look.fur, fur.shade]), smooth: true });
  clipped(ctx, poly, () => {
    shape(ctx, band((i) => 0.5 - share(i), () => 0.5), { fill: look.belly, smooth: true });
    const furRand = rand.fork('fur');
    for (const i of idx) {
      if (sp.t[i]! > FEATHERED_FROM || i % 3 !== 0) continue;
      const c = pos(i, furRand.range(-0.36, 0.3));
      const d = sp.dir[i]!;
      const len = furRand.range(3.5, 5.5);
      shape(ctx, [[c[0] + d[0] * len * 0.4, c[1] + d[1] * len * 0.4], [c[0] - d[0] * len + nm[i]![0] * 1.6, c[1] - d[1] * len + nm[i]![1] * 1.6]], { stroke: rgba(fur.deep, 0.34), width: 0.9, closed: false });
    }
    const end = sp.pts.length - 1;
    for (let s = arc[end]! * FEATHERED_FROM; s < arc[end]!; s += FEATHER_STEP) {
      const i = clamp(Math.round(s / (arc[end]! / end)), 0, end);
      const t = sp.t[i]!;
      const len = clamp(widths[i]! * 0.3, 4.5, 9);
      const tones = shades(featherColor(t));
      ROWS.forEach((row, r) => {
        const j = clamp(i + (r % 2 ? 1 : 0), 0, end);
        const base = pos(j, row);
        const d = sp.dir[j]!;
        paintFeather(ctx, base, [base[0] - d[0] * len * 1.25, base[1] - d[1] * len * 1.25], len * 0.9, mix(featherColor(t), '#ffffff', 0.12 * (0.5 - row)), { point: 0.6, ink: rgba(tones.deep, 0.5) });
      });
    }
    shape(ctx, band(() => 0.2, () => 0.5), { fill: rgba(fur.deep, 0.2), smooth: true });
    shape(ctx, band(() => -0.5, () => -0.3), { fill: rgba(fur.highlight, 0.3), smooth: true });
  });
}

/** Draws the griffin with its feet at the origin. */
export function drawGriffin(ctx: Ctx2D, g: GriffinPose, rand: Rng): void {
  const sp = makeSpine(g.spine, [0, 0]);
  const widths = bodyWidths(sp, 1, profile(g.girth, g.neck));
  const end = sp.pts.length - 1;
  const dir = sp.dir[end]!;
  const dark = shadowedLook(g.look);

  groundShadow(ctx, 0, 1, g.shadow ?? 62, 9, 0.34);
  for (const w of g.wings) if (w.far) paintFeatherWing(ctx, w.wing, dark.wing);
  for (const leg of g.legs) if (leg.far) paintLeg(ctx, leg, dark);
  paintTail(ctx, g.tail, g.look);
  paintBody(ctx, sp, widths, g.look, g.neck, rand);
  for (const leg of g.legs) if (!leg.far) paintLeg(ctx, leg, g.look);
  for (const w of g.wings) if (!w.far) paintFeatherWing(ctx, w.wing, g.look.wing);
  drawEagleHead(ctx, sp.pts[end]!, Math.atan2(dir[1], dir[0]) + g.headTilt, g.look, g.head);
}
