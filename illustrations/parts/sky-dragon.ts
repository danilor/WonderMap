import { rgba } from '../kit/colors';
import { tracePoly } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Ctx2D, Vec2 } from '../kit/types';
import { bodyWidths, makeSpine, paintBody, paintLeg, paintPlates, paintTailTip, spineIndex } from './dragon-body';
import type { Leg, Spine, TailTip } from './dragon-body';
import { drawDragonHead } from './dragon-head';
import type { HeadStyle } from './dragon-head';
import type { DragonSkin } from './dragon-skin';
import { drawWing, wingBones, wingOutline } from './dragon-wing';
import type { WingShape } from './dragon-wing';

/** One pose and colouring of the flying dragon. Spine points are measured from the shoulders, the head towards +x. */
export interface SkyDragon {
  skin: DragonSkin;
  /** Spine control points from the tail tip to the base of the neck. */
  spine: readonly Vec2[];
  /** Stockiness of the body (1 = normal). */
  bulk: number;
  /** The wing on the upper side of the screen and the one on the lower side. */
  upper: WingShape;
  lower: WingShape;
  /** Forelegs folded under the chest; a wyvern has none, its wings are its forelimbs. */
  foreLegs: boolean;
  /** Thickness of the hind legs. */
  hindLeg: number;
  tail: TailTip;
  head: HeadStyle;
  /** Bones and ribs of the wings glow. */
  glow?: boolean;
}

/** Where the wings and the hind legs attach, as a fraction of the spine. */
const SHOULDER_T = 0.79;
const HIP_T = 0.55;
const WING_BONE = 5;
const DEFAULT_HEAD = 34;
const SHADOW_COLOR = '#1c2b3d';
const SHADOW_SHIFT: Vec2 = [6, 9];
/** Soft penumbra: the silhouette is filled again and again, fattened a little more each time, at a low alpha. */
const SHADOW_GROW: readonly number[] = [0, 1.3, 2.6, 3.9, 5.2];
const SHADOW_ALPHA = 0.04;

/** Position and orientation on the spine; `n` points to the lower side of the screen when flying to the right. */
interface Frame {
  p: Vec2;
  fwd: Vec2;
  n: Vec2;
}

function frameAt(sp: Spine, i: number): Frame {
  const fwd = sp.dir[i]!;
  return { p: sp.pts[i]!, fwd, n: [-fwd[1], fwd[0]] };
}

const along = (f: Frame, b: number, a: number): Vec2 => [f.p[0] + f.fwd[0] * b + f.n[0] * a, f.p[1] + f.fwd[1] * b + f.n[1] * a];

function heading(f: Frame, b: number, a: number): Vec2 {
  const x = f.fwd[0] * b + f.n[0] * a;
  const y = f.fwd[1] * b + f.n[1] * a;
  const len = Math.hypot(x, y) || 1;
  return [x / len, y / len];
}

/** Arm tucked under the chest, claws forward. */
function foreLeg(f: Frame, side: number): Leg {
  return { root: along(f, 0, 7 * side), knee: along(f, -3, 13 * side), foot: along(f, 9, 14 * side), toes: heading(f, 0.9, 0.3 * side), width: 3.8 };
}

/** Thigh kicked out sideways, foot trailing, claws pointing back. */
function hindLeg(f: Frame, side: number, width: number): Leg {
  return { root: along(f, 0, 5 * side), knee: along(f, 6, 13 * side), foot: along(f, -8, 18 * side), toes: heading(f, -0.8, 0.5 * side), width };
}

/** Polygons wound the same way so that overlapping ones merge into one shadow. */
function oriented(poly: readonly Vec2[]): Vec2[] {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area < 0 ? poly.slice().reverse() : poly.slice();
}

function castShadow(ctx: Ctx2D, polys: readonly (readonly Vec2[])[]): void {
  const color = rgba(SHADOW_COLOR, SHADOW_ALPHA);
  ctx.save();
  ctx.translate(SHADOW_SHIFT[0], SHADOW_SHIFT[1]);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  for (const grow of SHADOW_GROW) {
    ctx.beginPath();
    for (const poly of polys) tracePoly(ctx, oriented(poly));
    ctx.fill();
    if (grow > 0) {
      ctx.lineWidth = grow * 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A dragon in flight seen from above with its shoulders at `at`. */
export function drawSkyDragon(ctx: Ctx2D, at: Vec2, d: SkyDragon): void {
  const sp = makeSpine(d.spine, at);
  const widths = bodyWidths(sp, d.bulk);
  const shoulder = frameAt(sp, spineIndex(sp, SHOULDER_T));
  const hip = frameAt(sp, spineIndex(sp, HIP_T));
  const neck = frameAt(sp, sp.pts.length - 1);
  const headSize = d.head.size ?? DEFAULT_HEAD;
  const wingOf = (shape: WingShape, side: number) => ({ shape, bones: wingBones({ origin: shoulder.p, fwd: shoulder.fwd, out: [shoulder.n[0] * side, shoulder.n[1] * side] }, shape) });
  const wings = [wingOf(d.upper, -1), wingOf(d.lower, 1)];

  castShadow(ctx, [
    ribbon(sp.pts, widths),
    ribbon([neck.p, along(neck, headSize, 0)], [headSize * 0.4, headSize * 0.12]),
    ...wings.map((w) => wingOutline(w.bones, w.shape.scallop)),
  ]);

  paintTailTip(ctx, sp, d.tail, d.skin);
  for (const side of [-1, 1]) paintLeg(ctx, hindLeg(hip, side, d.hindLeg), d.skin);
  if (d.foreLegs) for (const side of [-1, 1]) paintLeg(ctx, foreLeg(shoulder, side), d.skin);
  for (const w of wings) drawWing(ctx, w.bones, w.shape.scallop, { skin: d.skin, bone: WING_BONE, glow: d.glow });
  paintBody(ctx, sp, widths, d.skin);
  paintPlates(ctx, sp, widths, d.skin);
  drawDragonHead(ctx, neck.p, neck.fwd, d.skin, d.head);
}
