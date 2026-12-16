import { rgba } from '../kit/colors';
import { dot, ellipse, line, radialGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Bounds } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, paintPoly, tube } from './creature-fiend-paint';

/** Wood and leaves of the treant: bark texture, lobed crowns, leaves, twig hands, hanging strands and acorns. */

const SNOW = '#f6f9ff';

/** Furrows, ridges and knots of bark over a part `b` whose grain runs along `angle`: paint it inside a clipped part. */
export function barkMarks(ctx: Ctx2D, rand: Rng, b: Bounds, color: string, angle = Math.PI / 2): void {
  const t = shades(color);
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const sway = (): number => rand.range(-1.5, 1.5);
  for (let i = 0, n = Math.max(4, Math.round((b.w + b.h) / 4.5)); i < n; i++) {
    const x = rand.range(b.minX, b.maxX);
    const y = rand.range(b.minY, b.maxY);
    const len = rand.range(9, 22);
    const furrow: Vec2[] = [[x, y], [x + dx * len * 0.5 - dy * sway(), y + dy * len * 0.5 + dx * sway()], [x + dx * len, y + dy * len]];
    line(ctx, furrow, rgba(t.deep, 0.75), 1.2, { smooth: true });
    line(ctx, furrow.map(([px, py]): Vec2 => [px - dy * 1.6, py + dx * 1.6]), rgba(t.highlight, 0.4), 0.9, { smooth: true });
  }
  for (let i = 0, n = Math.round((b.w * b.h) / 700); i < n; i++) {
    const x = rand.range(b.minX, b.maxX);
    const y = rand.range(b.minY, b.maxY);
    ellipse(ctx, x, y, 3.6, 4.6, { stroke: rgba(t.highlight, 0.5), width: 1, rotation: angle - Math.PI / 2 });
    ellipse(ctx, x, y, 2.4, 3.3, { fill: rgba(t.deep, 0.85), rotation: angle - Math.PI / 2 });
  }
}

/** One lobe of a crown of leaves. */
export interface CrownLobe {
  x: number;
  y: number;
  r: number;
  leaf: string;
}

/** A crown of lit lobes inside one ink outline, painted like the round trees. */
export function drawCrown(ctx: Ctx2D, rand: Rng, lobes: readonly CrownLobe[]): void {
  const inkW = 2.1;
  for (const l of lobes) dot(ctx, l.x, l.y, l.r + inkW, INK);
  for (const l of lobes) {
    const t = shades(l.leaf);
    dot(ctx, l.x, l.y, l.r, radialGradient(ctx, l.x + l.r * 0.2, l.y + l.r * 0.28, l.r * 0.1, l.r * 1.35, [[0, t.highlight], [0.3, t.light], [0.62, t.base], [1, t.deep]], l.x - l.r * 0.34, l.y - l.r * 0.42));
    ctx.save();
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r - inkW * 0.2, -0.2, Math.PI * 0.9);
    ctx.strokeStyle = rgba(t.deep, 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < lobes.length * 9; i++) {
    const l = rand.pick(lobes);
    const a = rand.range(0, TAU);
    const d = rand.range(0.1, 0.8) * l.r;
    const [x, y] = [l.x + Math.cos(a) * d, l.y + Math.sin(a) * d];
    const t = shades(l.leaf);
    ctx.fillStyle = x + y < l.x + l.y ? rgba(t.highlight, 0.5) : rgba(t.deep, 0.35);
    ctx.fillRect(x, y, 1.4, 1.4);
  }
}

/** A single pointed leaf growing from `(x, y)` along `angle`. */
export function drawLeaf(ctx: Ctx2D, x: number, y: number, angle: number, len: number, color: string): void {
  const t = shades(color);
  const w = len * 0.34;
  const at = (u: number, v: number): Vec2 => [x + Math.cos(angle) * u - Math.sin(angle) * v, y + Math.sin(angle) * u + Math.cos(angle) * v];
  shape(ctx, [at(0, 0), at(len * 0.35, -w), at(len, 0), at(len * 0.35, w)], { fill: color, stroke: INK, width: 0.9, smooth: true });
  shape(ctx, [at(len * 0.08, 0), at(len * 0.4, -w * 0.7), at(len * 0.9, 0)], { fill: rgba(t.highlight, 0.45), smooth: true });
  line(ctx, [at(len * 0.1, 0), at(len * 0.85, 0)], rgba(t.deep, 0.7), 0.6);
}

/** A fan of leaves around `(x, y)`, spread between the angles `from` and `to`, coloured in turn from `colors`. */
export function drawLeafTuft(ctx: Ctx2D, rand: Rng, x: number, y: number, count: number, len: number, colors: readonly string[], from = -Math.PI * 0.95, to = -Math.PI * 0.05): void {
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * (i + rand.range(0.2, 0.8))) / count;
    drawLeaf(ctx, x + rand.range(-1, 1), y + rand.range(-1, 1), a, len * rand.range(0.8, 1.15), colors[i % colors.length]!);
  }
}

