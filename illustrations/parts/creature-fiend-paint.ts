import { rgba } from '../kit/colors';
import { ellipse, radialGradient, shades, shape, tracePoly, traceSmooth } from '../kit/draw';
import { bounds, clamp, lerp, TAU } from '../kit/math';
import type { Bounds } from '../kit/math';
import { catmullRom, normals } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';

/** Painting kit of the fiends (giants, trolls, treants): inked parts with soft cel-style light from the top-left. */

/** Warm dark ink. */
export const INK = '#2a2015';

/** Visible ink width of a part, in px. */
export const LINE = 1.7;

/** Unit vector that points at the light. */
export const TO_LIGHT: Vec2 = [-0.6, -0.8];

/** A polygon moved by `(dx, dy)`. */
const shifted = (poly: readonly Vec2[], dx: number, dy: number): Vec2[] => poly.map(([x, y]): Vec2 => [x + dx, y + dy]);

/** A polygon with an ellipse's shape. */
export function oval(cx: number, cy: number, rx: number, ry: number, n = 14, rot = 0): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
}

export interface PartStyle {
  /** Visible ink width (default `LINE`). */
  line?: number;
  /** Strength of the light and shade (default 1, 0 for flat colour). */
  relief?: number;
  /** Straight edges instead of smooth curves (rocks, crystals, ice). */
  sharp?: boolean;
  /** Painted inside the outline under the light: pores, fur, patterns. */
  marks?: (b: Bounds) => void;
  /** Painted inside the outline over the light: cracks, creases, rim light. */
  detail?: (b: Bounds) => void;
}

const trace = (ctx: Ctx2D, poly: readonly Vec2[], sharp?: boolean): void => (sharp ? tracePoly : traceSmooth)(ctx, poly, true);

/** Fills what a copy of the outline, moved by `(dx, dy)`, leaves uncovered. Used inside the clip, it draws a crescent of light or shade. */
function crescent(ctx: Ctx2D, poly: readonly Vec2[], b: Bounds, dx: number, dy: number, color: string, sharp?: boolean): void {
  ctx.beginPath();
  ctx.rect(b.minX - 8, b.minY - 8, b.w + 16, b.h + 16);
  trace(ctx, shifted(poly, dx, dy), sharp);
  ctx.fillStyle = color;
  ctx.fill('evenodd');
}

/** Soft light from the top-left: a lit ball, a stepped shade on the far side and a rim of light on the near one. */
function form(ctx: Ctx2D, poly: readonly Vec2[], b: Bounds, base: string, o: PartStyle): void {
  const k = o.relief ?? 1;
  if (k <= 0) return;
  const t = shades(base);
  const m = Math.max(b.w, b.h);
  const cx = b.minX + b.w / 2;
  const cy = b.minY + b.h / 2;
  const ball = radialGradient(ctx, cx, cy, m * 0.04, m * 0.78, [[0, rgba(t.highlight, 0.46 * k)], [0.34, rgba(t.light, 0.16 * k)], [0.68, rgba(t.base, 0)], [1, rgba(t.deep, 0.4 * k)]], cx - b.w * 0.26, cy - b.h * 0.3);
  ctx.fillStyle = ball;
  ctx.fillRect(b.minX - 2, b.minY - 2, b.w + 4, b.h + 4);
  const d = clamp(Math.min(b.w, b.h) * 0.13, 1.1, 4.2);
  for (const [s, a] of [[1, 0.12], [0.62, 0.12], [0.3, 0.14]] as const) crescent(ctx, poly, b, TO_LIGHT[0] * d * s, TO_LIGHT[1] * d * s, rgba(t.deep, a * k), o.sharp);
  for (const [s, a] of [[0.8, 0.2], [0.4, 0.26]] as const) crescent(ctx, poly, b, -TO_LIGHT[0] * d * s, -TO_LIGHT[1] * d * s, rgba(t.highlight, a * k), o.sharp);
}

/** The ink of a part: an outline that is heavier on the shaded side. */
function inkOutline(ctx: Ctx2D, poly: readonly Vec2[], o: PartStyle): void {
  const lw = o.line ?? LINE;
  const smooth = !o.sharp;
  shape(ctx, shifted(poly, lw * 0.3, lw * 0.38), { fill: INK, stroke: INK, width: lw * 2, smooth });
  shape(ctx, poly, { fill: INK, stroke: INK, width: lw * 2, smooth });
}

