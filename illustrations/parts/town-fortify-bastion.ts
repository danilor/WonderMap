import { lighten, rgba } from '../kit/colors';
import { groundShadow, linearGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, tuft } from './settle-geom';
import { onFace, stoneFace, type Stone } from './town-fortify';
import { TIMBER, pennant, stains } from './town-fortify-detail';
import { DEPTH, prism, project, type View } from './town-fortify-round';
import { brazier, faceMarks, type Mark } from './town-fortify-towers';

/** Angular bastions: the arrowhead platform that juts out of a wall, in the same oblique view as the wall (X right, Z towards the viewer). */

/** Something standing on the platform, placed on the plan. */
export type Deck =
  | { kind: 'cannon'; X: number; Z: number; dir: 1 | -1 }
  | { kind: 'ballista'; X: number; Z: number; dir: 1 | -1 }
  | { kind: 'brazier'; X: number; Z: number }
  | { kind: 'pole'; X: number; Z: number; color: string; len?: number }
  | { kind: 'balls'; X: number; Z: number };

const BRONZE = ['#e6c27a', '#b8893f', '#6b4a22'] as const;

/** A bronze gun on a wooden carriage in profile; the muzzle points right (left when `dir` is -1). */
function cannon(ctx: Ctx2D, x: number, y: number, dir: 1 | -1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.fillStyle = linearGradient(ctx, 0, -7, 0, 0, [TIMBER.light, TIMBER.dark]);
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(-13, -1.6);
  ctx.lineTo(-6, -6.6);
  ctx.lineTo(7, -6.6);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, -9.4);
  ctx.rotate(-0.09);
  ctx.fillStyle = linearGradient(ctx, 0, -3.4, 0, 3.4, [[0, BRONZE[0]], [0.45, BRONZE[1]], [1, BRONZE[2]]]);
  ctx.beginPath();
  ctx.moveTo(-9.5, -3.3);
  ctx.lineTo(9.5, -2.5);
  ctx.lineTo(9.5, -3.2);
  ctx.lineTo(12, -3.2);
  ctx.lineTo(12, 3.2);
  ctx.lineTo(9.5, 3.2);
  ctx.lineTo(9.5, 2.5);
  ctx.lineTo(-9.5, 3.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = rgba(BRONZE[2], 0.9);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const bx of [-4.5, 2.5]) {
    ctx.moveTo(bx, -3);
    ctx.lineTo(bx, 3);
  }
  ctx.stroke();
  ctx.fillStyle = BRONZE[1];
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(-10.6, 0, 1.6, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = TIMBER.base;
  ctx.beginPath();
  ctx.arc(1, -3.8, 3.8, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = rgba(TIMBER.dark, 0.9);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    ctx.moveTo(1 - Math.cos(a) * 3.4, -3.8 - Math.sin(a) * 3.4);
    ctx.lineTo(1 + Math.cos(a) * 3.4, -3.8 + Math.sin(a) * 3.4);
  }
  ctx.stroke();
  ctx.fillStyle = '#4b4339';
  ctx.beginPath();
  ctx.arc(1, -3.8, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A bolt thrower on a stand, seen from the side and a little from the front. */
function ballista(ctx: Ctx2D, x: number, y: number, dir: 1 | -1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.lineCap = 'round';
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number, color: string) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  beam(-6, 0, 0, -9, 1.7, TIMBER.dark);
  beam(6, 0, 0, -9, 1.7, TIMBER.dark);
  beam(-9, -11.4, 12, -12.8, 2.4, TIMBER.base);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(5.5, -12.2, 3.4, 8.6, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = TIMBER.light;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = '#e9e0c8';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(5.5, -20.8);
  ctx.lineTo(-3.5, -12.2);
  ctx.lineTo(5.5, -3.6);
  ctx.stroke();
  beam(-3.4, -12.6, 13, -13.4, 0.9, '#d9d2bd');
  ctx.fillStyle = '#8c8a86';
  ctx.beginPath();
  ctx.moveTo(13, -14.8);
  ctx.lineTo(17, -13.4);
  ctx.lineTo(13, -12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function balls(ctx: Ctx2D, x: number, y: number): void {
  const pile: Vec2[] = [[-4.4, -2.3], [0, -2.3], [4.4, -2.3], [-2.2, -6.2], [2.2, -6.2], [0, -10]];
  for (const [dx, dy] of pile) {
    ctx.fillStyle = linearGradient(ctx, x + dx - 2, y + dy - 2, x + dx + 2, y + dy + 2, ['#6a655f', '#2a2622']);
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 2.3, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
}

/** Evenly spaced merlon spans along an edge of `len`, leaving `a` free at the start and `b` at the end. */
function spans(len: number, a: number, b: number): Array<readonly [number, number]> {
  const w = 9;
  const gap = 7;
  const room = len - a - b;
  const n = Math.max(1, Math.round((room + gap) / (w + gap)));
  const mw = (room - (n - 1) * gap) / n;
  return Array.from({ length: n }, (_, i) => [a + i * (mw + gap), a + i * (mw + gap) + mw] as const);
}

export interface BastionOptions {
  /** The wall line (Z = 0) at the middle of the bastion, on the ground. */
  x: number;
  y: number;
  /** Height of the platform. */
  h: number;
  stone: Stone;
  rand: Rng;
  half?: number;
  /** How far the straight flanks reach out of the wall before the faces turn. */
  flank?: number;
  /** How far the salient angle reaches out of the wall. */
  tip?: number;
  /** How far the platform reaches behind the wall line. */
  back?: number;
  left?: readonly Mark[];
  right?: readonly Mark[];
  deck?: readonly Deck[];
  weather?: number;
}

/** An angular bastion: two faces meeting at a salient angle, a flagged platform with merlons all round, and guns on it. */
export function angularBastion(ctx: Ctx2D, o: BastionOptions): void {
  const { stone, rand, h } = o;
  const half = o.half ?? 42;
  const flank = o.flank ?? 8;
  const tip = o.tip ?? 44;
  const back = o.back ?? 14;
  const t = 5;
  const v: View = { x: o.x, y: o.y, k: DEPTH };
  const plan: Vec2[] = [[-half, -back], [-half, flank], [0, tip], [half, flank], [half, -back]];
  const top = (p: Vec2, z = h) => project(v, p[0], p[1], z);

  groundShadow(ctx, o.x + 12, o.y + (flank + tip) * 0.3, half + 12, tip * 0.5, 0.34);

  const faces: Array<{ a: Vec2; b: Vec2; lit: 'lit' | 'shade'; marks: readonly Mark[] }> = [
    { a: plan[1]!, b: plan[2]!, lit: 'lit', marks: o.left ?? [] },
    { a: plan[2]!, b: plan[3]!, lit: 'shade', marks: o.right ?? [] },
  ];
  for (const f of faces) {
    const p0 = top(f.a, 0);
    const p1 = top(f.b, 0);
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const dir: Vec2 = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
    stoneFace(ctx, p0, dir, len, h, {
      stone,
      rand,
      lit: f.lit,
      weather: o.weather,
      overlay: () => {
        ctx.fillStyle = rgba(stone.deep, 0.2);
        ctx.fillRect(0, -6, len, 6);
        ctx.fillStyle = rgba(stone.highlight, 0.4);
        ctx.fillRect(0, -(h - 9), len, 2.6);
        ctx.fillStyle = rgba(stone.deep, 0.4);
        ctx.fillRect(0, -(h - 6.4), len, 1.3);
        stains(ctx, rand, 2, len - 2, -h, 3, stone);
        faceMarks(ctx, len / 2, 0, stone, rand, f.marks, 'stone');
      },
    });
    onFace(ctx, p0, dir, () => faceMarks(ctx, len / 2, 0, stone, rand, f.marks, 'front'));
    for (let i = 0; i < 3; i++) {
      const s = rand.range(0.08, 0.92);
      tuft(ctx, p0[0] + (p1[0] - p0[0]) * s, p0[1] + (p1[1] - p0[1]) * s + 1, rand.range(4, 6), '#5f8c43', rand);
    }
  }

  const floor = new Path2D();
  plan.forEach((p, i) => {
    const [sx, sy] = top(p);
    if (i) floor.lineTo(sx, sy);
    else floor.moveTo(sx, sy);
  });
  floor.closePath();
  const yBack = top(plan[0]!)[1];
  const yFront = top(plan[2]!)[1];
  ctx.fillStyle = linearGradient(ctx, 0, yBack - 8, 0, yFront, [[0, lighten(stone.top, 0.05)], [1, stone.top]]);
  ctx.fill(floor);
  ctx.save();
  ctx.clip(floor);
  ctx.strokeStyle = rgba(stone.joint, 0.5);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  let row = 0;
  for (let Z = -back + 10; Z < tip + 12; Z += 11, row++) {
    const [ax, ay] = project(v, -half, Z, h);
    const [bx, by] = project(v, half, Z, h);
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    for (let X = -half + 8 + (row % 2) * 7; X < half; X += 14) {
      const [cx, cy] = project(v, X, Z, h);
      const [dx, dy] = project(v, X, Z - 11, h);
      ctx.moveTo(cx, cy);
      ctx.lineTo(dx, dy);
    }
  }
  ctx.stroke();
  ctx.fillStyle = linearGradient(ctx, 0, yBack, 0, yBack + 9, [[0, rgba('#1d160c', 0.16)], [1, rgba('#1d160c', 0)]]);
  ctx.fillRect(o.x - half, yBack - 2, 2 * half, 12);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke(floor);

  const parts: Array<{ z: number; paint: () => void }> = [];
  const edges: Array<{ a: Vec2; b: Vec2; pre: number; post: number }> = [
    { a: plan[0]!, b: plan[1]!, pre: 0, post: 7 },
    { a: plan[1]!, b: plan[2]!, pre: 0, post: 3.5 },
    { a: plan[2]!, b: plan[3]!, pre: 3.5, post: 0 },
    { a: plan[3]!, b: plan[4]!, pre: 7, post: 0 },
  ];
  for (const e of edges) {
    const dx = e.b[0] - e.a[0];
    const dz = e.b[1] - e.a[1];
    const len = Math.hypot(dx, dz);
    const u: Vec2 = [dx / len, dz / len];
    let n: Vec2 = [-u[1], u[0]];
    if (n[0] * (0 - e.a[0]) + n[1] * (10 - e.a[1]) < 0) n = [-n[0], -n[1]];
    for (const [s0, s1] of spans(len, e.pre, e.post)) {
      const c = (s: number, d: number): Vec2 => [e.a[0] + u[0] * s + n[0] * d, e.a[1] + u[1] * s + n[1] * d];
      const ground: Vec2[] = [c(s0, 0), c(s1, 0), c(s1, t), c(s0, t)];
      parts.push({ z: ground.reduce((sum, p) => sum + p[1], 0) / 4, paint: () => prism(ctx, v, ground, h, 8, stone, { ink: 0.7 }) });
    }
  }
  for (const d of o.deck ?? []) {
    const [sx, sy] = project(v, d.X, d.Z, h);
    parts.push({
      z: d.Z + 1.5,
      paint: () => {
        if (d.kind === 'cannon') cannon(ctx, sx, sy, d.dir);
        else if (d.kind === 'ballista') ballista(ctx, sx, sy, d.dir);
        else if (d.kind === 'brazier') brazier(ctx, sx, sy, 0.8);
        else if (d.kind === 'pole') pennant(ctx, sx, sy, d.len ?? 28, d.color, 1);
        else balls(ctx, sx, sy);
      },
    });
  }
  parts.sort((p, q) => p.z - q.z);
  for (const p of parts) p.paint();
}
