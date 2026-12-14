import { lighten, mix, rgba } from '../kit/colors';
import { groundShadow, linearGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, tuft } from './settle-geom';
import { COURSE, type Stone } from './town-fortify';
import { stains } from './town-fortify-detail';
import { DEPTH, drum } from './town-fortify-round';
import { rubble } from './town-fortify-ruin';
import { surfaceMarks, type Mark } from './town-fortify-towers';

/** A round tower that has lost its top: ragged near and far walls, the inside of the far wall, an earthen floor. */

/** The skyline of a broken wall: [position across its width 0..1, height]. */
export type Profile = ReadonlyArray<readonly [number, number]>;

export interface Step {
  x0: number;
  x1: number;
  h: number;
}

function heightAt(p: Profile, t: number): number {
  const first = p[0]!;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < p.length; i++) {
    const [t1, h1] = p[i]!;
    const [t0, h0] = p[i - 1]!;
    if (t <= t1) return h0 + ((h1 - h0) * (t - t0)) / Math.max(1e-6, t1 - t0);
  }
  return p[p.length - 1]![1];
}

function ragged(rand: Rng, x0: number, x1: number, p: Profile, amp: number): Step[] {
  const out: Step[] = [];
  let x = x0;
  while (x < x1 - 0.01) {
    let w = rand.range(5, 11);
    if (x1 - x - w < 4) w = x1 - x;
    const h = heightAt(p, (x + w / 2 - x0) / (x1 - x0)) + rand.range(-amp, amp);
    out.push({ x0: x, x1: x + w, h: Math.max(4, Math.round(h / 2) * 2) });
    x += w;
  }
  return out;
}

function skyline(path: Path2D, steps: readonly Step[], y: number): void {
  for (const s of steps) {
    path.lineTo(s.x0, y - s.h);
    path.lineTo(s.x1, y - s.h);
  }
}

/** Jagged coping stones along the top of a broken wall. */
function caps(ctx: Ctx2D, steps: readonly Step[], y: number, stone: Stone, rand: Rng, lift = 0): void {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = INK;
  for (const s of steps) {
    ctx.fillStyle = lighten(stone.top, rand.range(0, 0.08));
    ctx.fillRect(s.x0, y - s.h - 3 - lift, s.x1 - s.x0, 3);
    ctx.strokeRect(s.x0, y - s.h - 3 - lift, s.x1 - s.x0, 3);
  }
}

export interface BrokenDrumOptions {
  x: number;
  y: number;
  r: number;
  stone: Stone;
  rand: Rng;
  /** Skyline of the near wall and of the far wall (seen from inside). */
  front: Profile;
  back: Profile;
  marks?: readonly Mark[];
  weather?: number;
  /** Black streaks below the broken edge. */
  soot?: boolean;
  /** Dark gaps in the inner face of the far wall: offset from the middle, height above the floor, size. */
  inner?: ReadonlyArray<{ x: number; z: number; w: number; h: number; arch?: boolean }>;
  /** A hole through the near wall: offset from the middle, height of its foot, size. */
  breach?: { x: number; z: number; w: number; h: number };
}

