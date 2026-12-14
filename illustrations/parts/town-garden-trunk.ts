import { rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shades, shape, softBlob, taper } from '../kit/draw';
import { TAU, lerp, smoothstep } from '../kit/math';
import { catmullRom, normals, ribbon } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, litOffset, quadPts, type Lobe } from './nature-common';

export type Bark = 'furrow' | 'birch' | 'cherry' | 'plate' | 'smooth' | 'ring';

export interface TrunkSpec {
  rand: Rng;
  /** Centre of the trunk's foot. */
  x: number;
  baseY: number;
  /** Where the trunk disappears into the crown. */
  topY: number;
  w0: number;
  w1: number;
  /** Sideways offset of the top relative to the foot. */
  lean?: number;
  /** Extra S-curve of the stem. */
  sway?: number;
  color: string;
  bark: Bark;
  /** 0..1: knobbly swellings along the stem. */
  gnarl?: number;
  /** Widening of the foot. */
  flare?: number;
  roots?: number;
  inkW?: number;
}

/** Polyline moved sideways by `d[i]` towards the shaded (lower right) side. */
function shadeSide(pts: readonly Vec2[], d: readonly number[]): Vec2[] {
  const nm = normals(pts);
  let sum = 0;
  for (const n of nm) sum += n[0] + n[1];
  const sign = sum > 0 ? 1 : -1;
  return pts.map((p, i): Vec2 => [p[0] + nm[i]![0] * d[i]! * sign, p[1] + nm[i]![1] * d[i]! * sign]);
}

/** A band running along a stem between two offsets, measured in stem widths from the centre line (positive = shaded side). */
function band(spine: readonly Vec2[], widths: readonly number[], centre: number, width: number): Vec2[] {
  return ribbon(shadeSide(spine, widths.map((w) => w * centre)), widths.map((w) => w * width));
}

/* ------------------------------------------------------------------------------------ */
/* Roots, knots                                                                         */
/* ------------------------------------------------------------------------------------ */

/** Centre lines of the roots that spread over the ground from the foot of a trunk of width `w`. */
function rootPaths(rand: Rng, x: number, baseY: number, w: number, count: number): Vec2[][] {
  const out: Vec2[][] = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const reach = w * rand.range(0.4, 0.75) * (1 + 0.3 * Math.floor(i / 2));
    const from: Vec2 = [x + side * w * 0.2, baseY - w * 0.95];
    const bend: Vec2 = [x + side * (w * 0.5 + reach * 0.1), baseY - w * 0.1];
    const to: Vec2 = [x + side * (w * 0.5 + reach), baseY + rand.range(0.4, 1.4)];
    out.push(quadPts(from, bend, to, 6));
  }
  return out;
}

function paintRoots(ctx: Ctx2D, roots: readonly Vec2[][], w: number, color: string, inkW: number, pass: 'ink' | 'fill'): void {
  const tones = shades(color);
  for (const r of roots) {
    if (pass === 'ink') {
      taper(ctx, r, w * 0.66 + inkW * 2, 1.2 + inkW * 2, INK);
      continue;
    }
    taper(ctx, r, w * 0.66, 1.2, color);
    taper(ctx, litOffset(r, -w * 0.16), w * 0.3, 0.8, rgba(tones.deep, 0.5));
    taper(ctx, litOffset(r, w * 0.18), w * 0.2, 0.6, rgba(tones.highlight, 0.55));
  }
}

/** A dark hollow in a trunk, with a rim of bark. */
export function knothole(ctx: Ctx2D, x: number, y: number, rx: number, ry: number, color: string): void {
  const tones = shades(color);
  ellipse(ctx, x, y, rx + 1.4, ry + 1.4, { fill: tones.deep, stroke: INK, width: 1.2 });
  ellipse(ctx, x, y + ry * 0.12, rx, ry, { fill: linearGradient(ctx, x, y - ry, x, y + ry, ['#0f0b06', '#2a1d10', '#3b2a18']) });
  ellipse(ctx, x - rx * 0.22, y - ry * 0.55, rx * 0.5, ry * 0.2, { fill: rgba(tones.highlight, 0.5) });
}

/* ------------------------------------------------------------------------------------ */
/* Bark                                                                                 */
/* ------------------------------------------------------------------------------------ */

type Tones = ReturnType<typeof shades>;

