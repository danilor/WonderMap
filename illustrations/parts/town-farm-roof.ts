import { rgba } from '../kit/colors';
import { clipped, linearGradient, shades, shape, tracePoly } from '../kit/draw';
import type { Shades } from '../kit/draw';
import { dist, lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Iso } from './settle-geom';

/**
 * Roofs of farm buildings. A roof is a cross-section (`RoofShape`) extruded along the ridge; every visible slope is
 * painted as a quad (eave edge, then ridge edge) with a roofing texture clipped to it.
 */

export type Cover = 'shingle' | 'tile' | 'slate' | 'thatch' | 'plank' | 'turf';

export interface RoofStyle {
  cover: Cover;
  color: string;
  /** Colour of the bargeboards along the gable edge. */
  trim?: string;
}

export interface RoofShape {
  /** (across, height) points of the cross-section, overhangs included. */
  profile: Vec2[];
  /** Outline of the gable end in the wall's local frame, from the foot up. */
  gable: Vec2[];
}

export function gableShape(span: number, h: number, rise: number, oh: number): RoofShape {
  const drop = (oh * rise) / (span / 2);
  return {
    profile: [[-oh, h - drop], [span / 2, h + rise], [span + oh, h - drop]],
    gable: [[0, 0], [span, 0], [span, h], [span / 2, h + rise], [0, h]],
  };
}

/** Barn roof with a steep lower and a shallow upper slope. */
export function gambrelShape(span: number, h: number, rise: number, oh: number): RoofShape {
  const kx = span * 0.2;
  const kz = rise * 0.62;
  const drop = (oh * kz) / kx;
  return {
    profile: [[-oh, h - drop], [kx, h + kz], [span / 2, h + rise], [span - kx, h + kz], [span + oh, h - drop]],
    gable: [[0, 0], [span, 0], [span, h], [span - kx, h + kz], [span / 2, h + rise], [kx, h + kz], [0, h]],
  };
}

/** Single slope (lean-to). The high side is at the start of the span unless `highAtEnd`. */
export function monoShape(span: number, h: number, rise: number, oh: number, highAtEnd = false): RoofShape {
  const drop = (oh * rise) / span;
  return highAtEnd
    ? { profile: [[-oh, h - drop], [span, h + rise]], gable: [[0, 0], [span, 0], [span, h + rise], [0, h]] }
    : { profile: [[0, h + rise], [span + oh, h - drop]], gable: [[0, 0], [span, 0], [span, h], [0, h + rise]] };
}

type Quad = readonly [Vec2, Vec2, Vec2, Vec2];
type CoverPainter = (ctx: Ctx2D, q: Quad, t: Shades, rand: Rng) => void;

/** Point on a slope: `s` runs along the eave, `k` from the eave (0) to the ridge (1). */
const at = (q: Quad, s: number, k: number): Vec2 => lerp2(lerp2(q[0], q[1], s), lerp2(q[3], q[2], s), k);

function courses(rowH: number, colW: number, ribs: boolean, spread: number): CoverPainter {
  return (ctx, q, t, rand) => {
    const rows = Math.max(2, Math.round(dist(q[0], q[3]) / rowH));
    const cols = Math.max(2, Math.round(dist(q[0], q[1]) / colW));
    ctx.lineWidth = 0.55;
    for (let i = 0; i < rows; i++) {
      const k0 = i / rows;
      const k1 = (i + 1) / rows;
      for (let j = 0; j <= cols; j++) {
        const s0 = Math.max(0, (j - (i % 2) * 0.5) / cols);
        const s1 = Math.min(1, (j + 1 - (i % 2) * 0.5) / cols);
        if (s1 <= s0) continue;
        ctx.fillStyle = rgba(rand.chance(0.5) ? t.deep : t.highlight, rand.range(0.02, spread));
        ctx.beginPath();
        tracePoly(ctx, [at(q, s0, k0), at(q, s1, k0), at(q, s1, k1), at(q, s0, k1)]);
        ctx.fill();
      }
    }
    ctx.strokeStyle = rgba(t.deep, 0.55);
    ctx.beginPath();
    for (let i = 0; i < rows; i++) {
      const a = at(q, 0, i / rows);
      const b = at(q, 1, i / rows);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 1; j < cols; j++) {
        const s = (j - (i % 2) * 0.5) / cols;
        if (s <= 0) continue;
        const a = at(q, s, i / rows);
        const b = at(q, s, ribs ? Math.min(1, (i + 1) / rows) : (i + 0.85) / rows);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      }
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(t.highlight, 0.35);
    ctx.beginPath();
    for (let i = 1; i < rows; i++) {
      const a = at(q, 0, i / rows);
      const b = at(q, 1, i / rows);
      ctx.moveTo(a[0], a[1] + 0.8);
      ctx.lineTo(b[0], b[1] + 0.8);
    }
    ctx.stroke();
  };
}

