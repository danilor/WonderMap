import { mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, groundShadow, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { makeIso } from './settle-geom';
import type { Iso } from './settle-geom';
import { INK, LEAF, METALS, TIMBER, beam, flowers, ivy, leaf, mossPatch } from './town-props';
import { flame } from './town-props-fx';
import { figure, urn } from './town-props-figures';
import { archedSlab, pedestal, scribbles, slab, stoneBox } from './town-props-stone';

/** Graveyard bits: turf, mounds, headstones in many shapes, candles, wreaths, tomb chests and angel monuments. */

/* ------------------------------------------------------------------------------------ */
/* Ground                                                                                */
/* ------------------------------------------------------------------------------------ */

/** A few plain blades of grass, lighter than a full tuft. */
export function blades(ctx: Ctx2D, rand: Rng, x: number, y: number, h: number, n = 4, tones: readonly string[] = [LEAF.dark, LEAF.base, LEAF.light]): void {
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n - 1) - 0.5) * 1.3 + rand.range(-0.12, 0.12);
    const l = h * rand.range(0.65, 1);
    line(ctx, [[x + (i - n / 2) * 0.35, y], [x + Math.sin(a) * l, y - Math.cos(a) * l]], tones[i % tones.length]!, 0.8);
  }
}

/** A rounded rectangle on the ground (iso plane), centred on (cu, cv) with half extents hu, hv; `e` < 1 squares the corners. */
export function isoRound(iso: Iso, cu: number, cv: number, hu: number, hv: number, z = 0, e = 0.5, n = 28): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    out.push(iso(cu + hu * Math.sign(c) * Math.abs(c) ** e, cv + hv * Math.sign(s) * Math.abs(s) ** e, z));
  }
  return out;
}

export interface TurfOpts {
  /** Half extents of the patch along u and v. */
  au: number;
  av: number;
  base: string;
  light: string;
  /** Centre offset in u / v. */
  cu?: number;
  cv?: number;
  tufts?: number;
  /** Tall wild grass at the rim instead of neat blades. */
  wild?: boolean;
}

/** A patch of lawn with a feathered, tufted rim. `(ox, oy)` is the screen point of u = v = 0. */
export function turf(ctx: Ctx2D, rand: Rng, ox: number, oy: number, o: TurfOpts): void {
  const iso = makeIso(ox, oy);
  const cu = o.cu ?? 0;
  const cv = o.cv ?? 0;
  const t = shades(o.base);
  softBlob(ctx, iso(cu, cv, 0)[0], iso(cu, cv, 0)[1], (o.au + o.av) * 0.9, (o.au + o.av) * 0.5, o.base, 0.3);
  const pts = isoRound(iso, cu, cv, o.au, o.av, 0, 0.42).map((p): Vec2 => [p[0] + rand.range(-0.8, 0.8), p[1] + rand.range(-0.5, 0.5)]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  shape(ctx, pts.map((p): Vec2 => [p[0] + 0.8, p[1] + 1.2]), { fill: rgba(t.deep, 0.5), smooth: true });
  shape(ctx, pts, { fill: linearGradient(ctx, x0, y0, x1, y1, [[0, o.light], [0.55, o.base], [1, t.shade]]), smooth: true });
  clipped(ctx, pts, () => {
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = rand.chance(0.5) ? rgba(t.deep, 0.14) : rgba(t.highlight, 0.2);
      ctx.fillRect(rand.range(x0, x1), rand.range(y0, y1), rand.range(1, 3.2), rand.range(0.5, 1));
    }
  }, true);
  const n = o.tufts ?? 26;
  const wild = o.wild ?? false;
  for (let i = 0; i < n; i++) {
    const p = pts[Math.floor((i / n) * pts.length) % pts.length]!;
    blades(ctx, rand, p[0] + rand.range(-1.5, 1.5), p[1] + rand.range(-0.5, 1), wild ? rand.range(3.6, 6) : rand.range(2.2, 3.4), wild ? 5 : 3);
  }
}

