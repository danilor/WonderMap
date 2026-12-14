import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, radialGradient, shades, shape, softBlob, taper } from '../kit/draw';
import { TAU, lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';

/**
 * Vehicles and woodwork for the town maps. Carts are drawn in an oblique projection: the long side of a vehicle faces
 * the viewer, so wheels are true circles, and depth runs up and to the right at the same 30° slope as the buildings.
 * Light comes from the top left: front faces are lit, the right-hand end faces are shaded, tops are brightest.
 */

export { INK };

export type V3 = readonly [number, number, number];
/** Maps vehicle space (x along the vehicle, y away from the viewer, z up) to the sprite. */
export type Proj = (x: number, y: number, z?: number) => Vec2;

/** Screen offset of one unit of depth. */
export const DEPTH: Vec2 = [0.62, -0.36];

/** `(ox, oy)` is the sprite position of the near left ground corner. */
export function oblique(ox: number, oy: number): Proj {
  return (x, y, z = 0) => [ox + x + y * DEPTH[0], oy + y * DEPTH[1] - z];
}

/** Wraps a projection so that everything drawn through it is pitched (about y) or rolled (about x), e.g. a parked hand cart. */
export function tilted(P: Proj, o: { pitch?: number; roll?: number; at?: V3 }): Proj {
  const [px, py, pz] = o.at ?? [0, 0, 0];
  const cp = Math.cos(o.pitch ?? 0);
  const sp = Math.sin(o.pitch ?? 0);
  const cr = Math.cos(o.roll ?? 0);
  const sr = Math.sin(o.roll ?? 0);
  return (x, y, z = 0) => {
    const dx = x - px;
    const dy = y - py;
    const dz = z - pz;
    const x1 = dx * cp - dz * sp;
    const z1 = dx * sp + dz * cp;
    return P(px + x1, py + dy * cr - z1 * sr, pz + dy * sr + z1 * cr);
  };
}

export const TIMBER = {
  oak: '#a3744a',
  pine: '#c9a46b',
  ash: '#b89870',
  walnut: '#7d5634',
  grey: '#9a9080',
  red: '#a2493a',
  blue: '#46688f',
  green: '#58805a',
  ochre: '#c99a43',
  black: '#3f3836',
} as const;

export const IRON = '#585450';

/* ------------------------------------------------------------------------------------ */
/* Planked faces                                                                         */
/* ------------------------------------------------------------------------------------ */

/** A parallelogram on the sprite: `u` runs along the boards, `v` across them. */
export interface Quad {
  o: Vec2;
  u: Vec2;
  v: Vec2;
}

export const quadPt = (q: Quad, s: number, t: number): Vec2 => [q.o[0] + q.u[0] * s + q.v[0] * t, q.o[1] + q.u[1] * s + q.v[1] * t];
export const quadPoly = (q: Quad): Vec2[] => [quadPt(q, 0, 0), quadPt(q, 1, 0), quadPt(q, 1, 1), quadPt(q, 0, 1)];

/** The quad spanned by edges `u` and `v` (vehicle-space vectors) from corner `a`. */
export function quadOf(P: Proj, a: V3, u: V3, v: V3): Quad {
  const o = P(...a);
  const pu = P(a[0] + u[0], a[1] + u[1], a[2] + u[2]);
  const pv = P(a[0] + v[0], a[1] + v[1], a[2] + v[2]);
  return { o, u: [pu[0] - o[0], pu[1] - o[1]], v: [pv[0] - o[0], pv[1] - o[1]] };
}

export interface PlankLook {
  rows: number;
  /** Colours at the start and at the end of the `v` axis. */
  tone: readonly [string, string];
  rand: Rng;
  /** Board-to-board colour variation, 0..1. */
  vary?: number;
  /** Butt joints between board lengths. */
  joints?: boolean;
  nails?: boolean;
  /** Skip the outline. */
  open?: boolean;
}

export function paintPlanks(ctx: Ctx2D, q: Quad, look: PlankLook): void {
  const { rows, rand } = look;
  const poly = quadPoly(q);
  const a = quadPt(q, 0, 0);
  const b = quadPt(q, 0, 1);
  const seam = mix(look.tone[0], '#1b1209', 0.55);
  const length = Math.hypot(q.u[0], q.u[1]);
  shape(ctx, poly, { fill: linearGradient(ctx, a[0], a[1], b[0], b[1], [look.tone[0], look.tone[1]]) });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(poly[0]![0], poly[0]![1]);
  for (const p of poly) ctx.lineTo(p[0], p[1]);
  ctx.clip();
  const vary = look.vary ?? 0.7;
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows;
    const t1 = (j + 1) / rows;
    const tint = rand.range(-1, 1) * vary;
    shape(ctx, [quadPt(q, 0, t0), quadPt(q, 1, t0), quadPt(q, 1, t1), quadPt(q, 0, t1)], { fill: tint > 0 ? rgba('#fff0c4', tint * 0.2) : rgba('#2b1b0e', -tint * 0.2) });
    if (j > 0) line(ctx, [quadPt(q, 0, t0), quadPt(q, 1, t0)], rgba(seam, 0.85), 0.75);
    const g = rand.range(0.2, 0.8);
    line(ctx, [quadPt(q, rand.range(0, 0.4), t0 + (t1 - t0) * g), quadPt(q, rand.range(0.5, 1), t0 + (t1 - t0) * g)], rgba(seam, 0.16), 0.55);
    if (look.joints && length > 30) {
      const s = rand.range(0.2, 0.8);
      line(ctx, [quadPt(q, s, t0), quadPt(q, s, t1)], rgba(seam, 0.7), 0.7);
    }
    if (look.nails) {
      for (const s of [0.05, 0.95]) {
        const p = quadPt(q, s, (t0 + t1) / 2);
        dot(ctx, p[0], p[1], 0.5, rgba(INK, 0.6));
      }
    }
  }
  ctx.restore();
  if (!look.open) shape(ctx, poly, { stroke: INK, width: 1, join: 'round' });
}

