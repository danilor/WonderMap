import { darken, lighten, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, radialGradient, shades, shape, softBlob } from '../kit/draw';
import { DEG, TAU, dist, lerp } from '../kit/math';
import type { Vec2 } from '../kit/types';
import type { Pen } from './ship-parts';

/** A giant spider seen from the side: a round abdomen, a domed head and thorax, and eight jointed legs. */

export const SPIDER_SIZE: Vec2 = [136, 100];

/** Width of the ink outline on each side of a stroke. */
const OUT = 1.1;
export const IVORY = '#f1e7c6';

/** One leg: where the foot comes down, how far the knee rises above the higher end, and how far along the way the knee is. */
export interface Stride {
  foot: Vec2;
  lift: number;
  bias?: number;
}

export interface Mark {
  kind: 'hourglass' | 'stripes' | 'spots' | 'chevron';
  color: string;
}

export interface SpiderLook {
  /** Colours of the head and thorax, the abdomen, the legs and the eyes. */
  head: string;
  body: string;
  leg: string;
  eye: string;
  mark?: Mark;
  /** Knees in another colour, and light rings round the legs. */
  knee?: string;
  band?: string;
  /** Bristles of this colour make the legs and body furry. */
  fur?: string;
  /** Strength of the shine on the abdomen, 0 to 1. */
  gloss?: number;
  /** Faces left instead of right. */
  mirror?: boolean;
  /** Width of the upper leg; the rest is thinner. */
  legWidth: number;
  /** Centre and radii of the head and thorax: x, y, rx, ry. */
  thorax: [number, number, number, number];
  /** Centre, radii, turn and tip of the abdomen: x, y, rx, ry, rot, point. */
  abdomen: [number, number, number, number, number, number];
  near: Stride[];
  far: Stride[];
}

/** Where the legs leave the thorax, from the front to the back, relative to its centre. */
const ROOTS: Vec2[] = [[5, 9.5], [0, 11], [-5, 11.5], [-10, 10]];
/** The far legs start a little further up and back. */
const FAR_SHIFT: Vec2 = [2, -4];

/** A body outline: an ellipse turned by `rot`, drawn out to a blunt tip at its back end when `point` is above 0. */
export function bodyOutline(cx: number, cy: number, rx: number, ry: number, rot: number, point: number, n = 22): Vec2[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let x = Math.cos(a) * rx;
    let y = Math.sin(a) * ry;
    if (x < 0) {
      const k = -x / rx;
      y *= 1 - point * k * 0.7;
      x *= 1 + point * 0.28;
    }
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return pts;
}

/** Four points down a leg: the root, the knee, a gentle bend in the shin and the foot. */
export function legThrough(root: Vec2, k: Vec2, foot: Vec2): Vec2[] {
  const out = Math.sign(foot[0] - root[0]) || 1;
  const dx = foot[0] - k[0];
  const dy = foot[1] - k[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * out < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(2.4, len * 0.05);
  return [root, k, [lerp(k[0], foot[0], 0.55) + nx * bow, lerp(k[1], foot[1], 0.55) + ny * bow], foot];
}

function legPoints(root: Vec2, st: Stride): Vec2[] {
  const [rx, ry] = root;
  const [fx, fy] = st.foot;
  return legThrough(root, [lerp(rx, fx, st.bias ?? 0.5), Math.min(ry, fy) - st.lift], st.foot);
}

/** A jointed stroke with an ink edge: every outline first, then every fill, so the joints run into one shape. */
export function tube(pen: Pen, pts: readonly Vec2[], widths: readonly number[], fill: string): void {
  const { ctx, ink } = pen;
  for (let i = 0; i < pts.length - 1; i++) line(ctx, [pts[i]!, pts[i + 1]!], ink, widths[i]! + OUT * 2);
  for (let i = 0; i < pts.length - 1; i++) line(ctx, [pts[i]!, pts[i + 1]!], fill, widths[i]!);
}

export interface LegPaint {
  fill: string;
  width: number;
  knee?: string;
  band?: string;
  fur?: string;
}

/** Short bristles standing out of a leg or a body, laid down first so only their tips show past the ink. */
function bristles(pen: Pen, a: Vec2, b: Vec2, reach: number, color: string): void {
  const { ctx, rand } = pen;
  const len = dist(a, b);
  const n = Math.max(1, Math.round(len / 3));
  const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const t = (i + rand.next()) / n;
    const x = lerp(a[0], b[0], t);
    const y = lerp(a[1], b[1], t);
    const ang = turn + rand.sign() * (62 + rand.range(-16, 16)) * DEG;
    const l = reach + rand.range(0.5, 2.4);
    line(ctx, [[x, y], [x + Math.cos(ang) * l, y + Math.sin(ang) * l]], color, 0.9);
  }
}

