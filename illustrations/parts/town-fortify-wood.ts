import { lighten, mix, rgba } from '../kit/colors';
import { linearGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { INK } from './settle-geom';
import { TIMBER } from './town-fortify-detail';

/** Timber work: logs, palisades, planks, ladders, braces, chains. */

export interface Wood {
  light: string;
  base: string;
  dark: string;
}

export const WOODS = {
  oak: TIMBER,
  grey: { light: '#b4a68d', base: '#8c7d67', dark: '#5f5342' },
  dark: { light: '#8d6b49', base: '#6a4b31', dark: '#43301f' },
  pale: { light: '#dcb982', base: '#b88b57', dark: '#85623b' },
} as const satisfies Record<string, Wood>;

export function darkWood(w: Wood): Wood {
  return { light: mix(w.light, w.dark, 0.45), base: mix(w.base, w.dark, 0.5), dark: mix(w.dark, '#1d160c', 0.4) };
}

export interface LogOptions {
  /** Height of a sharpened point; 0 gives a flat cut end. */
  tip?: number;
  /** Sideways offset of the point. */
  lean?: number;
}

/** An upright log from `yBottom` up to `yTop`, lit on the left. */
export function log(ctx: Ctx2D, x: number, yBottom: number, yTop: number, w: number, wood: Wood, o: LogOptions = {}): void {
  const tip = o.tip ?? 0;
  const left = x - w / 2;
  const right = x + w / 2;
  const body = new Path2D();
  body.moveTo(left, yBottom);
  body.lineTo(left, yTop + tip);
  if (tip > 0) body.lineTo(x + (o.lean ?? 0), yTop);
  else body.lineTo(left, yTop);
  if (tip <= 0) body.lineTo(right, yTop);
  body.lineTo(right, yTop + tip);
  body.lineTo(right, yBottom);
  body.closePath();
  ctx.fillStyle = linearGradient(ctx, left, 0, right, 0, [[0, wood.light], [0.4, wood.base], [1, wood.dark]]);
  ctx.fill(body);
  ctx.strokeStyle = rgba(wood.dark, 0.5);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.14, yBottom);
  ctx.lineTo(x - w * 0.14, yTop + tip + 1);
  ctx.stroke();
  if (tip > 0) {
    ctx.fillStyle = rgba(wood.light, 0.5);
    ctx.beginPath();
    ctx.moveTo(left, yTop + tip);
    ctx.lineTo(x + (o.lean ?? 0), yTop);
    ctx.lineTo(x + (o.lean ?? 0), yTop + tip);
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = INK;
  ctx.stroke(body);
  if (tip <= 0) {
    ctx.beginPath();
    ctx.ellipse(x, yTop, w / 2, Math.max(1, w * 0.25), 0, 0, TAU);
    ctx.fillStyle = lighten(wood.light, 0.06);
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

/** A horizontal rail or beam between two points at the same height. */
export function rail(ctx: Ctx2D, x0: number, x1: number, y: number, t: number, wood: Wood): void {
  ctx.fillStyle = linearGradient(ctx, 0, y - t / 2, 0, y + t / 2, [wood.light, wood.base, wood.dark]);
  ctx.fillRect(x0, y - t / 2, x1 - x0, t);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x0, y - t / 2, x1 - x0, t);
}

/** A slanted brace or beam of thickness `t`. */
export function beam(ctx: Ctx2D, x0: number, y0: number, x1: number, y1: number, t: number, wood: Wood): void {
  ctx.save();
  ctx.lineCap = 'butt';
  const line = (dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + dy);
    ctx.lineTo(x1, y1 + dy);
    ctx.stroke();
  };
  ctx.strokeStyle = INK;
  ctx.lineWidth = t + 1.6;
  line(0);
  ctx.strokeStyle = wood.base;
  ctx.lineWidth = t;
  line(0);
  ctx.strokeStyle = rgba(wood.light, 0.75);
  ctx.lineWidth = t * 0.3;
  line(-t * 0.22);
  ctx.restore();
}

export interface PalisadeOptions {
  w?: number;
  tip?: number;
  jitter?: number;
  /** Heights above the foot of the horizontal rails that bind the logs. */
  rails?: readonly number[];
  /** No logs between these two x values (a door or a ladder). */
  gap?: readonly [number, number];
}

/** A row of sharpened logs standing on `yBase`, about `h` tall, with binding rails. */
export function palisade(ctx: Ctx2D, x0: number, x1: number, yBase: number, h: number, wood: Wood, rand: Rng, o: PalisadeOptions = {}): void {
  const n = Math.max(2, Math.round((x1 - x0) / (o.w ?? 5.2)));
  const w = (x1 - x0) / n;
  const inGap = (a: number, b: number) => !!o.gap && b > o.gap[0] && a < o.gap[1];
  for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * w;
    if (inGap(cx - w / 2, cx + w / 2)) continue;
    log(ctx, cx, yBase, yBase - h - rand.range(-1, 1) * (o.jitter ?? 2.5), w + 0.4, wood, { tip: o.tip ?? 4.2, lean: rand.range(-0.5, 0.5) });
  }
  for (const z of o.rails ?? []) {
    if (!o.gap) rail(ctx, x0, x1, yBase - z, 2.6, wood);
    else {
      if (o.gap[0] > x0) rail(ctx, x0, Math.min(x1, o.gap[0]), yBase - z, 2.6, wood);
      if (o.gap[1] < x1) rail(ctx, Math.max(x0, o.gap[1]), x1, yBase - z, 2.6, wood);
    }
  }
}

