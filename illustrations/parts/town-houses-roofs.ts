import { mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, shades, shape } from '../kit/draw';
import type { Shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, add3, dot3, inPlane, inPlaneClip, planeOf, planePoly, scale3, sub3, unit3 } from './town-houses-geom';
import type { Iso, V3 } from './town-houses-geom';

/** Roofs: gable, hip and shed shapes over a rectangle, with a texture painted on every visible slope. */

export type RoofKind = 'tile' | 'slate' | 'thatch' | 'shingle' | 'sheet' | 'turf';

export interface RoofMat {
  kind: RoofKind;
  color: string;
  /** Accent for odd tiles, patches or flowers. */
  alt?: string;
  /** 0..1 */
  moss?: number;
}

export interface RoofSpec {
  shape: 'gable' | 'hip' | 'shed';
  /** The axis the ridge (or the eave of a shed) runs along. */
  ridge: 'u' | 'v';
  rise: number;
  mat: RoofMat;
  /** Overhang over the eave walls. */
  eave?: number;
  /** Overhang over the gable walls. */
  rake?: number;
  /** Thatch: how much the ridge dips in the middle. */
  sag?: number;
}

export interface Rect {
  u0: number;
  v0: number;
  a: number;
  b: number;
}

interface Frame {
  W(s: number, t: number, z: number): V3;
  s0: number;
  s1: number;
  t0: number;
  t1: number;
  tm: number;
  half: number;
  m: number;
  eo: number;
  ro: number;
}

/** `s` runs along the ridge, `t` across it; the near eave sits at `t0`, the near gable at `s0`. */
function frameOf(r: Rect, spec: RoofSpec): Frame {
  const alongU = spec.ridge === 'u';
  const s0 = alongU ? r.u0 : r.v0;
  const t0 = alongU ? r.v0 : r.u0;
  const s1 = s0 + (alongU ? r.a : r.b);
  const t1 = t0 + (alongU ? r.b : r.a);
  const half = spec.shape === 'shed' ? t1 - t0 : (t1 - t0) / 2;
  const eo = spec.eave ?? 3;
  return {
    W: alongU ? (s, t, z) => [s, t, z] : (s, t, z) => [t, s, z],
    s0,
    s1,
    t0,
    t1,
    tm: (t0 + t1) / 2,
    half,
    m: spec.rise / half,
    eo,
    ro: spec.shape === 'hip' ? eo : (spec.rake ?? 2.5),
  };
}

/** Height of the roof surface above a ground point of the rectangle. */
export function roofHeight(r: Rect, zt: number, spec: RoofSpec): (u: number, v: number) => number {
  const f = frameOf(r, spec);
  const alongU = spec.ridge === 'u';
  return (u, v) => {
    const s = alongU ? u : v;
    const t = alongU ? v : u;
    let d = spec.shape === 'shed' ? t - f.t0 : Math.min(t - f.t0, f.t1 - t);
    if (spec.shape === 'hip') d = Math.min(d, s - f.s0, f.s1 - s);
    return zt + Math.max(0, Math.min(d, f.half)) * f.m;
  };
}

/** Eave corners and ridge ends, for fitting the picture. */
export function roofReach(r: Rect, zt: number, spec: RoofSpec): V3[] {
  const f = frameOf(r, spec);
  const ze = zt - f.eo * f.m;
  const zr = zt + spec.rise;
  return [f.W(f.s0 - f.ro, f.t0 - f.eo, ze), f.W(f.s1 + f.ro, f.t0 - f.eo, ze), f.W(f.s0 - f.ro, f.t1 + f.eo, ze), f.W(f.s1 + f.ro, f.t1 + f.eo, ze), f.W(f.s0, f.tm, zr), f.W(f.s1, f.tm, zr)];
}

/* ------------------------------------------------------------------------------------ */
/* Textures in the local frame of a slope: x along the eave, y up the slope               */
/* ------------------------------------------------------------------------------------ */

interface Tex {
  x0: number;
  x1: number;
  y1: number;
  tone: Shades;
  alt: Shades;
  mat: RoofMat;
  rand: Rng;
  lit: boolean;
}

function fillBack(ctx: Ctx2D, t: Tex, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(t.x0 - 1, -3, t.x1 - t.x0 + 2, t.y1 + 6);
}

