import { mix, rgba } from '../kit/colors';
import { dot, line, linearGradient, shades } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { mossPatch } from './town-props';

/** Carved and cast figures: statues, angels, finials. Shapes are polygons merged into one silhouette, shaded from the left. */

export type Poly = Vec2[];

export interface Carved {
  path: Path2D;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function blobPoly(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 14): Poly {
  const out: Poly = [];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    out.push([cx + px * c - py * s, cy + px * s + py * c]);
  }
  return out;
}

/** A tapered capsule from `a` (width `w0`) to `b` (width `w1`). */
export function limbPoly(a: Vec2, b: Vec2, w0: number, w1: number): Poly {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const out: Poly = [];
  const cap = (p: Vec2, r: number, from: number): void => {
    for (let i = 0; i <= 4; i++) {
      const th = from + (i / 4) * Math.PI;
      const ca = Math.cos(th);
      const sa = Math.sin(th);
      out.push([p[0] + (nx * ca + (dx / l) * sa) * r, p[1] + (ny * ca + (dy / l) * sa) * r]);
    }
  };
  cap(b, w1 / 2, 0);
  cap(a, w0 / 2, Math.PI);
  return out;
}

function area(p: readonly Vec2[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length]!;
    a += p[i]![0] * q[1] - q[0] * p[i]![1];
  }
  return a;
}

export interface CarveOpts {
  color: string;
  inkW?: number;
}

/** Fills several polygons as one shape with a single ink outline and a left-to-right gradient. */
export function carve(ctx: Ctx2D, parts: readonly Poly[], o: CarveOpts): Carved {
  const path = new Path2D();
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const part of parts) {
    const p = area(part) < 0 ? [...part].reverse() : part;
    p.forEach(([x, y], i) => {
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    });
    path.closePath();
  }
  const t = shades(o.color);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = (o.inkW ?? 1) * 2;
  ctx.stroke(path);
  ctx.fillStyle = linearGradient(ctx, x0, y0 + (y1 - y0) * 0.1, x1, y1, [[0, t.light], [0.35, mix(t.light, t.base, 0.6)], [0.7, t.base], [1, t.shade]]);
  ctx.fill(path);
  ctx.restore();
  return { path, x0, y0, x1, y1 };
}

/** Runs `fn` clipped to a carved silhouette. */
export function within(ctx: Ctx2D, c: Carved, fn: () => void): void {
  ctx.save();
  ctx.clip(c.path);
  fn();
  ctx.restore();
}

/** Weathering for a carved shape: moss in the low parts, verdigris streaks and a few stains. */
export function weather(ctx: Ctx2D, rand: Rng, c: Carved, color: string, moss: number, patina = 0): void {
  const t = shades(color);
  within(ctx, c, () => {
    const w = c.x1 - c.x0;
    const h = c.y1 - c.y0;
    for (let i = 0; i < Math.round(moss * 5); i++) mossPatch(ctx, rand, c.x0 + rand.range(0, w), c.y0 + h * rand.range(0.5, 1), rand.range(1.6, 3.4), rand.range(1, 2));
    for (let i = 0; i < Math.round(patina * 7); i++) {
      ctx.fillStyle = rgba('#6aa493', rand.range(0.3, 0.55));
      ctx.fillRect(c.x0 + rand.range(0, w), c.y0 + rand.range(0, h * 0.8), rand.range(0.6, 1.6), rand.range(2, 5));
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = rgba(t.deep, 0.16);
      ctx.fillRect(c.x0 + rand.range(0, w), c.y0 + rand.range(0, h), rand.range(1, 2.4), rand.range(0.6, 1.2));
    }
  });
}

export type FigureKind = 'scholar' | 'queen' | 'monk' | 'soldier' | 'angel' | 'maiden' | 'king' | 'hero';

export interface FigureOpts {
  kind: FigureKind;
  /** Centre of the feet. */
  x: number;
  y: number;
  /** Body height, feet to the top of the head. */
  h: number;
  color: string;
  rand: Rng;
  moss?: number;
  patina?: number;
}

