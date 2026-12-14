import { darken, lighten, mix, rgba } from '../kit/colors';
import { clipped, linearGradient, shades, shape, tracePoly } from '../kit/draw';
import type { Shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, boxFootprint, inFace, leftFace, makeIso, rightFace, shadowOf } from './settle-geom';
import type { Face, Iso } from './settle-geom';

/**
 * Town-scale buildings on the dimetric grid (`u` runs right/back, `v` left/back, `z` is height).
 * A `Site` collects boxes, paints them back to front and fits the result into the symbol's design box.
 * Walls are painted per face in a local frame (x along the wall, y up) so windows and doors follow the perspective.
 */

/* ------------------------------------------------------------------------------------ */
/* Site: painter ordering, soft shadows, fitting                                         */
/* ------------------------------------------------------------------------------------ */

/** Ground rectangle of an object: it spans `u..u+a` and `v..v+b`. */
export interface Box {
  u: number;
  v: number;
  a: number;
  b: number;
}

interface Piece {
  box: Box;
  draw: () => void;
}

export interface Site {
  readonly ctx: Ctx2D;
  readonly iso: Iso;
  readonly rand: Rng;
  /** Register an object. `zTop` and `pad` tell the fitter how much screen space it needs. */
  add(box: Box, zTop: number, draw: () => void, pad?: number): void;
  /** Soft cast shadow of an upright box. */
  cast(box: Box, height: number, reach?: number): void;
  /** Paint after every object (smoke, sparks). */
  over(draw: () => void): void;
  /** Paint before everything, below the shadows (ground patches, water). */
  under(draw: () => void, box?: Box): void;
  /** Reserve screen space around a grid point. */
  mark(u: number, v: number, z: number, rx: number, ry?: number): void;
  /** Fit everything into the design box (never enlarging) and paint it. */
  render(w: number, h: number, pad?: number): void;
}

/** `p` has to be painted before `q` when it lies entirely farther along `u` or `v`. */
const behind = (p: Box, q: Box): boolean => p.u >= q.u + q.a - 0.01 || p.v >= q.v + q.b - 0.01;
const depthOf = (p: Piece): number => p.box.u + p.box.v + (p.box.a + p.box.b) / 2;

function paintOrder(pieces: readonly Piece[]): Piece[] {
  const left = pieces.slice();
  const out: Piece[] = [];
  while (left.length) {
    const ready = left.filter((p) => left.every((q) => q === p || !behind(q.box, p.box) || behind(p.box, q.box)));
    const pool = ready.length ? ready : left;
    let best = pool[0]!;
    for (const p of pool) if (depthOf(p) > depthOf(best)) best = p;
    left.splice(left.indexOf(best), 1);
    out.push(best);
  }
  return out;
}

function grownPoly(poly: readonly Vec2[], d: number): Vec2[] {
  if (d === 0) return poly.slice();
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return poly.map((p): Vec2 => {
    const len = Math.hypot(p[0] - cx, p[1] - cy) || 1;
    return [p[0] + ((p[0] - cx) / len) * d, p[1] + ((p[1] - cy) / len) * d];
  });
}

export function createSite(ctx: Ctx2D, rand: Rng): Site {
  const iso = makeIso(0, 0);
  const pieces: Piece[] = [];
  const shadows: Vec2[][] = [];
  const overs: Array<() => void> = [];
  const unders: Array<() => void> = [];
  const ext = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const grow = (x0: number, y0: number, x1: number, y1: number): void => {
    ext.x0 = Math.min(ext.x0, x0);
    ext.x1 = Math.max(ext.x1, x1);
    ext.y0 = Math.min(ext.y0, y0);
    ext.y1 = Math.max(ext.y1, y1);
  };

  const paintShadows = (): void => {
    for (const [d, alpha] of [[3.4, 0.07], [1.7, 0.09], [0, 0.15]] as const) {
      ctx.beginPath();
      for (const poly of shadows) tracePoly(ctx, grownPoly(poly, d));
      ctx.fillStyle = rgba('#1d160c', alpha);
      ctx.fill();
    }
  };

  return {
    ctx,
    iso,
    rand,
    add(box, zTop, draw, pad = 2) {
      pieces.push({ box, draw });
      grow(iso(box.u, box.v + box.b)[0] - pad, iso(box.u + box.a, box.v + box.b, zTop)[1] - pad, iso(box.u + box.a, box.v)[0] + pad, iso(box.u, box.v)[1] + pad);
    },
    cast(box, height, reach = 0.5) {
      const poly = shadowOf(boxFootprint(iso, box.u, box.v, box.a, box.b), height, reach);
      shadows.push(poly);
      grow(Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1])));
    },
    over(draw) {
      overs.push(draw);
    },
    under(draw, box) {
      unders.push(draw);
      if (box) grow(iso(box.u, box.v + box.b)[0], iso(box.u + box.a, box.v + box.b)[1], iso(box.u + box.a, box.v)[0], iso(box.u, box.v)[1]);
    },
    mark(u, v, z, rx, ry = rx) {
      const [x, y] = iso(u, v, z);
      grow(x - rx, y - ry, x + rx, y + ry);
    },
    render(w, h, pad = 4) {
      const scale = Math.min(1, (w - 2 * pad) / (ext.x1 - ext.x0), (h - 2 * pad) / (ext.y1 - ext.y0));
      ctx.save();
      ctx.translate(w / 2 - (scale * (ext.x0 + ext.x1)) / 2, h - pad - scale * ext.y1);
      ctx.scale(scale, scale);
      for (const draw of unders) draw();
      paintShadows();
      for (const p of paintOrder(pieces)) p.draw();
      for (let i = 0; i < overs.length; i++) overs[i]!();
      ctx.restore();
    },
  };
}