function tiles(ctx: Ctx2D, t: Tex): void {
  const { tone, alt, rand } = t;
  const rh = 3.4;
  const tw = 4.9;
  fillBack(ctx, t, tone.deep);
  for (let row = Math.ceil(t.y1 / rh) + 1; row >= -1; row--) {
    const y = row * rh;
    const x00 = t.x0 - tw + (row & 1 ? tw / 2 : 0);
    for (let x = x00; x < t.x1 + tw; x += tw) {
      const r = rand.next();
      ctx.fillStyle = r < 0.58 ? tone.base : r < 0.8 ? tone.light : r < 0.94 ? tone.shade : alt.base;
      ctx.beginPath();
      ctx.moveTo(x, y + rh * 1.8);
      ctx.lineTo(x, y + rh * 0.5);
      ctx.quadraticCurveTo(x + tw / 2, y - rh * 0.5, x + tw, y + rh * 0.5);
      ctx.lineTo(x + tw, y + rh * 1.8);
      ctx.fill();
    }
    ctx.strokeStyle = rgba(tone.deep, 0.85);
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    for (let x = x00; x < t.x1 + tw; x += tw) {
      ctx.moveTo(x, y + rh * 1.8);
      ctx.lineTo(x, y + rh * 0.5);
      ctx.quadraticCurveTo(x + tw / 2, y - rh * 0.5, x + tw, y + rh * 0.5);
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(tone.highlight, t.lit ? 0.5 : 0.3);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = x00; x < t.x1 + tw; x += tw) {
      ctx.moveTo(x + 0.3, y + rh * 0.95);
      ctx.quadraticCurveTo(x + tw / 2, y - rh * 0.05, x + tw - 0.3, y + rh * 0.95);
    }
    ctx.stroke();
  }
}

function slates(ctx: Ctx2D, t: Tex): void {
  const { tone, alt, rand } = t;
  const rh = 3.5;
  fillBack(ctx, t, tone.deep);
  for (let row = Math.ceil(t.y1 / rh) + 1; row >= -1; row--) {
    const y = row * rh;
    let x = t.x0 - rand.range(0, 5);
    while (x < t.x1 + 5) {
      const w = rand.range(4.6, 6.4);
      const r = rand.next();
      ctx.fillStyle = r < 0.45 ? tone.base : r < 0.7 ? tone.light : r < 0.9 ? tone.shade : alt.base;
      ctx.fillRect(x + 0.3, y + 0.2, w - 0.6, rh * 1.6);
      ctx.fillStyle = rgba(tone.highlight, t.lit ? 0.4 : 0.22);
      ctx.fillRect(x + 0.3, y + 0.2, w - 0.6, 0.55);
      x += w;
    }
    ctx.fillStyle = rgba(tone.deep, 0.35);
    ctx.fillRect(t.x0 - 1, y + rh * 1.6, t.x1 - t.x0 + 2, 0.6);
  }
}

function shingles(ctx: Ctx2D, t: Tex): void {
  const { tone, alt, rand } = t;
  const rh = 3.8;
  fillBack(ctx, t, tone.deep);
  for (let row = Math.ceil(t.y1 / rh) + 1; row >= -1; row--) {
    const y = row * rh;
    let x = t.x0 - rand.range(0, 4);
    while (x < t.x1 + 4) {
      const w = rand.range(2.8, 4.6);
      const r = rand.next();
      ctx.fillStyle = r < 0.4 ? tone.base : r < 0.62 ? tone.shade : r < 0.85 ? tone.light : alt.base;
      const drop = rand.range(-0.5, 0.4);
      ctx.fillRect(x + 0.25, y + drop, w - 0.5, rh * 1.7);
      ctx.fillStyle = rgba(tone.deep, 0.55);
      ctx.fillRect(x + 0.25, y + drop, w - 0.5, 0.5);
      x += w;
    }
  }
}

