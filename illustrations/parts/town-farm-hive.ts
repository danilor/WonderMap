import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, WOOD, masonry } from './settle-geom';
import { STRAW, isoBlock } from './town-farm-props';
import { post } from './town-farm-shell';

/** Bee hives of every kind. (x, y) is where they touch the ground; boxes and benches use the near bottom corner like `isoBlock`. */

const SHADOW = '#1d160c';

/** A straw skep: a coiled dome with an arched entrance. */
export function skep(ctx: Ctx2D, x: number, y: number, r: number, color: string = STRAW.base): void {
  const t = shades(color);
  const hh = r * 1.2;
  softBlob(ctx, x + r * 0.3, y + 0.5, r * 1.25, r * 0.4, SHADOW, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.bezierCurveTo(x - r * 1.05, y - hh * 0.8, x - r * 0.45, y - hh * 1.1, x, y - hh);
  ctx.bezierCurveTo(x + r * 0.45, y - hh * 1.1, x + r * 1.05, y - hh * 0.8, x + r, y);
  ctx.ellipse(x, y, r, r * 0.38, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.light, t.base, t.shade]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.strokeStyle = rgba(t.deep, 0.75);
  ctx.lineWidth = 0.55;
  for (let k = 1; k <= 4; k++) {
    const f = k / 5;
    const w = r * Math.sqrt(1 - f * f) * 0.98;
    ctx.beginPath();
    ctx.ellipse(x, y - hh * f, w, w * 0.38, 0, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - r * 0.27, y + r * 0.1);
  ctx.lineTo(x - r * 0.27, y - r * 0.24);
  ctx.quadraticCurveTo(x, y - r * 0.64, x + r * 0.27, y - r * 0.24);
  ctx.lineTo(x + r * 0.27, y + r * 0.1);
  ctx.closePath();
  ctx.fillStyle = '#241a10';
  ctx.fill();
  dot(ctx, x, y - hh, r * 0.2, INK);
  dot(ctx, x, y - hh, r * 0.13, t.light);
}

/** A thatched cap for a hive, `r` wide at the base. */
function cap(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  const t = shades(color);
  shape(ctx, [[x - r * 1.15, y], [x - r * 0.2, y - r * 1.15], [x + r * 0.2, y - r * 1.15], [x + r * 1.15, y]], { fill: linearGradient(ctx, x - r, 0, x + r, 0, [t.light, t.base, t.shade]), stroke: INK, width: 0.9 });
  ellipse(ctx, x, y, r * 1.15, r * 0.45, { fill: t.shade, stroke: INK, width: 0.9 });
  for (const k of [-0.6, -0.2, 0.2, 0.6]) line(ctx, [[x + k * r, y + r * 0.3], [x + k * r * 0.25, y - r * 1.05]], rgba(t.deep, 0.55), 0.5);
}

/** An upright hollow log with an entrance hole and a thatched cap. */
export function logHive(ctx: Ctx2D, x: number, y: number, r: number, h: number, capColor: string): void {
  const t = shades('#7b5a3a');
  softBlob(ctx, x + r * 0.5, y + 0.6, r * 1.5, r * 0.5, SHADOW, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - r, y - h);
  ctx.lineTo(x - r * 1.06, y);
  ctx.ellipse(x, y, r * 1.06, r * 0.45, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, y - h);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [t.light, t.base, t.deep]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  for (const k of [-0.6, -0.2, 0.3, 0.7]) line(ctx, [[x + k * r, y - h + 1], [x + k * r * 1.05, y]], rgba(t.deep, 0.6), 0.5);
  ellipse(ctx, x, y - h * 0.28, r * 0.28, r * 0.2, { fill: '#241a10', stroke: INK, width: 0.5 });
  ellipse(ctx, x, y - h * 0.28 + r * 0.2, r * 0.5, r * 0.12, { fill: WOOD.light, stroke: INK, width: 0.4 });
  cap(ctx, x, y - h, r * 1.05, capColor);
}

/** A pitched roof over a square footprint: the lit gable end and the shaded front slope. */
function gableLid(ctx: Ctx2D, x: number, y: number, w: number, rise: number, color: string): void {
  const t = shades(color);
  const F: Vec2 = [x, y];
  const R: Vec2 = [x + w * K, y - w / 2];
  const L: Vec2 = [x - w * K, y - w / 2];
  const m1: Vec2 = [(F[0] + L[0]) / 2, (F[1] + L[1]) / 2 - rise];
  const m2: Vec2 = [m1[0] + w * K, m1[1] - w / 2];
  shape(ctx, [F, L, m1], { fill: t.light, stroke: INK, width: 0.9 });
  shape(ctx, [F, R, m2, m1], { fill: linearGradient(ctx, F[0], 0, R[0], 0, [t.shade, t.deep]), stroke: INK, width: 0.9 });
}

export interface BoxHive {
  w: number;
  supers: number;
  body: string;
  lid: string;
  wood: string;
}

/** A modern hive: a base board, stacked boxes with an entrance slot, and a pitched lid. */
export function boxHive(ctx: Ctx2D, x: number, y: number, o: BoxHive): void {
  const { w } = o;
  const sh = 5.2;
  softBlob(ctx, x + w * 0.2, y - w * 0.3, w * 1.2, w * 0.55, SHADOW, 0.28);
  isoBlock(ctx, x, y + 0.8, w + 1.6, w + 1.6, 2.2, o.wood, { top: shades(o.wood).light });
  let yy = y - 2.2;
  for (let i = 0; i < o.supers; i++) {
    isoBlock(ctx, x, yy, w, w, sh, o.body, { top: shades(o.body).highlight });
    yy -= sh;
  }
  ctx.save();
  ctx.transform(K, -0.5, 0, 1, x, y - 2.2);
  ctx.fillStyle = '#241a10';
  ctx.fillRect(w * 0.2, -2.6, w * 0.6, 1.2);
  ctx.fillStyle = shades(o.wood).base;
  ctx.fillRect(w * 0.14, -1.4, w * 0.72, 0.8);
  ctx.restore();
  isoBlock(ctx, x, yy + 0.4, w + 0.8, w + 0.8, 1.6, o.lid);
  gableLid(ctx, x, yy - 1.2, w + 0.8, 2.6, o.lid);
}

/** A bench with four legs. */
export function bench(ctx: Ctx2D, x: number, y: number, len: number, depth: number, height: number, wood: string): void {
  const t = shades(wood);
  const legs: Vec2[] = [[x - depth * K + 1.2, y - depth / 2 + 0.5], [x + len * K - 1.2, y - len / 2 + 0.5], [x + (len - depth) * K, y - (len + depth) / 2 + 1.6], [x + 1, y - 1]];
  softBlob(ctx, x + len * K * 0.5 + 3, y - len * 0.25 + 1, len * 0.6, depth * 0.55, SHADOW, 0.3);
  for (const [lx, ly] of legs.sort((p, q) => p[1] - q[1])) post(ctx, lx, ly, height, 2, t.shade);
  isoBlock(ctx, x, y - height, len, depth, 1.8, wood, { top: t.light });
}

/** A low stone wall with arched niches, each holding a skep. */
export function beeWall(ctx: Ctx2D, x: number, y: number, len: number, depth: number, hgt: number, stone: string, rand: Rng): void {
  const t = shades(stone);
  softBlob(ctx, x + len * K * 0.5 + 3, y - len * 0.25 + 1, len * 0.62, depth * 0.55, SHADOW, 0.3);
  isoBlock(ctx, x, y, len, depth, hgt, stone, { top: t.light });
  ctx.save();
  ctx.transform(K, -0.5, 0, -1, x, y);
  ctx.beginPath();
  ctx.rect(0, 0, len, hgt);
  ctx.clip();
  masonry(ctx, len, hgt, t.deep, rand, { row: 3.6, block: 6.4, alpha: 0.4 });
  ctx.restore();
  ctx.save();
  ctx.transform(K, -0.5, 0, 1, x, y);
  const n = Math.floor(len / 11);
  for (let i = 0; i < n; i++) {
    const nx = (i + 0.5) * (len / n) - 4.4;
    ctx.beginPath();
    ctx.moveTo(nx - 0.8, 0);
    ctx.lineTo(nx - 0.8, -hgt * 0.5);
    ctx.quadraticCurveTo(nx + 4.4, -hgt * 0.5 - 7.6, nx + 9.6, -hgt * 0.5);
    ctx.lineTo(nx + 9.6, 0);
    ctx.closePath();
    ctx.fillStyle = '#1f160e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    skep(ctx, nx + 4.4, -0.6, 3.4);
  }
  ctx.restore();
}