/** A flat strip of gravel running along u at the given v. */
export function gravelPath(ctx: Ctx2D, rand: Rng, iso: Iso, u0: number, u1: number, v: number, w: number, color: string): void {
  const t = shades(color);
  const quad: Vec2[] = [iso(u0, v + w / 2, 0), iso(u1, v + w / 2, 0), iso(u1, v - w / 2, 0), iso(u0, v - w / 2, 0)];
  shape(ctx, quad, { fill: linearGradient(ctx, quad[0]![0], quad[0]![1], quad[2]![0], quad[2]![1], [[0, t.light], [1, t.base]]), stroke: rgba(t.deep, 0.6), width: 0.7 });
  clipped(ctx, quad, () => {
    for (let i = 0; i < 46; i++) {
      const p = iso(rand.range(u0, u1), v + rand.range(-w / 2, w / 2), 0);
      ctx.fillStyle = rand.chance(0.5) ? rgba(t.deep, 0.35) : rgba(t.highlight, 0.7);
      ctx.fillRect(p[0], p[1], rand.range(0.6, 1.3), rand.range(0.5, 0.9));
    }
  });
}

/** A low wrought-iron fence along a screen-space run from `a` to `b` (left to right). */
export function ironFence(ctx: Ctx2D, a: Vec2, b: Vec2, h: number, color: string = METALS.dark, gap = 3.2): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.round(len / gap));
  const at = (k: number, up: number): Vec2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - up];
  for (const r of [0.28, 0.78]) {
    line(ctx, [at(0, h * r), at(1, h * r)], INK, 1.7);
    line(ctx, [at(0, h * r), at(1, h * r)], color, 0.9);
  }
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const big = i === 0 || i === n;
    const [x, y] = at(k, 0);
    const top = h + (big ? 2 : 0);
    line(ctx, [[x, y], [x, y - top]], INK, big ? 2.2 : 1.8);
    line(ctx, [[x, y], [x, y - top]], color, big ? 1.4 : 1);
    if (big) {
      dot(ctx, x, y - top - 1, 1.5, INK);
      dot(ctx, x, y - top - 1, 1.1, color);
    } else {
      shape(ctx, [[x - 1, y - top + 0.4], [x, y - top - 2.2], [x + 1, y - top + 0.4]], { fill: color, stroke: INK, width: 0.6 });
    }
  }
}

/* ------------------------------------------------------------------------------------ */
/* Mounds                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface MoundOpts {
  /** Length along the grave (towards the viewer, right-down) and half width. */
  len: number;
  wid: number;
  soil: string;
  /** 0..1 grass cover on top of the earth. */
  grass?: number;
  /** A raised stone kerb round the grave. */
  kerb?: string;
  /** Distance from the headstone. */
  gap?: number;
  blooms?: readonly string[];
  nBlooms?: number;
}

/** A grave mound running from the foot of its headstone at `(x, y)` towards the lower right. */
export function mound(ctx: Ctx2D, rand: Rng, x: number, y: number, o: MoundOpts): void {
  const iso = makeIso(x, y);
  const cv = -(o.gap ?? 1.6) - o.len / 2;
  const hv = o.len / 2;
  const soil = shades(o.soil);
  const green = shades(LEAF.base);
  if (o.kerb) {
    const k = shades(o.kerb);
    for (let i = 0; i < 4; i++) {
      shape(ctx, isoRound(iso, 0, cv, o.wid + 1.3, hv + 1.3, i * 0.55, 0.3), { fill: i < 3 ? k.shade : k.light, stroke: i === 0 ? INK : undefined, width: 0.9 });
    }
    line(ctx, isoRound(iso, 0, cv, o.wid + 1.3, hv + 1.3, 1.65, 0.3), INK, 0.6, { smooth: true });
  }
  const z0 = o.kerb ? 1.6 : 0;
  const shown = o.kerb ? 0 : 1;
  if (shown) shape(ctx, isoRound(iso, 0, cv, o.wid + 0.5, hv + 0.5, 0, 0.45), { fill: soil.shade, stroke: INK, width: 0.9, smooth: true });
  const layers = 3;
  for (let i = 0; i < layers; i++) {
    const f = i / (layers - 1);
    const poly = isoRound(iso, 0, cv, (o.wid - 0.2) * (1 - f * 0.2), hv * (1 - f * 0.12), z0 + 0.4 + f * 1.5, 0.45);
    shape(ctx, poly, { fill: mix(soil.base, soil.highlight, f * 0.8), smooth: true });
  }
  const topPoly = isoRound(iso, 0, cv, (o.wid - 0.2) * 0.8, hv * 0.88, z0 + 1.9, 0.45);
  const grass = o.grass ?? 0;
  if (grass > 0) {
    shape(ctx, isoRound(iso, 0, cv, o.wid - 0.2, hv, z0 + 0.4, 0.45), { fill: rgba(green.base, 0.85 * grass), smooth: true });
    shape(ctx, topPoly, { fill: rgba(green.light, 0.6 * grass), smooth: true });
  }
  clipped(ctx, topPoly, () => {
    for (let i = 0; i < 16; i++) {
      const p = iso(rand.range(-o.wid, o.wid), cv + rand.range(-hv, hv), z0 + 1.6);
      ctx.fillStyle = rand.chance(0.5) ? rgba(soil.deep, 0.35) : rgba(soil.highlight, 0.5);
      ctx.fillRect(p[0], p[1], rand.range(0.6, 1.4), rand.range(0.5, 0.8));
    }
  }, true);
  if (grass > 0.2) {
    for (let i = 0; i < Math.round(grass * 7); i++) {
      const p = iso(rand.range(-o.wid, o.wid) * 0.8, cv + rand.range(-hv, hv) * 0.8, z0 + 1.6);
      blades(ctx, rand, p[0], p[1], rand.range(1.6, 2.6), 3);
    }
  }
  const nb = o.nBlooms ?? 0;
  if (o.blooms && nb > 0) {
    const c = iso(0, cv, z0 + 2);
    flowers(ctx, rand, c[0], c[1], o.wid * 0.9, hv * 0.4, nb, o.blooms, 0.8);
  }
}

