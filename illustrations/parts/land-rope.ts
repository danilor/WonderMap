import { rgba } from '../kit/colors';
import { line, shades } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './nature-common';

const ROPE = '#c9a96c';
/** Dash pattern across the strand that reads as the twist of the rope. */
const TWIST: readonly number[] = [0.7, 1.5];

/** A length of rope along a smooth path: inked, with the twist of its strands and a thin highlight. */
export function drawRope(ctx: Ctx2D, pts: readonly Vec2[], width = 1.9, color = ROPE): void {
  const tones = shades(color);
  line(ctx, pts, INK, width + 2, { smooth: true });
  line(ctx, pts, color, width, { smooth: true });
  line(ctx, pts, rgba(tones.deep, 0.55), width * 0.9, { smooth: true, cap: 'butt', dash: TWIST });
  line(ctx, pts.map(([x, y]): Vec2 => [x - 0.3, y - 0.45]), rgba(tones.highlight, 0.6), 0.55, { smooth: true });
}
