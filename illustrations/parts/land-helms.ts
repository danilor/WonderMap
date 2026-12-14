import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import { OUTLINE, SHADOW, STEEL } from './land-weapons';

const DARK = '#17110a';

export interface HelmStyle {
  /** Where the helm touches the ground. */
  x: number;
  y: number;
  kind: 'great' | 'kettle' | 'cone';
  /** Which way the helm looks. */
  facing?: 1 | -1;
  /** Radians the helm has toppled over: 0 stands upright, 1.4 lies on its side with its opening showing. */
  tipped?: number;
  /** About 9 px wide at 1. */
  s?: number;
}

const GREAT: readonly Vec2[] = [[-4.4, 0.2], [-4.7, -3.2], [-4.4, -7.8], [-3.2, -10.2], [-1.4, -11], [1.4, -11], [3.2, -10.2], [4.4, -7.8], [4.7, -3.2], [4.4, 0.2], [3, 1.1], [0, 1.5], [-3, 1.1]];
const KETTLE: readonly Vec2[] = [[-4, -1.2], [-4.1, -4.4], [-2.8, -7.6], [-0.4, -9.2], [2.4, -8], [3.9, -4.6], [4, -1.2]];
const CONE: readonly Vec2[] = [[-4.2, 0.2], [-4, -3.4], [-2.9, -7], [-1, -10.6], [0.6, -12.6], [1.8, -10], [3.4, -6.4], [4.2, -3], [4.3, 0.2]];
const BRIM = { y: -1.2, rx: 7.6, ry: 2.1 } as const;

/** A steel helmet standing on the ground or knocked over: a flat-topped great helm, a brimmed kettle hat or a cone. */
export function drawHelm(ctx: Ctx2D, o: HelmStyle): void {
  const s = o.s ?? 1;
  const facing = o.facing ?? 1;
  const tipped = o.tipped ?? 0;
  const steel = shades(STEEL);
  const body = o.kind === 'great' ? GREAT : o.kind === 'kettle' ? KETTLE : CONE;
  const smooth = o.kind !== 'great';
  const half = o.kind === 'kettle' ? BRIM.rx : 4.5;
  const gradient = linearGradient(ctx, -half, 0, half, 0, [[0, steel.highlight], [0.3, steel.light], [0.65, steel.base], [1, steel.deep]]);

  softBlob(ctx, o.x + 1.6 * s, o.y + 0.5 * s, half * 1.15 * s, 1.7 * s, SHADOW, 0.5);
  ctx.save();
  ctx.translate(o.x, o.y - Math.sin(Math.abs(tipped)) * 4.4 * s);
  ctx.rotate(tipped * facing);
  ctx.scale(facing * s, s);
  if (o.kind === 'kettle') {
    ellipse(ctx, 0, BRIM.y, BRIM.rx, BRIM.ry, { fill: INK, stroke: INK, width: OUTLINE * 2 });
    ellipse(ctx, 0, BRIM.y, BRIM.rx, BRIM.ry, { fill: gradient });
    ellipse(ctx, 0.4, BRIM.y - 0.2, 4.4, 1.1, { fill: rgba(DARK, 0.6) });
  }
  shape(ctx, body, { fill: INK, stroke: INK, width: OUTLINE * 2, smooth });
  shape(ctx, body, { fill: gradient, smooth });
  if (o.kind === 'great') {
    ellipse(ctx, 0, -11, 2.9, 0.9, { fill: steel.highlight, stroke: INK, width: 0.6 });
    shape(ctx, [[-0.2, -7.3], [4.5, -7.3], [4.5, -6], [-0.2, -6]], { fill: DARK });
    line(ctx, [[2.3, -6], [2.3, -1.6]], rgba(DARK, 0.85), 0.9);
    for (const y of [-4.6, -3.2, -1.8]) dot(ctx, 3.6, y, 0.45, DARK);
    line(ctx, [[-4.6, -2.4], [4.6, -2.4]], rgba(INK, 0.35), 0.5);
  } else {
    line(ctx, [[-3.8, -2.6], [3.8, -2.6]], rgba(INK, 0.45), 0.6);
    line(ctx, [[-2.2, -7.2], [-0.4, -9]], rgba(steel.highlight, 0.9), 0.8);
  }
  if (tipped > 0.5) ellipse(ctx, 0, -0.1, half * 0.88, 1.5, { fill: DARK, stroke: steel.shade, width: 0.6 });
  ctx.restore();
}