/** A standing statue seen from the front. King, hero and soldier stretch above `h` with a sword or a spear. */
export function figure(ctx: Ctx2D, o: FigureOpts): void {
  const { x, y, h, kind } = o;
  const P = (u: number, v: number): Vec2 => [x + u * h, y + v * h];
  const poly = (...pts: Array<[number, number]>): Poly => pts.map(([u, v]) => P(u, v));
  const limb = (a: [number, number], b: [number, number], w0 = 0.085, w1 = 0.075): Poly => limbPoly(P(...a), P(...b), h * w0, h * w1);
  const hand = (u: number, v: number, r = 0.045): Poly => blobPoly(...P(u, v), h * r, h * r, 0, 8);
  const t = shades(o.color);
  const robed = kind !== 'soldier' && kind !== 'hero';
  const fold = rgba(t.deep, 0.5);
  const hl = rgba(t.highlight, 0.6);
  const deep = mix(o.color, '#2a2015', 0.3);
  const back: Poly[] = [];
  const body: Poly[] = [];
  const arms: Poly[] = [];
  const held: Poly[] = [];
  const w = kind === 'queen' || kind === 'maiden' ? 0.23 : kind === 'angel' || kind === 'monk' ? 0.205 : 0.185;

  if (kind === 'angel') {
    for (const sx of [-1, 1]) {
      back.push(poly([sx * 0.06, -0.74], [sx * 0.2, -0.99], [sx * 0.36, -1.08], [sx * 0.46, -0.98], [sx * 0.42, -0.88], [sx * 0.48, -0.78], [sx * 0.4, -0.7], [sx * 0.42, -0.58], [sx * 0.28, -0.62], [sx * 0.12, -0.58]));
    }
  }
  if (kind === 'king' || kind === 'hero') back.push(poly([-0.12, -0.78], [0.15, -0.8], [0.3, -0.48], [0.35, -0.02], [0.18, -0.1], [0.05, -0.06], [-0.1, -0.4]));
  if (kind === 'queen') back.push(poly([-0.1, -0.97], [0.1, -0.97], [0.17, -0.7], [0.2, -0.45], [-0.2, -0.45], [-0.17, -0.7]));

  if (robed) {
    body.push(poly([-w, 0], [-w * 0.5, 0.016], [w * 0.5, 0.016], [w, 0], [w * 0.74, -0.26], [0.125, -0.5], [0.1, -0.58], [-0.1, -0.58], [-0.125, -0.5], [-w * 0.74, -0.26]));
  } else {
    const st = kind === 'hero' ? 0.105 : 0.07;
    body.push(poly([-0.14, -0.3], [-0.12, -0.58], [0.12, -0.58], [0.14, -0.3]));
    body.push(limb([-st * 0.6, -0.32], [-st, -0.03], 0.115, 0.09), limb([st * 0.6, -0.32], [st, -0.03], 0.115, 0.09));
    body.push(poly([-st - 0.07, 0], [-st + 0.06, 0], [-st + 0.06, -0.05], [-st - 0.06, -0.06]), poly([st - 0.06, 0], [st + 0.07, 0], [st + 0.06, -0.06], [st - 0.06, -0.05]));
  }
  body.push(poly([-0.105, -0.55], [-0.165, -0.7], [-0.135, -0.775], [-0.05, -0.8], [0.05, -0.8], [0.135, -0.775], [0.165, -0.7], [0.105, -0.55]));
  body.push(poly([-0.035, -0.79], [-0.035, -0.84], [0.035, -0.84], [0.035, -0.79]));
  body.push(blobPoly(...P(0, -0.91), h * 0.09, h * 0.094, 0, 14));

  switch (kind) {
    case 'scholar':
      body.push(blobPoly(...P(0.015, -0.985), h * 0.11, h * 0.04, 0.08, 10), poly([-0.07, -0.98], [-0.05, -1.04], [0.06, -1.04], [0.085, -0.98]));
      arms.push(limb([-0.155, -0.74], [-0.15, -0.58]), limb([-0.15, -0.58], [-0.035, -0.62], 0.075, 0.065), hand(-0.03, -0.62));
      arms.push(limb([0.155, -0.74], [0.15, -0.58]), limb([0.15, -0.58], [0.035, -0.62], 0.075, 0.065), hand(0.03, -0.62));
      held.push(poly([-0.095, -0.74], [0.085, -0.72], [0.085, -0.57], [-0.095, -0.59]));
      break;
    case 'queen':
      body.push(poly([-0.075, -0.975], [-0.075, -1.06], [-0.035, -1.01], [0, -1.08], [0.035, -1.01], [0.075, -1.06], [0.075, -0.975]));
      arms.push(limb([-0.155, -0.74], [-0.18, -0.58]), limb([-0.18, -0.58], [-0.05, -0.55], 0.075, 0.065), hand(-0.045, -0.55));
      arms.push(limb([0.155, -0.74], [0.2, -0.62]), limb([0.2, -0.62], [0.215, -0.74], 0.075, 0.065), hand(0.215, -0.745));
      held.push(limbPoly(P(0.215, -0.4), P(0.215, -1.0), h * 0.03, h * 0.025), blobPoly(...P(0.215, -1.04), h * 0.05, h * 0.05, 0, 10));
      break;
    case 'king':
      body.push(poly([-0.08, -0.975], [-0.08, -1.07], [-0.04, -1.02], [0, -1.09], [0.04, -1.02], [0.08, -1.07], [0.08, -0.975]));
      arms.push(limb([-0.155, -0.74], [-0.19, -0.6]), limb([-0.19, -0.6], [-0.09, -0.52], 0.075, 0.065), hand(-0.08, -0.52));
      arms.push(limb([0.155, -0.74], [0.21, -0.64]), limb([0.21, -0.64], [0.22, -0.74], 0.075, 0.065), hand(0.22, -0.745));
      held.push(limbPoly(P(0.22, -0.66), P(0.22, -1.22), h * 0.04, h * 0.02), limbPoly(P(0.15, -0.74), P(0.29, -0.74), h * 0.03, h * 0.03));
      break;
    case 'monk':
      body.push(blobPoly(...P(0, -0.915), h * 0.12, h * 0.12, 0, 14), poly([-0.17, -0.76], [-0.1, -0.86], [0.1, -0.86], [0.17, -0.76], [0, -0.66]));
      arms.push(limb([-0.16, -0.75], [-0.16, -0.6], 0.11, 0.1), limb([-0.16, -0.6], [-0.03, -0.64], 0.095, 0.075), hand(-0.02, -0.64));
      arms.push(limb([0.16, -0.75], [0.16, -0.6], 0.11, 0.1), limb([0.16, -0.6], [0.03, -0.64], 0.095, 0.075), hand(0.02, -0.64));
      held.push(limbPoly(P(0.25, 0.01), P(0.25, -1.05), h * 0.03, h * 0.026), blobPoly(...P(0.25, -1.07), h * 0.04, h * 0.04, 0, 8));
      break;
    case 'soldier':
      body.push(poly([-0.1, -0.935], [-0.09, -1.0], [0.09, -1.0], [0.1, -0.935]), poly([-0.03, -1.0], [0.03, -1.0], [0.07, -1.08], [-0.07, -1.07]));
      arms.push(limb([-0.16, -0.75], [-0.2, -0.58]), hand(-0.2, -0.56));
      arms.push(limb([0.16, -0.75], [0.2, -0.6]), hand(0.205, -0.58));
      held.push(limbPoly(P(0.205, 0.02), P(0.205, -1.25), h * 0.03, h * 0.022), poly([0.17, -1.25], [0.24, -1.25], [0.205, -1.38]), blobPoly(...P(-0.205, -0.5), h * 0.1, h * 0.14, 0, 12));
      break;
    case 'hero':
      body.push(blobPoly(...P(0.005, -0.975), h * 0.105, h * 0.085, 0, 12), poly([-0.03, -1.03], [0.04, -1.06], [-0.07, -1.1], [-0.15, -1.07], [-0.12, -1.02]));
      arms.push(limb([-0.16, -0.75], [-0.22, -0.6]), limb([-0.22, -0.6], [-0.12, -0.52], 0.08, 0.07), hand(-0.11, -0.52));
      arms.push(limb([0.16, -0.77], [0.25, -0.9]), hand(0.265, -0.94));
      held.push(limbPoly(P(0.265, -0.9), P(0.28, -1.34), h * 0.04, h * 0.014), limbPoly(P(0.2, -0.945), P(0.34, -0.925), h * 0.03, h * 0.03));
      break;
    case 'angel':
      body.push(blobPoly(...P(0, -0.965), h * 0.1, h * 0.06, 0, 10));
      arms.push(limb([-0.155, -0.74], [-0.15, -0.6]), limb([-0.15, -0.6], [-0.02, -0.67], 0.075, 0.065), hand(-0.015, -0.67));
      arms.push(limb([0.155, -0.74], [0.15, -0.6]), limb([0.15, -0.6], [0.02, -0.67], 0.075, 0.065), hand(0.015, -0.67));
      break;
    case 'maiden':
      body.push(blobPoly(...P(0, -0.995), h * 0.045, h * 0.045, 0, 8), blobPoly(...P(0, -0.95), h * 0.1, h * 0.07, 0, 10));
      arms.push(limb([-0.155, -0.74], [-0.21, -0.55]), limb([-0.21, -0.55], [-0.14, -0.36], 0.075, 0.065), hand(-0.14, -0.35));
      arms.push(limb([0.155, -0.74], [0.235, -0.87]), limb([0.235, -0.87], [0.2, -1.0], 0.07, 0.06), hand(0.19, -1.0));
      held.push(blobPoly(...P(0.17, -1.07), h * 0.065, h * 0.085, 0.25, 12), poly([0.12, -1.13], [0.2, -1.13], [0.185, -1.17], [0.135, -1.17]));
      break;
  }

  if (back.length) {
    const wings = carve(ctx, back, { color: kind === 'angel' ? mix(o.color, '#ffffff', 0.1) : deep, inkW: 0.85 });
    if (kind === 'angel') {
      within(ctx, wings, () => {
        for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) line(ctx, [P(sx * 0.1, -0.72), P(sx * (0.2 + i * 0.045), -0.9 + i * 0.05)], rgba(t.deep, 0.4), 0.5);
      });
    }
  }
  const main = carve(ctx, body, { color: o.color, inkW: 0.85 });
  within(ctx, main, () => {
    if (robed) {
      for (let i = 0; i < 6; i++) {
        const u = -w * 0.75 + (w * 1.5 * i) / 5;
        line(ctx, [P(u * 0.5, -0.56), P(u * 0.82, -0.28), P(u * 1.05, -0.03)], fold, 0.55, { smooth: true });
        line(ctx, [P(u * 0.5 + 0.02, -0.56), P(u * 0.82 + 0.022, -0.28), P(u * 1.05 + 0.02, -0.03)], hl, 0.4, { smooth: true });
      }
    } else {
      line(ctx, [P(-0.13, -0.56), P(0.13, -0.56)], fold, 0.8);
      line(ctx, [P(0, -0.32), P(0, -0.05)], fold, 0.5);
      line(ctx, [P(-0.1, -0.7), P(0.1, -0.7)], fold, 0.5);
    }
    line(ctx, [P(-0.1, -0.57), P(0.1, -0.57)], fold, 0.9);
  });
  const sleeves = carve(ctx, arms, { color: o.color, inkW: 0.85 });
  within(ctx, sleeves, () => {
    line(ctx, [P(-0.16, -0.6), P(-0.12, -0.6)], fold, 0.45);
    line(ctx, [P(0.12, -0.6), P(0.16, -0.6)], fold, 0.45);
  });
  if (held.length) {
    const item = carve(ctx, held, { color: kind === 'scholar' ? deep : mix(o.color, '#2a2015', 0.12), inkW: 0.85 });
    if (kind === 'scholar') within(ctx, item, () => line(ctx, [P(0, -0.73), P(0, -0.58)], rgba(t.highlight, 0.5), 0.5));
  }
  for (const sx of [-1, 1]) dot(ctx, x + sx * 0.032 * h, y - 0.915 * h, Math.max(0.35, h * 0.008), rgba(t.deep, 0.85));
  weather(ctx, o.rand, main, o.color, o.moss ?? 0, o.patina ?? 0);
}

