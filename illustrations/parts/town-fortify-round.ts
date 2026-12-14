import { darken, lighten, mix, rgba } from '../kit/colors';
import { linearGradient, shades } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { BLOCK, COURSE, type Stone } from './town-fortify';

/**
 * Round and polygonal fortifications in the front view: a circle on the ground is an ellipse with `ry = k * r`
 * (k = 0.5, like the wall walk), and everything vertical runs straight up the screen.
 */

export const DEPTH = 0.5;

/** Where a point of the ground plane (X to the right, Z towards the viewer) at height `z` lands on the screen. */
export interface View {
  x: number;
  y: number;
  k: number;
}

export function project(v: View, X: number, Z: number, z = 0): Vec2 {
  return [v.x + X, v.y + v.k * Z - z];
}

type Tone = 'lit' | 'mid' | 'shade';

function faceTone(stone: Stone, tone: Tone): string {
  return tone === 'lit' ? stone.light : tone === 'shade' ? stone.shade : stone.face;
}

/**
 * A prism with a convex footprint (X, Z pairs) standing at height `z0`: its camera-facing sides and its sunlit top.
 * The sides are shaded by the way they face the light (from the upper left).
 */
export function prism(ctx: Ctx2D, v: View, ground: readonly Vec2[], z0: number, h: number, stone: Stone, o: { top?: string; ink?: number } = {}): void {
  const cx = ground.reduce((s, p) => s + p[0], 0) / ground.length;
  const cz = ground.reduce((s, p) => s + p[1], 0) / ground.length;
  const sides: Array<{ quad: Vec2[]; tone: Tone; z: number }> = [];
  ground.forEach((p, i) => {
    const q = ground[(i + 1) % ground.length]!;
    let nx = q[1] - p[1];
    let nz = p[0] - q[0];
    const len = Math.hypot(nx, nz) || 1;
    nx /= len;
    nz /= len;
    if (nx * ((p[0] + q[0]) / 2 - cx) + nz * ((p[1] + q[1]) / 2 - cz) < 0) {
      nx = -nx;
      nz = -nz;
    }
    if (nz < 0.04) return;
    sides.push({
      quad: [project(v, p[0], p[1], z0), project(v, q[0], q[1], z0), project(v, q[0], q[1], z0 + h), project(v, p[0], p[1], z0 + h)],
      tone: nx < -0.35 ? 'lit' : nx > 0.35 ? 'shade' : 'mid',
      z: nz,
    });
  });
  ctx.lineJoin = 'round';
  ctx.lineWidth = o.ink ?? 0.8;
  ctx.strokeStyle = INK;
  for (const s of sides) {
    const [p0, , , p3] = s.quad as [Vec2, Vec2, Vec2, Vec2];
    ctx.beginPath();
    s.quad.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = linearGradient(ctx, 0, p3[1], 0, p0[1], [[0, mix(faceTone(stone, s.tone), stone.light, 0.25)], [1, mix(faceTone(stone, s.tone), stone.shade, 0.2)]]);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ground.forEach((p, i) => {
    const [px, py] = project(v, p[0], p[1], z0 + h);
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = o.top ?? lighten(stone.top, 0.06);
  ctx.fill();
  ctx.stroke();
}

export interface DrumOptions {
  /** Centre of the base ellipse, on the ground. */
  x: number;
  y: number;
  r: number;
  h: number;
  stone: Stone;
  rand: Rng;
  k?: number;
  weather?: number;
  /** Replaces the outline of the body (a ruin); `h` then only sets how many courses are laid. */
  shape?: Path2D;
  /** False for a broken top: no dark band under the rim. */
  rim?: boolean;
  /** Painted clipped to the body (screen space), over the masonry. */
  overlay?: () => void;
}

function ellipseK(o: { k?: number }): number {
  return o.k ?? DEPTH;
}

/** Outline of a cylinder: straight sides, the front arcs of its rims. */
export function drumPath(x: number, y: number, r: number, h: number, k = DEPTH, topArc = true): Path2D {
  const p = new Path2D();
  p.moveTo(x - r, y);
  p.lineTo(x - r, y - h);
  if (topArc) p.ellipse(x, y - h, r, r * k, 0, Math.PI, 0, true);
  else p.lineTo(x + r, y - h);
  p.lineTo(x + r, y);
  p.ellipse(x, y, r, r * k, 0, 0, Math.PI, false);
  p.closePath();
  return p;
}

/** A point on the surface of a cylinder: `theta` = 0 faces the viewer, positive towards the right; `z` is the height. */
export function onDrum(o: { x: number; y: number; r: number; k?: number }, theta: number, z: number): { x: number; y: number; c: number } {
  return { x: o.x + o.r * Math.sin(theta), y: o.y + o.r * ellipseK(o) * Math.cos(theta) - z, c: Math.cos(theta) };
}

/** Paint something flat on the surface of a cylinder (a door, a slit): local origin at the surface point, foreshortened across. */
export function onSurface(ctx: Ctx2D, o: { x: number; y: number; r: number; k?: number }, theta: number, z: number, fn: () => void): void {
  const p = onDrum(o, theta, z);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(Math.max(0.3, p.c), 1);
  fn();
  ctx.restore();
}

/** A stone cylinder: lit on the left, courses and joints following the curve, foot shadow and ink outline. Returns the body outline. */
export function drum(ctx: Ctx2D, o: DrumOptions): Path2D {
  const { x, y, r, h, stone, rand } = o;
  const k = ellipseK(o);
  const ry = r * k;
  const body = o.shape ?? drumPath(x, y, r, h, k);
  const rows = Math.ceil(h / COURSE);
  const nb = Math.max(5, Math.round((Math.PI * r) / BLOCK));
  const xAt = (t: number) => x - r * Math.cos(t * Math.PI);
  const yAt = (t: number) => ry * Math.sin(t * Math.PI);

  ctx.save();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [
    [0, mix(stone.light, stone.highlight, 0.5)],
    [0.22, stone.light],
    [0.52, stone.face],
    [0.8, stone.shade],
    [1, mix(stone.shade, stone.deep, 0.7)],
  ]);
  ctx.fill(body);
  ctx.clip(body);

  const tint = o.weather ?? 0.4;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < nb; i++) {
      if (!rand.chance(0.16 + tint * 0.3)) continue;
      const ta = (i + 0.5 * (j % 2)) / nb;
      const tb = (i + 1 + 0.5 * (j % 2)) / nb;
      const z = j * COURSE;
      ctx.fillStyle = rand.chance(0.5) ? rgba(stone.highlight, rand.range(0.1, 0.2)) : rgba(stone.deep, rand.range(0.07, 0.17));
      ctx.beginPath();
      ctx.moveTo(xAt(Math.max(0, ta)), y - z + yAt(Math.max(0, ta)));
      ctx.lineTo(xAt(Math.min(1, tb)), y - z + yAt(Math.min(1, tb)));
      ctx.lineTo(xAt(Math.min(1, tb)), y - z - COURSE + yAt(Math.min(1, tb)));
      ctx.lineTo(xAt(Math.max(0, ta)), y - z - COURSE + yAt(Math.max(0, ta)));
      ctx.fill();
    }
  }

  const dark = new Path2D();
  const light = new Path2D();
  for (let j = 0; j < rows; j++) {
    const z = (j + 1) * COURSE;
    dark.moveTo(x + r, y - z);
    dark.ellipse(x, y - z, r, ry, 0, 0, Math.PI, false);
    light.moveTo(x + r, y - z + 1);
    light.ellipse(x, y - z + 1, r, ry, 0, 0, Math.PI, false);
    for (let i = 0; i <= nb; i++) {
      const t = (i + 0.5 * (j % 2)) / nb;
      if (t <= 0.03 || t >= 0.97) continue;
      const jx = xAt(t) + rand.range(-0.5, 0.5);
      dark.moveTo(jx, y - z + COURSE + yAt(t));
      dark.lineTo(jx, y - z + yAt(t));
      light.moveTo(jx + 0.9, y - z + COURSE + yAt(t));
      light.lineTo(jx + 0.9, y - z + yAt(t) + 0.5);
    }
  }
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba(stone.highlight, 0.28);
  ctx.stroke(light);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = rgba(stone.joint, 0.9);
  ctx.stroke(dark);

  o.overlay?.();

  ctx.fillStyle = linearGradient(ctx, 0, y - h * 0.3, 0, y + ry, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.28)]]);
  ctx.fillRect(x - r, y - h * 0.3, 2 * r, h * 0.3 + ry + 1);
  if (o.rim !== false) {
    ctx.fillStyle = linearGradient(ctx, 0, y - h, 0, y - h + 9 + ry, [[0, rgba('#1d160c', 0.28)], [1, rgba('#1d160c', 0)]]);
    ctx.fillRect(x - r, y - h, 2 * r, 9 + ry);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ctx.restore();
  return body;
}