function thatch(ctx: Ctx2D, t: Tex): void {
  const { tone, rand, x0, x1, y1 } = t;
  ctx.fillStyle = linearGradient(ctx, 0, 0, 0, y1, [tone.light, tone.base, tone.shade]);
  ctx.fillRect(x0 - 1, -3, x1 - x0 + 2, y1 + 6);
  const pal = [tone.highlight, tone.light, tone.light, tone.base, tone.base, tone.shade, tone.deep];
  ctx.lineCap = 'round';
  for (let i = 0; i < ((x1 - x0) * y1) / 8; i++) {
    const x = rand.range(x0 - 2, x1 + 2);
    const y = rand.range(-3, y1);
    const len = rand.range(5, 12);
    ctx.strokeStyle = rgba(rand.pick(pal), rand.range(0.35, 0.8));
    ctx.lineWidth = rand.range(0.6, 1.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + rand.range(-1, 1), y + len / 2, x + rand.range(-1.6, 1.6), y + len);
    ctx.stroke();
  }
  for (let y = rand.range(5, 8); y < y1; y += rand.range(7, 10)) {
    ctx.strokeStyle = rgba(tone.deep, 0.34);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x0 - 2, y);
    for (let x = x0; x <= x1 + 2; x += 5) ctx.lineTo(x, y + rand.range(-0.9, 0.9));
    ctx.stroke();
    ctx.strokeStyle = rgba(tone.highlight, 0.28);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x0 - 2, y + 1.2);
    for (let x = x0; x <= x1 + 2; x += 5) ctx.lineTo(x, y + 1.2 + rand.range(-0.8, 0.8));
    ctx.stroke();
  }
}

function sheet(ctx: Ctx2D, t: Tex): void {
  const { tone, alt, rand, x0, x1, y1 } = t;
  fillBack(ctx, t, tone.base);
  for (let x = x0; x < x1 + 3; x += 3) {
    ctx.fillStyle = rgba(tone.highlight, t.lit ? 0.32 : 0.18);
    ctx.fillRect(x, -3, 1.1, y1 + 6);
    ctx.fillStyle = rgba(tone.deep, 0.45);
    ctx.fillRect(x + 1.6, -3, 0.9, y1 + 6);
  }
  for (let y = 9; y < y1; y += 12) {
    ctx.fillStyle = rgba(tone.deep, 0.55);
    ctx.fillRect(x0 - 1, y, x1 - x0 + 2, 0.8);
  }
  for (let i = 0; i < Math.max(2, (x1 - x0) / 22); i++) {
    const w = rand.range(7, 13);
    const h = rand.range(5, 9);
    const x = rand.range(x0, x1 - w);
    const y = rand.range(1, Math.max(2, y1 - h));
    ctx.fillStyle = alt.base;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = rgba(alt.deep, 0.5);
    for (const [px, py] of [[x + 1, y + 1], [x + w - 1, y + 1], [x + 1, y + h - 1], [x + w - 1, y + h - 1]] as const) ctx.fillRect(px - 0.4, py - 0.4, 0.9, 0.9);
  }
  for (let i = 0; i < ((x1 - x0) * y1) / 90; i++) ellipse(ctx, rand.range(x0, x1), rand.range(0, y1), rand.range(1.4, 3.4), rand.range(0.8, 1.8), { fill: rgba('#8a4a24', rand.range(0.18, 0.4)) });
}

function turf(ctx: Ctx2D, t: Tex): void {
  const { tone, rand, x0, x1, y1 } = t;
  ctx.fillStyle = linearGradient(ctx, 0, 0, 0, y1, [tone.shade, tone.base, tone.light]);
  ctx.fillRect(x0 - 1, -3, x1 - x0 + 2, y1 + 6);
  for (let i = 0; i < ((x1 - x0) * y1) / 5; i++) {
    const x = rand.range(x0, x1);
    const y = rand.range(-1, y1);
    ctx.strokeStyle = rand.chance(0.5) ? tone.highlight : tone.deep;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand.range(-1.4, 1.4), y + rand.range(2, 4.5));
    ctx.stroke();
  }
  for (let i = 0; i < Math.max(2, (x1 - x0) / 14); i++) {
    ctx.fillStyle = rand.chance(0.5) ? t.alt.light : '#f3efe0';
    ctx.fillRect(rand.range(x0, x1), rand.range(2, y1), 1.2, 1.2);
  }
}

const TEXTURES: Record<RoofKind, (ctx: Ctx2D, t: Tex) => void> = { tile: tiles, slate: slates, shingle: shingles, thatch, sheet, turf };
const EDGE: Record<RoofKind, number> = { tile: 1.9, slate: 1.6, shingle: 2.1, sheet: 1.3, thatch: 5.2, turf: 3.8 };

function moss(ctx: Ctx2D, t: Tex): void {
  const n = Math.round(((t.x1 - t.x0) * t.y1 * (t.mat.moss ?? 0)) / 70);
  for (let i = 0; i < n; i++) {
    const y = t.rand.range(0, t.y1);
    ellipse(ctx, t.rand.range(t.x0, t.x1), y, t.rand.range(2, 5.5), t.rand.range(1.2, 2.8), { fill: rgba(t.rand.chance(0.5) ? '#6c8a3a' : '#547a38', t.rand.range(0.22, 0.45)) });
  }
}

