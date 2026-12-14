import { mix, rgba } from '../kit/colors';
import { clipped, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, quadOf, quadPoly, quadPt } from './town-cart';
import type { Box, Proj, Quad } from './town-cart';

/** Dressed stone for walls, quays and piers, painted in the same oblique projection as the carts. */

export interface Masonry {
  stone: string;
  rand: Rng;
  /** Colour of the moss creeping up from the foot. */
  moss?: string;
  snow?: boolean;
}

/** Courses of blocks on a quad: `u` runs along the courses and `tone` fades from the lower to the upper edge. */
export function blocks(ctx: Ctx2D, q: Quad, m: Masonry, tone: readonly [string, string], courses: number, cols: number): void {
  const poly = quadPoly(q);
  const a = quadPt(q, 0, 0);
  const b = quadPt(q, 0, 1);
  shape(ctx, poly, { fill: linearGradient(ctx, a[0], a[1], b[0], b[1], [tone[0], tone[1]]) });
  const joint = rgba(mix(tone[0], '#120d07', 0.6), 0.8);
  clipped(ctx, poly, () => {
    for (let j = 0; j < courses; j++) {
      const t0 = j / courses;
      const t1 = (j + 1) / courses;
      let s = (-(j % 2) * 0.5) / cols;
      while (s < 1) {
        const w = m.rand.range(0.8, 1.25) / cols;
        const s0 = Math.max(0, s);
        const s1 = Math.min(1, s + w);
        const tint = m.rand.range(-1, 1);
        shape(ctx, [quadPt(q, s0, t0), quadPt(q, s1, t0), quadPt(q, s1, t1), quadPt(q, s0, t1)], { fill: tint > 0 ? rgba('#fff6e0', tint * 0.16) : rgba('#1b1209', -tint * 0.16) });
        if (s > 0) line(ctx, [quadPt(q, s, t0), quadPt(q, s, t1)], joint, 0.7);
        s += w;
      }
      if (j > 0) line(ctx, [quadPt(q, 0, t0), quadPt(q, 1, t0)], joint, 0.8);
    }
    if (m.moss) {
      const patches = Math.max(2, Math.round(Math.hypot(q.u[0], q.u[1]) / 11));
      for (let i = 0; i < patches; i++) {
        const p = quadPt(q, m.rand.range(0.05, 0.95), m.rand.range(0, 0.3));
        softBlob(ctx, p[0], p[1], m.rand.range(3, 5.5), m.rand.range(1.6, 3), m.moss, 0.6);
      }
    }
  });
  shape(ctx, poly, { stroke: INK, width: 1, join: 'round' });
}

/** Snow lying on top of a box and draping over its front edge. */
function snowCap(ctx: Ctx2D, P: Proj, b: Box, rand: Rng): void {
  const top = quadOf(P, [b.x0, b.y0, b.z1], [b.x1 - b.x0, 0, 0], [0, b.y1 - b.y0, 0]);
  const a = quadPt(top, 0, 0);
  const c = quadPt(top, 0, 1);
  shape(ctx, quadPoly(top), { fill: linearGradient(ctx, a[0], a[1], c[0], c[1], ['#eef4f8', '#ffffff']), stroke: '#b9ccd8', width: 0.7, join: 'round' });
  const drape: Vec2[] = [P(b.x0 - 0.3, b.y0 - 0.2, b.z1 + 0.3), P(b.x1 + 0.3, b.y0 - 0.2, b.z1 + 0.3)];
  for (let x = b.x1; x >= b.x0; x -= 3) drape.push(P(x, b.y0 - 0.2, b.z1 - rand.range(0.8, 2.2)));
  shape(ctx, drape, { fill: '#f6fafc', stroke: '#b9ccd8', width: 0.7, join: 'round' });
}

/** A box of dressed stone: front lit, right end shaded, top brightest. */
export function stoneBox(ctx: Ctx2D, P: Proj, b: Box, m: Masonry): void {
  const t = shades(m.stone);
  const dx = b.x1 - b.x0;
  const dy = b.y1 - b.y0;
  const dz = b.z1 - b.z0;
  const courses = Math.max(1, Math.round(dz / 4.6));
  blocks(ctx, quadOf(P, [b.x1, b.y0, b.z0], [0, dy, 0], [0, 0, dz]), m, [t.deep, t.shade], courses, Math.max(1, Math.round(dy / 6)));
  blocks(ctx, quadOf(P, [b.x0, b.y0, b.z1], [dx, 0, 0], [0, dy, 0]), m, [t.light, t.highlight], Math.max(1, Math.round(dy / 4.6)), Math.max(1, Math.round(dx / 6)));
  blocks(ctx, quadOf(P, [b.x0, b.y0, b.z0], [dx, 0, 0], [0, 0, dz]), m, [mix(t.base, t.shade, 0.4), t.light], courses, Math.max(1, Math.round(dx / 6)));
  if (m.snow) snowCap(ctx, P, b, m.rand);
}