/** Light edge along the top (`t = 1`) of a quad: it makes a plank edge catch the sun. */
export function lightEdge(ctx: Ctx2D, q: Quad, color: string, alpha = 0.55): void {
  line(ctx, [quadPt(q, 0.02, 0.96), quadPt(q, 0.98, 0.96)], rgba(color, alpha), 0.7);
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export interface BoxLook {
  wood: string;
  rand: Rng;
  rows?: number;
  topRows?: number;
  /** Omit the faces that are hidden or replaced by something else. */
  top?: boolean;
  end?: boolean;
  nails?: boolean;
  /** Darkens the front / right face (inner surfaces of an open bed lie in shadow). */
  dim?: number;
  dimEnd?: number;
}

/** A planked box: front face lit, right end shaded, top brightest. */
export function drawBox(ctx: Ctx2D, P: Proj, b: Box, look: BoxLook): void {
  const t = shades(look.wood);
  const { rand } = look;
  const dx = b.x1 - b.x0;
  const dy = b.y1 - b.y0;
  const dz = b.z1 - b.z0;
  const rows = look.rows ?? Math.max(1, Math.round(dz / 4.4));
  if (look.end !== false) {
    const end = quadOf(P, [b.x1, b.y0, b.z0], [0, dy, 0], [0, 0, dz]);
    paintPlanks(ctx, end, { rows, tone: [t.deep, t.shade], rand, nails: look.nails });
    if (look.dimEnd) shape(ctx, quadPoly(end), { fill: rgba('#1b1209', look.dimEnd) });
  }
  if (look.top !== false) {
    const top = quadOf(P, [b.x0, b.y0, b.z1], [dx, 0, 0], [0, dy, 0]);
    paintPlanks(ctx, top, { rows: look.topRows ?? Math.max(1, Math.round(dy / 4.4)), tone: [t.light, t.highlight], rand, joints: true });
  }
  const front = quadOf(P, [b.x0, b.y0, b.z0], [dx, 0, 0], [0, 0, dz]);
  paintPlanks(ctx, front, { rows, tone: [mix(t.base, t.shade, 0.45), t.light], rand, joints: true, nails: look.nails });
  if (look.dim) shape(ctx, quadPoly(front), { fill: rgba('#1b1209', look.dim) });
  lightEdge(ctx, front, t.highlight);
}

/** Vertical iron band across a face at `s` (0..1 along `u`). */
export function ironBand(ctx: Ctx2D, q: Quad, s: number, width = 0.05): void {
  shape(ctx, [quadPt(q, s - width / 2, 0), quadPt(q, s + width / 2, 0), quadPt(q, s + width / 2, 1), quadPt(q, s - width / 2, 1)], { fill: rgba(IRON, 0.9), stroke: rgba(INK, 0.8), width: 0.5 });
  const p = quadPt(q, s, 0.5);
  dot(ctx, p[0], p[1], 0.55, rgba('#d8d0c0', 0.7));
}

export type Corners = readonly [Vec2, Vec2, Vec2, Vec2];

/** Planks on any quad `[a, b, c, d]`: boards run along a→b and d→c, `tone` fades from the a-b edge to the d-c edge. */
export function panel(ctx: Ctx2D, [a, b, c, d]: Corners, tone: readonly [string, string], seams = 2): void {
  shape(ctx, [a, b, c, d], { fill: linearGradient(ctx, a[0], a[1], d[0], d[1], [tone[0], tone[1]]) });
  const seam = rgba(mix(tone[0], '#1b1209', 0.6), 0.8);
  for (let i = 1; i <= seams; i++) line(ctx, [lerp2(a, d, i / (seams + 1)), lerp2(b, c, i / (seams + 1))], seam, 0.7);
  shape(ctx, [a, b, c, d], { stroke: INK, width: 1, join: 'round' });
}

/* ------------------------------------------------------------------------------------ */
/* Beams, ropes, shadows                                                                 */
/* ------------------------------------------------------------------------------------ */

/** A round-ended timber between two sprite points (shaft, axle, pole, handle). */
export function beam(ctx: Ctx2D, a: Vec2, b: Vec2, w: number, wood: string): void {
  const t = shades(wood);
  line(ctx, [a, b], INK, w + 1.3);
  line(ctx, [a, b], t.base, w);
  line(ctx, [[a[0] - w * 0.16, a[1] - w * 0.2], [b[0] - w * 0.16, b[1] - w * 0.2]], rgba(t.highlight, 0.75), Math.max(0.5, w * 0.3));
}

/** A slack rope between two points. */
export function rope(ctx: Ctx2D, a: Vec2, b: Vec2, sag: number, color = '#c7b27c', w = 0.9): void {
  const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
  line(ctx, [a, mid, b], rgba(INK, 0.8), w + 0.9, { smooth: true });
  line(ctx, [a, mid, b], color, w, { smooth: true });
}

/** Contact shadow for a vehicle: a soft smear under the footprint that leans to the lower right. */
export function vehicleShadow(ctx: Ctx2D, P: Proj, b: Pick<Box, 'x0' | 'x1' | 'y0' | 'y1'>, alpha = 0.34): void {
  const c = P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
  const rx = (b.x1 - b.x0) * 0.55 + (b.y1 - b.y0) * 0.25;
  softBlob(ctx, c[0] + 2.5, c[1] + 1.2, rx, (b.y1 - b.y0) * 0.36 + 4.5, '#1d160c', alpha);
}

/* ------------------------------------------------------------------------------------ */
/* Wheels                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface WheelLook {
  wood: string;
  /** Iron tyre colour; `null` for a bare wooden rim. */
  tire?: string | null;
  /** 0 draws a solid plank disc. */
  spokes: number;
  /** Rotation of the spokes in radians. */
  turn?: number;
  /** Spokes that have snapped off (a short stump is left). */
  gone?: readonly number[];
  /** Thickness of the tread in px. */
  width?: number;
  /** The wheel seen at an angle: the face becomes an ellipse whose short radius is `squash` times `r`, lying along screen angle `angle`. */
  squash?: number;
  angle?: number;
  /** Screen direction of the tread thickness (defaults to the vehicle depth axis). */
  thickness?: Vec2;
  /** Colour of the tread band, which is the iron tyre seen edge-on unless this says otherwise. */
  tread?: string;
}