/* ------------------------------------------------------------------------------------ */
/* Headstones                                                                            */
/* ------------------------------------------------------------------------------------ */

export type StoneKind = 'round' | 'gothic' | 'plain' | 'cross' | 'celtic' | 'obelisk' | 'urn' | 'broken' | 'wood' | 'plank';

export interface HeadstoneOpts {
  kind: StoneKind;
  /** Centre of the foot on the ground. */
  x: number;
  y: number;
  s?: number;
  color: string;
  wear?: number;
  moss?: number;
  /** Tilt in radians (positive leans to the right). */
  lean?: number;
  ivy?: boolean;
}

interface Outline {
  pts: Vec2[];
  plinth: number;
  ph: number;
  lineY: number;
  lineW: number;
  rows: number;
}

function outlineOf(kind: StoneKind): Outline {
  switch (kind) {
    case 'gothic':
      return { pts: [[-5, -1.8], [-5, -11], [-2.7, -14.6], [0, -18.2], [2.7, -14.6], [5, -11], [5, -1.8]], plinth: 6.2, ph: 2.2, lineY: -9.2, lineW: 6, rows: 3 };
    case 'plain':
      return { pts: [[-5.6, -1.8], [-5.6, -13.2], [-4.2, -14.8], [4.2, -14.8], [5.6, -13.2], [5.6, -1.8]], plinth: 6.6, ph: 2.2, lineY: -10.6, lineW: 7, rows: 4 };
    case 'cross':
      return {
        pts: [[-1.9, -2.6], [-1.9, -11.6], [-6.3, -11.6], [-6.3, -15], [-1.9, -15], [-1.9, -19.8], [1.9, -19.8], [1.9, -15], [6.3, -15], [6.3, -11.6], [1.9, -11.6], [1.9, -2.6]],
        plinth: 5.6,
        ph: 3,
        lineY: 0,
        lineW: 0,
        rows: 0,
      };
    case 'celtic':
      return {
        pts: [[-2.1, -2.6], [-2.1, -11, ], [-6.4, -11], [-6.4, -15.2], [-2.1, -15.2], [-2.1, -20.2], [2.1, -20.2], [2.1, -15.2], [6.4, -15.2], [6.4, -11], [2.1, -11], [2.1, -2.6]],
        plinth: 5.8,
        ph: 3,
        lineY: 0,
        lineW: 0,
        rows: 0,
      };
    case 'obelisk':
      return { pts: [[-3.6, -2.8], [-2.8, -19], [0, -24], [2.8, -19], [3.6, -2.8]], plinth: 5.4, ph: 3.2, lineY: -12, lineW: 3.6, rows: 3 };
    case 'broken':
      return { pts: [[-5.4, -1.8], [-5.4, -9.2], [-3.4, -11.6], [-2, -9.6], [-0.4, -12.8], [1.6, -10], [3.2, -13], [5.4, -8.6], [5.4, -1.8]], plinth: 6.4, ph: 2.2, lineY: -7.4, lineW: 6, rows: 2 };
    case 'urn':
      return { pts: [[-4.8, -2], [-4.8, -8.4], [4.8, -8.4], [4.8, -2]], plinth: 6.2, ph: 2.4, lineY: -6.6, lineW: 6, rows: 1 };
    default:
      return { pts: archedSlab(-5.2, 5.2, -1.8, -11.4, 4.9), plinth: 6.4, ph: 2.2, lineY: -9.4, lineW: 6.4, rows: 3 };
  }
}