/** A dolphin standing on its tail: a fountain statuette. Returns the position of its mouth, where a jet should start. */
export function dolphin(ctx: Ctx2D, x: number, y: number, h: number, color: string): Vec2 {
  const P = (u: number, v: number): Vec2 => [x + u * h, y + v * h];
  const spine: Vec2[] = [P(0.14, -0.1), P(0.23, -0.32), P(0.17, -0.56), P(0, -0.76), P(-0.17, -0.87)];
  const widths = [0.1, 0.17, 0.2, 0.19, 0.15];
  const parts: Poly[] = [];
  for (let i = 0; i < spine.length - 1; i++) parts.push(limbPoly(spine[i]!, spine[i + 1]!, h * widths[i]!, h * widths[i + 1]!));
  parts.push(
    limbPoly(P(-0.17, -0.87), P(-0.36, -0.93), h * 0.11, h * 0.05),
    [P(0.14, -0.12), P(-0.06, 0), P(0.0, -0.1)],
    [P(0.14, -0.12), P(0.34, -0.01), P(0.28, -0.1)],
    [P(0.3, -0.5), P(0.5, -0.4), P(0.34, -0.3)],
    [P(0.1, -0.5), P(-0.04, -0.4), P(0.12, -0.36)],
  );
  const body = carve(ctx, parts, { color, inkW: 0.85 });
  within(ctx, body, () => {
    line(ctx, [P(0.0, -0.45), P(-0.05, -0.62), P(-0.15, -0.78)], rgba(shades(color).highlight, 0.55), 0.6, { smooth: true });
    line(ctx, [P(0.26, -0.45), P(0.26, -0.25), P(0.2, -0.12)], rgba(shades(color).deep, 0.4), 0.6, { smooth: true });
  });
  dot(ctx, ...P(-0.2, -0.9), Math.max(0.4, h * 0.017), INK);
  return P(-0.36, -0.93);
}

