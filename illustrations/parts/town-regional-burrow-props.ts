import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, radialGradient, rect, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, strokeSegs } from './town-regional';

/* Garden dressing for the burrow. Every `(x, y)` is the point where the object touches the ground. */

/** A small round-headed tree growing out of the turf. */
export function gardenTree(ctx: Ctx2D, rand: Rng, x: number, y: number, size: number, leaf: string, trunk = '#6b4a2c'): void {
  const th = size * 0.55;
  shape(ctx, [[x - 2.4, y], [x - 1.4, y - th], [x + 1.4, y - th], [x + 2.6, y]], { fill: linearGradient(ctx, x - 2.4, 0, x + 2.6, 0, [lighten(trunk, 0.25), trunk, darken(trunk, 0.4)]), stroke: INK, width: 0.9 });
  line(ctx, [[x, y - th * 0.55], [x + size * 0.28, y - th - size * 0.14]], INK, 1.6);
  const cy = y - th - size * 0.3;
  const blobs: ReadonlyArray<readonly [number, number, number]> = [[-0.52, 0.16, 0.6], [0.5, 0.2, 0.56], [0, -0.3, 0.66], [-0.2, 0.38, 0.5], [0.3, 0, 0.58]];
  for (const [bx, by, br] of blobs) ellipse(ctx, x + bx * size + 0.8, cy + by * size * 0.8 + 1.2, br * size * 0.56, br * size * 0.5, { fill: darken(leaf, 0.38), stroke: INK, width: 0.9 });
  for (const [bx, by, br] of blobs) ellipse(ctx, x + bx * size, cy + by * size * 0.8, br * size * 0.5, br * size * 0.45, { fill: leaf });
  for (const [bx, by, br] of blobs.slice(0, 3)) ellipse(ctx, x + bx * size - size * 0.1, cy + by * size * 0.8 - size * 0.1, br * size * 0.3, br * size * 0.24, { fill: lighten(leaf, 0.3), alpha: 0.85 });
  for (let i = 0; i < 7; i++) dot(ctx, x + rand.range(-0.8, 0.8) * size, cy + rand.range(-0.5, 0.6) * size, 0.9, i % 2 ? darken(leaf, 0.5) : lighten(leaf, 0.4));
}

/** A straw skep on a small stand, with bees. */
export function hive(ctx: Ctx2D, rand: Rng, x: number, y: number): void {
  for (const k of [-6, 6]) {
    line(ctx, [[x + k, y], [x + k, y - 7]], INK, 2.4);
    line(ctx, [[x + k, y], [x + k, y - 7]], '#8a6540', 1.2);
  }
  rect(ctx, x - 9, y - 9.4, 18, 2.6, { fill: '#a07a4b', stroke: INK, width: 0.8 });
  const dome: Vec2[] = [[x - 7.2, y - 9.4], [x - 7.6, y - 15], [x - 5, y - 21], [x, y - 24.5], [x + 5, y - 21], [x + 7.6, y - 15], [x + 7.2, y - 9.4]];
  shape(ctx, dome, { fill: linearGradient(ctx, x - 8, 0, x + 8, 0, ['#f4dc86', '#e0b84a', '#a9822c']), stroke: INK, width: 0.9, smooth: true });
  for (const k of [0.3, 0.52, 0.74]) {
    const hy = y - 9.4 - k * 15;
    const hw = 7.4 * Math.sqrt(1 - k * k * 0.8);
    line(ctx, [[x - hw, hy], [x, hy + 1.8], [x + hw, hy]], rgba('#6a4a14', 0.75), 0.8, { smooth: true });
  }
  ellipse(ctx, x, y - 11.4, 1.9, 1.4, { fill: '#2b1d0e' });
  dot(ctx, x, y - 26, 1.4, '#a9822c');
  for (let i = 0; i < 4; i++) {
    const bx = x + rand.range(-11, 12);
    const by = y - rand.range(8, 26);
    dot(ctx, bx, by, 1.15, '#e8b923');
    dot(ctx, bx + 0.4, by, 0.6, INK);
  }
}