/* ------------------------------------------------------------------------------------ */
/* Faces                                                                                 */
/* ------------------------------------------------------------------------------------ */

export interface FaceCtx {
  readonly ctx: Ctx2D;
  readonly frame: Face;
  readonly len: number;
  /** Wall height up to the eaves. */
  readonly h: number;
  /** The left face catches the light, the right one is in shade. */
  readonly lit: boolean;
  readonly rand: Rng;
  /** Screen vector of one unit leaving the wall. */
  readonly out: Vec2;
  /** Screen point at local (x, z), pushed `d` away from the wall. */
  pt(x: number, z: number, d?: number): Vec2;
  /** A colour as it looks on this face. */
  tone(c: string): string;
}

export interface FaceSpec {
  /** Details in the wall plane (x along the wall, y up). */
  paint?: (f: FaceCtx) => void;
  /** Things that stand out of the wall (awnings, signs, steps). Screen space, use `f.pt`. */
  after?: (f: FaceCtx) => void;
}

export function compose(...specs: ReadonlyArray<FaceSpec | undefined>): FaceSpec {
  const list = specs.filter((s): s is FaceSpec => !!s);
  return {
    paint: (f) => list.forEach((s) => s.paint?.(f)),
    after: (f) => list.forEach((s) => s.after?.(f)),
  };
}

export function faceCtx(ctx: Ctx2D, frame: Face, len: number, h: number, lit: boolean, rand: Rng): FaceCtx {
  const out: Vec2 = lit ? [-K, 0.5] : [K, 0.5];
  return {
    ctx,
    frame,
    len,
    h,
    lit,
    rand,
    out,
    pt: (x, z, d = 0) => [frame.o[0] + frame.d[0] * x + out[0] * d, frame.o[1] + frame.d[1] * x - z + out[1] * d],
    tone: (c) => (lit ? mix(c, '#fff1c8', 0.06) : shades(c).shade),
  };
}

/* ------------------------------------------------------------------------------------ */
/* Wall textures                                                                         */
/* ------------------------------------------------------------------------------------ */

export type WallKind = 'plaster' | 'timber' | 'stone' | 'brick' | 'planks' | 'logs';

export interface WallSpec {
  kind: WallKind;
  color: string;
  /** Timber frame colour, or the colour of quoins and string courses. */
  trim?: string;
  /** Stone foot of the wall. */
  plinth?: number;
  plinthColor?: string;
  /** Heights of the upper floors: rails of a timber frame, string courses elsewhere. */
  floors?: readonly number[];
  pattern?: 'posts' | 'cross' | 'diag';
  /** Width of a timber bay, stone block or plank. */
  bay?: number;
  quoins?: boolean;
  moss?: number;
}

type WallPainter = (f: FaceCtx, w: WallSpec, t: Shades, hTop: number) => void;

function masonryRows(f: FaceCtx, t: Shades, x0: number, y0: number, w: number, h: number, rowH: number, blockW: number): void {
  const { ctx, rand } = f;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.beginPath();
  let r = 0;
  for (let y = y0; y < y0 + h; y += rowH, r++) {
    let x = x0 - (r % 2) * blockW * 0.5 - rand.range(0, blockW * 0.4);
    while (x < x0 + w) {
      const bw = blockW * rand.range(0.75, 1.3);
      if (rand.chance(0.5)) {
        ctx.fillStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0.05, 0.17));
        ctx.fillRect(x, y, bw, rowH);
      }
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      x += bw;
    }
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
  }
  ctx.strokeStyle = rgba(t.deep, 0.4);
  ctx.lineWidth = 0.55;
  ctx.stroke();
  ctx.restore();
}

const stone: WallPainter = (f, w, t, hTop) => masonryRows(f, t, 0, 0, f.len, hTop, w.bay ? w.bay * 0.55 : 4.6, w.bay ?? 8.5);

const brick: WallPainter = (f, _w, t, hTop) => {
  const { ctx, rand, len } = f;
  const row = 2.5;
  ctx.beginPath();
  let r = 0;
  for (let y = 0; y < hTop; y += row, r++) {
    for (let x = -(r % 2) * 2.7; x < len; x += 5.4) {
      if (rand.chance(0.2)) {
        ctx.fillStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0.1, 0.24));
        ctx.fillRect(x, y, 5.4, row);
      }
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + row);
    }
    ctx.moveTo(0, y);
    ctx.lineTo(len, y);
  }
  ctx.strokeStyle = rgba(t.deep, 0.34);
  ctx.lineWidth = 0.45;
  ctx.stroke();
};