/** The inside of a part: flat coat, `marks`, light and shade, `detail`. */
function coat(ctx: Ctx2D, poly: readonly Vec2[], base: string, o: PartStyle): void {
  const b = bounds(poly);
  ctx.save();
  ctx.beginPath();
  trace(ctx, poly, o.sharp);
  ctx.clip();
  ctx.fillStyle = base;
  ctx.fillRect(b.minX - 2, b.minY - 2, b.w + 4, b.h + 4);
  o.marks?.(b);
  form(ctx, poly, b, base, o);
  o.detail?.(b);
  ctx.restore();
}

/** One inked part: outline, then the coat. */
export function paintPoly(ctx: Ctx2D, poly: readonly Vec2[], base: string, o: PartStyle = {}): void {
  inkOutline(ctx, poly, o);
  coat(ctx, poly, base, o);
}

/** A part of a union: its outline, base colour and style. */
export interface UnionPart {
  poly: readonly Vec2[];
  base: string;
  style?: PartStyle;
}

/** Parts that merge into one silhouette, like a trunk that forks into legs: all the ink first, then the coats in order, so no ink stays between parts. */
export function paintUnion(ctx: Ctx2D, parts: readonly UnionPart[]): void {
  for (const p of parts) inkOutline(ctx, p.poly, p.style ?? {});
  for (const p of parts) coat(ctx, p.poly, p.base, p.style ?? {});
}

/* ------------------------------------------------------------------------------------ */
/* Tubes: limbs, trunks, branches                                                       */
/* ------------------------------------------------------------------------------------ */

/** Width of a profile at `t` (0 to 1), blended linearly between its values. */
function widthAt(widths: readonly number[], t: number): number {
  const f = clamp(t, 0, 1) * (widths.length - 1);
  const i = Math.min(widths.length - 2, Math.floor(f));
  return lerp(widths[i]!, widths[i + 1]!, f - i);
}

/** Closed outline of a tube with round ends around `spine` (`widths` are full widths). */
function capsule(spine: readonly Vec2[], widths: readonly number[]): Vec2[] {
  const nm = normals(spine);
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  spine.forEach((p, i) => {
    const n = nm[i]!;
    const r = widths[i]! / 2;
    left.push([p[0] + n[0] * r, p[1] + n[1] * r]);
    right.push([p[0] - n[0] * r, p[1] - n[1] * r]);
  });
  // The cap turns from the left edge through the direction of travel to the right edge.
  const cap = (i: number, from: number): Vec2[] => {
    const p = spine[i]!;
    const n = nm[i]!;
    const r = widths[i]! / 2;
    const out: Vec2[] = [];
    for (let k = 1; k < 6; k++) {
      const a = from + (Math.PI * k) / 6;
      out.push([p[0] + (Math.cos(a) * n[0] + Math.sin(a) * n[1]) * r, p[1] + (Math.cos(a) * n[1] - Math.sin(a) * n[0]) * r]);
    }
    return out;
  };
  const last = spine.length - 1;
  return [...left, ...cap(last, 0), ...right.reverse(), ...cap(0, Math.PI)];
}

export interface TubeStyle extends PartStyle {
  /** Curve samples between two joints (default 6). */
  samples?: number;
}

/** The outline of a tube through `joints`, as `tube()` paints it. */
export function tubeOutline(joints: readonly Vec2[], widths: readonly number[], samples = 6): Vec2[] {
  const spine = catmullRom(joints, samples);
  return capsule(spine, spine.map((_, i) => widthAt(widths, i / (spine.length - 1))));
}

/** A limb, trunk or branch: a smooth tube through `joints` whose width follows `widths` (one per joint). */
export function tube(ctx: Ctx2D, joints: readonly Vec2[], widths: readonly number[], base: string, o: TubeStyle = {}): void {
  paintPoly(ctx, tubeOutline(joints, widths, o.samples), base, { relief: 0.55, ...o });
}

