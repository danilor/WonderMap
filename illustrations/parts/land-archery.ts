import { rgba } from '../kit/colors';
import { dot, line, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, quadPts } from './nature-common';
import { OUTLINE, SHADOW, STEEL, alongShaft, lyingShadow, planted } from './land-weapons';

const SHAFT = 1.1;
const ARROW_WOOD = '#d9c08b';
const BOW_WOOD = '#8a5f38';
const STRING = '#e7ddc4';
/** Length of the arrowhead showing on an arrow that lies on the ground. */
const ARROWHEAD = 3.4;

export interface ArrowStyle {
  /** Where the arrow enters the ground, or its head when it lies down. */
  x: number;
  y: number;
  length: number;
  /** Radians from the vertical, positive leaning to the right. */
  lean?: number;
  /** Colour of the feathers. */
  vane?: string;
  /** Snapped short, without feathers. */
  broken?: boolean;
  lying?: boolean;
  /** Stuck in a shield or a timber, so there is no earth thrown up around its foot. */
  bare?: boolean;
}

/** An arrow with a pale ash shaft and a pair of feathers, standing in the ground or lying on it. */
export function drawArrow(ctx: Ctx2D, o: ArrowStyle): void {
  const lean = o.lean ?? 0;
  const top = -o.length;
  const vane = shades(o.vane ?? '#ece6d6');
  const feather: Vec2[] = [[0, top + 6.2], [1.5, top + 4.4], [2.1, top + 0.3], [0, top + 1.4]];
  const paint = (): void => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(lean);
    line(ctx, [[0, 0], [0, top]], INK, SHAFT + OUTLINE * 2);
    if (o.lying) shape(ctx, [[-1.3, 0.4], [0, ARROWHEAD], [1.3, 0.4]], { fill: shades(STEEL).light, stroke: INK, width: OUTLINE });
    line(ctx, [[0, 0], [0, top]], ARROW_WOOD, SHAFT);
    if (o.broken) {
      shape(ctx, [[-0.9, top + 0.6], [-0.2, top - 1.4], [0.9, top + 0.3]], { fill: ARROW_WOOD, stroke: INK, width: 0.5 });
    } else {
      for (const s of [-1, 1]) {
        const f = feather.map(([x, y]): Vec2 => [x * s, y]);
        shape(ctx, f, { fill: s < 0 ? vane.base : vane.highlight, stroke: INK, width: 0.55 });
        line(ctx, [[0.3 * s, top + 4.8], [1.5 * s, top + 1.1]], rgba(INK, 0.35), 0.35);
      }
    }
    ctx.restore();
  };
  if (o.lying) {
    lyingShadow(ctx, [o.x, o.y], alongShaft(o.x, o.y, lean, o.length), 1.8);
    paint();
  } else if (o.bare) {
    softBlob(ctx, o.x + 1, o.y + 0.5, 2.6, 1, SHADOW, 0.5);
    paint();
  } else {
    planted(ctx, o.x, o.y, paint);
  }
}

export interface BowStyle {
  /** Centre of the bow. */
  x: number;
  y: number;
  /** Tip to tip. */
  length: number;
  /** Radians, 0 being flat and horizontal. */
  angle?: number;
  /** The string has snapped and hangs loose. */
  snapped?: boolean;
}

/** A bow lying on the ground, its limbs bowed towards the back. */
export function drawBow(ctx: Ctx2D, o: BowStyle): void {
  const half = o.length / 2;
  const limb = quadPts([-half, 0], [0, -o.length * 0.34], [half, 0], 10);
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.angle ?? 0);
  line(ctx, limb.map(([x, y]): Vec2 => [x + 1.2, y + 1.8]), rgba('#1d160c', 0.3), 2.4);
  line(ctx, limb, INK, 2.6 + OUTLINE * 2);
  line(ctx, limb, BOW_WOOD, 2.6);
  line(ctx, limb.map(([x, y]): Vec2 => [x - 0.2, y - 0.7]), '#c99a62', 0.7);
  if (o.snapped) {
    line(ctx, [[-half, 0], [-half + 2.6, 2.4], [-half + 5, 2.8]], STRING, 0.6);
    line(ctx, [[half, 0], [half - 3.6, 1.8]], STRING, 0.6);
  } else {
    line(ctx, [[-half, 0], [half, 0]], STRING, 0.6);
  }
  dot(ctx, -half, 0, 1.1, INK);
  dot(ctx, half, 0, 1.1, INK);
  ctx.restore();
}
