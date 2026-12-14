import { mix } from '../kit/colors';
import type { Ctx2D, Rng } from '../kit/types';
import { drawBox } from './town-cart';
import type { Proj } from './town-cart';

/** Open cart beds and the geometry shared by carts and wagons. */

export interface Bed {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Height of the top of the floor boards. */
  floor: number;
  /** Height of the sides above the floor. */
  wall: number;
  wood: string;
  rand: Rng;
  /** Board thickness. */
  th?: number;
  /** Take the rear (left) or front (right) board away. */
  noTail?: boolean;
  noHead?: boolean;
  /** Height of the front board when it differs from the sides. */
  head?: number;
}

/** Floor, far side and rear board: everything the load is drawn in front of. */
export function bedBack(ctx: Ctx2D, P: Proj, b: Bed): void {
  const th = b.th ?? 1.7;
  const frame = mix(b.wood, '#1b1209', 0.3);
  drawBox(ctx, P, { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.floor - 3, z1: b.floor }, { wood: frame, rand: b.rand, rows: 1, topRows: 3 });
  drawBox(ctx, P, { x0: b.x0, x1: b.x1, y0: b.y1 - th, y1: b.y1, z0: b.floor, z1: b.floor + b.wall }, { wood: b.wood, rand: b.rand, dim: 0.26 });
  if (!b.noTail) {
    drawBox(ctx, P, { x0: b.x0, x1: b.x0 + th, y0: b.y0, y1: b.y1 - th, z0: b.floor, z1: b.floor + b.wall }, { wood: b.wood, rand: b.rand, dimEnd: 0.24 });
  }
}

/** Near side and front board: they overlap the load. */
export function bedFront(ctx: Ctx2D, P: Proj, b: Bed): void {
  const th = b.th ?? 1.7;
  if (!b.noHead) {
    drawBox(ctx, P, { x0: b.x1 - th, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.floor, z1: b.floor + (b.head ?? b.wall) }, { wood: b.wood, rand: b.rand });
  }
  drawBox(ctx, P, { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y0 + th, z0: b.floor, z1: b.floor + b.wall }, { wood: b.wood, rand: b.rand, end: b.noHead === true });
}

/**
 * Pitch (radians, positive lifts the front) that parks a vehicle on the tip of a shaft or handle. The tip lies `reach` in
 * front of the pivot (negative: behind), `rise` above it, and has to end `drop` below it.
 */
export function restPitch(reach: number, rise: number, drop: number): number {
  const a = Math.atan2(rise, Math.abs(reach));
  const p = a + Math.asin(Math.min(1, drop / Math.hypot(reach, rise)));
  return reach < 0 ? p : -p;
}