const planks: WallPainter = (f, w, t, hTop) => {
  const { ctx, rand, len } = f;
  const pw = w.bay ?? 3.2;
  ctx.beginPath();
  for (let x = 0; x < len; x += pw) {
    if (rand.chance(0.45)) {
      ctx.fillStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0.06, 0.18));
      ctx.fillRect(x, 0, pw, hTop);
    }
    ctx.moveTo(x, 0);
    ctx.lineTo(x, hTop);
  }
  ctx.strokeStyle = rgba(t.deep, 0.45);
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.fillStyle = rgba(t.deep, 0.55);
  for (let x = pw / 2; x < len; x += pw * 2) for (const z of [2.2, hTop - 2.2]) ctx.fillRect(x, z, 0.6, 0.6);
};

const logs: WallPainter = (f, _w, t, hTop) => {
  const { ctx, rand, len } = f;
  const row = 4.2;
  for (let y = 0; y < hTop; y += row) {
    ctx.fillStyle = linearGradient(ctx, 0, y + row, 0, y, [rgba(t.deep, 0.4), rgba(t.deep, 0), rgba(t.highlight, 0.28)]);
    ctx.fillRect(0, y, len, row);
    ctx.strokeStyle = rgba(t.deep, 0.7);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(len, y);
    ctx.stroke();
    for (let x = rand.range(2, 12); x < len; x += rand.range(9, 20)) {
      ctx.fillStyle = rgba(t.deep, 0.35);
      ctx.fillRect(x, y + 1, 0.6, row - 1.4);
    }
  }
};

const plaster: WallPainter = (f, _w, t, hTop) => {
  const { ctx, rand, len } = f;
  const n = Math.round((len * hTop) / 48);
  for (let i = 0; i < n; i++) {
    const bw = rand.range(3, 10);
    const bh = rand.range(1.6, 5);
    ctx.fillStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0.05, 0.12));
    ctx.fillRect(rand.range(0, Math.max(0.1, len - bw)), rand.range(0, Math.max(0.1, hTop - bh)), bw, bh);
  }
  ctx.strokeStyle = rgba(t.deep, 0.28);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let i = 0; i < Math.round(len / 40); i++) {
    const x = rand.range(2, len - 2);
    const z = rand.range(2, Math.max(3, hTop - 6));
    ctx.moveTo(x, z);
    ctx.lineTo(x + rand.range(-2, 2), z + rand.range(2, 5));
  }
  ctx.stroke();
};

const timber: WallPainter = (f, w, t, hTop) => {
  const { ctx, len } = f;
  plaster(f, w, t, hTop);
  const beam = f.tone(w.trim ?? '#4a3426');
  const levels = [0, ...(w.floors ?? []), f.h];
  const bays = Math.max(1, Math.round(len / (w.bay ?? 13)));
  const bw = len / bays;
  const bar = (x: number, z: number, bwid: number, bh: number): void => {
    ctx.fillStyle = beam;
    ctx.fillRect(x, z, bwid, bh);
    ctx.fillStyle = rgba(t.highlight, 0.18);
    ctx.fillRect(x, z + bh - 0.5, bwid, 0.5);
  };
  ctx.strokeStyle = beam;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  levels.forEach((z0, i) => {
    const z1 = levels[i + 1];
    if (z1 === undefined) return;
    for (let k = 0; k < bays; k++) {
      const x0 = k * bw;
      if (w.pattern === 'cross') {
        ctx.moveTo(x0 + 0.8, z0 + 1);
        ctx.lineTo(x0 + bw - 0.8, z1 - 1);
        ctx.moveTo(x0 + bw - 0.8, z0 + 1);
        ctx.lineTo(x0 + 0.8, z1 - 1);
      } else if (w.pattern === 'diag') {
        const flip = (k + i) % 2 === 0;
        ctx.moveTo(x0 + (flip ? 0.8 : bw - 0.8), z0 + 1);
        ctx.lineTo(x0 + (flip ? bw - 0.8 : 0.8), z1 - 1);
      }
    }
  });
  ctx.stroke();
  for (let k = 0; k <= bays; k++) bar(Math.min(len - 1.9, Math.max(0, k * bw - 0.95)), 0, k === 0 || k === bays ? 2.4 : 1.9, hTop);
  levels.forEach((z) => bar(0, Math.max(0, z - (z === 0 ? 0 : 1.1)), len, z === 0 ? 2.4 : 2.2));
  if (hTop > f.h + 1) bar(0, f.h + (hTop - f.h) * 0.45, len, 1.6);
};

const WALLS: Record<WallKind, WallPainter> = { plaster, timber, stone, brick, planks, logs };