/** Strands of moss or ice that hang from each of `roots`, between the two lengths in `len`. */
export function drawStrands(ctx: Ctx2D, rand: Rng, roots: readonly Vec2[], color: string, len: readonly [number, number]): void {
  for (const [x, y] of roots) {
    const l = rand.range(len[0], len[1]);
    const sway = rand.range(-2.5, 2.5);
    tube(ctx, [[x, y], [x + sway * 0.4, y + l * 0.5], [x + sway, y + l]], [3.6, 2.6, 0.9], color, { relief: 0.45, line: 0.9 });
  }
}

/** A twig hand: `count` fingers fanned around `dir` from `wrist`. Paint it before the arm so the arm covers the roots. */
export function drawTwigHand(ctx: Ctx2D, rand: Rng, wrist: Vec2, dir: number, bark: string, count = 4): void {
  for (let i = 0; i < count; i++) {
    const a = dir + (i - (count - 1) / 2) * 0.55 + rand.range(-0.1, 0.1);
    const len = rand.range(12, 17) * (i === 0 || i === count - 1 ? 0.8 : 1);
    const curl = i < count / 2 ? 0.22 : -0.22;
    const mid: Vec2 = [wrist[0] + Math.cos(a) * len * 0.55, wrist[1] + Math.sin(a) * len * 0.55];
    const tip: Vec2 = [wrist[0] + Math.cos(a + curl) * len, wrist[1] + Math.sin(a + curl) * len];
    tube(ctx, [wrist, mid, tip], [6, 4.2, 1.6], bark, { relief: 0.4, line: 1.2 });
  }
}

/** A side twig that grows from `from` along `angle` and ends in a tuft of leaves. */
export function drawTwig(ctx: Ctx2D, rand: Rng, from: Vec2, angle: number, len: number, bark: string, leaves: readonly string[]): void {
  const at = (u: number, bow: number): Vec2 => [from[0] + Math.cos(angle) * u - Math.sin(angle) * bow, from[1] + Math.sin(angle) * u + Math.cos(angle) * bow];
  const tip = at(len, len * 0.12);
  tube(ctx, [from, at(len * 0.5, len * 0.02), tip], [5, 3.4, 1.8], bark, { relief: 0.4, line: 1.1 });
  drawLeafTuft(ctx, rand, tip[0], tip[1], 4, 7, leaves, angle - 1.2, angle + 1.2);
}

/** A thin vine that hangs from `(x, y)` and sways, with leaves along it. */
export function drawVine(ctx: Ctx2D, rand: Rng, x: number, y: number, len: number, color: string): void {
  const sway = rand.range(2, 4) * rand.sign();
  const joints: Vec2[] = [[x, y], [x + sway, y + len * 0.33], [x - sway * 0.7, y + len * 0.66], [x + sway * 0.3, y + len]];
  tube(ctx, joints, [2.2, 1.9, 1.6, 1], color, { relief: 0.4, line: 0.9 });
  for (const [i, side] of [[1, 1], [2, -1], [3, 1]] as const) {
    const [jx, jy] = joints[i]!;
    drawLeaf(ctx, jx, jy, Math.PI * 0.5 + side * 0.95, 6, color);
  }
}

/** A lump of snow on a ledge at `(x, y)`: flat below, with a scalloped hem. */
export function drawSnowCap(ctx: Ctx2D, x: number, y: number, w: number, h: number): void {
  const pts: Vec2[] = [
    [x - w * 0.5, y + 1],
    [x - w * 0.43, y - h * 0.55],
    [x - w * 0.12, y - h],
    [x + w * 0.22, y - h * 0.9],
    [x + w * 0.47, y - h * 0.35],
    [x + w * 0.5, y + 1],
    [x + w * 0.36, y + h * 0.5],
    [x + w * 0.17, y + 1],
    [x - w * 0.04, y + h * 0.6],
    [x - w * 0.24, y + 1],
    [x - w * 0.38, y + h * 0.42],
  ];
  paintPoly(ctx, pts, SNOW, { line: 1.1, relief: 0.8 });
}

/** A bracket fungus that sticks out of the bark at `(x, y)`. */
export function drawShelf(ctx: Ctx2D, x: number, y: number, w: number, color: string): void {
  const h = w * 0.5;
  paintPoly(ctx, [[x - w * 0.5, y - 1], [x + w * 0.5, y - 1], [x + w * 0.44, y + h * 0.55], [x, y + h], [x - w * 0.44, y + h * 0.55]], color, { line: 1, relief: 0.8 });
}

/** An acorn hanging from its stem at `(x, y)`; `s` is the scale. */
export function drawAcorn(ctx: Ctx2D, x: number, y: number, s: number): void {
  ellipse(ctx, x, y + 1.6 * s, 2.6 * s, 3.4 * s, { fill: '#c8944d', stroke: INK, width: 0.8 });
  ellipse(ctx, x - 0.9 * s, y + 0.8 * s, 0.7 * s, 1.2 * s, { fill: 'rgba(255,240,200,0.6)' });
  shape(ctx, [[x - 3.1 * s, y - 0.4 * s], [x - 2.2 * s, y - 3.2 * s], [x, y - 4 * s], [x + 2.2 * s, y - 3.2 * s], [x + 3.1 * s, y - 0.4 * s], [x, y + 0.7 * s]], { fill: '#7a5230', stroke: INK, width: 0.8, smooth: true });
  line(ctx, [[x, y - 4 * s], [x + 0.6 * s, y - 6 * s]], INK, 0.9);
}
