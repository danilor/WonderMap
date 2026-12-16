import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { paintFeather } from './creature-wing-feather';
import { INK } from './nature-common';

/** The eagle head of a griffin, facing +x with the nape at the origin. */

interface EagleColors {
  head: string;
  beak: string;
  eye: string;
}

export interface EagleHead {
  /** 1 is a head about 36 px long. */
  size: number;
  /** Beak opening in radians. */
  open: number;
  /** Feathers behind the skull: swept back like a crest, or pricked up like ears. */
  crest: 'swept' | 'tufts';
}

/** Crest feathers as [base, tip, width]. */
const CRESTS: Record<EagleHead['crest'], readonly (readonly [Vec2, Vec2, number])[]> = {
  swept: [[[3, -14], [-13, -21], 6.5], [[0, -11], [-17, -14], 6.5], [[-3, -7], [-18, -6], 6]],
  tufts: [[[5, -14], [-1, -27], 6.5], [[1, -13], [-9, -25], 6], [[-2, -9], [-14, -17], 5.5]],
};
const SKULL: readonly Vec2[] = [[-6, -5], [-3, -12], [4, -15.5], [11, -14.5], [16, -10.5], [19, -6], [20, -1], [17, 3], [13, 7], [7, 10], [-1, 10], [-7, 6]];
const BEAK: readonly Vec2[] = [[13, -10], [21, -12], [28, -9.5], [33, -4], [35, 3], [36, 8.5], [32.5, 6], [29.5, 2.5], [24, 0.8], [17, 1.2], [13, 0]];
const LOWER: readonly Vec2[] = [[13, 1], [22, 1.6], [29, 3.6], [30, 6], [25, 7], [17, 6.4], [12, 4.5]];
const BROW: readonly Vec2[] = [[3, -10.5], [10, -11.4], [16.5, -8.4], [18, -5.6], [11, -7.8], [4, -7.6]];
const HINGE: Vec2 = [14, 2];
const MAW = '#4d1a22';
const TONGUE = '#c9606b';
const CHEEK_STROKES: readonly (readonly Vec2[])[] = [[[0, 2], [4, 5], [9, 6.4]], [[-2, -1], [3, 2.4], [8, 3.6]], [[6, 8.5], [10, 7.2], [13, 4.6]]];

/** Draws a head with a hooked beak, a fierce brow and a golden eye. */
export function drawEagleHead(ctx: Ctx2D, at: Vec2, angle: number, c: EagleColors, h: EagleHead): void {
  const T = shades(c.head);
  const B = shades(c.beak);
  const rot = (p: Vec2): Vec2 => {
    const dx = p[0] - HINGE[0];
    const dy = p[1] - HINGE[1];
    return [HINGE[0] + dx * Math.cos(h.open) - dy * Math.sin(h.open), HINGE[1] + dx * Math.sin(h.open) + dy * Math.cos(h.open)];
  };
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(angle);
  ctx.scale(h.size, h.size);

  for (const [base, tip, width] of CRESTS[h.crest]) paintFeather(ctx, base, tip, width, [T.light, T.base, T.shade], { point: 0.6 });

  if (h.open > 0.05) {
    shape(ctx, [[14, 0.6], [24, 0.6], [32, 3.4], rot([30, 4.6]), rot([22, 3.2]), rot([14, 2.4])], { fill: MAW, smooth: true });
    shape(ctx, [rot([15, 3]), rot([24, 3.6]), rot([28, 4.4]), rot([20, 5.4])], { fill: TONGUE, smooth: true });
  }
  shape(ctx, h.open > 0.05 ? LOWER.map(rot) : LOWER, { fill: linearGradient(ctx, 14, 2, 28, 8, [B.light, B.shade]), stroke: INK, width: 1.2, smooth: true });

  shape(ctx, SKULL, { fill: linearGradient(ctx, -4, -15, 14, 9, [T.highlight, T.light, c.head, T.shade]), stroke: INK, width: 1.4, smooth: true });
  for (const stroke of CHEEK_STROKES) line(ctx, stroke, rgba(T.deep, 0.45), 0.8);
  shape(ctx, [[-5, -6], [-2, -11.5], [4, -14], [9, -13.6], [4, -9], [-1, -4]], { fill: rgba('#ffffff', 0.22), smooth: true });

  shape(ctx, BEAK, { fill: linearGradient(ctx, 13, -12, 33, 8, [B.highlight, B.light, c.beak, B.shade]), stroke: INK, width: 1.4, smooth: true });
  line(ctx, [[15, -9.4], [22, -10.6], [28, -8.2]], rgba(B.highlight, 0.85), 0.9);
  line(ctx, [[17, 1.2], [24, 0.8], [29.5, 2.5]], rgba(B.deep, 0.7), 0.9);
  ellipse(ctx, 20, -5.6, 1.7, 0.8, { fill: rgba(B.deep, 0.85), rotation: -0.35 });

  ellipse(ctx, 10, -5.4, 3.3, 3.1, { fill: c.eye, stroke: INK, width: 0.9 });
  dot(ctx, 10.5, -5.2, 1.6, INK);
  dot(ctx, 9.2, -6.4, 0.7, '#ffffff');
  shape(ctx, BROW, { fill: mix(T.shade, T.deep, 0.5), stroke: INK, width: 1, smooth: true });
  line(ctx, [[3.4, -10.2], [10, -11], [16.4, -8.4]], rgba(T.highlight, 0.55), 0.7);
  ctx.restore();
}
