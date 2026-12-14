import type { Ctx2D } from '../kit/types';
import { beam, vehicleShadow, wheelAt } from './town-cart';
import type { Proj, WheelLook } from './town-cart';
import type { Bed } from './town-wagon';

/** The running gear of a four-wheeled wagon: wheels at two axles and a pole that rests on the ground when unhitched. */

export interface Axle {
  x: number;
  r: number;
}

/** Wheel names: rear/front axle, near/far side. */
export type WheelName = 'rn' | 'rf' | 'fn' | 'ff';

export interface Chassis {
  bed: Bed;
  rear: Axle;
  front: Axle;
  wheel: WheelLook;
  frame: string;
  /** Length of the pole beyond the bed; its tip rests on the ground. */
  pole: number;
  without?: readonly WheelName[];
}

const GAP = 2.6;

function drawWheels(ctx: Ctx2D, P: Proj, c: Chassis, near: boolean): void {
  const { bed } = c;
  const y = near ? bed.y0 - GAP : bed.y1 + GAP;
  const sides: readonly (readonly [WheelName, Axle])[] = [[near ? 'rn' : 'rf', c.rear], [near ? 'fn' : 'ff', c.front]];
  for (const [name, axle] of sides) {
    if (!c.without?.includes(name)) wheelAt(ctx, P, axle.x, y, axle.r, c.wheel);
  }
}

/** Ground shadow, far wheels and the pole, which runs between the two wheel planes. */
export function chassisBack(ctx: Ctx2D, P: Proj, c: Chassis): void {
  const { bed } = c;
  vehicleShadow(ctx, P, { x0: bed.x0, x1: bed.x1 + c.pole * 0.6, y0: bed.y0, y1: bed.y1 }, 0.3);
  drawWheels(ctx, P, c, false);
  const mid = (bed.y0 + bed.y1) / 2;
  const tip = bed.x1 + c.pole;
  beam(ctx, P(c.front.x, mid, c.front.r), P(tip, mid, 1.8), 2.7, c.frame);
  beam(ctx, P(tip, mid - 5.5, 2), P(tip, mid + 5.5, 2), 1.9, c.frame);
}

export function chassisFront(ctx: Ctx2D, P: Proj, c: Chassis): void {
  drawWheels(ctx, P, c, true);
}
