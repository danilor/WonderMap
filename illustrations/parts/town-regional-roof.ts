import { darken, lighten, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds, dist, lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, strokeSegs, tone, type Box, type Cam } from './town-regional';

export type RoofKind = 'thatch' | 'shingle' | 'slate' | 'plank' | 'turf' | 'tube';

export interface Roof {
  kind: RoofKind;
  color: string;
  /** Flowers on turf, glaze on tiles… */
  accent?: string;
  /** Share (0..1) of the slope covered by snow. */
  snow?: number;
  /** Amount (0..1) of moss. */
  moss?: number;
}

/** Point on a roof plane: `s` runs along the eave, `t` from the eave (0) up to the ridge (1). */
export type Surf = (s: number, t: number) => Vec2;

export function planeSurf(e0: Vec2, e1: Vec2, r1: Vec2, r0: Vec2): Surf {
  return (s, t) => lerp2(lerp2(e0, e1, s), lerp2(r0, r1, s), t);
}

function border(f: Surf, n = 6): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i <= n; i++) pts.push(f(i / n, 0));
  for (let i = 1; i <= n; i++) pts.push(f(1, i / n));
  for (let i = 1; i <= n; i++) pts.push(f(1 - i / n, 1));
  for (let i = 1; i < n; i++) pts.push(f(0, 1 - i / n));
  return pts;
}

type Painter = (ctx: Ctx2D, f: Surf, roof: Roof, rand: Rng, ls: number, lt: number) => void;

const thatch: Painter = (ctx, f, roof, rand, ls, lt) => {
  const p = shades(roof.color);
  const tones = [p.highlight, p.light, p.light, p.base, p.base, p.shade, p.deep];
  const n = Math.max(10, Math.round(ls / 1.5));
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const lean = rand.range(-0.015, 0.015);
    line(ctx, [f(s, 1.02), f(s + lean, 0.5), f(s + lean * 1.6, -0.02)], rand.pick(tones), rand.range(0.9, 1.5));
  }
  const bands = Math.max(2, Math.round(lt / 17));
  for (let i = 1; i <= bands; i++) {
    const t = i / (bands + 1);
    line(ctx, [f(0, t), f(0.5, t + 0.012), f(1, t)], rgba(p.deep, 0.32), 1);
    line(ctx, [f(0, t - 0.028), f(0.5, t - 0.016), f(1, t - 0.028)], rgba(p.highlight, 0.22), 0.7);
  }
};

function shingled(ctx: Ctx2D, f: Surf, color: string, rand: Rng, ls: number, lt: number, rowH: number, colW: number, spread: number): void {
  const rows = Math.max(3, Math.round(lt / rowH));
  const cols = Math.max(3, Math.round(ls / colW));
  const p = shades(color);
  const gaps: Array<[number, number, number, number]> = [];
  const edges: Array<[number, number, number, number]> = [];
  const glints: Array<[number, number, number, number]> = [];
  shape(ctx, [f(0, 0), f(1, 0), f(1, 1), f(0, 1)], { fill: p.deep });
  for (let r = 0; r < rows; r++) {
    const t0 = r / rows;
    const t1 = (r + 1) / rows + 0.05;
    const off = r % 2 ? 0.5 : 0;
    for (let k = -1; k <= cols; k++) {
      const s0 = (k + off) / cols;
      const s1 = (k + 1 + off) / cols;
      shape(ctx, [f(s0, t0), f(s1, t0), f(s1, t1), f(s0, t1)], { fill: tone(color, rand.range(-spread, spread)) });
      const a = f(s0, t0);
      const b = f(s0, t0 + 1 / rows);
      gaps.push([a[0], a[1], b[0], b[1]]);
    }
    const e0 = f(0, t0);
    const e1 = f(1, t0);
    edges.push([e0[0], e0[1], e1[0], e1[1]]);
    const g0 = f(0, t0 + 0.07 / rows);
    const g1 = f(1, t0 + 0.07 / rows);
    glints.push([g0[0], g0[1], g1[0], g1[1]]);
  }
  strokeSegs(ctx, gaps, rgba(INK, 0.4), 0.6);
  strokeSegs(ctx, glints, rgba(p.highlight, 0.28), 0.8);
  strokeSegs(ctx, edges, rgba(INK, 0.55), 0.9);
}

const shingle: Painter = (ctx, f, roof, rand, ls, lt) => shingled(ctx, f, roof.color, rand, ls, lt, 6, 5.6, 0.1);
const slate: Painter = (ctx, f, roof, rand, ls, lt) => shingled(ctx, f, roof.color, rand, ls, lt, 7, 9, 0.14);