/** An upright headstone, cross or wooden marker, lit from the left. Scribble lines stand in for inscriptions. */
export function headstone(ctx: Ctx2D, rand: Rng, o: HeadstoneOpts): void {
  const s = o.s ?? 1;
  const wear = o.wear ?? 0.3;
  const moss = o.moss ?? 0;
  const t = shades(o.color);
  groundShadow(ctx, o.x + 2.6 * s, o.y + 0.3, 6.8 * s, 1.9 * s, 0.32);
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.lean) ctx.rotate(o.lean);
  if (o.kind === 'wood' || o.kind === 'plank') {
    drawWood(ctx, rand, o.kind, s, o.color, wear, o.ivy ?? false);
    ctx.restore();
    return;
  }
  const out = outlineOf(o.kind);
  const pts = out.pts.map(([a, b]): Vec2 => [a * s, b * s]);
  slab(ctx, [[-out.plinth * s, 0], [out.plinth * s, 0], [out.plinth * s, -out.ph * s], [-out.plinth * s, -out.ph * s]], { thick: 3.6 * s, color: mix(o.color, '#6a655b', 0.22), rand, wear: wear * 0.5 });
  if (o.kind === 'celtic') {
    const cy = -13.1 * s;
    const r = 4.7 * s;
    const th = 2.6 * s;
    const arc = (a0: number, a1: number, dx: number, dy: number): Vec2[] =>
      Array.from({ length: 7 }, (_, i): Vec2 => [Math.cos(a0 + ((a1 - a0) * i) / 6) * r + dx, cy + Math.sin(a0 + ((a1 - a0) * i) / 6) * r + dy]);
    for (let q = 0; q < 4; q++) {
      const a0 = (q * Math.PI) / 2 + 0.3;
      const a1 = ((q + 1) * Math.PI) / 2 - 0.3;
      for (const [k, w, c] of [[1, 3, INK], [1, 1.6, t.shade], [0.5, 3, INK], [0.5, 1.6, t.shade], [0, 3, INK], [0, 1.6, t.light]] as const) {
        line(ctx, arc(a0, a1, 0.866 * th * k, -0.5 * th * k), c, w, { cap: 'butt' });
      }
    }
  }
  slab(ctx, pts, { thick: 2.6 * s, color: o.color, rand, wear });
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  if (o.kind === 'urn') urn(ctx, 0, -8.2 * s, 9.5 * s, o.color);
  const deep = t.deep;
  if (o.kind === 'cross' || o.kind === 'celtic') {
    line(ctx, [[0, -18.2 * s], [0, -5 * s]], rgba(deep, 0.4), 0.5);
    line(ctx, [[-5.2 * s, -13.3 * s], [5.2 * s, -13.3 * s]], rgba(deep, 0.35), 0.5);
    if (o.kind === 'celtic') dot(ctx, 0, -13.2 * s, 0.8 * s, rgba(deep, 0.5));
  } else {
    if (o.kind === 'round' || o.kind === 'gothic') {
      const topY = Math.min(...ys);
      const midY = (topY + Math.max(...ys)) / 2;
      shape(ctx, pts.map(([x, y]): Vec2 => [x * 0.76, midY + (y - midY) * 0.84]), { stroke: rgba(deep, 0.28), width: 0.5, smooth: true });
      const ey = topY + 4.8 * s;
      line(ctx, [[0, ey - 1.8 * s], [0, ey + 1.6 * s]], rgba(deep, 0.55), 0.7);
      line(ctx, [[-1.5 * s, ey - 0.4 * s], [1.5 * s, ey - 0.4 * s]], rgba(deep, 0.55), 0.7);
    }
    scribbles(ctx, rand, 0, out.lineY * s, out.lineW * s, out.rows, deep, 2.3 * s);
  }
  if (moss > 0) {
    clipped(ctx, pts, () => {
      for (let i = 0; i < Math.round(moss * 5); i++) {
        const mx = Math.min(...xs) + rand.next() * (Math.max(...xs) - Math.min(...xs));
        mossPatch(ctx, rand, mx, -rand.range(2, 8) * s, rand.range(1.6, 3.2) * s, rand.range(1, 2) * s);
      }
      mossPatch(ctx, rand, -2.4 * s, -2.2 * s, 3.4 * s, 1.5 * s);
    });
  }
  if (o.ivy) {
    const side = o.kind === 'obelisk' ? -2.8 : -5;
    ivy(ctx, rand, [[side * s, -1.6 * s], [(side + 1.6) * s, -6 * s], [(side - 0.3) * s, -10.5 * s], [(side + 1.2) * s, -14 * s]], 1.5 * s);
  }
  if (o.kind === 'broken') {
    const chunk: Vec2[] = [[6.6 * s, 0.9 * s], [11 * s, 0], [10.4 * s, 2.5 * s], [7 * s, 3 * s]];
    shape(ctx, chunk, { fill: t.base, stroke: INK, width: 0.9 });
    line(ctx, [[7.4 * s, 1.1 * s], [10.2 * s, 0.6 * s]], rgba(t.highlight, 0.7), 0.5);
  }
  ctx.restore();
}

