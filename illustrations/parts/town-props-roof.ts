import { mix, rgba } from '../kit/colors';
import { clipped, line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Iso } from './settle-geom';
import { TIMBER } from './town-props';

/** Small roofs for wells, shrines, sheds and stalls: texture kinds, one sloping quad, and a gable roof on the dimetric grid. */

export type RoofKind = 'tile' | 'shingle' | 'thatch' | 'slate' | 'plank';

/** A slope as `[eave-left, eave-right, ridge-right, ridge-left]` in screen space. */
export type Quad = readonly [Vec2, Vec2, Vec2, Vec2];

/** Point on a quad: `s` runs along the eave (0..1), `k` up the slope (0 = eave, 1 = ridge). */
export const quadAt = (q: Quad) => (s: number, k: number): Vec2 => {
  const bx = q[0][0] + (q[1][0] - q[0][0]) * s;
  const by = q[0][1] + (q[1][1] - q[0][1]) * s;
  const tx = q[3][0] + (q[2][0] - q[3][0]) * s;
  const ty = q[3][1] + (q[2][1] - q[3][1]) * s;
  return [bx + (tx - bx) * k, by + (ty - by) * k];
};

export interface SlopeOpts {
  kind: RoofKind;
  color: string;
  rand: Rng;
  /** The slope faces the light (left side) instead of being shaded. */
  lit?: boolean;
  /** Visible thickness of the eave edge in px. */
  thick?: number;
}

/** One sloping roof plane with its covering: tile rows, shingles, thatch streaks, slate or planks. */
export function roofSlope(ctx: Ctx2D, q: Quad, o: SlopeOpts): void {
  const { kind, rand } = o;
  const t = shades(o.color);
  const at = quadAt(q);
  const base = o.lit ? t.light : mix(t.base, t.shade, 0.55);
  const slopeLen = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
  const span = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
  const thick = o.thick ?? 1.4;
  if (thick > 0) {
    const edge: Vec2[] = [q[0], q[1], [q[1][0], q[1][1] + thick], [q[0][0], q[0][1] + thick]];
    shape(ctx, edge, { fill: mix(t.deep, INK, 0.25), stroke: INK, width: 0.9 });
  }
  shape(ctx, q, {
    fill: linearGradient(ctx, q[0][0], q[0][1], q[3][0], q[3][1], [mix(base, t.shade, 0.35), base, mix(base, t.light, 0.3)]),
    stroke: INK,
    width: 1,
  });
  clipped(ctx, q, () => {
    const rowH = kind === 'plank' ? slopeLen : kind === 'thatch' ? 4.4 : kind === 'slate' ? 3 : 3.8;
    const rows = Math.max(2, Math.round(slopeLen / rowH));
    const cols = Math.max(2, Math.round(span / (kind === 'slate' ? 3.6 : kind === 'plank' ? 4.2 : 4.6)));
    for (let i = 0; i < rows; i++) {
      const k0 = i / rows;
      const k1 = (i + 1) / rows;
      if (kind === 'thatch') {
        const edge: Vec2[] = [];
        for (let j = 0; j <= cols * 2; j++) edge.push(at(j / (cols * 2), k0 + 0.02 + (j % 2 ? 0.012 : -0.01) + rand.range(-0.008, 0.008)));
        if (i > 0) line(ctx, edge, rgba(t.deep, 0.5), 0.8, { smooth: true });
        if (i > 0) line(ctx, edge.map((p): Vec2 => [p[0], p[1] - 0.9]), rgba(t.highlight, 0.4), 0.5, { smooth: true });
        for (let j = 0; j < cols * 3; j++) {
          const s = rand.range(0.02, 0.98);
          line(ctx, [at(s, k0 + 0.03), at(s + rand.range(-0.02, 0.02), k1 - 0.01)], rgba(rand.chance(0.5) ? t.deep : t.highlight, 0.32), 0.5);
        }
        continue;
      }
      if (kind === 'plank') {
        if (i === 0) {
          for (let j = 1; j < cols; j++) line(ctx, [at(j / cols, 0), at(j / cols, 1)], rgba(t.deep, 0.55), 0.6);
          for (let j = 0; j < cols; j++) shape(ctx, [at(j / cols, 0), at(j / cols + 1 / cols, 0), at(j / cols + 1 / cols, 1), at(j / cols, 1)], { fill: rgba(rand.chance(0.5) ? t.light : t.deep, 0.14) });
        }
        continue;
      }
      if (i > 0) line(ctx, [at(0, k0), at(1, k0)], rgba(t.deep, 0.6), 0.7);
      line(ctx, [at(0, k0 + 0.55 / rows), at(1, k0 + 0.55 / rows)], rgba(t.highlight, kind === 'slate' ? 0.34 : 0.22), 0.5);
      for (let j = 0; j < cols; j++) {
        const s0 = (j + (i % 2) * 0.5) / cols;
        const s1 = s0 + 1 / cols;
        if (s0 > 0.01 && s0 < 0.99) line(ctx, [at(s0, k0), at(s0, k1)], rgba(t.deep, 0.38), 0.5);
        if (rand.chance(0.22)) shape(ctx, [at(Math.max(0, s0), k0), at(Math.min(1, s1), k0), at(Math.min(1, s1), k1), at(Math.max(0, s0), k1)], { fill: rgba(rand.chance(0.5) ? t.light : t.deep, 0.16) });
      }
    }
  });
  if (kind === 'thatch') {
    for (let j = 0; j < Math.max(3, Math.round(span / 2.6)); j++) {
      const p = at((j + 0.5) / Math.max(3, Math.round(span / 2.6)), 0);
      shape(ctx, [[p[0] - 1.4, p[1] + 0.2], [p[0] + 1.4, p[1] + 0.2], [p[0] + 1, p[1] + thick + rand.range(0.2, 1.1)], [p[0] - 1, p[1] + thick + rand.range(0.2, 1.1)]], { fill: rgba(t.shade, 0.9), stroke: rgba(INK, 0.6), width: 0.5 });
    }
  }
}

