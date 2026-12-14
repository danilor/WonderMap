import { mix } from '../kit/colors';
import { shades } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { IRON, drawWheel } from './town-cart';
import type { WheelLook } from './town-cart';

/** A wheel lying on the ground: the thickness shows below the face. */
export function flatWheel(ctx: Ctx2D, cx: number, cy: number, r: number, look: WheelLook): void {
  const tread = mix(shades(look.wood).shade, IRON, look.tire === null ? 0.1 : 0.4);
  drawWheel(ctx, cx, cy, r, { ...look, squash: 0.42, angle: Math.PI / 2, thickness: [0, 1], width: 3.4, tread });
}

/** A wheel standing on its rim, turned slightly away from the viewer; a positive `lean` tips its top to the right. */
export function leaningWheel(ctx: Ctx2D, cx: number, cy: number, r: number, look: WheelLook, squash = 0.86, lean = 0): void {
  const s = Math.sqrt(1 - squash * squash);
  const thickness: Vec2 = [Math.cos(lean) * s * 1.1, Math.sin(lean) * s * 1.1 - s * 0.3];
  drawWheel(ctx, cx, cy, r, { ...look, squash, angle: lean, thickness, width: Math.max(2.4, r * 0.3) });
}