const thatch: CoverPainter = (ctx, q, t, rand) => {
  const rows = Math.max(3, Math.round(dist(q[0], q[3]) / 7));
  const cols = Math.max(8, Math.round(dist(q[0], q[1]) / 2.1));
  const tones = [t.highlight, t.light, t.base, t.shade, t.deep];
  ctx.lineCap = 'round';
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const s = (j + rand.next()) / cols;
      const a = at(q, s, (i + rand.range(0, 0.3)) / rows);
      const b = at(q, s + rand.range(-0.012, 0.012), Math.min(1, (i + rand.range(0.8, 1.15)) / rows));
      ctx.strokeStyle = rgba(tones[rand.int(0, 4)]!, rand.range(0.35, 0.8));
      ctx.lineWidth = rand.range(0.5, 1.1);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    if (i === 0) continue;
    const band = Array.from({ length: 9 }, (_, n): Vec2 => {
      const p = at(q, n / 8, i / rows);
      return [p[0], p[1] + rand.range(-0.5, 0.5)];
    });
    shape(ctx, band, { stroke: rgba(t.deep, 0.55), width: 1.1, closed: false, smooth: true });
    shape(ctx, band.map((p): Vec2 => [p[0], p[1] + 1.1]), { stroke: rgba(t.highlight, 0.4), width: 0.6, closed: false, smooth: true });
  }
};

const planksCover: CoverPainter = (ctx, q, t, rand) => {
  const cols = Math.max(3, Math.round(dist(q[0], q[1]) / 3.6));
  for (let j = 0; j < cols; j++) {
    const a = at(q, j / cols, 0);
    const b = at(q, j / cols, 1);
    ctx.strokeStyle = rgba(t.deep, 0.5);
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.strokeStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, rand.range(0.05, 0.2));
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo((a[0] + at(q, (j + 1) / cols, 0)[0]) / 2, a[1]);
    ctx.lineTo((b[0] + at(q, (j + 1) / cols, 1)[0]) / 2, b[1]);
    ctx.stroke();
  }
};

const turf: CoverPainter = (ctx, q, t, rand) => {
  for (let i = 0, n = Math.round(dist(q[0], q[1]) / 2.4); i < n; i++) {
    const p = at(q, rand.next(), rand.next());
    ctx.strokeStyle = rgba(rand.chance(0.5) ? t.highlight : t.deep, 0.7);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(p[0] + rand.range(-1, 1), p[1] - rand.range(1, 2.4));
    ctx.stroke();
  }
};

const COVERS: Record<Cover, CoverPainter> = {
  shingle: courses(3.4, 3.8, false, 0.2),
  tile: courses(4.2, 3.4, true, 0.16),
  slate: courses(3, 5, false, 0.12),
  thatch,
  plank: planksCover,
  turf,
};

interface Facet {
  quad: Quad;
  lit: boolean;
  eave: boolean;
  depth: number;
}

/** Thatch and turf have a shaggy edge instead of a straight eave line. */
function shaggyEave(q: Quad, rand: Rng): Vec2[] {
  const out: Vec2[] = [];
  const n = Math.max(3, Math.round(dist(q[0], q[1]) / 3));
  for (let i = 0; i <= n; i++) {
    const p = at(q, i / n, 0);
    out.push(i === 0 || i === n ? p : [p[0] + rand.range(-0.5, 0.5), p[1] + rand.range(-0.2, 1.1)]);
  }
  return [...out, q[2], q[3]];
}

