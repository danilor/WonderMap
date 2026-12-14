import { mix, rgba } from '../kit/colors';
import { clipped, line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { DEPTH, INK, quadOf, quadPt } from './town-cart';
import type { Proj } from './town-cart';

/** Canvas for wagons: a striped market roof with a scalloped valance, and a hooped cover. */

export interface Roof {
  x0: number;
  x1: number;
  /** The two eaves (depth) and their heights; the ridge runs along x in the middle. */
  y0: number;
  y1: number;
  eave: number;
  ridge: number;
  stripes: readonly [string, string];
  count: number;
  /** Height of the scalloped valance on the near eave. */
  drop?: number;
}

/** A gabled canvas roof seen from the side: the near slope with stripes, its valance, and the dark gable at the right end. */
export function stripedRoof(ctx: Ctx2D, P: Proj, r: Roof): void {
  const mid = (r.y0 + r.y1) / 2;
  const [a, b] = r.stripes;
  const drop = r.drop ?? 4;
  shape(ctx, [P(r.x1, r.y0, r.eave), P(r.x1, mid, r.ridge), P(r.x1, r.y1, r.eave)], { fill: rgba('#1d140c', 0.9), stroke: INK, width: 1, join: 'round' });
  const q = quadOf(P, [r.x0, r.y0, r.eave], [r.x1 - r.x0, 0, 0], [0, mid - r.y0, r.ridge - r.eave]);
  for (let i = 0; i < r.count; i++) {
    const [s0, s1] = [i / r.count, (i + 1) / r.count];
    shape(ctx, [quadPt(q, s0, 0), quadPt(q, s1, 0), quadPt(q, s1, 1), quadPt(q, s0, 1)], { fill: i % 2 ? b : a });
  }
  const [from, to] = [quadPt(q, 0, 0), quadPt(q, 1, 1)];
  shape(ctx, [quadPt(q, 0, 0), quadPt(q, 1, 0), quadPt(q, 1, 1), quadPt(q, 0, 1)], {
    fill: linearGradient(ctx, from[0], from[1], to[0], to[1], [rgba('#fff4d2', 0.22), rgba('#fff4d2', 0), rgba('#1b1209', 0.3)]),
    stroke: INK,
    width: 1.1,
    join: 'round',
  });
  // scalloped valance along the near eave
  for (let i = 0; i < r.count; i++) {
    const p0 = quadPt(q, i / r.count, 0);
    const p1 = quadPt(q, (i + 1) / r.count, 0);
    const cx = (p0[0] + p1[0]) / 2;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.quadraticCurveTo(p1[0], p1[1] + drop * 1.1, cx, p1[1] + drop);
    ctx.quadraticCurveTo(p0[0], p0[1] + drop * 1.1, p0[0], p0[1]);
    ctx.fillStyle = i % 2 ? mix(b, '#1b1209', 0.12) : mix(a, '#1b1209', 0.12);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
}

export interface Hood {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Height of the springline and the rise of the hoops above it. */
  base: number;
  height: number;
  canvas: string;
  ribs: number;
  rand: Rng;
  /** Colour of a patch sewn onto the cloth, if any. */
  patch?: string;
  /** Colour of the band along the hem and around the mouth. */
  trim?: string;
  /** A ragged hole in the cloth. */
  tear?: boolean;
  /** Draws what can be seen of the cargo through the open front; it is clipped to the mouth. */
  inside?: () => void;
}

/** A point on the hood: `x` along the wagon, `a` the angle around the hoop (0 near side, PI far side). */
const around = (P: Proj, h: Hood, x: number, a: number, k = 1): Vec2 => {
  const hw = (h.y1 - h.y0) / 2;
  return P(x, (h.y0 + h.y1) / 2 - Math.cos(a) * hw * k, h.base + Math.sin(a) * h.height * k);
};

/** The hoop is cut by the sprite silhouette at this angle: beyond it the cloth faces away from the viewer. */
const silhouette = (h: Hood): number => Math.PI - Math.atan2(h.height, -DEPTH[1] * ((h.y1 - h.y0) / 2));

const arc = (P: Proj, h: Hood, x: number, from: number, to: number, k = 1): Vec2[] =>
  Array.from({ length: 14 }, (_, i): Vec2 => around(P, h, x, from + ((to - from) * i) / 13, k));

/** A canvas cover over hoops; the open front (right) end shows the dark tunnel, with an optional view of the cargo inside. */
export function canvasHood(ctx: Ctx2D, P: Proj, h: Hood): void {
  const t = shades(h.canvas);
  const { rand } = h;
  const top = silhouette(h);
  const body = [...arc(P, h, h.x0, 0, top), ...arc(P, h, h.x1, top, 0)];
  const mouth = arc(P, h, h.x1, 0, Math.PI);
  const ys = body.map((p) => p[1]);
  const xs = body.map((p) => p[0]);
  const [yMin, yMax, xMin, xMax] = [Math.min(...ys), Math.max(...ys), Math.min(...xs), Math.max(...xs)];

  const mouthYs = mouth.map((p) => p[1]);
  shape(ctx, mouth, { fill: linearGradient(ctx, 0, Math.min(...mouthYs), 0, Math.max(...mouthYs), ['#17100a', '#32241a', '#5d4630']) });
  clipped(ctx, mouth, () => {
    for (let k = 1; k <= 3; k++) line(ctx, arc(P, h, h.x1 - k * 7, 0, Math.PI, 0.96), rgba('#a8845a', 0.4 / k), 0.8, { smooth: true });
    h.inside?.();
    shape(ctx, mouth, { fill: linearGradient(ctx, 0, Math.min(...mouthYs), 0, Math.max(...mouthYs), [rgba('#120c07', 0.55), rgba('#120c07', 0.15)]) });
  });

  shape(ctx, body, { fill: linearGradient(ctx, 0, yMin, 0, yMax, [t.highlight, t.light, t.base, t.shade]) });
  clipped(ctx, body, () => {
    shape(ctx, body, { fill: linearGradient(ctx, xMin, 0, xMax, 0, [rgba('#fff4d2', 0.16), rgba('#fff4d2', 0), rgba('#2b1b3a', 0.24)]) });
    for (let k = 1; k <= h.ribs; k++) {
      const rib = arc(P, h, h.x0 + ((h.x1 - h.x0) * k) / (h.ribs + 1), 0, top);
      line(ctx, rib, rgba(t.deep, 0.5), 0.9, { smooth: true });
      line(ctx, rib.map((p): Vec2 => [p[0] + 0.9, p[1] - 0.3]), rgba(t.highlight, 0.7), 0.6, { smooth: true });
    }
    for (const a of [0.4, 0.8, 1.2]) line(ctx, [around(P, h, h.x0, a), around(P, h, h.x1, a)], rgba(t.deep, 0.2), 0.6);
    if (h.patch) {
      const x = h.x0 + (h.x1 - h.x0) * rand.range(0.2, 0.55);
      const corners: Vec2[] = [around(P, h, x, 0.35), around(P, h, x + 9, 0.4), around(P, h, x + 8, 0.95), around(P, h, x - 1, 0.9)];
      shape(ctx, corners, { fill: h.patch, stroke: rgba(INK, 0.6), width: 0.6, dash: [1.6, 1.2] });
    }
    if (h.tear) {
      const c = around(P, h, h.x0 + (h.x1 - h.x0) * 0.3, 0.95);
      const hole = Array.from({ length: 9 }, (_, i): Vec2 => {
        const [a, r] = [(i / 9) * Math.PI * 2, (i % 2 ? 2.1 : 4.2) * rand.range(0.8, 1.2)];
        return [c[0] + Math.cos(a) * r * 1.4, c[1] + Math.sin(a) * r];
      });
      shape(ctx, hole, { fill: '#2b1f15', stroke: rgba(t.deep, 0.9), width: 0.8, join: 'round' });
    }
  });
  shape(ctx, body, { stroke: INK, width: 1.4, join: 'round' });
  line(ctx, [around(P, h, h.x0, 0), around(P, h, h.x1, 0)], rgba(t.deep, 0.75), 1.3);
  if (h.trim) line(ctx, [around(P, h, h.x0, 0.06), around(P, h, h.x1, 0.06)], h.trim, 2);

  // the hem of the mouth, gathered with a cord
  line(ctx, mouth, INK, 3.6, { smooth: true });
  line(ctx, mouth, h.trim ?? t.light, 2.1, { smooth: true });
  line(ctx, arc(P, h, h.x1, 0.15, Math.PI - 0.15, 0.97), rgba(t.deep, 0.7), 0.6, { smooth: true });
}