function drawWood(ctx: Ctx2D, rand: Rng, kind: 'wood' | 'plank', s: number, color: string, wear: number, withIvy: boolean): void {
  if (kind === 'wood') {
    const w = 2.5 * s;
    beam(ctx, [0, 0], [0, -17.5 * s], w, color, { rand, inkW: 0.85 });
    beam(ctx, [-5.4 * s, -12.2 * s], [5.4 * s, -12.2 * s], w * 0.9, color, { rand, inkW: 0.85 });
    line(ctx, [[-1.4 * s, -13.2 * s], [1.4 * s, -11.2 * s]], INK, 1.5);
    line(ctx, [[-1.3 * s, -13.1 * s], [1.3 * s, -11.3 * s]], '#cdb487', 0.8);
    line(ctx, [[1.4 * s, -13.2 * s], [-1.4 * s, -11.2 * s]], INK, 1.5);
    line(ctx, [[1.3 * s, -13.1 * s], [-1.3 * s, -11.3 * s]], '#cdb487', 0.8);
  } else {
    slab(ctx, archedSlab(-3.8 * s, 3.8 * s, 0, -12 * s, 3.4 * s), { thick: 1.8 * s, color, rand, wear: 0.8 });
    scribbles(ctx, rand, 0, -9.4 * s, 4.4 * s, 3, '#3a2a1a', 2 * s);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    ellipse(ctx, Math.cos(a) * 3.4 * s, 0.9 + Math.sin(a) * 0.9, 1.5 * s, 1 * s, { fill: shades('#9a958a').base, stroke: INK, width: 0.6 });
  }
  if (withIvy) ivy(ctx, rand, [[-1.4 * s, -1 * s], [0.8 * s, -5 * s], [-1 * s, -9 * s], [0.5 * s, -12 * s]], 1.4 * s);
  if (wear > 0.6) dot(ctx, 1.2 * s, -16 * s, 0.7 * s, rgba(TIMBER.dark, 0.7));
}

/* ------------------------------------------------------------------------------------ */
/* Offerings                                                                             */
/* ------------------------------------------------------------------------------------ */

/** A candle stub with a tiny flame; `(x, y)` is its foot. */
export function candle(ctx: Ctx2D, x: number, y: number, s = 1, lit = true): void {
  if (lit) softBlob(ctx, x, y - 3.4 * s, 3.4 * s, 3 * s, '#ffcf5a', 0.38);
  shape(ctx, [[x - 1 * s, y], [x - 1 * s, y - 2.7 * s], [x + 1 * s, y - 2.7 * s], [x + 1 * s, y]], { fill: '#efe6d2', stroke: INK, width: 0.6 });
  line(ctx, [[x - 0.4 * s, y - 0.2 * s], [x - 0.4 * s, y - 2.4 * s]], 'rgba(255,255,255,0.7)', 0.4);
  if (lit) {
    flame(ctx, x, y - 2.7 * s, 1.5 * s, 3.4 * s, 0.1 * s, '#ff9a22');
    flame(ctx, x, y - 2.7 * s, 0.8 * s, 2 * s, 0.1 * s, '#fff6c8');
  }
}