/** A wall of vertical boards. */
export function plankWall(ctx: Ctx2D, x0: number, x1: number, yBase: number, h: number, wood: Wood, rand: Rng, boardW = 5.4): void {
  const n = Math.max(2, Math.round((x1 - x0) / boardW));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = mix(wood.base, rand.chance(0.5) ? wood.light : wood.dark, rand.range(0.05, 0.4));
    ctx.fillRect(x0 + i * w, yBase - h, w, h);
  }
  ctx.fillStyle = linearGradient(ctx, x0, 0, x1, 0, [[0, rgba(wood.light, 0.3)], [1, rgba(wood.dark, 0.34)]]);
  ctx.fillRect(x0, yBase - h, x1 - x0, h);
  ctx.strokeStyle = rgba(wood.dark, 0.7);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    ctx.moveTo(x0 + i * w, yBase - h);
    ctx.lineTo(x0 + i * w, yBase);
  }
  ctx.stroke();
  ctx.fillStyle = linearGradient(ctx, 0, yBase - 8, 0, yBase, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.22)]]);
  ctx.fillRect(x0, yBase - 8, x1 - x0, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, yBase - h, x1 - x0, h);
}

/** A horizontal floor seen from above: boards running along x, `depth` px deep above the front edge `yFront`. */
export function plankDeck(ctx: Ctx2D, x0: number, x1: number, yFront: number, depth: number, wood: Wood, rand: Rng): void {
  ctx.fillStyle = linearGradient(ctx, 0, yFront - depth, 0, yFront, [lighten(wood.light, 0.1), wood.light]);
  ctx.fillRect(x0, yFront - depth, x1 - x0, depth);
  ctx.strokeStyle = rgba(wood.dark, 0.55);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let y = yFront - 3.4; y > yFront - depth + 1; y -= 3.4) {
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    for (let x = x0 + rand.range(4, 14); x < x1 - 2; x += rand.range(12, 26)) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 3.4);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(x0, yFront - depth, x1 - x0, depth);
}

/** A ladder of width `w` standing on `yBase`, `h` tall. */
export function ladder(ctx: Ctx2D, x: number, yBase: number, h: number, w: number, wood: Wood): void {
  ctx.lineCap = 'butt';
  const rungs = new Path2D();
  for (let z = 5; z < h - 2; z += 6.4) {
    rungs.moveTo(x - w / 2, yBase - z);
    rungs.lineTo(x + w / 2, yBase - z);
  }
  const rails = new Path2D();
  for (const side of [-1, 1]) {
    rails.moveTo(x + (side * w) / 2, yBase);
    rails.lineTo(x + (side * w) / 2, yBase - h);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke(rails);
  ctx.lineWidth = 2.6;
  ctx.stroke(rungs);
  ctx.strokeStyle = wood.base;
  ctx.lineWidth = 1.8;
  ctx.stroke(rails);
  ctx.strokeStyle = wood.light;
  ctx.lineWidth = 1.2;
  ctx.stroke(rungs);
}

/** A chain of iron links hanging along a line, with an optional sag. */
export function chain(ctx: Ctx2D, x0: number, y0: number, x1: number, y1: number, sag = 0, link = 2.4): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(2, Math.round(len / (link * 1.5)));
  const at = (t: number): [number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
  const links: Array<[number, number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [px, py] = at(t);
    const [qx, qy] = at(Math.min(1, t + 0.03));
    const [sx, sy] = at(Math.max(0, t - 0.03));
    links.push([px, py, Math.atan2(qy - sy, qx - sx)]);
  }
  ctx.lineCap = 'round';
  for (const pass of [0, 1]) {
    ctx.lineWidth = pass ? 1 : 2.2;
    ctx.strokeStyle = pass ? '#9a948a' : INK;
    ctx.beginPath();
    links.forEach(([px, py, a], i) => {
      const ry = i % 2 ? link * 0.34 : link * 0.62;
      ctx.moveTo(px + Math.cos(a) * link * 0.8, py + Math.sin(a) * link * 0.8);
      ctx.ellipse(px, py, link * 0.8, ry, a, 0, TAU);
    });
    ctx.stroke();
  }
}

/** A bronze bell on a short rope; (x, y) is where the rope is tied. */
export function bell(ctx: Ctx2D, x: number, y: number, s = 1): void {
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 4 * s);
  ctx.stroke();
  const body = new Path2D();
  body.moveTo(x - 2.2 * s, y + 4 * s);
  body.lineTo(x + 2.2 * s, y + 4 * s);
  body.quadraticCurveTo(x + 3 * s, y + 9 * s, x + 5.4 * s, y + 12 * s);
  body.lineTo(x - 5.4 * s, y + 12 * s);
  body.quadraticCurveTo(x - 3 * s, y + 9 * s, x - 2.2 * s, y + 4 * s);
  body.closePath();
  ctx.fillStyle = linearGradient(ctx, x - 5.4 * s, 0, x + 5.4 * s, 0, ['#e3b64e', '#c79a3a', '#8a6521']);
  ctx.fill(body);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ctx.fillStyle = '#3b342c';
  ctx.beginPath();
  ctx.arc(x, y + 13.2 * s, 1.1 * s, 0, TAU);
  ctx.fill();
}
