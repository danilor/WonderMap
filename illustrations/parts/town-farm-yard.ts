import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, K, WOOD } from './settle-geom';
import type { Iso } from './settle-geom';
import { STRAW, isoBlock, logEnds, tool } from './town-farm-props';

/** Yard props in screen space: wheelbarrows, firewood, chopping blocks and watering cans. (x, y) is where they touch the ground. */

const SHADOW = '#1d160c';

export type Load = 'none' | 'soil' | 'hay' | 'logs';

function load(ctx: Ctx2D, kind: Load): void {
  if (kind === 'soil') {
    shape(ctx, [[-5.2, -10.4], [-2.8, -13.6], [1.8, -14.6], [5.2, -13.2], [6.8, -11.2]], { fill: '#6b4b30', stroke: INK, width: 0.8, smooth: true });
    ellipse(ctx, 0.4, -13, 3, 0.9, { fill: '#8a6a45' });
  } else if (kind === 'hay') {
    shape(ctx, [[-5.6, -10.4], [-4.6, -14], [-0.6, -16], [3.6, -14.6], [6.6, -11.2]], { fill: STRAW.base, stroke: INK, width: 0.8, smooth: true });
    for (const [x, y] of [[-3, -14], [0, -15.4], [3, -13.6], [-1, -12.2]] as const) line(ctx, [[x, y], [x + 1.4, y - 1.2]], STRAW.light, 0.6);
  } else if (kind === 'logs') {
    for (const [x, y] of [[-3.2, -12.4], [0.8, -12.8], [4.4, -12.2], [-1.2, -15.6], [2.6, -15.8]] as const) {
      dot(ctx, x, y, 2.5, INK);
      dot(ctx, x, y, 1.9, '#c9a06a');
      dot(ctx, x, y, 0.7, rgba('#6b4a2b', 0.8));
    }
  }
}

/** A one-wheeled barrow seen from the side; the wheel is on the `dir` side. */
export function wheelbarrow(ctx: Ctx2D, x: number, y: number, s: number, dir: 1 | -1, cargo: Load, color: string): void {
  const t = shades(color);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  softBlob(ctx, 0, 0.5, 13, 2.4, SHADOW, 0.3);
  line(ctx, [[-4, -5.6], [-12.6, -7]], INK, 2.3);
  line(ctx, [[-4, -5.6], [-12.6, -7]], WOOD.dark, 1.2);
  line(ctx, [[-10, -6.6], [-10.6, 0]], INK, 2);
  line(ctx, [[-10, -6.6], [-10.6, 0]], WOOD.base, 1);
  dot(ctx, 8.4, -3.8, 4.3, INK);
  dot(ctx, 8.4, -3.8, 3.5, '#3d3732');
  dot(ctx, 8.4, -3.8, 2.1, '#a2a4a5');
  dot(ctx, 8.4, -3.8, 0.8, INK);
  line(ctx, [[3.8, -7], [8.4, -3.8]], INK, 1.6);
  load(ctx, cargo);
  shape(ctx, [[-6.4, -10.2], [6.6, -11.2], [4.4, -4.8], [-3.6, -4.4]], { fill: linearGradient(ctx, -6, 0, 6, 0, [t.light, t.base, t.shade]), stroke: INK, width: 0.9 });
  line(ctx, [[-6.4, -10.2], [6.6, -11.2]], t.highlight, 0.9);
  line(ctx, [[-4.4, -6.6], [4.4, -7.2]], rgba(t.deep, 0.55), 0.6);
  line(ctx, [[-4.2, -5.6], [-12.2, -6.8]], INK, 2.3);
  line(ctx, [[-4.2, -5.6], [-12.2, -6.8]], WOOD.light, 1.2);
  ctx.restore();
}