/** An urn finial with handles. */
export function urn(ctx: Ctx2D, x: number, y: number, h: number, color: string): void {
  const P = (u: number, v: number): Vec2 => [x + u * h, y + v * h];
  carve(ctx, [
    [P(-0.22, 0), P(0.22, 0), P(0.18, -0.1), P(-0.18, -0.1)],
    [P(-0.1, -0.1), P(0.1, -0.1), P(0.3, -0.45), P(0.27, -0.7), P(-0.27, -0.7), P(-0.3, -0.45)],
    [P(-0.17, -0.7), P(0.17, -0.7), P(0.22, -0.82), P(-0.22, -0.82)],
    [P(-0.4, -0.55), P(-0.28, -0.6), P(-0.28, -0.45), P(-0.38, -0.4)],
    [P(0.4, -0.55), P(0.28, -0.6), P(0.28, -0.45), P(0.38, -0.4)],
  ], { color });
  line(ctx, [P(-0.2, -0.45), P(0.2, -0.45)], rgba(shades(color).deep, 0.4), 0.5);
}

/** A sphere with a bright highlight, for finials and orbs. */
export function orb(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  const t = shades(color);
  dot(ctx, x, y, r + 0.9, INK);
  dot(ctx, x, y, r, t.base);
  dot(ctx, x - r * 0.15, y - r * 0.15, r * 0.7, t.light);
  dot(ctx, x - r * 0.35, y - r * 0.4, r * 0.28, t.highlight);
}