/** A cluster of tall sunflowers. */
export function sunflowers(ctx: Ctx2D, rand: Rng, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const px = x + (i - (n - 1) / 2) * 5.6 + rand.range(-1.2, 1.2);
    const hy = y - rand.range(17, 26);
    const lean = rand.range(-1.6, 1.6);
    line(ctx, [[px, y], [px + lean * 0.4, y - (y - hy) * 0.5], [px + lean, hy]], INK, 2.2, { smooth: true });
    line(ctx, [[px, y], [px + lean * 0.4, y - (y - hy) * 0.5], [px + lean, hy]], '#4f8a32', 1.1, { smooth: true });
    ellipse(ctx, px - 2.8, y - (y - hy) * 0.35, 2.8, 1.3, { fill: '#58963a', stroke: INK, width: 0.6, rotation: -0.5 });
    const hx = px + lean;
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU;
      ellipse(ctx, hx + Math.cos(a) * 3.9, hy + Math.sin(a) * 3.6, 2.5, 1.2, { fill: k % 2 ? '#f4c93a' : '#f9d74f', stroke: rgba(INK, 0.7), width: 0.5, rotation: a });
    }
    dot(ctx, hx, hy, 3, INK);
    dot(ctx, hx, hy, 2.4, '#5c3a1b');
    dot(ctx, hx - 0.7, hy - 0.7, 0.9, '#8a5e2e');
  }
}

/** A small raised vegetable bed with cabbages and leeks. */
export function vegBed(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number): void {
  const d = 8;
  shape(ctx, [[x, y - d], [x + w, y - d], [x + w + 3, y], [x + 3, y]], { fill: linearGradient(ctx, x, y - d, x + w, y, ['#6a4a30', '#4a3220']), stroke: INK, width: 0.9 });
  rect(ctx, x + 3, y, w, 3.4, { fill: '#9a7447', stroke: INK, width: 0.8 });
  strokeSegs(ctx, [[x + 3 + w * 0.33, y + 0.3, x + 3 + w * 0.33, y + 3.1], [x + 3 + w * 0.66, y + 0.3, x + 3 + w * 0.66, y + 3.1]], rgba(INK, 0.5), 0.6);
  const cols = Math.max(3, Math.round(w / 8));
  for (let i = 0; i < cols; i++) {
    const px = x + 4 + ((i + 0.5) * (w - 4)) / cols;
    const row = i % 2;
    const py = y - 2.5 - row * 3.2;
    if (i % 3 === 1) {
      for (let k = -1; k <= 1; k++) line(ctx, [[px + k * 1.4, py], [px + k * 2.2, py - 6.5 - rand.range(0, 1.6)]], '#4d8b3a', 1.5);
      continue;
    }
    ellipse(ctx, px, py - 1.8, 4.2, 3.4, { fill: radialGradient(ctx, px - 1, py - 3, 0.5, 4.6, ['#cfe69a', '#6fae4a', '#3f7a2e']), stroke: INK, width: 0.8 });
    strokeSegs(ctx, [[px - 2.4, py - 1.6, px, py - 2.6], [px + 2.4, py - 1.4, px, py - 2.6], [px, py - 2.6, px, py - 5]], rgba('#264a1c', 0.55), 0.6);
  }
}

/** A pumpkin. */
export function pumpkin(ctx: Ctx2D, x: number, y: number, s: number, color = '#e27a24'): void {
  const body = (ox: number, rx: number): void => {
    ellipse(ctx, x + ox, y - s * 0.55, rx, s * 0.55, { fill: radialGradient(ctx, x + ox - rx * 0.4, y - s * 0.9, 0.5, rx * 1.7, [lighten(color, 0.3), color, darken(color, 0.4)]), stroke: INK, width: 0.9 });
  };
  body(-s * 0.46, s * 0.58);
  body(s * 0.46, s * 0.58);
  body(0, s * 0.62);
  line(ctx, [[x - s * 0.3, y - s * 1.05], [x - s * 0.38, y - s * 0.5], [x - s * 0.28, y - s * 0.06]], rgba('#7a3a0a', 0.6), 0.7, { smooth: true });
  line(ctx, [[x + s * 0.3, y - s * 1.05], [x + s * 0.38, y - s * 0.5], [x + s * 0.28, y - s * 0.06]], rgba('#7a3a0a', 0.6), 0.7, { smooth: true });
  line(ctx, [[x, y - s * 1.08], [x + s * 0.12, y - s * 1.45]], INK, 2.4);
  line(ctx, [[x, y - s * 1.08], [x + s * 0.12, y - s * 1.45]], '#6a8a2c', 1.3);
}