function wallTexture(f: FaceCtx, w: WallSpec, hTop: number): void {
  const { ctx, len, rand } = f;
  const base = f.tone(w.color);
  const t = shades(base);
  ctx.fillStyle = linearGradient(ctx, 0, hTop, 0, 0, [mix(base, t.highlight, 0.14), mix(base, t.deep, 0.1)]);
  ctx.fillRect(0, 0, len, hTop);
  WALLS[w.kind](f, w, t, hTop);
  const trim = f.tone(w.trim ?? lighten(w.color, 0.18));
  for (const z of w.kind === 'timber' ? [] : (w.floors ?? [])) {
    ctx.fillStyle = trim;
    ctx.fillRect(0, z - 0.7, len, 1.5);
    ctx.fillStyle = rgba(t.deep, 0.4);
    ctx.fillRect(0, z - 1.5, len, 0.8);
  }
  if (w.quoins) {
    const qh = 4.6;
    for (let z = 0, i = 0; z < hTop; z += qh, i++) {
      const qw = i % 2 ? 3 : 4.4;
      ctx.fillStyle = rgba(f.tone(trim), 0.85);
      ctx.fillRect(0, z, qw, qh - 0.5);
      ctx.fillRect(len - qw, z, qw, qh - 0.5);
    }
  }
  if (w.plinth) {
    const pt = shades(f.tone(w.plinthColor ?? '#8c877b'));
    ctx.fillStyle = pt.base;
    ctx.fillRect(0, 0, len, w.plinth);
    masonryRows(f, pt, 0, 0, len, w.plinth, 3.6, 7);
    ctx.fillStyle = rgba(pt.highlight, 0.5);
    ctx.fillRect(0, w.plinth, len, 0.7);
  }
  ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 5, [rgba('#1d160c', 0.3), rgba('#1d160c', 0)]);
  ctx.fillRect(0, 0, len, 5);
  if (w.moss) {
    ctx.fillStyle = rgba('#5f7d3a', 0.2 * w.moss);
    for (let i = 0; i < 9 * w.moss; i++) ctx.fillRect(rand.range(0, len), rand.range(0, 7), rand.range(2, 8), rand.range(1, 3));
  }
}

/** A darker rim along the top edges (under the eaves and the barge boards). */
function eaveShade(f: FaceCtx, outline: readonly Vec2[]): void {
  const { ctx, len } = f;
  ctx.save();
  ctx.lineCap = 'butt';
  for (const [width, alpha] of [[7, 0.07], [3.6, 0.11]] as const) {
    ctx.strokeStyle = rgba('#1d160c', alpha * (f.lit ? 1 : 1.2));
    ctx.lineWidth = width;
    ctx.beginPath();
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]!;
      const foot = p[1] < 0.5 && q[1] < 0.5;
      const side = (p[0] < 0.5 && q[0] < 0.5) || (p[0] > len - 0.5 && q[0] > len - 0.5);
      if (foot || side) return;
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
  }
  ctx.restore();
}

export function paintFace(f: FaceCtx, outline: readonly Vec2[], wall: WallSpec, spec: FaceSpec | undefined): void {
  const { ctx } = f;
  const hTop = Math.max(...outline.map((p) => p[1]));
  const screen = outline.map((p) => f.pt(p[0], p[1]));
  clipped(ctx, screen, () =>
    inFace(ctx, f.frame, () => {
      wallTexture(f, wall, hTop);
      eaveShade(f, outline);
    }),
  );
  shape(ctx, screen, { stroke: INK, width: 1 });
  if (spec?.paint) inFace(ctx, f.frame, () => spec.paint?.(f));
}

/* ------------------------------------------------------------------------------------ */
/* Roofs                                                                                 */
/* ------------------------------------------------------------------------------------ */

export type RoofMat = 'tile' | 'slate' | 'shingle' | 'thatch' | 'copper' | 'plank';

export interface RoofSpec {
  kind: 'gable' | 'hip' | 'shed';
  /** Direction of the ridge (the high edge of a shed). Default: along the longer side. */
  ridge?: 'u' | 'v';
  /** Height of the ridge above the eaves. */
  rise: number;
  color: string;
  mat?: RoofMat;
  /** Overhang at the eaves / at the gable ends. */
  over?: number;
  rake?: number;
  /** Barge boards and fascia. */
  trim?: string;
}

type P3 = readonly [number, number, number];

interface Slope {
  poly: Vec2[];
  o: Vec2;
  ex: Vec2;
  ey: Vec2;
  lx: number;
  ly: number;
  lit: boolean;
}

export interface RoofGeo {
  slopes: Slope[];
  /** Roof surface height at a ground point (valid inside the roof outline). */
  zAt(u: number, v: number): number;
  /** Outlines of the walls (local x, z relative to the wall's foot). */
  leftOutline: Vec2[];
  rightOutline: Vec2[];
  /** Ridge and hip lines, and the barge boards. */
  caps: Array<[Vec2, Vec2]>;
  boards: Vec2[][];
}