export function paintLeg(pen: Pen, pts: readonly Vec2[], p: LegPaint, toward: number): void {
  const { ctx } = pen;
  const w = [p.width, p.width * 0.8, p.width * 0.58];
  if (p.fur) for (let i = 0; i < 3; i++) bristles(pen, pts[i]!, pts[i + 1]!, w[i]! / 2 + OUT, p.fur);
  tube(pen, pts, w, p.fill);
  if (p.band) {
    for (let i = 0; i < 3; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      for (const [t0, t1] of [[0.38, 0.55], [0.72, 0.84]] as const) {
        if (i === 2 && t0 < 0.5) continue;
        line(ctx, [[lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)]], p.band, w[i]!, { cap: 'butt' });
      }
    }
  }
  if (p.knee) dot(ctx, pts[1]![0], pts[1]![1], w[0]! * 0.56, p.knee);
  // a lit edge along the thigh and the shin, on the side the light comes from
  for (let i = 0; i < 2; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = dist(a, b) || 1;
    let nx = -(b[1] - a[1]) / len;
    let ny = (b[0] - a[0]) / len;
    if (nx * -0.6 * toward + ny * -0.8 < 0) {
      nx = -nx;
      ny = -ny;
    }
    const o = w[i]! * 0.2;
    line(ctx, [[lerp(a[0], b[0], 0.16) + nx * o, lerp(a[1], b[1], 0.16) + ny * o], [lerp(a[0], b[0], 0.86) + nx * o, lerp(a[1], b[1], 0.86) + ny * o]], lighten(p.fill, 0.34), w[i]! * 0.26, { alpha: 0.75 });
  }
}

function paintFurEdge(pen: Pen, outline: readonly Vec2[], cx: number, cy: number, color: string, reach: number): void {
  const { ctx, rand } = pen;
  for (const [x, y] of outline) {
    const d = Math.hypot(x - cx, y - cy) || 1;
    for (let k = 0; k < 2; k++) {
      const l = reach + rand.range(0, 2.2);
      const a = Math.atan2(y - cy, x - cx) + rand.range(-0.35, 0.35);
      line(ctx, [[x - (x - cx) / d, y - (y - cy) / d], [x + Math.cos(a) * l, y + Math.sin(a) * l]], color, 0.9);
    }
  }
}

/** A round body with the light from the top left. */
export function fillBody(pen: Pen, outline: readonly Vec2[], cx: number, cy: number, rx: number, ry: number, base: string, toward: number): void {
  const { ctx } = pen;
  const s = shades(base);
  const r = Math.max(rx, ry) * 1.12;
  shape(ctx, outline, { fill: radialGradient(ctx, cx, cy, 0, r, [[0, s.light], [0.45, base], [1, s.shade]], cx - toward * rx * 0.4, cy - ry * 0.45), smooth: true });
}

