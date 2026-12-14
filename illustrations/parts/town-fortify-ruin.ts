import { darken, lighten, mix, rgba } from '../kit/colors';
import { linearGradient } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { MERLON, WALL_H, WALK, crenels, type Merlons, type Stone } from './town-fortify';

/** Broken walls: outlines with missing courses, rubble and fallen blocks. */

export interface Step {
  x0: number;
  x1: number;
  h: number;
}

/** Where a wall has fallen: [x0, x1] is the broken stretch, `low` the height it fell to, `amp` how ragged the rubble is. */
export interface Cut {
  x0: number;
  x1: number;
  low: number;
  amp?: number;
}

function breakSteps(rand: Rng, c: Cut, hL: number, hR: number): Step[] {
  const out: Step[] = [];
  const amp = c.amp ?? 8;
  let x = c.x0;
  while (x < c.x1 - 0.01) {
    const w = Math.min(c.x1 - x, rand.range(4, 10));
    const t = (x + w / 2 - c.x0) / (c.x1 - c.x0);
    const curve = t < 0.28 ? hL + (c.low - hL) * (t / 0.28) : t > 0.72 ? c.low + (hR - c.low) * ((t - 0.72) / 0.28) : c.low;
    out.push({ x0: x, x1: x + w, h: Math.max(3, Math.round((curve + rand.range(-2, amp)) / 2) * 2) });
    x += w;
  }
  return out;
}

/** The outline of a wall piece that still has merlons where it stands and a staircase of missing courses where it fell. */
export function ruinTop(len: number, rand: Rng, cuts: readonly Cut[], m: Partial<Merlons> = {}): { top: Vec2[]; merlons: Array<readonly [number, number]>; steps: Step[]; standing: Array<readonly [number, number]> } {
  const base = WALL_H;
  const mh = m.h ?? MERLON.h;
  const { merlons } = crenels(len, base, m);
  const standing: Step[] = [];
  let x = 0;
  for (const [a, b] of merlons) {
    if (a > x + 0.01) standing.push({ x0: x, x1: a, h: base });
    standing.push({ x0: a, x1: b, h: base + mh });
    x = b;
  }
  if (x < len - 0.01) standing.push({ x0: x, x1: len, h: base });
  const heightAt = (px: number) => standing.find((s) => px >= s.x0 - 0.01 && px < s.x1 + 0.01)?.h ?? base;

  const sorted = [...cuts].sort((p, q) => p.x0 - q.x0);
  const steps: Step[] = [];
  const kept: Array<readonly [number, number]> = [];
  let from = 0;
  const pushStanding = (a: number, b: number) => {
    if (b - a < 0.5) return;
    kept.push([a, b]);
    for (const s of standing) {
      const x0 = Math.max(a, s.x0);
      const x1 = Math.min(b, s.x1);
      if (x1 - x0 > 0.01) steps.push({ x0, x1, h: s.h });
    }
  };
  for (const c of sorted) {
    pushStanding(from, c.x0);
    const hL = c.x0 <= 0.5 ? c.low : base;
    const hR = c.x1 >= len - 0.5 ? c.low : base;
    steps.push(...breakSteps(rand, c, hL, hR));
    from = c.x1;
  }
  pushStanding(from, len);

  const top: Vec2[] = [];
  const push = (px: number, h: number) => {
    const last = top[top.length - 1];
    if (!last || last[0] !== px || last[1] !== h) top.push([px, h]);
  };
  for (const s of steps) {
    push(s.x0, s.h);
    push(s.x1, s.h);
  }
  const ms = merlons.filter(([a, b]) => kept.some(([ka, kb]) => a >= ka - 0.01 && b <= kb + 0.01) && heightAt((a + b) / 2) > base);
  return { top, merlons: ms, steps, standing: kept };
}

/** Shapes of the wall walk over the stretches that still stand: the fill, and the ink along its top and ragged ends. */
export function walkShape(front: number, spans: ReadonlyArray<readonly [number, number]>, len: number, rand: Rng): { fill: Path2D; edge: Path2D } {
  const fill = new Path2D();
  const edge = new Path2D();
  const top = front - WALK;
  for (const [a, b] of spans) {
    const left: Vec2[] =
      a > 0.5
        ? [[a + rand.range(2, 5), front - WALK * 0.3], [a + rand.range(0, 2.5), front - WALK * 0.65], [a + rand.range(1, 3.5), top]]
        : [[a, top]];
    const right: Vec2[] =
      b < len - 0.5
        ? [[b - rand.range(1, 3.5), top], [b - rand.range(0, 2.5), front - WALK * 0.62], [b - rand.range(2, 5), front - WALK * 0.28]]
        : [[b, top]];
    fill.moveTo(a, front);
    for (const [px, py] of [...left, ...right]) fill.lineTo(px, py);
    fill.lineTo(b, front);
    fill.closePath();
    edge.moveTo(a > 0.5 ? a : left[0]![0], a > 0.5 ? front : left[0]![1]);
    for (const [px, py] of [...left, ...right]) edge.lineTo(px, py);
    if (b < len - 0.5) edge.lineTo(b, front);
  }
  return { fill, edge };
}

/** One loose block lying on the ground: sunlit top, front face, shaded right side. (x, y) is the middle of its foot. */
export function block(ctx: Ctx2D, x: number, y: number, w: number, h: number, stone: Stone, rand: Rng): void {
  const d = Math.max(2, h * 0.45);
  const tone = rand.pick([stone.face, stone.light, stone.shade, mix(stone.face, stone.shade, 0.5)]);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = INK;
  const left = x - w / 2;
  ctx.fillStyle = tone;
  ctx.fillRect(left, y - h, w, h);
  ctx.strokeRect(left, y - h, w, h);
  ctx.beginPath();
  ctx.moveTo(left, y - h);
  ctx.lineTo(left + d * 0.7, y - h - d);
  ctx.lineTo(left + w + d * 0.7, y - h - d);
  ctx.lineTo(left + w, y - h);
  ctx.closePath();
  ctx.fillStyle = lighten(stone.top, 0.04);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(left + w, y - h);
  ctx.lineTo(left + w + d * 0.7, y - h - d);
  ctx.lineTo(left + w + d * 0.7, y - d);
  ctx.lineTo(left + w, y);
  ctx.closePath();
  ctx.fillStyle = darken(tone, 0.18);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = rgba(stone.joint, 0.6);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(left + w * 0.5, y - h * 0.55);
  ctx.lineTo(left + w * 0.5, y);
  ctx.stroke();
}

/** A mound of fallen masonry piled around (`cx`, `y`): `w` wide, up to `h` high, with `n` blocks (back blocks first). */
export function rubble(ctx: Ctx2D, rand: Rng, cx: number, y: number, w: number, h: number, n: number, stone: Stone): void {
  ctx.fillStyle = linearGradient(ctx, 0, y - 2, 0, y + 7, [[0, rgba('#1d160c', 0.28)], [1, rgba('#1d160c', 0)]]);
  ctx.beginPath();
  ctx.ellipse(cx + 2, y + 2, w * 0.56, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const pieces: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (let i = 0; i < n; i++) {
    const px = cx + rand.range(-0.5, 0.5) * w;
    const reach = 1 - Math.abs(px - cx) / (w * 0.55);
    pieces.push({ x: px, y: y - rand.range(0, h) * Math.max(0.15, reach) * rand.range(0.4, 1), w: rand.range(5.5, 11), h: rand.range(3.6, 6.5) });
  }
  pieces.sort((a, b) => a.y - b.y);
  for (const p of pieces) block(ctx, p.x, p.y + 3, p.w, p.h, stone, rand);
}