export function slope(iso: Iso, e0: P3, e1: P3, r0: P3, poly: readonly P3[], lit: boolean): Slope {
  const lx = Math.hypot(e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]);
  const ly = Math.hypot(r0[0] - e0[0], r0[1] - e0[1], r0[2] - e0[2]);
  const s0 = iso(...e0);
  const s1 = iso(...e1);
  const s2 = iso(...r0);
  return {
    poly: poly.map((p) => iso(...p)),
    o: s0,
    ex: [(s1[0] - s0[0]) / lx, (s1[1] - s0[1]) / lx],
    ey: [(s2[0] - s0[0]) / ly, (s2[1] - s0[1]) / ly],
    lx,
    ly,
    lit,
  };
}

export const rectOutline = (len: number, h: number): Vec2[] => [[0, 0], [len, 0], [len, h], [0, h]];

export function roofGeometry(iso: Iso, vol: Volume, roof: RoofSpec): RoofGeo {
  const { u: u0, v: v0, a, b, h } = vol;
  const wz = (vol.z ?? 0) + h;
  const ov = roof.over ?? 3;
  const rk = roof.rake ?? 2.5;
  const r = roof.rise;
  const ridge = roof.ridge ?? (a >= b ? 'u' : 'v');
  const uc = u0 + a / 2;
  const vc = v0 + b / 2;
  const S = (p: P3): Vec2 => iso(...p);
  const geo: RoofGeo = { slopes: [], zAt: () => wz, leftOutline: rectOutline(b, h), rightOutline: rectOutline(a, h), caps: [], boards: [] };

  if (roof.kind === 'gable' && ridge === 'u') {
    const sl = r / (b / 2);
    const zE = wz - ov * sl;
    const zR = wz + r;
    geo.slopes.push(slope(iso, [u0 - rk, v0 - ov, zE], [u0 + a + rk, v0 - ov, zE], [u0 - rk, vc, zR], [[u0 - rk, v0 - ov, zE], [u0 + a + rk, v0 - ov, zE], [u0 + a + rk, vc, zR], [u0 - rk, vc, zR]], false));
    geo.zAt = (_u, v) => zR - Math.abs(v - vc) * sl;
    geo.leftOutline = [[0, 0], [b, 0], [b, h], [b / 2, h + r], [0, h]];
    geo.caps.push([S([u0 - rk, vc, zR]), S([u0 + a + rk, vc, zR])]);
    geo.boards.push([S([u0 - rk, v0 - ov, zE]), S([u0 - rk, vc, zR]), S([u0 - rk, v0 + b + ov, zE])]);
  } else if (roof.kind === 'gable') {
    const sl = r / (a / 2);
    const zE = wz - ov * sl;
    const zR = wz + r;
    geo.slopes.push(slope(iso, [u0 - ov, v0 - rk, zE], [u0 - ov, v0 + b + rk, zE], [uc, v0 - rk, zR], [[u0 - ov, v0 - rk, zE], [u0 - ov, v0 + b + rk, zE], [uc, v0 + b + rk, zR], [uc, v0 - rk, zR]], true));
    geo.zAt = (u) => zR - Math.abs(u - uc) * sl;
    geo.rightOutline = [[0, 0], [a, 0], [a, h], [a / 2, h + r], [0, h]];
    geo.caps.push([S([uc, v0 - rk, zR]), S([uc, v0 + b + rk, zR])]);
    geo.boards.push([S([u0 - ov, v0 - rk, zE]), S([uc, v0 - rk, zR]), S([u0 + a + ov, v0 - rk, zE])]);
  } else if (roof.kind === 'hip') {
    const hs = Math.min(a, b) / 2;
    const sl = r / hs;
    const zE = wz - ov * sl;
    const zR = wz + r;
    const ru = Math.max(0, a / 2 - hs);
    const rv = Math.max(0, b / 2 - hs);
    const e00: P3 = [u0 - ov, v0 - ov, zE];
    const e10: P3 = [u0 + a + ov, v0 - ov, zE];
    const e01: P3 = [u0 - ov, v0 + b + ov, zE];
    const nearTop: P3 = [uc - ru, vc - rv, zR];
    geo.slopes.push(
      slope(iso, e00, e10, [u0 - ov, vc - rv, zR], [e00, e10, [uc + ru, vc - rv, zR], nearTop], false),
      slope(iso, e00, e01, [uc - ru, v0 - ov, zR], [e00, e01, [uc - ru, vc + rv, zR], nearTop], true),
    );
    geo.zAt = (u, v) => zR - sl * Math.max(0, Math.abs(u - uc) - ru, Math.abs(v - vc) - rv);
    geo.caps.push([S(nearTop), S([uc + ru, vc + rv, zR])], [S(e00), S(nearTop)]);
  } else if (ridge === 'u') {
    const sl = r / b;
    const zE = wz - ov * sl;
    const zH = wz + r;
    geo.slopes.push(slope(iso, [u0 - rk, v0 - ov, zE], [u0 + a + rk, v0 - ov, zE], [u0 - rk, v0 + b, zH], [[u0 - rk, v0 - ov, zE], [u0 + a + rk, v0 - ov, zE], [u0 + a + rk, v0 + b, zH], [u0 - rk, v0 + b, zH]], false));
    geo.zAt = (_u, v) => wz + sl * (v - v0);
    geo.leftOutline = [[0, 0], [b, 0], [b, h], [0, h + r]];
    geo.boards.push([S([u0 - rk, v0 - ov, zE]), S([u0 - rk, v0 + b, zH])]);
  } else {
    const sl = r / a;
    const zE = wz - ov * sl;
    const zH = wz + r;
    geo.slopes.push(slope(iso, [u0 - ov, v0 - rk, zE], [u0 - ov, v0 + b + rk, zE], [u0 + a, v0 - rk, zH], [[u0 - ov, v0 - rk, zE], [u0 - ov, v0 + b + rk, zE], [u0 + a, v0 + b + rk, zH], [u0 + a, v0 - rk, zH]], true));
    geo.zAt = (u) => wz + sl * (u - u0);
    geo.rightOutline = [[0, 0], [a, 0], [a, h + r], [0, h]];
    geo.boards.push([S([u0 - ov, v0 - rk, zE]), S([u0 + a, v0 - rk, zH])]);
  }
  return geo;
}