/** A flat wreath of leaves and blooms; `(x, y)` is its centre. */
export function wreath(ctx: Ctx2D, x: number, y: number, r: number, blooms: readonly string[]): void {
  const n = Math.max(8, Math.round(r * 2.4));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    leaf(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.78, 1.7, a + 1.4, i % 2 ? LEAF.base : LEAF.dark);
  }
  for (let i = 0; i < Math.ceil(n / 2); i++) {
    const a = (i / Math.ceil(n / 2)) * TAU + 0.3;
    dot(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.78, 1, blooms[i % blooms.length]!);
  }
  shape(ctx, [[x, y + r * 0.7], [x - 2.2, y + r * 0.7 + 2.2], [x - 0.6, y + r * 0.7 + 0.9], [x + 0.6, y + r * 0.7 + 0.9], [x + 2.2, y + r * 0.7 + 2.2]], { fill: '#c0392b', stroke: INK, width: 0.5 });
}

/* ------------------------------------------------------------------------------------ */
/* Monuments                                                                             */
/* ------------------------------------------------------------------------------------ */

export interface TombOpts {
  color: string;
  moss?: number;
  /** Half length along u / v and height of the chest. */
  a?: number;
  b?: number;
  h?: number;
}

/** A stone tomb chest with a heavy lid and a carved cross. `(x, y)` is the centre of its footprint. */
export function tombChest(ctx: Ctx2D, rand: Rng, x: number, y: number, o: TombOpts): void {
  const iso = makeIso(x, y);
  const a = o.a ?? 8.5;
  const b = o.b ?? 4.6;
  const h = o.h ?? 6.4;
  const t = shades(o.color);
  groundShadow(ctx, x + 3, y + 3, a * 1.6, b * 1.1, 0.3);
  stoneBox(ctx, iso, { a: a + 1, b: b + 1, h: 1.8, color: o.color, rand, row: 1.8, block: 7 });
  stoneBox(ctx, iso, { a, b, h, z0: 1.8, color: o.color, rand, row: 3.2, block: 7.5 });
  stoneBox(ctx, iso, { a: a + 1, b: b + 1, h: 2.6, z0: 1.8 + h, color: o.color, rand, row: 2.6, top: t.highlight });
  const z = 1.8 + h + 2.6;
  line(ctx, [iso(-a * 0.55, 0, z), iso(a * 0.55, 0, z)], rgba(t.deep, 0.55), 0.8);
  line(ctx, [iso(a * 0.12, -b * 0.55, z), iso(a * 0.12, b * 0.55, z)], rgba(t.deep, 0.55), 0.8);
  const left: Vec2[] = [iso(-a, b, 1.8), iso(-a, -b, 1.8), iso(-a, -b, 1.8 + h), iso(-a, b, 1.8 + h)];
  const right: Vec2[] = [iso(-a, -b, 1.8), iso(a, -b, 1.8), iso(a, -b, 1.8 + h), iso(-a, -b, 1.8 + h)];
  for (const face of [left, right]) {
    clipped(ctx, face, () => {
      for (let i = 0; i < Math.round((o.moss ?? 0) * 3); i++) mossPatch(ctx, rand, face[0]![0] + (face[1]![0] - face[0]![0]) * rand.next(), face[0]![1] + (face[1]![1] - face[0]![1]) * rand.next() - rand.range(0, 2.2), rand.range(1.6, 3), rand.range(1, 1.8));
    });
  }
}

export interface AngelOpts {
  color: string;
  /** Height of the angel itself. */
  h?: number;
  moss?: number;
  patina?: number;
}

/** An angel on a stepped plinth. `(x, y)` is the centre of its footprint. */
export function angelMonument(ctx: Ctx2D, rand: Rng, x: number, y: number, o: AngelOpts): void {
  const h = o.h ?? 18;
  groundShadow(ctx, x + 3, y + 2.5, 11, 4, 0.3);
  const top = pedestal(ctx, { cx: x, cy: y, a: 3.6, b: 3.6, h: 8.5, color: o.color, rand, steps: 1 });
  figure(ctx, { kind: 'angel', x: top[0], y: top[1] + 0.6, h, color: o.color, rand, moss: o.moss, patina: o.patina });
}
