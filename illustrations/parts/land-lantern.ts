import { dot, ellipse, line, linearGradient, radialGradient, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK_W } from './land-post';
import { INK, tube } from './nature-common';

const IRON = '#3d3833';
const FLAME = { core: '#fff3bd', mid: '#ffd36a', edge: '#e9922f' } as const;

export interface LanternStyle {
  /** Where the lantern hangs from (the hook). */
  x: number;
  y: number;
  s?: number;
}

/** A hanging iron lantern with a glowing core, on a short chain. */
export function drawLantern(ctx: Ctx2D, o: LanternStyle): void {
  const s = o.s ?? 1;
  const { x } = o;
  const capY = o.y + 5.4 * s;
  const bodyTop = capY + 3.4 * s;
  const bodyBottom = bodyTop + 8.4 * s;
  const half = 3.6 * s;
  softBlob(ctx, x, bodyTop + 4.2 * s, 12 * s, 12 * s, '#ffcf6a', 0.34);
  for (let i = 0; i < 3; i++) ellipse(ctx, x, o.y + (1.2 + i * 1.5) * s, 0.85 * s, 1.1 * s, { stroke: INK, width: 0.8 });
  const cap: Vec2[] = [[x - half - 1.1 * s, bodyTop], [x - 1.5 * s, capY], [x + 1.5 * s, capY], [x + half + 1.1 * s, bodyTop]];
  shape(ctx, cap, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, cap, { fill: linearGradient(ctx, x - half, 0, x + half, 0, ['#6b645c', IRON, '#26221f']) });
  dot(ctx, x, capY - 1 * s, 1.1 * s, INK);
  const body: Vec2[] = [[x - half, bodyTop], [x + half, bodyTop], [x + half * 0.9, bodyBottom], [x - half * 0.9, bodyBottom]];
  shape(ctx, body, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, body, { fill: radialGradient(ctx, x, bodyTop + 4.6 * s, 0.5 * s, 6 * s, [[0, FLAME.core], [0.5, FLAME.mid], [1, FLAME.edge]]) });
  ctx.save();
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  for (const dx of [-half * 0.5, half * 0.5]) {
    ctx.moveTo(x + dx, bodyTop);
    ctx.lineTo(x + dx * 0.9, bodyBottom);
  }
  ctx.stroke();
  ctx.restore();
  const foot: Vec2[] = [[x - half - 0.7 * s, bodyBottom], [x + half + 0.7 * s, bodyBottom], [x + half * 0.7, bodyBottom + 1.8 * s], [x - half * 0.7, bodyBottom + 1.8 * s]];
  shape(ctx, foot, { fill: IRON, stroke: INK, width: 0.8 });
}

export interface BracketStyle {
  /** On the post, where the arm leaves it. */
  x: number;
  y: number;
  /** How far the arm reaches (positive = right) and how far its brace drops. */
  reach: number;
  drop: number;
  wood: string;
}

/** A wooden bracket arm with a diagonal brace, ending in an iron hook; returns the hook's position. */
export function drawBracket(ctx: Ctx2D, o: BracketStyle): Vec2 {
  const end: Vec2 = [o.x + o.reach, o.y - 0.6];
  tube(ctx, [[o.x, o.drop + o.y], [o.x + o.reach * 0.62, o.y + 1.2]], 2.4, 2, o.wood, { ink: INK, inkW: INK_W });
  tube(ctx, [[o.x, o.y], end], 3.2, 2.6, o.wood, { ink: INK, inkW: INK_W });
  line(ctx, [[end[0], end[1] + 1], [end[0] + 0.4, end[1] + 2.6]], IRON, 1.2);
  return [end[0], end[1] + 2.4];
}
