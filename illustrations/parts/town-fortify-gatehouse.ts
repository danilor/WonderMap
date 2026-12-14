import { rgba } from '../kit/colors';
import { linearGradient } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { wallRun, type Stone } from './town-fortify';
import { boxTower, type BoxTop } from './town-fortify-box';
import { roundTower, type Mark, type TowerTop } from './town-fortify-towers';

/** A gatehouse seen from the front: a crenellated block with the passage, a tower on each side and the town wall running off to both ends. */

export type Flank =
  | { kind: 'round'; r: number; h: number; top: TowerTop; marks: readonly Mark[] }
  | { kind: 'square'; w: number; d: number; h: number; top: BoxTop; marks: readonly Mark[] };

export interface GatehouseOptions {
  /** Middle of the passage and the ground line of the front face. */
  x: number;
  y: number;
  /** Width of the whole piece: the wall stubs run out to it. */
  width: number;
  stone: Stone;
  rand: Rng;
  /** Distance from the middle to the centre of each flanking tower. */
  span: number;
  block: { w: number; d: number; h: number; top: BoxTop; marks: readonly Mark[] };
  flank: Flank;
  weather?: number;
}

/** The same marks seen from the other side of a tower or a face. */
export function mirror(marks: readonly Mark[]): Mark[] {
  return marks.map((m) => ({ ...m, theta: -(m.theta ?? 0), x: -(m.x ?? 0) }));
}

function drawFlank(ctx: Ctx2D, o: GatehouseOptions, side: -1 | 1): void {
  const f = o.flank;
  const x = o.x + side * o.span;
  const marks = side < 0 ? f.marks : mirror(f.marks);
  if (f.kind === 'round') roundTower(ctx, { x, y: o.y, r: f.r, h: f.h, stone: o.stone, rand: o.rand, top: f.top, marks, weather: o.weather });
  else boxTower(ctx, { x, y: o.y, w: f.w, d: f.d, h: f.h, stone: o.stone, rand: o.rand, top: f.top, marks, weather: o.weather });
}

/** Paint the gatehouse: wall stubs, the block, the shade the towers throw on it, then the two towers. */
export function gatehouse(ctx: Ctx2D, o: GatehouseOptions): void {
  const { x, y, stone, rand } = o;
  const reach = o.flank.kind === 'round' ? o.flank.r : o.flank.w / 2;
  const stub = { stone, rand, y, weather: o.weather };
  wallRun(ctx, 0, x - o.span, stub);
  wallRun(ctx, x + o.span, o.width, stub);
  boxTower(ctx, { x, y, w: o.block.w, d: o.block.d, h: o.block.h, stone, rand, top: o.block.top, marks: o.block.marks, weather: o.weather });

  const left = x - o.span + reach;
  const right = x + o.span - reach;
  const top = y - o.block.h;
  ctx.fillStyle = linearGradient(ctx, left, 0, left + 13, 0, [[0, rgba('#1d160c', 0.3)], [1, rgba('#1d160c', 0)]]);
  ctx.fillRect(left, top, 13, o.block.h);
  ctx.fillStyle = linearGradient(ctx, right - 6, 0, right, 0, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.2)]]);
  ctx.fillRect(right - 6, top, 6, o.block.h);

  drawFlank(ctx, o, -1);
  drawFlank(ctx, o, 1);
}