/** A cart wheel: thick rim, felloes, tapered spokes, hub. Face on by default; `squash`/`angle` turn it away or lay it down. */
export function drawWheel(ctx: Ctx2D, cx: number, cy: number, r: number, look: WheelLook): void {
  const t = shades(look.wood);
  const iron = look.tire === undefined ? IRON : look.tire;
  const rim = Math.max(1.9, r * 0.2);
  const tireW = iron ? Math.max(1.1, r * 0.1) : 0;
  const thick = look.width ?? Math.max(2, r * 0.3);
  const inner = r - rim;
  const treadTone = look.tread ?? (iron ? mix(iron, '#16100a', 0.35) : t.deep);
  const sq = look.squash ?? 1;
  const rot = look.angle ?? 0;
  const dir = look.thickness ?? DEPTH;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const loc = (lx: number, ly: number, ox = cx, oy = cy): Vec2 => [ox + lx * sq * cos - ly * sin, oy + lx * sq * sin + ly * cos];
  const at = (a: number, rad: number): Vec2 => loc(Math.cos(a) * rad, Math.sin(a) * rad);
  const ring = (ox: number, oy: number, ro: number, ri: number): void => {
    ctx.beginPath();
    ctx.ellipse(ox, oy, ro * sq, ro, rot, 0, TAU);
    ctx.moveTo(ox + cos * ri * sq, oy + sin * ri * sq);
    ctx.ellipse(ox, oy, ri * sq, ri, rot, 0, TAU, true);
  };

  ctx.save();
  const steps = 4;
  for (let k = steps; k >= 1; k--) {
    ring(cx + (dir[0] * thick * k) / steps, cy + (dir[1] * thick * k) / steps, r, inner);
    ctx.fillStyle = k === steps ? INK : treadTone;
    ctx.fill();
    if (k === steps) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Front rim: wooden felloes inside an iron tyre.
  ring(cx, cy, r, inner);
  ctx.fillStyle = linearGradient(ctx, cx - r, cy - r, cx + r, cy + r, [t.highlight, t.base, t.shade]);
  ctx.fill();
  if (iron) {
    ring(cx, cy, r, r - tireW);
    ctx.fillStyle = linearGradient(ctx, cx - r, cy - r, cx + r, cy + r, [mix(iron, '#fff4d2', 0.35), iron, mix(iron, '#16122e', 0.4)]);
    ctx.fill();
  }
  const joints = Math.max(5, Math.round(r / 2.6));
  ctx.strokeStyle = rgba(t.deep, 0.7);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let i = 0; i < joints; i++) {
    const a = (i / joints) * TAU + (look.turn ?? 0) * 0.5;
    const p0 = at(a, r - tireW);
    const p1 = at(a, inner);
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
  }
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ring(cx, cy, r, inner);
  ctx.stroke();

  const hubR = Math.max(1.8, r * 0.22);
  if (look.spokes === 0) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, inner * sq, inner, rot, 0, TAU);
    ctx.fillStyle = linearGradient(ctx, cx - inner, cy - inner, cx + inner, cy + inner, [t.light, t.base, t.shade]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const k of [-0.5, 0, 0.5]) line(ctx, [loc(k * inner, -inner), loc(k * inner, inner)], rgba(t.deep, 0.7), 0.8);
    for (const k of [-0.5, 0.5]) {
      const batten: Vec2[] = [loc(-inner, k * inner), loc(inner, k * inner)];
      line(ctx, batten, INK, Math.max(2, r * 0.2));
      line(ctx, batten, t.shade, Math.max(1, r * 0.2 - 1));
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(cx, cy, inner * sq, inner, rot, 0, TAU);
    ctx.stroke();
  } else {
    const w0 = Math.max(1.5, r * 0.15);
    for (let i = 0; i < look.spokes; i++) {
      const a = (i / look.spokes) * TAU + (look.turn ?? 0);
      const broken = look.gone?.includes(i) ?? false;
      const reach = broken ? hubR + (inner - hubR) * 0.32 : inner + 0.4;
      const p0 = at(a, hubR * 0.6);
      const p1 = at(a, reach);
      const lit = Math.sin(a) < 0.35;
      taper(ctx, [p0, p1], w0 + 1.3, w0 * 0.7 + 1.3, INK, false);
      taper(ctx, [p0, p1], w0, w0 * 0.7, lit ? t.light : t.shade, false);
    }
  }

  const hubPaint = radialGradient(ctx, cx, cy, 0.2, hubR * 1.2, [t.highlight, t.base, t.shade], cx - hubR * 0.4, cy - hubR * 0.4);
  ellipse(ctx, cx, cy, (hubR + 0.9) * sq, hubR + 0.9, { fill: INK, rotation: rot });
  ellipse(ctx, cx, cy, hubR * sq, hubR, { fill: hubPaint, rotation: rot });
  ellipse(ctx, cx, cy, hubR * 0.4 * sq, hubR * 0.4, { fill: iron ?? t.deep, rotation: rot });
  dot(ctx, cx - hubR * 0.15, cy - hubR * 0.15, hubR * 0.14, rgba('#fff4d2', 0.8));
  ctx.restore();
}

/** A pair of wheels is drawn around the body: far ones before it, near ones after it. */
export function wheelAt(ctx: Ctx2D, P: Proj, x: number, y: number, r: number, look: WheelLook): void {
  const c = P(x, y, r);
  drawWheel(ctx, c[0], c[1], r, look);
}

/** Axle stub and linchpin in the middle of a wheel plane. */
export function axle(ctx: Ctx2D, P: Proj, x: number, y0: number, y1: number, z: number, wood: string = TIMBER.walnut): void {
  beam(ctx, P(x, y0, z), P(x, y1, z), 2.6, wood);
}