function edgeStrip(ctx: Ctx2D, t: Tex, len: number, th: number): void {
  const { tone, rand } = t;
  if (t.mat.kind === 'thatch') {
    const bottom: Vec2[] = [];
    for (let x = len; x >= 0; x -= 2.2) bottom.push([x, -th + rand.range(-0.9, 1.1)]);
    shape(ctx, [[0, 0.3], [len, 0.3], ...bottom], { fill: linearGradient(ctx, 0, 0, 0, -th, [tone.light, tone.base]), stroke: rgba(INK, 0.8), width: 0.8 });
    ctx.lineCap = 'round';
    for (let x = 1; x < len; x += rand.range(1.4, 2.8)) {
      ctx.strokeStyle = rgba(rand.pick([tone.highlight, tone.deep, tone.shade, tone.light]), 0.7);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + rand.range(-0.4, 0.4), -th + rand.range(0.4, 1.8));
      ctx.stroke();
    }
    return;
  }
  const color = t.mat.kind === 'turf' ? mix(tone.deep, '#3b2a1a', 0.5) : tone.shade;
  shape(ctx, [[0, 0.2], [len, 0.2], [len, -th], [0, -th]], { fill: color, stroke: rgba(INK, 0.85), width: 0.8 });
  ctx.fillStyle = rgba(tone.highlight, t.lit ? 0.3 : 0.12);
  ctx.fillRect(0, -0.7, len, 0.6);
}

/* ------------------------------------------------------------------------------------ */
/* Slopes                                                                                 */
/* ------------------------------------------------------------------------------------ */

export interface FaceOpts {
  lit: boolean;
  /** Thickness of the cut edge below the eave; defaults to the material's. */
  edge?: number;
  /** Dip of the top edge. */
  sag?: number;
}

function sagged(local: readonly Vec2[], sag: number): Vec2[] {
  if (!sag) return [...local];
  const out: Vec2[] = [];
  const n = local.length;
  for (let i = 0; i < n; i++) {
    const p = local[i]!;
    const q = local[(i + 1) % n]!;
    out.push(p);
    const flat = Math.abs(q[1] - p[1]) < 0.2 && p[1] > 1 && Math.abs(q[0] - p[0]) > 4;
    if (!flat) continue;
    const steps = Math.max(3, Math.round(Math.abs(q[0] - p[0]) / 6));
    for (let k = 1; k < steps; k++) {
      const f = k / steps;
      out.push([p[0] + (q[0] - p[0]) * f, p[1] - Math.sin(Math.PI * f) * sag]);
    }
  }
  return out;
}

/** One planar slope given by its corners: the first edge is the eave, the rest lead up the slope. */
export function paintFace(ctx: Ctx2D, iso: Iso, pts: readonly V3[], mat: RoofMat, rand: Rng, o: FaceOpts): void {
  const p0 = pts[0]!;
  const ex = unit3(sub3(pts[1]!, p0));
  const d = sub3(pts[2]!, p0);
  const ey = unit3(sub3(d, scale3(ex, dot3(d, ex))));
  const plane = planeOf(iso, p0, add3(p0, ex), add3(p0, ey));
  const local: Vec2[] = pts.map((p) => {
    const q = sub3(p, p0);
    return [dot3(q, ex), dot3(q, ey)];
  });
  const outline = sagged(local, o.sag ?? 0);
  const tone = shades(mix(mat.color, o.lit ? '#fff4d8' : '#241c3a', o.lit ? 0.1 : 0.2));
  const tex: Tex = {
    x0: Math.min(...local.map((p) => p[0])),
    x1: Math.max(...local.map((p) => p[0])),
    y1: Math.max(...local.map((p) => p[1])),
    tone,
    alt: shades(mix(mat.alt ?? mat.color, o.lit ? '#fff4d8' : '#241c3a', o.lit ? 0.1 : 0.2)),
    mat,
    rand,
    lit: o.lit,
  };
  inPlaneClip(ctx, plane, outline, () => {
    TEXTURES[mat.kind](ctx, tex);
    if (mat.moss) moss(ctx, tex);
  });
  inPlane(ctx, plane, () => edgeStrip(ctx, tex, local[1]![0], o.edge ?? EDGE[mat.kind]));
  shape(ctx, planePoly(plane, outline), { stroke: INK, width: 1 });
}