export interface GableRoofOpts {
  /** Half length (ridge direction, u) and half width (v), overhang included. */
  u: number;
  w: number;
  zEave: number;
  rise: number;
  kind: RoofKind;
  color: string;
  rand: Rng;
  /** Colour of the boarded gable end. */
  gable?: string;
  /** Colour of the barge boards along the gable edges. */
  trim?: string;
  thick?: number;
}

/** A gable roof whose ridge runs along u: the lit end faces the left, the shaded slope the right. */
export function gableRoof(ctx: Ctx2D, iso: Iso, o: GableRoofOpts): void {
  const zr = o.zEave + o.rise;
  const A = iso(-o.u, -o.w, o.zEave);
  const A2 = iso(o.u, -o.w, o.zEave);
  const C2 = iso(o.u, 0, zr);
  const C = iso(-o.u, 0, zr);
  const B = iso(-o.u, o.w, o.zEave);
  const g = shades(o.gable ?? TIMBER.pine);
  const tri: Vec2[] = [B, A, C];
  shape(ctx, tri, { fill: linearGradient(ctx, B[0], 0, A[0], 0, [g.highlight, g.light, g.base]), stroke: INK, width: 1 });
  clipped(ctx, tri, () => {
    const n = Math.max(3, Math.round((A[0] - B[0]) / 2.6));
    for (let i = 1; i < n; i++) line(ctx, [[B[0] + ((A[0] - B[0]) * i) / n, C[1] - 2], [B[0] + ((A[0] - B[0]) * i) / n, B[1] + 4]], rgba(g.deep, 0.5), 0.5);
  });
  roofSlope(ctx, [A, A2, C2, C], { kind: o.kind, color: o.color, rand: o.rand, thick: o.thick });
  const t = shades(o.color);
  line(ctx, [C, C2], INK, 2.3);
  line(ctx, [C, C2], t.highlight, 1.2);
  const trim = o.trim ?? TIMBER.dark;
  line(ctx, [B, C, A], INK, 2.8);
  line(ctx, [B, C, A], trim, 1.7);
}