export function paintMark(pen: Pen, outline: readonly Vec2[], mark: Mark, cx: number, cy: number, rx: number, ry: number, rot: number): void {
  const { ctx } = pen;
  const edge = darken(mark.color, 0.45);
  clipped(ctx, outline, () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    switch (mark.kind) {
      case 'hourglass': {
        const k = Math.min(rx, ry) / 24;
        for (const sgn of [-1, 1]) {
          shape(ctx, [[-6.5 * k, sgn * 9 * k], [6.5 * k, sgn * 9 * k], [0, 0.6 * k]], { fill: mark.color, stroke: edge, width: 1, join: 'round' });
        }
        break;
      }
      case 'stripes':
        for (let i = -2; i <= 2; i++) {
          const x = i * rx * 0.3;
          line(ctx, [[x - rx * 0.12, -ry * 1.1], [x + rx * 0.06, -ry * 0.3], [x + rx * 0.06, ry * 0.3], [x - rx * 0.12, ry * 1.1]], mark.color, rx * 0.15, { smooth: true, cap: 'butt' });
        }
        break;
      case 'spots':
        for (const [dx, dy, r] of [[-0.35, -0.5, 0.14], [0.1, -0.62, 0.12], [-0.05, -0.2, 0.17], [0.42, -0.3, 0.1], [-0.5, 0.05, 0.11]] as const) {
          dot(ctx, dx * rx, dy * ry, r * Math.min(rx, ry), mark.color);
        }
        break;
      case 'chevron':
        for (let i = 0; i < 3; i++) {
          const x = -rx * 0.1 + i * rx * 0.3;
          line(ctx, [[x - rx * 0.16, -ry * 0.5], [x + rx * 0.1, -ry * 0.05], [x - rx * 0.16, ry * 0.42]], mark.color, 2.2, { cap: 'round', join: 'round' });
        }
        break;
    }
    ctx.restore();
  });
}

/** Everything seen on the face: eyes, palps and fangs, drawn last so no leg can cross them. */
function paintFace(pen: Pen, tx: number, ty: number, look: SpiderLook, toward: number): void {
  const { ctx, ink } = pen;
  const at = (x: number, y: number): Vec2 => [tx + x, ty + y];
  const palp = darken(look.head, 0.12);

  tube(pen, [at(13.5, 4), at(19.5, 6), at(21, 11.5)], [3, 2.6, 2.2], palp);
  const jaw: Vec2[] = [at(10.5, 5), at(16.2, 4.2), at(17.8, 9), at(13.2, 11)];
  shape(ctx, jaw, { fill: darken(look.head, 0.28), stroke: ink, width: 1.6, smooth: true });
  tube(pen, [at(15, 9.5), at(16.9, 13), at(16.4, 18.5)], [3, 2.1, 1.1], IVORY);

  const glow = look.eye;
  const eyes: Array<[number, number, number]> = [[9.2, -3.4, 2.7], [12.6, 0.4, 2.3], [5.6, -7, 1.7], [2.2, -8.6, 1.3], [14.4, -3.6, 1.1], [10.4, -7.2, 1.2]];
  for (const [x, y, r] of eyes.slice(0, 4)) softBlob(ctx, tx + x, ty + y, r * 2.6, r * 2.6, glow, 0.4);
  for (const [x, y, r] of eyes) {
    dot(ctx, tx + x, ty + y, r + 0.85, ink);
    dot(ctx, tx + x, ty + y, r, glow);
    dot(ctx, tx + x - toward * r * 0.32, ty + y - r * 0.34, Math.max(0.5, r * 0.34), '#ffffff');
  }
}