function furrows(ctx: Ctx2D, rand: Rng, spine: readonly Vec2[], widths: readonly number[], tones: Tones): void {
  const lanes = Math.max(3, Math.round(widths[0]! / 4.5));
  for (let k = 0; k < lanes; k++) {
    const c = -0.4 + (0.8 * (k + 0.5)) / lanes + rand.range(-0.04, 0.04);
    let i = rand.int(0, 4);
    while (i < spine.length - 3) {
      const j = Math.min(spine.length - 1, i + rand.int(4, 9));
      const seg = shadeSide(spine.slice(i, j + 1), widths.slice(i, j + 1).map((w) => w * c));
      line(ctx, seg, rgba(tones.deep, c > 0.05 ? 0.7 : 0.5), 0.95, { smooth: true });
      line(ctx, seg.map((p): Vec2 => [p[0] - 0.9, p[1]]), rgba(tones.highlight, 0.4), 0.6, { smooth: true });
      i = j + rand.int(1, 4);
    }
  }
}

function dashes(ctx: Ctx2D, rand: Rng, spine: readonly Vec2[], widths: readonly number[], color: string, count: number, thick: number, reach: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    const idx = rand.int(1, spine.length - 2);
    const p = spine[idx]!;
    const w = widths[idx]!;
    const x = p[0] + rand.range(-0.35, 0.3) * w;
    const len = w * rand.range(0.18, reach);
    ctx.lineWidth = rand.range(thick * 0.55, thick);
    ctx.beginPath();
    ctx.moveTo(x - len / 2, p[1]);
    ctx.quadraticCurveTo(x, p[1] + rand.range(-0.7, 0.7), x + len / 2, p[1] + rand.range(-0.5, 0.5));
    ctx.stroke();
  }
  ctx.restore();
}