/** A heraldic eagle with spread wings, front view, head turned to the side. `w` is the wingspan. */
export function eagle(ctx: Ctx2D, x: number, y: number, w: number, color: string): void {
  const P = (u: number, v: number): Vec2 => [x + u * w, y + v * w];
  const wing = (sx: number): Poly =>
    [[0.07, -0.52], [0.2, -0.7], [0.36, -0.8], [0.52, -0.74], [0.45, -0.66], [0.5, -0.58], [0.41, -0.55], [0.45, -0.44], [0.35, -0.44], [0.37, -0.32], [0.26, -0.37], [0.22, -0.26], [0.12, -0.34]]
      .map(([u, v]) => P(sx * u!, v!));
  const parts: Poly[] = [
    wing(-1),
    wing(1),
    blobPoly(...P(0, -0.36), w * 0.115, w * 0.23, 0, 12),
    [P(-0.09, -0.16), P(-0.15, 0.03), P(-0.07, -0.01), P(0, 0.05), P(0.07, -0.01), P(0.15, 0.03), P(0.09, -0.16)],
    blobPoly(...P(0.01, -0.66), w * 0.075, w * 0.075, 0, 10),
    [P(0.05, -0.68), P(0.17, -0.63), P(0.06, -0.6)],
  ];
  const body = carve(ctx, parts, { color, inkW: 0.85 });
  within(ctx, body, () => {
    const t = shades(color);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) line(ctx, [P(sx * 0.12, -0.5), P(sx * (0.3 + i * 0.05), -0.74 + i * 0.1)], rgba(t.deep, 0.38), 0.45);
    line(ctx, [P(-0.06, -0.45), P(-0.03, -0.2)], rgba(t.highlight, 0.45), 0.5);
  });
  dot(ctx, ...P(0.035, -0.675), Math.max(0.35, w * 0.012), INK);
}
