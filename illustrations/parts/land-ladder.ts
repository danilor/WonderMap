import { rgba } from '../kit/colors';
import { line, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { OUTLINE, SHADOW } from './land-weapons';
import { INK } from './nature-common';
import { WOOD } from './settle-geom';

/** The ground is seen at a slant, so distances across it are foreshortened by this much. */
const FLAT = 0.5;
const RAIL = 2.4;
const RUNG = 1.6;
const HOOK = 1.3;
const IRON = '#5b5148';
const CAST: Vec2 = [1.4, 1.8];
/** Where along a broken ladder (0 foot, 1 head) the rail snaps, and how far the severed end has slid away. */
const SNAP = 0.56;
const SLIP: Vec2 = [1.4, 1.9];

export interface LadderStyle {
  /** The foot of the ladder, on the ground. */
  x: number;
  y: number;
  length: number;
  /** Distance between the rails. */
  width: number;
  /** Direction along the ground in radians: 0 runs right and a positive angle runs towards the viewer. */
  angle: number;
  rungs: number;
  /** One rung gone and one rail snapped part-way. */
  broken?: boolean;
  /** Iron hooks at the head, for hauling the ladder up a wall. */
  hooks?: boolean;
}

/** A siege ladder lying on the ground. */
export function drawLadder(ctx: Ctx2D, o: LadderStyle): void {
  const cos = Math.cos(o.angle);
  const sin = Math.sin(o.angle);
  const P = (s: number, t: number, slip = false): Vec2 => [o.x + s * cos - t * sin + (slip ? SLIP[0] : 0), o.y + (s * sin + t * cos) * FLAT + (slip ? SLIP[1] : 0)];
  const wood = shades(WOOD.base);
  const half = o.width / 2;
  const snapAt = o.length * SNAP;
  const missing = o.broken ? Math.floor(o.rungs / 2) : -1;
  const rungAt = Array.from({ length: o.rungs }, (_, i) => ((i + 1) * o.length) / (o.rungs + 1)).filter((_, i) => i !== missing);
  const rails: Vec2[][] = [];
  for (const side of [-1, 1]) {
    const t = side * half;
    if (o.broken && side === 1) rails.push([P(0, t), P(snapAt, t)], [P(snapAt + 3, t, true), P(o.length, t, true)]);
    else rails.push([P(0, t), P(o.length, t)]);
  }

  for (const r of rails) line(ctx, r.map(([x, y]): Vec2 => [x + CAST[0], y + CAST[1]]), rgba(SHADOW, 0.32), RAIL + 0.6);
  for (const s of rungAt) line(ctx, [P(s, -half), P(s, half)], INK, RUNG + OUTLINE * 2);
  for (const s of rungAt) line(ctx, [P(s, -half), P(s, half)], wood.light, RUNG);
  for (const r of rails) line(ctx, r, INK, RAIL + OUTLINE * 2);
  for (const r of rails) line(ctx, r, wood.base, RAIL);
  for (const r of rails) line(ctx, r.map(([x, y]): Vec2 => [x - 0.2, y - 0.8]), wood.highlight, RAIL * 0.3);
  if (o.broken) {
    for (const [point, dir] of [[P(snapAt, half), 1], [P(snapAt + 3, half, true), -1]] as const) {
      const [x, y] = point;
      shape(ctx, [[x, y - 1.5], [x + dir * 2.6, y - 0.6], [x + dir * 1, y + 0.2], [x + dir * 2.2, y + 1.4], [x, y + 1.5]], { fill: wood.light, stroke: INK, width: OUTLINE * 0.8 });
    }
  }
  if (o.hooks) {
    for (const side of [-1, 1]) {
      const t = side * half;
      const slip = o.broken === true && side === 1;
      const hook: Vec2[] = [P(o.length, t, slip), P(o.length + 3.2, t, slip), P(o.length + 4.4, t - side * 2, slip)];
      line(ctx, hook, INK, HOOK + OUTLINE * 2);
      line(ctx, hook, IRON, HOOK);
    }
  }
}