/** The joint of a two-bone limb whose ends are `root` and `target`. `bend` picks the side of that line the joint pokes to. */
export function joint(root: Vec2, target: Vec2, l1: number, l2: number, bend: 1 | -1): Vec2 {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const len = Math.hypot(dx, dy) || 1;
  const d = clamp(len, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const [ux, uy] = [dx / len, dy / len];
  return [root[0] + ux * a - uy * h * bend, root[1] + uy * a + ux * h * bend];
}

/* ------------------------------------------------------------------------------------ */
/* Texture                                                                              */
/* ------------------------------------------------------------------------------------ */

/** Small dots scattered over `b`: pores, moss specks, grit. Call it inside a clipped part. */
export function speckle(ctx: Ctx2D, rand: Rng, b: Bounds, count: number, color: string, size: readonly [number, number], alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = rand.range(b.minX, b.maxX);
    const y = rand.range(b.minY, b.maxY);
    const r = rand.range(size[0], size[1]);
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
}

/** Short curved pen strokes at random places over `b`, all leaning the same way: hair, fur, wood grain, creases. */
export function scratches(ctx: Ctx2D, rand: Rng, b: Bounds, count: number, len: number, angle: number, color: string, width = 0.8, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = rand.range(b.minX, b.maxX);
    const y = rand.range(b.minY, b.maxY);
    const a = angle + rand.range(-0.25, 0.25);
    const l = len * rand.range(0.6, 1.2);
    const bow = rand.range(-0.22, 0.22) * l;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * bow, y + Math.sin(a) * l * 0.5 + Math.cos(a) * bow, x + Math.cos(a) * l, y + Math.sin(a) * l);
  }
  ctx.stroke();
  ctx.restore();
}

/** A zig-zag hem along `a`-`b`: `count` pointed locks of length up to `depth` hanging toward `dir`, a notch between each. Includes both ends. */
export function fringe(rand: Rng, a: Vec2, b: Vec2, count: number, depth: number, dir: Vec2 = [0, 1]): Vec2[] {
  const out: Vec2[] = [a];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const tip = depth * rand.range(0.72, 1.1);
    out.push([lerp(a[0], b[0], t) + dir[0] * tip, lerp(a[1], b[1], t) + dir[1] * tip]);
    const n = (i + 1) / count;
    if (i < count - 1) out.push([lerp(a[0], b[0], n) + dir[0] * depth * 0.18, lerp(a[1], b[1], n) + dir[1] * depth * 0.18]);
  }
  out.push(b);
  return out;
}

/** A small bump with a lit upper-left and an ink edge: a wart, a stud, a knot. */
export function bump(ctx: Ctx2D, x: number, y: number, r: number, base: string): void {
  const t = shades(base);
  ellipse(ctx, x, y, r, r * 0.9, { fill: INK });
  ellipse(ctx, x, y, r * 0.78, r * 0.7, { fill: base });
  ellipse(ctx, x - r * 0.22, y - r * 0.26, r * 0.36, r * 0.3, { fill: rgba(t.highlight, 0.8) });
}

export interface EyeStyle {
  /** Colour of the eyeball (default warm white). */
  white?: string;
  iris?: string;
  /** Radius of the iris relative to the eye (default 0.68). */
  irisSize?: number;
  /** Tilt of the lid, in radians: positive lowers the front (right) side, for a scowl. */
  tilt?: number;
  /** Colour of the lid covering the top of the eye. */
  lid: string;
  /** Share of the eye covered by the lid, 0 to 1 (default 0.3). */
  droop?: number;
}

/** An eye looking to the right: eyeball, iris, pupil, glint and a slanted lid. */
export function eyeball(ctx: Ctx2D, x: number, y: number, r: number, o: EyeStyle): void {
  const lidY = r * (2 * (o.droop ?? 0.3) - 1);
  const k = o.irisSize ?? 0.68;
  const edge = clamp(r * 0.3, 0.8, 1.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.1, r, 0, 0, TAU);
  ctx.fillStyle = o.white ?? '#f5ecd2';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ellipse(ctx, r * 0.3, r * 0.05, r * k, r * k * 1.05, { fill: o.iris ?? '#c79a2c' });
  ellipse(ctx, r * 0.36, r * 0.06, r * k * 0.56, r * k * 0.62, { fill: INK });
  ellipse(ctx, r * 0.12, -r * 0.22, r * 0.2, r * 0.2, { fill: 'rgba(255,250,235,0.95)' });
  ctx.rotate(o.tilt ?? 0.25);
  ctx.fillStyle = o.lid;
  ctx.fillRect(-r * 1.6, -r * 1.8, r * 3.2, r * 1.8 + lidY);
  ctx.strokeStyle = INK;
  ctx.lineWidth = edge;
  ctx.beginPath();
  ctx.moveTo(-r * 1.6, lidY);
  ctx.lineTo(r * 1.6, lidY);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, 0, 0, r * 1.1, r, { stroke: INK, width: edge });
  ctx.restore();
}
