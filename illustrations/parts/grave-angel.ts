import { rgba } from '../kit/colors';
import { dot, line, linearGradient, shades, shape } from '../kit/draw';
import type { Shades } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { drawPrism } from './settle-castle';
import { INK, boxFootprint, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_HEIGHT = 19;
const DEFAULT_STONE = '#d0cabb';
const OUTLINE = 1.7;
const STEP_HALF = 3.4;
const STEP_HEIGHT = 1.7;
const PLINTH_HALF = 2.5;
const PLINTH_HEIGHT = 4.6;
const CAP_HALF = 3;
const CAP_HEIGHT = 1.2;
const ARM_WIDTH = 0.085;
const HAND_RADIUS = 0.05;
const HEAD_RADIUS = 0.07;
const HEAD_AT: Vec2 = [0.02, -0.79];

/** The statue is described for a height of 1, feet at the origin, y growing downwards. */
const ROBE: readonly Vec2[] = [[-0.07, -0.7], [-0.12, -0.64], [-0.14, -0.5], [-0.17, -0.3], [-0.21, -0.1], [-0.22, 0], [0.22, 0], [0.21, -0.1], [0.17, -0.3], [0.14, -0.5], [0.12, -0.64], [0.07, -0.7]];
/** Left wing; feathers hang along its lower edge. The right wing is the mirror image. */
const WING: readonly Vec2[] = [
  [-0.1, -0.66], [-0.18, -0.84], [-0.3, -0.97], [-0.42, -1], [-0.49, -0.9], [-0.5, -0.76], [-0.44, -0.77], [-0.43, -0.62], [-0.36, -0.67], [-0.33, -0.5], [-0.27, -0.58], [-0.22, -0.4], [-0.17, -0.52], [-0.12, -0.56],
];
/** Feather tips of the wing, used for the quill lines. */
const FEATHERS: readonly Vec2[] = [[-0.47, -0.78], [-0.4, -0.64], [-0.3, -0.54], [-0.2, -0.46]];
const ARM_LEFT: readonly Vec2[] = [[-0.11, -0.6], [-0.19, -0.5], [-0.15, -0.67], [-0.05, -0.75]];
const ARM_RIGHT: readonly Vec2[] = [[0.11, -0.6], [0.19, -0.5], [0.15, -0.66], [0.08, -0.74]];
const FOLDS: readonly (readonly Vec2[])[] = [
  [[-0.07, -0.58], [-0.1, -0.3], [-0.13, -0.02]],
  [[0.02, -0.56], [0.03, -0.3], [0.05, -0.02]],
  [[0.1, -0.54], [0.12, -0.3], [0.16, -0.03]],
];

export interface AngelOpts {
  /** Height of the figure, without its plinth. */
  h?: number;
  stone?: string;
}

function squareAround(u: number, v: number, half: number): Vec2[] {
  return [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];
}

function drawStatue(ctx: Ctx2D, H: number, tones: Shades): void {
  const P = (p: Vec2): Vec2 => [p[0] * H, p[1] * H];
  const stroke = ARM_WIDTH * H;
  const body = linearGradient(ctx, -0.5 * H, -H, 0.5 * H, 0, [[0, tones.highlight], [0.4, tones.light], [0.7, tones.base], [1, tones.shade]]);

  for (const side of [-1, 1]) {
    const wing = WING.map(([x, y]) => P([x * side, y]));
    shape(ctx, wing, { fill: INK, stroke: INK, width: OUTLINE });
    shape(ctx, wing, { fill: side < 0 ? linearGradient(ctx, -0.5 * H, 0, 0, 0, [tones.light, tones.base]) : linearGradient(ctx, 0, 0, 0.5 * H, 0, [tones.shade, tones.deep]) });
    for (const [fx, fy] of FEATHERS) line(ctx, [P([fx * side, fy]), P([fx * side * 0.55, fy + 0.04])], rgba(tones.deep, 0.5), 0.5);
  }

  const robe = ROBE.map(P);
  shape(ctx, robe, { fill: INK, stroke: INK, width: OUTLINE, smooth: true });
  shape(ctx, robe, { fill: linearGradient(ctx, -0.22 * H, 0, 0.22 * H, 0, [tones.highlight, tones.light, tones.base, tones.shade]), smooth: true });
  for (const fold of FOLDS) line(ctx, fold.map(P), rgba(tones.deep, 0.5), 0.55, { smooth: true });

  const [hx, hy] = P(HEAD_AT);
  dot(ctx, hx, hy, HEAD_RADIUS * H + OUTLINE / 2, INK);
  dot(ctx, hx, hy, HEAD_RADIUS * H, body);
  shape(ctx, [[hx - HEAD_RADIUS * H, hy], [hx - HEAD_RADIUS * H * 0.6, hy - HEAD_RADIUS * H * 0.95], [hx + HEAD_RADIUS * H * 0.7, hy - HEAD_RADIUS * H * 0.8], [hx + HEAD_RADIUS * H, hy - HEAD_RADIUS * H * 0.1]], {
    fill: rgba(tones.deep, 0.5),
    smooth: true,
  });

  for (const [arm, fill] of [[ARM_LEFT, tones.light], [ARM_RIGHT, tones.base]] as const) {
    const pts = arm.map(P);
    line(ctx, pts, INK, stroke + OUTLINE, { smooth: true });
    line(ctx, pts, fill, stroke, { smooth: true });
    const tip = pts[pts.length - 1]!;
    dot(ctx, tip[0], tip[1], HAND_RADIUS * H + OUTLINE / 2, INK);
    dot(ctx, tip[0], tip[1], HAND_RADIUS * H, fill);
  }
}

/** A weeping angel: a winged, veiled mourner with her face in her hands, on a stepped plinth. */
export function addWeepingAngel(st: Stage, u: number, v: number, o: AngelOpts = {}): void {
  const { ctx, iso, scene } = st;
  const H = o.h ?? DEFAULT_HEIGHT;
  const stone = o.stone ?? DEFAULT_STONE;
  const tones = shades(stone);
  const top = STEP_HEIGHT + PLINTH_HEIGHT + CAP_HEIGHT;
  const [x, y] = iso(u, v, top);
  scene.shadow(shadowOf(boxFootprint(iso, u - STEP_HALF, v - STEP_HALF, STEP_HALF * 2, STEP_HALF * 2), top + H * 0.8, 0.5));
  scene.add(u + v, () => {
    drawPrism(ctx, iso, { poly: squareAround(u, v, STEP_HALF), h: STEP_HEIGHT, stone });
    drawPrism(ctx, iso, { poly: squareAround(u, v, PLINTH_HALF), z0: STEP_HEIGHT, h: PLINTH_HEIGHT, stone });
    drawPrism(ctx, iso, { poly: squareAround(u, v, CAP_HALF), z0: STEP_HEIGHT + PLINTH_HEIGHT, h: CAP_HEIGHT, stone });
    ctx.save();
    ctx.translate(x, y);
    drawStatue(ctx, H, tones);
    ctx.restore();
  });
}