const plank: Painter = (ctx, f, roof, rand, ls) => {
  const n = Math.max(4, Math.round(ls / 5.4));
  const seams: Array<[number, number, number, number]> = [];
  for (let i = 0; i < n; i++) {
    shape(ctx, [f(i / n, 0), f((i + 1) / n, 0), f((i + 1) / n, 1), f(i / n, 1)], { fill: tone(roof.color, rand.range(-0.1, 0.12)) });
    const a = f(i / n, 0);
    const b = f(i / n, 1);
    seams.push([a[0], a[1], b[0], b[1]]);
  }
  strokeSegs(ctx, seams, rgba(INK, 0.5), 0.8);
  const cross: Array<[number, number, number, number]> = [];
  for (const t of [0.34, 0.7]) {
    const a = f(0, t);
    const b = f(1, t);
    cross.push([a[0], a[1], b[0], b[1]]);
  }
  strokeSegs(ctx, cross, rgba(INK, 0.25), 0.8);
};

const tube: Painter = (ctx, f, roof, rand, ls) => {
  const n = Math.max(6, Math.round(ls / 4.6));
  const p = shades(roof.color);
  shape(ctx, [f(0, 0), f(1, 0), f(1, 1), f(0, 1)], { fill: p.deep });
  for (let i = 0; i < n; i++) {
    const sm = (i + 0.5) / n;
    const hw = 0.36 / n;
    shape(ctx, [f(sm - hw, 0), f(sm, 0), f(sm, 1), f(sm - hw, 1)], { fill: p.light });
    shape(ctx, [f(sm, 0), f(sm + hw, 0), f(sm + hw, 1), f(sm, 1)], { fill: p.shade });
    const cap = f(sm, 0.02);
    ellipse(ctx, cap[0], cap[1], 1.9, 1.5, { fill: rand.chance(0.15) ? p.highlight : p.light, stroke: rgba(INK, 0.7), width: 0.6 });
  }
  const rows = Math.max(1, Math.round(ls / 60));
  for (let i = 1; i <= rows; i++) line(ctx, [f(0, i / (rows + 1)), f(1, i / (rows + 1))], rgba(INK, 0.2), 0.6);
};

const turf: Painter = (ctx, f, roof, rand, ls, lt) => {
  const p = shades(roof.color);
  for (let i = 0; i < (ls * lt) / 70; i++) {
    const c = f(rand.next(), rand.next());
    ellipse(ctx, c[0], c[1], rand.range(2, 6), rand.range(1.2, 3), { fill: rand.chance(0.5) ? rgba(p.highlight, 0.4) : rgba(p.deep, 0.35) });
  }
  const rows = Math.max(2, Math.round(lt / 9));
  for (let i = 1; i < rows; i++) line(ctx, [f(0, i / rows), f(0.5, i / rows + 0.01), f(1, i / rows)], rgba(p.deep, 0.3), 0.8);
  const blades: Array<[number, number, number, number]> = [];
  for (let i = 0; i < (ls * lt) / 28; i++) {
    const c = f(rand.next(), rand.next());
    const h = rand.range(1.8, 3.8);
    blades.push([c[0], c[1], c[0] + rand.range(-1, 1), c[1] - h]);
  }
  strokeSegs(ctx, blades, p.light, 0.9);
  const flowers = [roof.accent ?? '#f3e9a8', '#ffffff'];
  for (let i = 0; i < (roof.accent ? (ls * lt) / 260 : 0); i++) {
    const c = f(rand.next(), rand.next());
    dot(ctx, c[0], c[1], 1, rand.pick(flowers));
  }
};

const PAINT: Record<RoofKind, Painter> = { thatch, shingle, slate, plank, turf, tube };

function snow(ctx: Ctx2D, f: Surf, cover: number, rand: Rng, lit: boolean): void {
  const n = 16;
  const pts: Vec2[] = [];
  for (let i = 0; i <= n; i++) pts.push(f(i / n, 1.03));
  for (let i = n; i >= 0; i--) pts.push(f(i / n, Math.max(0.12, 1 - cover + rand.range(-0.08, 0.1) + (i % 2 ? 0.05 : 0))));
  shape(ctx, pts, { fill: lit ? '#f6faff' : '#dce6f6', stroke: lit ? '#9fb3d4' : '#7f90b4', width: 0.9, smooth: true });
  const b = bounds(pts);
  for (let i = 0; i < 5; i++) ellipse(ctx, rand.range(b.minX, b.maxX), rand.range(b.minY, b.maxY), 4, 1.4, { fill: rgba('#ffffff', 0.5) });
}

function moss(ctx: Ctx2D, f: Surf, amount: number, rand: Rng): void {
  const n = Math.round(6 + amount * 22);
  for (let i = 0; i < n; i++) {
    const c = f(rand.next(), rand.range(0, 0.9));
    ellipse(ctx, c[0], c[1], rand.range(3, 8) * (0.6 + amount), rand.range(1.5, 3.5), { fill: rgba(rand.chance(0.5) ? '#6f9a3c' : '#4f7a2a', 0.62) });
  }
}