function paintFacet(ctx: Ctx2D, f: Facet, style: RoofStyle, rand: Rng): void {
  const t = shades(style.color);
  const q = f.quad;
  const xs = q.map((p) => p[0]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const rough = style.cover === 'thatch' || style.cover === 'turf';
  const edge = rough ? shaggyEave(q, rand) : [...q];
  if (f.eave) {
    const th = rough ? 2.4 : 1.7;
    shape(ctx, [q[0], q[1], [q[1][0], q[1][1] + th], [q[0][0], q[0][1] + th]], { fill: t.deep, stroke: INK, width: 0.9 });
  }
  shape(ctx, edge, { fill: linearGradient(ctx, x0, 0, x1, 0, f.lit ? [t.light, t.base] : [t.base, t.shade]) });
  clipped(ctx, edge, () => COVERS[style.cover](ctx, q, t, rand));
  shape(ctx, edge, { stroke: INK, width: 1 });
}

export interface Extrusion {
  /** Direction of the ridge: 'v' runs along the left face, 'u' along the right face. */
  axis: 'u' | 'v';
  /** Ground corner the profile's `across` coordinate and the ridge start from. */
  u: number;
  v: number;
  /** Length of the building along the ridge. */
  len: number;
  /** How far the roof sticks out past the gable ends. */
  oh: number;
  /** Elevation of the wall's foot (raised buildings). */
  z0?: number;
}

/** Paint a roof by extruding its profile along the ridge. Back slopes show only when the pitch is shallow. */
export function paintRoof(ctx: Ctx2D, iso: Iso, ex: Extrusion, shapeDef: RoofShape, style: RoofStyle, rand: Rng): void {
  const z0 = ex.z0 ?? 0;
  const pt = (s: number, t: number, z: number): Vec2 => (ex.axis === 'v' ? iso(ex.u + s, ex.v + t, z + z0) : iso(ex.u + t, ex.v + s, z + z0));
  const t0 = -ex.oh;
  const t1 = ex.len + ex.oh;
  const p = shapeDef.profile;
  const facets: Facet[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [s0, h0] = p[i]!;
    const [s1, h1] = p[i + 1]!;
    if (h1 - h0 + (s1 - s0) <= 0.01) continue;
    const asc = h1 >= h0;
    const [lo, hi] = asc ? [p[i]!, p[i + 1]!] : [p[i + 1]!, p[i]!];
    facets.push({
      quad: [pt(lo[0], t0, lo[1]), pt(lo[0], t1, lo[1]), pt(hi[0], t1, hi[1]), pt(hi[0], t0, hi[1])],
      lit: ex.axis === 'v' ? asc : !asc,
      eave: asc ? i === 0 : i === p.length - 2,
      depth: (s0 + s1) / 2 + (t0 + t1) / 2,
    });
  }
  facets.sort((a, b) => b.depth - a.depth);
  for (const f of facets) paintFacet(ctx, f, style, rand);
  if (style.trim) {
    for (const f of facets) {
      shape(ctx, [f.quad[0], f.quad[3]], { stroke: INK, width: 3, closed: false });
      shape(ctx, [f.quad[0], f.quad[3]], { stroke: style.trim, width: 1.6, closed: false });
    }
  }
  const peak = p.reduce((m, q) => (q[1] > m[1] ? q : m));
  const t = shades(style.color);
  const ridge: Vec2[] = [pt(peak[0], t0, peak[1]), pt(peak[0], t1, peak[1])];
  shape(ctx, ridge, { stroke: INK, width: style.cover === 'thatch' ? 3.2 : 1.8, closed: false });
  shape(ctx, ridge, { stroke: style.cover === 'thatch' ? t.base : rgba(t.highlight, 0.9), width: style.cover === 'thatch' ? 2 : 0.9, closed: false });
}

export interface HipSpec {
  u: number;
  v: number;
  a: number;
  b: number;
  /** Elevation of the wall top. */
  z: number;
  rise: number;
  oh: number;
}

/** Hipped or pyramid roof (square plans end in a point). Only the two slopes facing the viewer are drawn. */
export function paintHip(ctx: Ctx2D, iso: Iso, o: HipSpec, style: RoofStyle, rand: Rng): void {
  const m = Math.min(o.a, o.b) / 2;
  const drop = (o.oh * o.rise) / m;
  const ze = o.z - drop;
  const top = o.z + o.rise;
  const alongV = o.b >= o.a;
  const r0 = iso(o.u + m, o.v + m, top);
  const r1 = alongV ? iso(o.u + m, o.v + o.b - m, top) : iso(o.u + o.a - m, o.v + m, top);
  const e = (u: number, v: number): Vec2 => iso(o.u + u, o.v + v, ze);
  const near = e(-o.oh, -o.oh);
  const left: Quad = [near, e(-o.oh, o.b + o.oh), alongV ? r1 : r0, r0];
  const right: Quad = [near, e(o.a + o.oh, -o.oh), alongV ? r0 : r1, r0];
  const eave = (q: Quad, lit: boolean, depth: number): Facet => ({ quad: q, lit, eave: true, depth });
  paintFacet(ctx, eave(left, true, 0), style, rand);
  paintFacet(ctx, eave(right, false, 0), style, rand);
  shape(ctx, [r0, r1], { stroke: INK, width: 1.2, closed: false });
}