function plates(ctx: Ctx2D, rand: Rng, spine: readonly Vec2[], widths: readonly number[], tones: Tones): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < spine.length - 1; i += 2) {
    const p = spine[i]!;
    const w = widths[i]!;
    const cells = Math.max(2, Math.round(w / 4.5));
    for (let c = 0; c < cells; c++) {
      const x = p[0] - w / 2 + ((c + 0.5 + (i % 4 === 1 ? 0.5 : 0)) * w) / cells;
      ctx.beginPath();
      ctx.moveTo(x - w / cells / 2.4, p[1] + rand.range(-0.3, 0.3));
      ctx.quadraticCurveTo(x, p[1] + 1.2, x + w / cells / 2.4, p[1] + rand.range(-0.3, 0.3));
      ctx.strokeStyle = rgba(tones.deep, 0.55);
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Ring scars of a palm: slightly sagging bands across the stem, each with a light lip below. */
function rings(ctx: Ctx2D, rand: Rng, spine: readonly Vec2[], widths: readonly number[], tones: Tones): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < spine.length - 1; i += 2) {
    const p = spine[i]!;
    const half = widths[i]! / 2;
    const sag = rand.range(1.1, 1.7);
    for (const [dy, color, lw] of [[-0.4, rgba(tones.deep, 0.62), 1], [0.9, rgba(tones.highlight, 0.42), 0.7]] as const) {
      ctx.beginPath();
      ctx.moveTo(p[0] - half, p[1] + dy);
      ctx.quadraticCurveTo(p[0], p[1] + dy + sag, p[0] + half, p[1] + dy);
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function barkMarks(ctx: Ctx2D, rand: Rng, bark: Bark, spine: readonly Vec2[], widths: readonly number[], tones: Tones): void {
  if (bark === 'furrow') furrows(ctx, rand, spine, widths, tones);
  else if (bark === 'plate') plates(ctx, rand, spine, widths, tones);
  else if (bark === 'ring') rings(ctx, rand, spine, widths, tones);
  else if (bark === 'birch') {
    dashes(ctx, rand, spine, widths, 'rgba(36,30,24,0.88)', Math.round(spine.length * 0.7), 2.1, 0.62);
    dashes(ctx, rand, spine, widths, 'rgba(36,30,24,0.55)', Math.round(spine.length * 0.5), 1, 0.3);
  } else if (bark === 'cherry') {
    dashes(ctx, rand, spine, widths, rgba(tones.deep, 0.75), Math.round(spine.length * 0.9), 1, 0.32);
    dashes(ctx, rand, spine, widths, rgba(tones.highlight, 0.45), Math.round(spine.length * 0.5), 0.8, 0.28);
  } else {
    const lane = shadeSide(spine, widths.map((w) => w * -0.12));
    line(ctx, lane, rgba(tones.deep, 0.3), 0.7, { smooth: true });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Trunk                                                                                */
/* ------------------------------------------------------------------------------------ */

function trunkSpine(s: TrunkSpec): Vec2[] {
  const lean = s.lean ?? 0;
  const sway = (s.sway ?? 0) * s.rand.sign();
  const ctrl: Vec2[] = [];
  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctrl.push([s.x + lean * t * t + sway * Math.sin(t * Math.PI * 1.7), lerp(s.baseY, s.topY, t)]);
  }
  return catmullRom(ctrl, 6, false);
}

/** Draws roots and a shaded trunk with bark marks; returns the stem's centre line (foot first). */
export function drawTrunk(ctx: Ctx2D, s: TrunkSpec): Vec2[] {
  const { rand } = s;
  const inkW = s.inkW ?? 1.5;
  const tones = shades(s.color);
  const spine = trunkSpine(s);
  const last = spine.length - 1;
  const flare = s.flare ?? 0.35;
  const gnarl = s.gnarl ?? 0;
  const phase = rand.range(0, TAU);
  const widths = spine.map((_, i) => {
    const t = i / last;
    const foot = 1 + flare * (1 - smoothstep(0, 0.25, t)) ** 2;
    const knots = 1 + gnarl * (0.16 * Math.sin(t * 11 + phase) + 0.08 * Math.sin(t * 27 + phase * 2));
    return lerp(s.w0, s.w1, t ** 0.8) * foot * knots;
  });

  const roots = rootPaths(rand, s.x, s.baseY, s.w0, s.roots ?? 0);
  if (roots.length > 0) softBlob(ctx, s.x + s.w0 * 0.1, s.baseY + 0.5, s.w0 * 1.5, Math.max(2.5, s.w0 * 0.2), '#1d160c', 0.28);
  paintRoots(ctx, roots, s.w0, s.color, inkW, 'ink');
  const outline = ribbon(spine, widths.map((w) => w + inkW * 2));
  const body = ribbon(spine, widths);
  shape(ctx, outline, { fill: INK, smooth: true });
  paintRoots(ctx, roots, s.w0, s.color, inkW, 'fill');
  shape(ctx, body, { fill: s.color, smooth: true });
  clipped(
    ctx,
    body,
    () => {
      shape(ctx, band(spine, widths, 0.26, 0.5), { fill: rgba(tones.shade, 0.55), smooth: true });
      shape(ctx, band(spine, widths, 0.4, 0.24), { fill: rgba(tones.deep, 0.5), smooth: true });
      shape(ctx, band(spine, widths, -0.3, 0.2), { fill: rgba(tones.highlight, 0.5), smooth: true });
      barkMarks(ctx, rand, s.bark, spine, widths, tones);
      const top = spine[last]!;
      const foot = spine[0]!;
      ctx.fillStyle = linearGradient(ctx, 0, top[1], 0, lerp(top[1], foot[1], 0.55), [[0, rgba(tones.deep, 0.62)], [1, rgba(tones.deep, 0)]]);
      ctx.fillRect(s.x - s.w0 * 2 + Math.min(0, s.lean ?? 0), top[1], s.w0 * 4 + Math.abs(s.lean ?? 0), foot[1] - top[1]);
    },
    true,
  );
  softBlob(ctx, s.x + s.w0 * 0.1, s.baseY, s.w0 * 0.9, 2.2, '#1d160c', 0.34);
  return spine;
}

/* ------------------------------------------------------------------------------------ */
/* Limbs                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface Limb {
  pts: Vec2[];
  w0: number;
  w1: number;
  level: number;
}

export interface LimbSpec {
  rand: Rng;
  from: Vec2;
  /** Direction in radians; -PI/2 is straight up. */
  angle: number;
  length: number;
  width: number;
  /** Number of branching generations after the first limb. */
  depth: number;
  kids?: number;
  spread?: number;
  /** Length of a child relative to its parent. */
  shrink?: number;
  bend?: number;
  /** How strongly limbs turn upwards (0..1). */
  lift?: number;
  /** Limbs stop growing when they leave this region. */
  inside?: (p: Vec2) => boolean;
}

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Recursive branching: every limb carries a few children that fan out and thin down. */
export function growLimbs(spec: LimbSpec): Limb[] {
  const { rand } = spec;
  const kids = spec.kids ?? 2;
  const spread = spec.spread ?? 0.7;
  const shrink = spec.shrink ?? 0.72;
  const bend = spec.bend ?? 0.3;
  const lift = spec.lift ?? 0.25;
  const steps = 4;
  const out: Limb[] = [];

  const grow = (from: Vec2, angle: number, length: number, width: number, level: number): void => {
    const pts: Vec2[] = [from];
    let a = angle;
    for (let i = 0; i < steps; i++) {
      const p = pts[pts.length - 1]!;
      a += rand.range(-bend, bend) + (wrapAngle(-Math.PI / 2 - a) * lift) / steps;
      const next: Vec2 = [p[0] + (Math.cos(a) * length) / steps, p[1] + (Math.sin(a) * length) / steps];
      if (spec.inside && !spec.inside(next)) break;
      pts.push(next);
    }
    if (pts.length < 2) {
      const p = pts[0]!;
      pts.push([p[0] + Math.cos(a) * length * 0.18, p[1] + Math.sin(a) * length * 0.18]);
    }
    const w1 = Math.max(0.9, width * 0.64);
    out.push({ pts, w0: Math.max(0.9, width), w1, level });
    if (level >= spec.depth) return;
    for (let k = 0; k < kids; k++) {
      const atEnd = k === 0;
      const idx = atEnd ? pts.length - 1 : rand.int(Math.max(1, pts.length - 3), pts.length - 2);
      const origin = pts[idx]!;
      const prev = pts[Math.max(0, idx - 1)]!;
      const heading = Math.atan2(origin[1] - prev[1], origin[0] - prev[0]);
      const fan = kids === 1 ? 0 : (k / (kids - 1) - 0.5) * 2 * spread;
      grow(origin, heading + fan + rand.range(-0.18, 0.18), length * shrink * rand.range(0.82, 1.12), atEnd ? w1 : w1 * 0.8, level + 1);
    }
  };
  grow(spec.from, spec.angle, spec.length, spec.width, 0);
  return out;
}

/** True when a point lies inside any lobe. */
export function insideLobes(lobes: readonly Lobe[], pad = 0.92): (p: Vec2) => boolean {
  return (p) => lobes.some((l) => ((p[0] - l.x) / (l.rx * pad)) ** 2 + ((p[1] - l.y) / (l.ry * pad)) ** 2 < 1);
}

/** Limbs as one inked silhouette with light and shade on top. */
export function paintLimbs(ctx: Ctx2D, limbs: readonly Limb[], color: string, inkW = 1.5): void {
  const tones = shades(color);
  const ordered = limbs.slice().sort((a, b) => a.level - b.level);
  const ink = (l: Limb): number => (l.w0 > 4 ? inkW : inkW * 0.62);
  for (const l of ordered) {
    const k = ink(l);
    taper(ctx, l.pts, l.w0 + 2 * k, l.w1 + 2 * k, INK);
    const tip = l.pts[l.pts.length - 1]!;
    dot(ctx, tip[0], tip[1], l.w1 / 2 + k, INK);
  }
  for (const l of ordered) {
    taper(ctx, l.pts, l.w0, l.w1, color);
    const tip = l.pts[l.pts.length - 1]!;
    dot(ctx, tip[0], tip[1], l.w1 / 2, color);
    if (l.w0 < 3) continue;
    taper(ctx, litOffset(l.pts, -l.w0 * 0.25), l.w0 * 0.42, l.w1 * 0.4, rgba(tones.deep, 0.5));
    taper(ctx, litOffset(l.pts, l.w0 * 0.22), l.w0 * 0.26, l.w1 * 0.24, rgba(tones.highlight, 0.6));
  }
}

/** Snow lying on top of the thicker limbs that run more or less sideways: a lumpy strip that thins out at both ends. */
export function snowLimbs(ctx: Ctx2D, rand: Rng, limbs: readonly Limb[]): void {
  for (const l of limbs) {
    if (l.w0 < 2.4) continue;
    const a = l.pts[0]!;
    const b = l.pts[l.pts.length - 1]!;
    const flat = Math.abs(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    if (flat < 0.35) continue;
    const top = litOffset(catmullRom(l.pts, 3, false), l.w0 * 0.3);
    const phase = rand.range(0, TAU);
    const widths = top.map((_, i) => {
      const t = i / (top.length - 1);
      const bump = 0.75 + 0.25 * Math.sin(i * 1.9 + phase);
      return Math.max(0.7, lerp(l.w0, l.w1, t) * 0.62 * flat * bump * Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 0.5);
    });
    const ys = top.map((p) => p[1]);
    const reach = Math.max(...widths);
    shape(ctx, ribbon(top, widths), {
      fill: linearGradient(ctx, 0, Math.min(...ys) - reach, 0, Math.max(...ys) + reach, ['#ffffff', '#eaf1f9', '#c3d2e6']),
      stroke: 'rgba(96,120,156,0.65)',
      width: 0.6,
      smooth: true,
    });
  }
}