export interface RingOptions {
  /** Centre of the top rim of the body. */
  x: number;
  y: number;
  r: number;
  stone: Stone;
  rand: Rng;
  k?: number;
  /** How far the parapet juts out over the body. */
  over?: number;
  merlon?: number;
  /** Indices of merlons that have fallen. */
  missing?: ReadonlySet<number>;
  /** No merlons on the back half (a bastion open to the wall walk). */
  open?: boolean;
}

/** The crenellated top of a drum: the sunlit rim, a sunken floor and the merlons, back ones first. */
export function ring(ctx: Ctx2D, o: RingOptions): void {
  const { x, y, stone } = o;
  const k = ellipseK(o);
  const R = o.r + (o.over ?? 2.5);
  const thick = 5;
  const mh = o.merlon ?? 8;
  const n = Math.max(6, Math.round((TAU * R) / 16));
  const view: View = { x, y, k };

  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = INK;
  const band = 3.6;
  ctx.beginPath();
  ctx.ellipse(x, y, R, R * k, 0, 0, Math.PI, false);
  ctx.lineTo(x - R, y + band);
  ctx.ellipse(x, y + band, R, R * k, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - R, 0, x + R, 0, [stone.light, stone.face, stone.shade]);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = rgba(stone.deep, 0.75);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  const corbels = Math.max(5, Math.round((Math.PI * R) / 7));
  for (let i = 0; i < corbels; i++) {
    const a = ((i + 0.5) / corbels) * Math.PI;
    const cx = x - R * Math.cos(a);
    const cy = y + R * k * Math.sin(a);
    ctx.moveTo(cx, cy + 0.6);
    ctx.lineTo(cx, cy + band + 0.2);
  }
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(x, y, R, R * k, 0, 0, TAU);
  ctx.fillStyle = linearGradient(ctx, x - R, 0, x + R, 0, [mix(stone.top, stone.highlight, 0.5), stone.top, mix(stone.top, stone.face, 0.4)]);
  ctx.fill();
  ctx.stroke();
  const inner = R - thick;
  const sink = 6;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y + 0.8, inner, inner * k, 0, 0, TAU);
  ctx.fillStyle = linearGradient(ctx, 0, y - inner * k, 0, y + inner * k, [mix(stone.shade, stone.deep, 0.5), mix(stone.shade, stone.deep, 0.15)]);
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(x, y + 0.8 + sink, inner, inner * k, 0, 0, TAU);
  ctx.fillStyle = linearGradient(ctx, 0, y - inner * k + sink, 0, y + inner * k + sink, [mix(stone.top, stone.face, 0.6), mix(stone.top, stone.face, 0.3)]);
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba(stone.deep, 0.55);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(x, y + 0.8, inner, inner * k, 0, 0, TAU);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const merlonAt = (i: number) => {
    const phi = ((i + 0.25) / n) * TAU;
    const mid = R - thick / 2;
    const w = 9;
    const t: Vec2 = [-Math.sin(phi), Math.cos(phi)];
    const d: Vec2 = [Math.cos(phi), Math.sin(phi)];
    const c: Vec2 = [mid * d[0], mid * d[1]];
    const corners: Vec2[] = [
      [c[0] - (t[0] * w) / 2 - (d[0] * thick) / 2, c[1] - (t[1] * w) / 2 - (d[1] * thick) / 2],
      [c[0] + (t[0] * w) / 2 - (d[0] * thick) / 2, c[1] + (t[1] * w) / 2 - (d[1] * thick) / 2],
      [c[0] + (t[0] * w) / 2 + (d[0] * thick) / 2, c[1] + (t[1] * w) / 2 + (d[1] * thick) / 2],
      [c[0] - (t[0] * w) / 2 + (d[0] * thick) / 2, c[1] - (t[1] * w) / 2 + (d[1] * thick) / 2],
    ];
    return { phi, corners };
  };
  const list = Array.from({ length: n }, (_, i) => ({ i, ...merlonAt(i) })).filter((m) => !o.missing?.has(m.i) && !(o.open && Math.sin(m.phi) < -0.25));
  list.sort((a, b) => Math.sin(a.phi) - Math.sin(b.phi));
  for (const m of list) prism(ctx, view, m.corners, 0, mh, stone, { ink: 0.7 });
}