function fringe(ctx: Ctx2D, f: Surf, roof: Roof, rand: Rng, th: number): void {
  const n = Math.round(dist(f(0, 0), f(1, 0)) / 2.4);
  const p = shades(roof.color);
  const sod = roof.kind === 'turf';
  for (let i = 0; i <= n; i++) {
    const a = f(i / n, 0);
    const len = rand.range(1, th + 1.2);
    line(ctx, [a, [a[0] + rand.range(-0.5, 0.5), a[1] + len]], sod ? '#5d3f24' : rand.pick([p.shade, p.deep, p.base]), 1.4);
  }
  if (sod) {
    const blades: Array<[number, number, number, number]> = [];
    for (let i = 0; i < n / 2; i++) {
      const a = f(rand.next(), 0);
      blades.push([a[0], a[1], a[0] + rand.range(-1.2, 1.2), a[1] + rand.range(2, 5)]);
    }
    strokeSegs(ctx, blades, '#7da043', 1);
  }
}

function icicles(ctx: Ctx2D, f: Surf, rand: Rng): void {
  const n = Math.round(dist(f(0, 0), f(1, 0)) / 7);
  for (let i = 1; i < n; i++) {
    const a = f(i / n + rand.range(-0.02, 0.02), 0);
    const len = rand.range(2.5, 6.5);
    shape(ctx, [[a[0] - 1, a[1]], [a[0] + 1, a[1]], [a[0] + rand.range(-0.3, 0.3), a[1] + len]], { fill: '#e7f3ff', stroke: '#8fa6c8', width: 0.5 });
  }
}

/** One roof plane with thickness, texture, light and (optionally) snow and moss. `lit` planes face the light. */
export function roofSurface(ctx: Ctx2D, f: Surf, roof: Roof, lit: boolean, rand: Rng, th = 3, edgeDetail = true): void {
  const poly = border(f);
  const ls = dist(f(0, 0.5), f(1, 0.5));
  const lt = dist(f(0.5, 0), f(0.5, 1));
  shape(ctx, poly.map(([x, y]): Vec2 => [x, y + th]), { fill: darken(roof.color, 0.42), stroke: INK, width: 1.1 });
  shape(ctx, poly, { fill: roof.color });
  clipped(ctx, poly, () => {
    PAINT[roof.kind](ctx, f, roof, rand, ls, lt);
    if (roof.moss) moss(ctx, f, roof.moss, rand);
    if (roof.snow) snow(ctx, f, roof.snow, rand, lit);
    const b = bounds(poly);
    const light = lit
      ? linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [[0, rgba('#fff3c4', 0.3)], [0.5, rgba('#fff3c4', 0.03)], [1, rgba('#2b2552', 0.12)]])
      : linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [[0, rgba('#2b2552', 0.22)], [1, rgba('#16122e', 0.5)]]);
    shape(ctx, poly, { fill: light });
  });
  shape(ctx, poly, { stroke: INK, width: 1.1 });
  if (edgeDetail && (roof.kind === 'thatch' || roof.kind === 'turf')) fringe(ctx, f, roof, rand, th);
  if (roof.snow) icicles(ctx, f, rand);
}

export interface GableSpec {
  roof: Roof;
  /** Ridge parallel to the right wall (`u`) or to the left wall (`v`). */
  ridge: 'u' | 'v';
  rise: number;
  over?: number;
  th?: number;
  /** How far the eaves hang below the wall top. */
  drop?: number;
  /** Colour of the boards that frame the gable end. */
  barge?: string;
}

export interface RoofGeom {
  /** Ridge end points on the screen (near end first) and its height above the ground. */
  ridgeFrom: Vec2;
  ridgeTo: Vec2;
  zRidge: number;
  /** Height of the roof surface at a grid position (for chimneys and dormers). */
  zAt: (u: number, v: number) => number;
}