export function drawSpider(pen: Pen, look: SpiderLook): void {
  const { ctx, rand } = pen;
  const [w] = SPIDER_SIZE;
  const toward = look.mirror ? -1 : 1;
  const [tx, ty, thx, thy] = look.thorax;
  const [ax, ay, arx, ary, arot, apoint] = look.abdomen;
  const lw = look.legWidth;

  ctx.save();
  if (look.mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  softBlob(ctx, lerp(tx, ax, 0.4) + toward * 5, 88.5, 56, 7.5, '#1d160c', 0.34);

  const far = darken(look.leg, 0.34);
  look.far.forEach((st, i) => {
    const root: Vec2 = [tx + ROOTS[i]![0] + FAR_SHIFT[0], ty + ROOTS[i]![1] + FAR_SHIFT[1]];
    paintLeg(pen, legPoints(root, st), { fill: far, width: lw * 0.9, fur: look.fur ? darken(look.fur, 0.3) : undefined }, toward);
  });

  const abdomen = bodyOutline(ax, ay, arx, ary, arot, apoint);
  if (look.fur) paintFurEdge(pen, abdomen, ax, ay, look.fur, 1.5);
  fillBody(pen, abdomen, ax, ay, arx, ary, look.body, toward);
  if (look.mark) paintMark(pen, abdomen, look.mark, ax, ay, arx, ary, arot);
  if (look.fur) {
    clipped(ctx, abdomen, () => {
      for (let i = 0; i < 70; i++) {
        const a = rand.range(0, TAU);
        const d = Math.sqrt(rand.next()) * 0.95;
        const x = ax + Math.cos(a) * arx * d;
        const y = ay + Math.sin(a) * ary * d;
        line(ctx, [[x, y], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]], i % 3 ? rgba(look.fur!, 0.55) : rgba(darken(look.fur!, 0.55), 0.5), 0.9);
      }
    }, true);
  }
  if (look.gloss) {
    clipped(ctx, abdomen, () => {
      ellipse(ctx, ax - toward * arx * 0.38, ay - ary * 0.42, arx * 0.3, ary * 0.17, { fill: '#ffffff', alpha: 0.5 * look.gloss!, rotation: -0.5 * toward });
      ellipse(ctx, ax - toward * arx * 0.5, ay - ary * 0.12, arx * 0.07, ary * 0.07, { fill: '#ffffff', alpha: 0.4 * look.gloss! });
    }, true);
  }
  shape(ctx, abdomen, { stroke: pen.ink, width: 2, smooth: true });

  const pedicel: Vec2 = [lerp(tx, ax, 0.62), lerp(ty, ay, 0.55) + 2];
  ellipse(ctx, pedicel[0], pedicel[1], 6, 4.6, { fill: darken(look.head, 0.25), stroke: pen.ink, width: 1.6 });

  // the front pair comes out from behind the head, so that the face stays clear; the back pair walks in front of the abdomen
  const near = (i: number): void => {
    const root: Vec2 = [tx + ROOTS[i]![0], ty + ROOTS[i]![1]];
    paintLeg(pen, legPoints(root, look.near[i]!), { fill: look.leg, width: lw, knee: look.knee, band: look.band, fur: look.fur }, toward);
  };
  for (let i = 0; i < Math.min(2, look.near.length); i++) near(i);

  const thorax = bodyOutline(tx, ty, thx, thy, 0.2, 0);
  if (look.fur) paintFurEdge(pen, thorax, tx, ty, look.fur, 1.6);
  fillBody(pen, thorax, tx, ty, thx, thy, look.head, toward);
  line(ctx, [[tx - thx * 0.55, ty - thy * 0.15], [tx - thx * 0.1, ty - thy * 0.5], [tx + thx * 0.3, ty - thy * 0.3]], darken(look.head, 0.45), 1.3, { smooth: true, alpha: 0.7 });
  if (look.gloss) ellipse(ctx, tx - toward * thx * 0.25, ty - thy * 0.5, thx * 0.3, thy * 0.13, { fill: '#ffffff', alpha: 0.4 * look.gloss, rotation: 0.2 });
  shape(ctx, thorax, { stroke: pen.ink, width: 2, smooth: true });

  for (let i = 2; i < look.near.length; i++) near(i);

  paintFace(pen, tx, ty, look, toward);
  ctx.restore();
}