export type RoofPattern = 'tile' | 'slate' | 'shingle' | 'plain';

export interface ConeOptions {
  x: number;
  /** Eaves: centre of the lower ellipse. */
  y: number;
  /** Radius of the eaves. */
  e: number;
  h: number;
  color: string;
  rand?: Rng;
  k?: number;
  pattern?: RoofPattern;
  /** Extra concavity of the outline (0 = straight cone). */
  flare?: number;
  /** Add a finial ball at the tip. */
  ball?: string;
}

/** A conical roof: shingle courses wrap around, the eaves ellipse closes the front. Returns the tip. */
export function cone(ctx: Ctx2D, o: ConeOptions): Vec2 {
  const { x, y, e, h } = o;
  const k = ellipseK(o);
  const roof = shades(o.color);
  const flare = 1 + (o.flare ?? 0.25);
  const radius = (t: number) => e * Math.pow(1 - t, flare);
  const tip: Vec2 = [x, y - h];
  const steps = 14;
  const sil = new Path2D();
  sil.moveTo(x - e, y);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    sil.lineTo(x - radius(t), y - h * t);
  }
  for (let i = steps - 1; i >= 0; i--) {
    const t = i / steps;
    sil.lineTo(x + radius(t), y - h * t);
  }
  sil.ellipse(x, y, e, e * k, 0, 0, Math.PI, false);
  sil.closePath();

  ctx.save();
  ctx.fillStyle = linearGradient(ctx, x - e, 0, x + e, 0, [
    [0, roof.highlight],
    [0.24, roof.light],
    [0.54, roof.base],
    [0.82, roof.shade],
    [1, roof.deep],
  ]);
  ctx.fill(sil);
  ctx.clip(sil);
  const rows = Math.max(3, Math.round(h / 5));
  const courses = new Path2D();
  const seams = new Path2D();
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const rr = radius(t);
    courses.moveTo(x - rr, y - h * t);
    courses.ellipse(x, y - h * t, Math.max(rr, 0.01), Math.max(rr * k, 0.01), 0, Math.PI, 0, true);
    if (i === rows || o.pattern === 'plain') continue;
    const n = Math.max(3, Math.round((Math.PI * rr) / (o.pattern === 'slate' ? 6 : 7.5)));
    const t2 = (i + 1) / rows;
    const r2 = radius(t2);
    for (let j = 0; j <= n; j++) {
      const a = ((j + 0.5 * (i % 2)) / n) * Math.PI;
      if (a <= 0.02 || a >= Math.PI - 0.02) continue;
      seams.moveTo(x - rr * Math.cos(a), y - h * t + rr * k * Math.sin(a));
      seams.lineTo(x - r2 * Math.cos(a), y - h * t2 + r2 * k * Math.sin(a));
    }
  }
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = rgba(roof.deep, 0.5);
  ctx.stroke(courses);
  if (o.pattern === 'tile') {
    ctx.strokeStyle = rgba(roof.highlight, 0.28);
    ctx.lineWidth = 0.6;
    ctx.stroke(seams);
    ctx.strokeStyle = rgba(roof.deep, 0.36);
    ctx.lineWidth = 0.5;
    ctx.stroke(seams);
  } else {
    ctx.stroke(seams);
  }
  ctx.strokeStyle = rgba(roof.highlight, 0.5);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x - e * 0.7, y + e * k * 0.45);
  ctx.lineTo(x - 0.4, y - h + 3);
  ctx.stroke();
  ctx.fillStyle = linearGradient(ctx, 0, y - 7, 0, y + e * k, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.18)]]);
  ctx.fillRect(x - e, y - 7, 2 * e, 7 + e * k);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke(sil);
  ctx.strokeStyle = rgba(darken(o.color, 0.55), 0.95);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x, y + 0.5, e, e * k, 0, 0, Math.PI, false);
  ctx.stroke();
  ctx.restore();

  if (o.ball) {
    ctx.fillStyle = o.ball;
    ctx.beginPath();
    ctx.arc(tip[0], tip[1] - 0.5, 2.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  return tip;
}