/** Gable roof over a box: draws the visible slope (and the far one when the roof is flat enough to show it). */
export function gableRoof(ctx: Ctx2D, c: Cam, bx: Box, sp: GableSpec, rand: Rng): RoofGeom {
  const o = sp.over ?? 4;
  const th = sp.th ?? 3;
  const zE = bx.z + bx.h - (sp.drop ?? 0);
  const zR = bx.z + bx.h + sp.rise;
  const alongV = sp.ridge === 'v';
  const eFront = alongV ? bx.u - o : bx.v - o;
  const eBack = alongV ? bx.u + bx.a + o : bx.v + bx.b + o;
  const mid = alongV ? bx.u + bx.a / 2 : bx.v + bx.b / 2;
  const p0 = alongV ? bx.v - o : bx.u - o;
  const p1 = alongV ? bx.v + bx.b + o : bx.u + bx.a + o;
  const pt = (e: number, p: number, z: number): Vec2 => (alongV ? at(c, e, p, z) : at(c, p, e, z));
  const slope = (e: number): Surf => planeSurf(pt(e, p0, zE), pt(e, p1, zE), pt(mid, p1, zR), pt(mid, p0, zR));
  const back = slope(eBack);
  const front = slope(eFront);
  const backVisible = back(0.5, 0)[1] < back(0.5, 1)[1] - 1;
  if (backVisible) roofSurface(ctx, back, sp.roof, !alongV, rand, th, false);
  roofSurface(ctx, front, sp.roof, alongV, rand, th);
  if (sp.barge) {
    line(ctx, [front(0, 0), front(0, 1)], INK, 4.6);
    line(ctx, [front(0, 0), front(0, 1)], sp.barge, 2.8);
    line(ctx, [front(0, 0), front(0, 1)], lighten(sp.barge, 0.3), 0.8);
  }
  ridgeCap(ctx, front(0, 1), front(1, 1), sp.roof, rand);
  const zAt = (u: number, v: number): number => {
    const d = alongV ? u - bx.u : v - bx.v;
    const half = (alongV ? bx.a : bx.b) / 2;
    const k = Math.max(0, 1 - Math.abs(d - half) / (half + o));
    return zE + (zR - zE) * k;
  };
  return { ridgeFrom: front(0, 1), ridgeTo: front(1, 1), zRidge: zR, zAt };
}

/** The roll or board along the top of a roof. */
export function ridgeCap(ctx: Ctx2D, a: Vec2, b: Vec2, roof: Roof, rand: Rng): void {
  const p = shades(roof.color);
  if (roof.kind === 'thatch' || roof.kind === 'turf') {
    line(ctx, [a, b], INK, 5);
    line(ctx, [a, b], roof.kind === 'turf' ? '#6f9a3c' : p.light, 3.4);
    line(ctx, [[a[0], a[1] - 0.8], [b[0], b[1] - 0.8]], p.highlight, 1);
    if (roof.kind === 'turf') {
      const blades: Array<[number, number, number, number]> = [];
      const n = Math.round(dist(a, b) / 3);
      for (let i = 0; i <= n; i++) {
        const q = lerp2(a, b, i / n);
        blades.push([q[0], q[1] - 1, q[0] + rand.range(-1, 1), q[1] - rand.range(3, 5.5)]);
      }
      strokeSegs(ctx, blades, '#7da043', 1.2);
    }
    return;
  }
  line(ctx, [a, b], INK, 4);
  line(ctx, [a, b], p.shade, 2.6);
  line(ctx, [[a[0], a[1] - 0.7], [b[0], b[1] - 0.7]], p.highlight, 0.9);
}

export interface StackOpts {
  u: number;
  v: number;
  /** Footprint along u and v, and the top height. */
  w: number;
  d: number;
  zTop: number;
  base: (u: number, v: number) => number;
  color: string;
}

/** A chimney standing on a sloped roof: its feet follow the roof surface. */
export function chimney(ctx: Ctx2D, c: Cam, o: StackOpts): void {
  const { u, v, w, d, zTop, base } = o;
  const left = [at(c, u, v, base(u, v)), at(c, u, v + d, base(u, v + d)), at(c, u, v + d, zTop), at(c, u, v, zTop)];
  const right = [at(c, u, v, base(u, v)), at(c, u + w, v, base(u + w, v)), at(c, u + w, v, zTop), at(c, u, v, zTop)];
  const lid = [at(c, u, v, zTop), at(c, u + w, v, zTop), at(c, u + w, v + d, zTop), at(c, u, v + d, zTop)];
  const p = shades(o.color);
  for (const [poly, lit] of [[left, true], [right, false]] as const) {
    shape(ctx, poly, { fill: linearGradient(ctx, poly[0]![0], 0, poly[1]![0], 0, lit ? [p.highlight, p.base] : [p.shade, p.deep]), stroke: INK, width: 1 });
    const segs: Array<[number, number, number, number]> = [];
    for (let k = 1; k < 5; k++) {
      const a = lerp2(poly[0]!, poly[3]!, k / 5);
      const b = lerp2(poly[1]!, poly[2]!, k / 5);
      segs.push([a[0], a[1], b[0], b[1]]);
    }
    strokeSegs(ctx, segs, rgba(INK, 0.28), 0.6);
  }
  shape(ctx, lid, { fill: p.highlight, stroke: INK, width: 1 });
  shape(ctx, lid.map((q): Vec2 => lerp2(q, lerp2(lid[0]!, lid[2]!, 0.5), 0.3)), { fill: '#2b2118' });
}
