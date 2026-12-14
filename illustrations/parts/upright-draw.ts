import { rgba } from '../kit/colors';
import { linearGradient, tracePoly } from '../kit/draw';
import type { Stops } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { between, railBetween, railOf } from './upright';
import type { Facing, Ground, Rail, Run } from './upright';

/** Painting helpers shared by the upright path styles (see `upright.ts` for the geometry). */

export const SHADOW = '#1d160c';

/** A shadow reaches this much to the right of and below an object, per px of height: the light comes from the upper left. */
export const CAST: Vec2 = [0.3, 0.16];

export function addPoly(path: Path2D, pts: readonly Vec2[]): void {
  pts.forEach((p, i) => (i === 0 ? path.moveTo(p[0], p[1]) : path.lineTo(p[0], p[1])));
  path.closePath();
}

export function addLine(path: Path2D, pts: readonly Vec2[]): void {
  pts.forEach((p, i) => (i === 0 ? path.moveTo(p[0], p[1]) : path.lineTo(p[0], p[1])));
}

export function fillPoly(ctx: Ctx2D, pts: readonly Vec2[], fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  tracePoly(ctx, pts);
  ctx.fill();
}

/** An ink line through the points (closed when the first point is repeated at the end). */
export function inkPoly(ctx: Ctx2D, ink: string, width: number, pts: readonly Vec2[]): void {
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  tracePoly(ctx, pts, false);
  ctx.stroke();
}

/**
 * A gradient that climbs a face from its foot, with its bands parallel to the foot: `lift` px up the face is
 * `lift * |dx|` px across the screen, where (dx, dy) is the direction of the foot.
 */
export function riseGradient(ctx: Ctx2D, foot: Rail, lift: number, stops: Stops): CanvasGradient {
  const a = foot.pts[0]!;
  const b = foot.pts[foot.pts.length - 1]!;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const dx = (b[0] - a[0]) / len;
  const dy = (b[1] - a[1]) / len;
  const flip = dx < 0 ? -1 : 1;
  const reach = Math.max(0.5, lift * Math.abs(dx));
  const mid = foot.pts[foot.pts.length >> 1]!;
  return linearGradient(ctx, mid[0] + dy * flip * reach, mid[1] - dx * flip * reach, mid[0], mid[1], stops);
}

export interface ShadowSpec {
  /** Height of what casts the shadow, and half its thickness on the ground. */
  height: number;
  half: number;
  /** Colour of the shadow, and how dark it is where it starts (0..1). */
  shade: string;
  strength?: number;
}

/**
 * The shadow a run casts on the ground: a band between the edge of its foot that faces away from the light and the same
 * edge pushed along the light.
 */
export function castShadow(ctx: Ctx2D, g: Ground, run: Run, face: Facing, o: ShadowSpec): void {
  const reach: Vec2 = [o.height * CAST[0], o.height * CAST[1]];
  const outward = face.nx * reach[0] + face.ny * reach[1] > 0;
  const sign = outward ? 1 : -1;
  const across = (face.nx * reach[0] + face.ny * reach[1]) * sign;
  if (across < 0.5) return;
  // Pieces overlap at their ends: each shades only the stretch that is its own.
  const from = run.start === 'open' ? Math.max(run.u[0]!, g.own[0]) : run.u[0]!;
  const to = run.end === 'open' ? Math.min(run.u[run.u.length - 1]!, g.own[1]) : run.u[run.u.length - 1]!;
  if (to - from < 0.3) return;
  const edge = railBetween(railOf(run, o.half * sign), from, to);
  const moved = edge.map((p): Vec2 => [p[0] + reach[0], p[1] + reach[1]]);
  const mid = edge[edge.length >> 1]!;
  fillPoly(
    ctx,
    between(edge, moved),
    linearGradient(ctx, mid[0], mid[1], mid[0] + face.nx * sign * across, mid[1] + face.ny * sign * across, [[0, rgba(o.shade, o.strength ?? 0.34)], [1, rgba(o.shade, 0)]]),
  );
}