export function ridgeCap(ctx: Ctx2D, iso: Iso, a: V3, b: V3, mat: RoofMat, lit: boolean): void {
  const p = iso(...a);
  const q = iso(...b);
  const tone = shades(mix(mat.color, '#2a1a12', mat.kind === 'thatch' ? 0.05 : 0.25));
  const w = mat.kind === 'thatch' ? 4.4 : mat.kind === 'turf' ? 3.4 : 2.7;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [color, width, dy] of [[INK, w + 1.4, 0], [lit ? tone.light : tone.base, w, 0], [rgba(tone.highlight, 0.6), 0.7, -w * 0.28]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1] + dy);
    ctx.lineTo(q[0], q[1] + dy);
    ctx.stroke();
  }
  if (mat.kind === 'thatch') {
    ctx.strokeStyle = rgba(tone.deep, 0.55);
    ctx.lineWidth = 0.7;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let d = 3; d < len - 1; d += 3.4) {
      const x = p[0] + ((q[0] - p[0]) * d) / len;
      const y = p[1] + ((q[1] - p[1]) * d) / len;
      ctx.beginPath();
      ctx.moveTo(x - 0.8, y - w * 0.4);
      ctx.lineTo(x + 0.8, y + w * 0.4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function rakeBoard(ctx: Ctx2D, iso: Iso, a: V3, b: V3, mat: RoofMat): void {
  if (mat.kind === 'thatch' || mat.kind === 'turf') return;
  const p = iso(...a);
  const q = iso(...b);
  ctx.save();
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK, 2.6], ['#5a4130', 1.7]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** Paints all visible slopes of a roof over `r`, whose walls end at height `zt`. */
export function paintRoof(ctx: Ctx2D, iso: Iso, r: Rect, zt: number, spec: RoofSpec, rand: Rng): void {
  const f = frameOf(r, spec);
  const { W, s0, s1, t0, t1, tm, eo, ro } = f;
  const mat = spec.mat;
  const ze = zt - eo * f.m;
  const zr = zt + spec.rise;
  const lit = spec.ridge === 'v';
  const far = f.m <= 1.02;
  const o = { sag: spec.sag };
  if (spec.shape === 'shed') {
    const near: V3[] = [W(s0 - ro, t0 - eo, ze), W(s1 + ro, t0 - eo, ze), W(s1 + ro, t1, zr), W(s0 - ro, t1, zr)];
    paintFace(ctx, iso, near, mat, rand, { lit });
    rakeBoard(ctx, iso, near[3]!, near[0]!, mat);
    return;
  }
  if (spec.shape === 'gable') {
    const nearFace: V3[] = [W(s0 - ro, t0 - eo, ze), W(s1 + ro, t0 - eo, ze), W(s1 + ro, tm, zr), W(s0 - ro, tm, zr)];
    if (far) paintFace(ctx, iso, [W(s1 + ro, t1 + eo, ze), W(s0 - ro, t1 + eo, ze), W(s0 - ro, tm, zr), W(s1 + ro, tm, zr)], mat, rand, { lit: false, ...o });
    paintFace(ctx, iso, nearFace, mat, rand, { lit, ...o });
    ridgeCap(ctx, iso, nearFace[3]!, nearFace[2]!, mat, lit);
    rakeBoard(ctx, iso, nearFace[3]!, nearFace[0]!, mat);
    return;
  }
  const hs = Math.min(f.half, (s1 - s0) / 2);
  const ra = W(s0 + hs, tm, zr);
  const rb = W(s1 - hs, tm, zr);
  const e00 = W(s0 - eo, t0 - eo, ze);
  const e10 = W(s1 + eo, t0 - eo, ze);
  const e01 = W(s0 - eo, t1 + eo, ze);
  const e11 = W(s1 + eo, t1 + eo, ze);
  if (far) {
    paintFace(ctx, iso, [e11, e01, ra, rb], mat, rand, { lit: false, ...o });
    paintFace(ctx, iso, [e10, e11, rb], mat, rand, { lit: false });
  }
  paintFace(ctx, iso, [e00, e10, rb, ra], mat, rand, { lit, ...o });
  paintFace(ctx, iso, [e01, e00, ra], mat, rand, { lit: !lit });
  if (hs < (s1 - s0) / 2 - 0.5) ridgeCap(ctx, iso, ra, rb, mat, lit);
}