/** A garden lamp: a post with a hooked arm and a glowing lantern. */
export function lampPost(ctx: Ctx2D, x: number, y: number, hgt: number, glow = true): void {
  line(ctx, [[x, y], [x, y - hgt]], INK, 3.2);
  line(ctx, [[x, y], [x, y - hgt]], '#8a6540', 1.9);
  const arm: Vec2[] = [[x, y - hgt + 1], [x + 1, y - hgt - 3], [x + 5, y - hgt - 3.6], [x + 8, y - hgt - 1]];
  line(ctx, arm, INK, 2.6, { smooth: true });
  line(ctx, arm, '#8a6540', 1.4, { smooth: true });
  const lx = x + 8;
  const ly = y - hgt + 0.5;
  if (glow) ellipse(ctx, lx, ly + 3, 11, 11, { fill: radialGradient(ctx, lx, ly + 3, 1, 11, [[0, 'rgba(255,224,130,0.55)'], [1, 'rgba(255,224,130,0)']]) });
  shape(ctx, [[lx - 2.6, ly], [lx + 2.6, ly], [lx + 3.2, ly + 5], [lx - 3.2, ly + 5]], { fill: glow ? linearGradient(ctx, lx, ly, lx, ly + 5, ['#fff2b8', '#f4b840']) : '#9fb0b8', stroke: INK, width: 0.9 });
  line(ctx, [[lx - 3, ly - 0.6], [lx, ly - 2.6], [lx + 3, ly - 0.6]], INK, 1.6);
  line(ctx, [[lx - 3.4, ly + 5.2], [lx + 3.4, ly + 5.2]], INK, 1.6);
}

/** A plank bench; `(x, y)` is the front-centre of its feet. */
export function bench(ctx: Ctx2D, x: number, y: number, w: number, color: string): void {
  for (const k of [-0.38, 0.38]) {
    line(ctx, [[x + k * w, y], [x + k * w, y - 5.5]], INK, 2.6);
    line(ctx, [[x + k * w, y], [x + k * w, y - 5.5]], darken(color, 0.25), 1.4);
  }
  shape(ctx, [[x - w / 2, y - 5.2], [x + w / 2, y - 5.2], [x + w / 2 + 1.6, y - 8.2], [x - w / 2 + 1.6, y - 8.2]], { fill: color, stroke: INK, width: 0.9 });
  rect(ctx, x - w / 2, y - 5.6, w, 1.9, { fill: darken(color, 0.22), stroke: INK, width: 0.7 });
  line(ctx, [[x - w / 2 + 3, y - 8.2], [x - w / 2 + 3, y - 14]], INK, 2.4);
  line(ctx, [[x + w / 2 - 1, y - 8.2], [x + w / 2 - 1, y - 14]], INK, 2.4);
  rect(ctx, x - w / 2 + 2, y - 14.4, w - 1, 3.2, { fill: lighten(color, 0.1), stroke: INK, width: 0.8 });
}

/** Glowing motes of light. */
export function fireflies(ctx: Ctx2D, rand: Rng, n: number, x0: number, y0: number, x1: number, y1: number): void {
  for (let i = 0; i < n; i++) {
    const x = rand.range(x0, x1);
    const y = rand.range(y0, y1);
    ellipse(ctx, x, y, 4.6, 4.6, { fill: radialGradient(ctx, x, y, 0.2, 4.6, [[0, 'rgba(255,244,150,0.9)'], [1, 'rgba(255,244,150,0)']]) });
    dot(ctx, x, y, 0.9, '#fffbd0');
  }
}

/** Fallen leaves scattered on the ground. */
export function leafLitter(ctx: Ctx2D, rand: Rng, x: number, y: number, spread: number, n: number, colors: readonly string[]): void {
  for (let i = 0; i < n; i++) {
    const lx = x + rand.range(-spread, spread);
    const ly = y + rand.range(-spread * 0.28, spread * 0.28);
    ellipse(ctx, lx, ly, 2.2, 1.2, { fill: rand.pick(colors), stroke: rgba(INK, 0.55), width: 0.5, rotation: rand.range(-1.2, 1.2) });
  }
}

/** A stone-ringed beaded vine of climbing ivy or hops along a length (used on the grand burrow). */
export function ivy(ctx: Ctx2D, rand: Rng, from: Vec2, to: Vec2, n: number, color: string): void {
  for (let i = 0; i < n; i++) {
    const t = (i + rand.range(0.2, 0.8)) / n;
    const x = from[0] + (to[0] - from[0]) * t + rand.range(-1, 1);
    const y = from[1] + (to[1] - from[1]) * t + rand.range(-1, 1);
    ellipse(ctx, x, y, 2.3, 1.7, { fill: rand.chance(0.5) ? color : darken(color, 0.2), stroke: rgba(INK, 0.6), width: 0.5, rotation: rand.range(-1, 1) });
  }
}