/** Draws the ruin and returns the skylines it ended up with (for plants and the like). */
export function brokenDrum(ctx: Ctx2D, o: BrokenDrumOptions): { front: Step[]; back: Step[] } {
  const { x, y, r, stone, rand } = o;
  const ry = r * DEPTH;
  const fs = ragged(rand, x - r, x + r, o.front, 6);
  const bs = ragged(rand, x - r, x + r, o.back, 7);
  const topF = Math.max(...fs.map((s) => s.h));
  const topB = Math.max(...bs.map((s) => s.h));
  const marks = o.marks ?? [];
  groundShadow(ctx, x + r * 0.3, y + ry * 0.45, r * 1.5, ry * 1.45, 0.36);

  const inside = new Path2D();
  inside.moveTo(x - r, y);
  skyline(inside, bs, y);
  inside.lineTo(x + r, y);
  inside.ellipse(x, y, r, ry, 0, 0, Math.PI, true);
  inside.closePath();
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [
    [0, mix(stone.shade, stone.deep, 0.75)],
    [0.55, mix(stone.shade, stone.deep, 0.3)],
    [1, mix(stone.face, stone.shade, 0.45)],
  ]);
  ctx.fill(inside);
  ctx.clip(inside);
  const lines = new Path2D();
  for (let z = COURSE, j = 0; z < topB + ry; z += COURSE, j++) {
    lines.moveTo(x + r, y - z);
    lines.ellipse(x, y - z, r, ry, 0, 0, Math.PI, true);
    for (let i = 0; i <= 9; i++) {
      const a = ((i + 0.5 * (j % 2)) / 9) * Math.PI;
      if (a <= 0.08 || a >= Math.PI - 0.08) continue;
      const px = x + r * Math.cos(a) + rand.range(-0.5, 0.5);
      lines.moveTo(px, y - z - ry * Math.sin(a));
      lines.lineTo(px, y - z - ry * Math.sin(a) + COURSE);
    }
  }
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba('#1d160c', 0.55);
  ctx.stroke(lines);
  for (const g of o.inner ?? []) {
    const gx = x + g.x;
    const gy = y - ry * Math.sqrt(Math.max(0, 1 - (g.x / r) ** 2)) - g.z;
    ctx.fillStyle = '#1d160f';
    ctx.beginPath();
    ctx.moveTo(gx - g.w / 2, gy);
    ctx.lineTo(gx - g.w / 2, gy - g.h + (g.arch ? g.w / 2 : 0));
    if (g.arch) ctx.arc(gx, gy - g.h + g.w / 2, g.w / 2, Math.PI, 0);
    else ctx.lineTo(gx + g.w / 2, gy - g.h);
    ctx.lineTo(gx + g.w / 2, gy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(stone.highlight, 0.45);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx - g.w / 2 - 1, gy + 0.5);
    ctx.lineTo(gx + g.w / 2 + 1, gy + 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = linearGradient(ctx, 0, y - topB, 0, y, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.42)]]);
  ctx.fillRect(x - r, y - topB - 6, 2 * r, topB + 6 + ry);
  ctx.restore();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = INK;
  ctx.stroke(inside);
  caps(ctx, bs, y, stone, rand);

  ctx.beginPath();
  ctx.ellipse(x, y, r - 0.6, ry - 0.3, 0, 0, TAU);
  ctx.fillStyle = linearGradient(ctx, 0, y - ry, 0, y + ry, [mix('#4b3e2c', stone.deep, 0.25), '#6a5a40']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  rubble(ctx, rand, x - r * 0.15, y + ry * 0.2, r * 0.9, 6, 5, stone);
  for (const dx of [-0.55, 0.4, 0.7]) tuft(ctx, x + dx * r, y - ry * 0.25 + rand.range(-1, 2), rand.range(4, 6), '#5f8c43', rand);

  const front = new Path2D();
  front.moveTo(x - r, y);
  skyline(front, fs, y);
  front.lineTo(x + r, y);
  front.ellipse(x, y, r, ry, 0, 0, Math.PI, false);
  front.closePath();
  const surface = { x, y, r, k: DEPTH, stone, rand };
  drum(ctx, {
    x,
    y,
    r,
    h: topF,
    stone,
    rand,
    weather: o.weather,
    shape: front,
    rim: false,
    overlay: () => {
      stains(ctx, rand, x - r * 0.8, x + r * 0.8, y - topF, 3, stone);
      surfaceMarks(ctx, surface, marks, 'stone');
      if (!o.soot) return;
      for (const s of fs) {
        if (!rand.chance(0.55)) continue;
        const len = rand.range(14, 34);
        ctx.fillStyle = linearGradient(ctx, 0, y - s.h, 0, y - s.h + len, [[0, rgba('#120d08', 0.45)], [1, rgba('#120d08', 0)]]);
        ctx.fillRect(s.x0 + 0.5, y - s.h, s.x1 - s.x0 - 1, len);
      }
    },
  });
  caps(ctx, fs, y, stone, rand);
  surfaceMarks(ctx, surface, marks, 'front');

  const b = o.breach;
  if (b) {
    const cx = x + b.x;
    const foot = y + ry * Math.sqrt(Math.max(0, 1 - (b.x / r) ** 2)) - b.z;
    const pts: Array<[number, number]> = [[cx - b.w / 2, foot]];
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const lift = Math.sin(t * Math.PI) * b.h * 0.75;
      pts.push([cx - b.w / 2 + b.w * t + rand.range(-1.2, 1.2), foot - b.h * 0.25 - lift + rand.range(-2.5, 1.5)]);
    }
    pts.push([cx + b.w / 2, foot]);
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = linearGradient(ctx, 0, foot - b.h, 0, foot, ['#1d160f', '#3a2c1e']);
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.strokeStyle = rgba(stone.highlight, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    pts.slice(1, -1).forEach(([px, py], i) => (i ? ctx.lineTo(px + 0.8, py - 1) : ctx.moveTo(px + 0.8, py - 1)));
    ctx.stroke();
  }
  return { front: fs, back: bs };
}