interface ShingleLook {
  row: number;
  w: number;
  edge: 'round' | 'flat' | 'point';
  tint: number;
}

const SHINGLES: Record<'tile' | 'slate' | 'shingle' | 'plank', ShingleLook> = {
  tile: { row: 3.1, w: 3.7, edge: 'round', tint: 0.2 },
  slate: { row: 2.7, w: 3.4, edge: 'flat', tint: 0.24 },
  shingle: { row: 2.9, w: 3, edge: 'point', tint: 0.22 },
  plank: { row: 3.4, w: 6.5, edge: 'flat', tint: 0.2 },
};

function shingleRows(ctx: Ctx2D, rand: Rng, lx: number, ly: number, t: Shades, look: ShingleLook): void {
  const { row, w } = look;
  ctx.beginPath();
  let r = 0;
  for (let y = 0; y < ly; y += row, r++) {
    for (let x = -(r % 2) * (w / 2); x < lx; x += w) {
      if (rand.chance(0.55)) {
        ctx.fillStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0.05, look.tint));
        ctx.fillRect(x, y, w, row);
      }
      ctx.moveTo(x, y + row);
      ctx.lineTo(x, y);
      if (look.edge === 'round') {
        ctx.quadraticCurveTo(x + w / 2, y - row * 0.55, x + w, y);
      } else {
        if (look.edge === 'point') ctx.lineTo(x + w / 2, y - row * 0.45);
        ctx.lineTo(x + w, y);
      }
    }
  }
  ctx.strokeStyle = rgba(t.deep, 0.55);
  ctx.lineWidth = 0.55;
  ctx.stroke();
}

function thatchStrokes(ctx: Ctx2D, rand: Rng, lx: number, ly: number, t: Shades): void {
  ctx.lineCap = 'round';
  for (const [color, alpha] of [[t.highlight, 0.4], [t.deep, 0.32], [mix(t.base, t.highlight, 0.4), 0.3]] as const) {
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 0; i < (lx * ly) / 20; i++) {
      const x = rand.range(0, lx);
      const y = rand.range(0, ly);
      ctx.moveTo(x, y);
      ctx.lineTo(x + rand.range(-0.4, 0.4), y + rand.range(2.5, 6));
    }
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(t.deep, 0.4);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let y = 5.5; y < ly; y += rand.range(5.5, 7.5)) {
    ctx.moveTo(0, y);
    for (let x = 3; x < lx + 3; x += 3.5) ctx.lineTo(x, y + rand.range(-0.6, 0.6));
  }
  ctx.stroke();
  ctx.fillStyle = rgba(t.deep, 0.28);
  ctx.fillRect(0, 0, lx, 2.6);
}

function copperSeams(ctx: Ctx2D, lx: number, ly: number, t: Shades): void {
  ctx.strokeStyle = rgba(t.deep, 0.34);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let x = 2; x < lx; x += 3.6) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ly);
  }
  ctx.stroke();
  ctx.strokeStyle = rgba(t.highlight, 0.3);
  ctx.beginPath();
  for (let x = 2.8; x < lx; x += 3.6) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ly);
  }
  ctx.stroke();
}

/** Roof surface in the slope's own frame: x along the eaves, y up the slope. */
export function roofSurface(ctx: Ctx2D, rand: Rng, mat: RoofMat, color: string, lit: boolean, lx: number, ly: number): void {
  const base = lit ? lighten(color, 0.04) : shades(color).shade;
  const t = shades(base);
  ctx.fillStyle = linearGradient(ctx, 0, 0, 0, ly, [mix(base, t.deep, 0.16), mix(base, t.highlight, 0.12)]);
  ctx.fillRect(0, 0, lx, ly);
  if (mat === 'thatch') thatchStrokes(ctx, rand, lx, ly, t);
  else if (mat === 'copper') copperSeams(ctx, lx, ly, t);
  else shingleRows(ctx, rand, lx, ly, t, SHINGLES[mat]);
  ctx.fillStyle = rgba(t.deep, 0.3);
  ctx.fillRect(0, 0, lx, 1.3);
}