/** Split logs piled against a wall, log ends facing -u. (u, v) is the corner nearest to the viewer, `len` runs along v. */
export function woodpile(ctx: Ctx2D, iso: Iso, u: number, v: number, len: number, rows: number, rand: Rng): void {
  const r = 1.9;
  const cols = Math.floor(len / (r * 2));
  const h = (rows - 1) * r * 1.75 + r * 2 + 0.8;
  const [x, y] = iso(u, v);
  softBlob(ctx, x + 3, y + 0.5, 8, 2.4, SHADOW, 0.3);
  isoBlock(ctx, x, y, 6, len, h, '#8a6a45', { top: '#a58355' });
  for (let k = 1; k < cols; k++) {
    const sx = x - k * r * 2 * K;
    const sy = y - h - k * r;
    line(ctx, [[sx, sy], [sx + 6 * K, sy - 3]], rgba(INK, 0.35), 0.5);
  }
  ctx.save();
  ctx.transform(K, 0.5, 0, 1, x - len * K, y - len / 2);
  logEnds(ctx, (len - cols * r * 2) / 2 + r, 0, cols, rows, r, rand);
  ctx.restore();
}

/** A tree stump for chopping, with an axe leaning on it. */
export function chopBlock(ctx: Ctx2D, x: number, y: number, r: number, h: number): void {
  const t = shades('#7b5a3a');
  softBlob(ctx, x + r * 0.5, y + 0.6, r * 1.5, r * 0.5, SHADOW, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - r, y - h);
  ctx.lineTo(x - r * 1.08, y);
  ctx.ellipse(x, y, r * 1.08, r * 0.46, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, y - h);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [t.light, t.base, t.deep]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  for (const k of [-0.5, 0, 0.5]) line(ctx, [[x + k * r, y - h + 1], [x + k * r * 1.05, y - 1]], rgba(t.deep, 0.6), 0.5);
  ellipse(ctx, x, y - h, r, r * 0.46, { fill: '#c9a06a', stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - h, r * 0.6, r * 0.27, { stroke: rgba('#6b4a2b', 0.6), width: 0.5 });
  ellipse(ctx, x - r * 0.15, y - h, r * 0.2, r * 0.1, { fill: rgba('#6b4a2b', 0.7) });
  tool(ctx, 'axe', x + r + 2.2, y + 0.4, h + 5, -0.55);
}

/** A metal watering can with a long spout. */
export function wateringCan(ctx: Ctx2D, x: number, y: number, s: number, color: string): void {
  const t = shades(color);
  softBlob(ctx, x + s, y + 0.4, s * 4.4, s * 1.1, SHADOW, 0.28);
  line(ctx, [[x + s * 2, y - s * 2], [x + s * 6.4, y - s * 6.2]], INK, s * 1.9);
  line(ctx, [[x + s * 2, y - s * 2], [x + s * 6.4, y - s * 6.2]], t.base, s * 0.9);
  ellipse(ctx, x + s * 6.6, y - s * 6.5, s * 1.6, s * 0.9, { fill: t.light, stroke: INK, width: 0.6, rotation: -0.8 });
  shape(ctx, [[x - s * 2.8, y - s * 4], [x - s * 1.2, y - s * 7], [x + s * 0.8, y - s * 7], [x + s * 1.8, y - s * 4.2]], { stroke: INK, width: s * 1.5, closed: false, smooth: true });
  shape(ctx, [[x - s * 2.8, y - s * 4], [x - s * 1.2, y - s * 7], [x + s * 0.8, y - s * 7], [x + s * 1.8, y - s * 4.2]], { stroke: t.shade, width: s * 0.7, closed: false, smooth: true });
  ctx.beginPath();
  ctx.moveTo(x - s * 2.8, y - s * 4.4);
  ctx.lineTo(x - s * 2.8, y - s * 0.3);
  ctx.ellipse(x, y - s * 0.3, s * 2.8, s * 1.2, 0, Math.PI, 0, true);
  ctx.lineTo(x + s * 2.8, y - s * 4.4);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - s * 2.8, 0, x + s * 2.8, 0, [t.light, t.base, t.shade]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ellipse(ctx, x, y - s * 4.4, s * 2.8, s * 1.2, { fill: t.highlight, stroke: INK, width: 0.8 });
  ellipse(ctx, x, y - s * 4.4, s * 1.8, s * 0.7, { fill: '#33414a' });
}