export function paintSlope(ctx: Ctx2D, rand: Rng, s: Slope, roof: RoofSpec): void {
  clipped(ctx, s.poly, () => {
    ctx.save();
    ctx.transform(s.ex[0], s.ex[1], s.ey[0], s.ey[1], s.o[0], s.o[1]);
    roofSurface(ctx, rand, roof.mat ?? 'tile', roof.color, s.lit, s.lx, s.ly);
    ctx.restore();
  });
  shape(ctx, s.poly, { stroke: INK, width: 1 });
}

export function paintRoof(ctx: Ctx2D, rand: Rng, geo: RoofGeo, roof: RoofSpec): void {
  const trim = roof.trim ?? darken(roof.color, 0.4);
  for (const s of geo.slopes) paintSlope(ctx, rand, s, roof);
  for (const board of geo.boards) {
    shape(ctx, board, { stroke: INK, width: 3.1, closed: false, join: 'round' });
    shape(ctx, board, { stroke: trim, width: 1.7, closed: false, join: 'round' });
    shape(ctx, board, { stroke: rgba('#fff1c8', 0.22), width: 0.5, closed: false });
  }
  const tones = shades(roof.color);
  for (const [p, q] of geo.caps) {
    shape(ctx, [p, q], { stroke: INK, width: 2.4, closed: false });
    shape(ctx, [p, q], { stroke: mix(tones.base, tones.deep, 0.35), width: 1.4, closed: false });
    shape(ctx, [p, q], { stroke: rgba(tones.highlight, 0.45), width: 0.5, closed: false });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Solids, chimneys and volumes                                                          */
/* ------------------------------------------------------------------------------------ */

export function topFace(ctx: Ctx2D, iso: Iso, box: Box, z: number, color: string): void {
  const poly: Vec2[] = [iso(box.u, box.v, z), iso(box.u + box.a, box.v, z), iso(box.u + box.a, box.v + box.b, z), iso(box.u, box.v + box.b, z)];
  const t = shades(color);
  shape(ctx, poly, { fill: linearGradient(ctx, poly[3]![0], poly[3]![1], poly[1]![0], poly[1]![1], [mix(t.base, t.highlight, 0.35), t.base]), stroke: INK, width: 1 });
}

/** An upright block with two painted faces and a top. Used for chimneys, steps, counters, plinths. */
export function paintSolid(ctx: Ctx2D, iso: Iso, rand: Rng, box: Box, z0: number, z1: number, wall: WallSpec, top?: string, left?: FaceSpec, right?: FaceSpec): void {
  const h = z1 - z0;
  const lf = faceCtx(ctx, leftFace(iso, box.u, box.v, box.b, z0), box.b, h, true, rand);
  const rf = faceCtx(ctx, rightFace(iso, box.u, box.v, z0), box.a, h, false, rand);
  paintFace(lf, rectOutline(box.b, h), wall, left);
  paintFace(rf, rectOutline(box.a, h), wall, right);
  topFace(ctx, iso, box, z1, top ?? lighten(wall.color, 0.18));
  left?.after?.(lf);
  right?.after?.(rf);
}

export interface ChimneySpec {
  u: number;
  v: number;
  w?: number;
  d?: number;
  /** Height above the highest roof point under the stack. */
  up?: number;
  color?: string;
  kind?: 'brick' | 'stone';
  /** Puffs of smoke (0 = none). */
  smoke?: number;
  sparks?: boolean;
}

export interface Volume extends Box {
  /** Wall height above `z`. */
  h: number;
  /** Height of the foot of the walls (a podium or hill). */
  z?: number;
  wall: WallSpec;
  roof?: RoofSpec;
  left?: FaceSpec;
  right?: FaceSpec;
  chimneys?: readonly ChimneySpec[];
  /** Painted after the roof, inside the same depth slot (dormers, roof ornaments). */
  extras?: ReadonlyArray<(ctx: Ctx2D, iso: Iso, geo: RoofGeo | undefined) => void>;
  /** Skip the ground shadow (a part of a bigger building). */
  noShadow?: boolean;
}

function sparksAt(ctx: Ctx2D, rand: Rng, x: number, y: number): void {
  ctx.fillStyle = '#ffb347';
  for (let i = 0; i < 6; i++) ctx.fillRect(x + rand.range(-5, 6), y - rand.range(3, 15), 0.9, 0.9);
  ctx.fillStyle = '#ffe58a';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + rand.range(-3, 4), y - rand.range(4, 11), 0.8, 0.8);
}

function puffs(ctx: Ctx2D, rand: Rng, x: number, y: number, n: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const r = size * (0.5 + 0.9 * t);
    const px = x + t * size * 1.7 + rand.range(-0.6, 0.6);
    const py = y - 2 - t * size * 2.7;
    ctx.save();
    ctx.translate(px, py);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    const c = mix('#f2f0ea', '#9a9690', t * 0.55);
    g.addColorStop(0, rgba(c, 0.62 - 0.24 * t));
    g.addColorStop(0.6, rgba(c, 0.34 - 0.14 * t));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Queue smoke (and sparks) rising from a grid point; it is painted after everything so roofs never cover it. */
export function queueSmoke(site: Site, u: number, v: number, z: number, n: number, size = 3.4, sparks = false): void {
  const [x, y] = site.iso(u, v, z);
  site.over(() => {
    puffs(site.ctx, site.rand, x, y, n, size);
    if (sparks) sparksAt(site.ctx, site.rand, x, y);
  });
}

/** Like `queueSmoke`, for use while building a scene: it also reserves the room the smoke needs. */
export function addSmoke(site: Site, u: number, v: number, z: number, n: number, size = 3.4, sparks = false): void {
  site.mark(u, v, z + size * 6.4, size * 5, size * 1.4);
  queueSmoke(site, u, v, z, n, size, sparks);
}

interface ChimneyPlan {
  box: Box;
  z0: number;
  zTop: number;
}

function planChimney(c: ChimneySpec, geo: RoofGeo | undefined, fallbackZ: number): ChimneyPlan {
  const box: Box = { u: c.u, v: c.v, a: c.w ?? 5, b: c.d ?? 5 };
  const zs = [geo?.zAt(box.u, box.v), geo?.zAt(box.u + box.a, box.v), geo?.zAt(box.u, box.v + box.b), geo?.zAt(box.u + box.a, box.v + box.b)].map((z) => z ?? fallbackZ);
  return { box, z0: Math.min(...zs) - 1.5, zTop: Math.max(...zs) + (c.up ?? 7) };
}

function drawChimney(site: Site, c: ChimneySpec, plan: ChimneyPlan): void {
  const { ctx, iso, rand } = site;
  const { box, z0, zTop } = plan;
  const color = c.color ?? '#9c5a43';
  paintSolid(ctx, iso, rand, box, z0, zTop - 1.6, { kind: c.kind ?? 'brick', color, bay: 6 }, color);
  const cap: Box = { u: box.u - 0.8, v: box.v - 0.8, a: box.a + 1.6, b: box.b + 1.6 };
  paintSolid(ctx, iso, rand, cap, zTop - 1.6, zTop, { kind: 'stone', color: '#8b867b' }, '#6d6a63');
  const [fx, fy] = iso(box.u + box.a / 2, box.v + box.b / 2, zTop);
  shape(ctx, [[fx - 2, fy], [fx, fy - 1.1], [fx + 2, fy], [fx, fy + 1.1]], { fill: '#1d160c' });
  if (c.smoke) queueSmoke(site, box.u + box.a / 2, box.v + box.b / 2, zTop, c.smoke, 3, c.sparks);
}

/** Roof geometry, the height a volume reaches and a closure that paints it (walls, roof, chimneys). */
export function planVolume(site: Site, vol: Volume): { geo: RoofGeo | undefined; topZ: number; draw: () => void } {
  const { ctx, iso, rand } = site;
  const z0 = vol.z ?? 0;
  const geo = vol.roof ? roofGeometry(iso, vol, vol.roof) : undefined;
  const rise = vol.roof?.rise ?? 0;
  const plans = (vol.chimneys ?? []).map((c) => planChimney(c, geo, z0 + vol.h));
  plans.forEach((p, i) => {
    if (vol.chimneys![i]!.smoke) site.mark(p.box.u, p.box.v, p.zTop + 20, 14, 4);
  });
  const topZ = Math.max(z0 + vol.h + rise, ...plans.map((p) => p.zTop));
  return {
    geo,
    topZ,
    draw: () => {
      const lf = faceCtx(ctx, leftFace(iso, vol.u, vol.v, vol.b, z0), vol.b, vol.h, true, rand);
      const rf = faceCtx(ctx, rightFace(iso, vol.u, vol.v, z0), vol.a, vol.h, false, rand);
      paintFace(lf, geo?.leftOutline ?? rectOutline(vol.b, vol.h), vol.wall, vol.left);
      paintFace(rf, geo?.rightOutline ?? rectOutline(vol.a, vol.h), vol.wall, vol.right);
      vol.left?.after?.(lf);
      vol.right?.after?.(rf);
      if (geo && vol.roof) paintRoof(ctx, rand, geo, vol.roof);
      (vol.chimneys ?? []).forEach((c, i) => drawChimney(site, c, plans[i]!));
      for (const extra of vol.extras ?? []) extra(ctx, iso, geo);
    },
  };
}

/** Registers a building volume (walls, roof, chimneys) and its shadow. Returns the roof geometry for dormers. */
export function addVolume(site: Site, vol: Volume): RoofGeo | undefined {
  const { geo, topZ, draw } = planVolume(site, vol);
  if (!vol.noShadow) site.cast(vol, (vol.z ?? 0) + vol.h + (vol.roof?.rise ?? 0) * 0.5);
  site.add(vol, topZ, draw, 5);
  return geo;
}
