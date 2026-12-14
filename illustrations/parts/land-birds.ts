import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './nature-common';

/** Black plumage with a blue sheen, and the pale glint that keeps the eye visible. */
const CROW = { base: '#2e2d3a', light: '#5a5b6e', deep: '#17161f', beak: '#1d1c24', eye: '#e2dccb' } as const;
const BEAK = '#dca844';
const OUTLINE = 0.9;

interface Placement {
  /** Where the feet touch (or the centre of a flying bird). */
  x: number;
  y: number;
  /** 1 is a songbird about 11 units long, or a crow about 15. */
  s?: number;
  facing?: 1 | -1;
}

function placed(ctx: Ctx2D, o: Placement, paint: () => void): void {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale((o.facing ?? 1) * (o.s ?? 1), o.s ?? 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  paint();
  ctx.restore();
}

export interface SongbirdStyle extends Placement {
  body: string;
  belly: string;
  wing: string;
}

/** A small perched songbird (sparrow, finch) seen from the side. */
export function drawSongbird(ctx: Ctx2D, o: SongbirdStyle): void {
  const tones = shades(o.body);
  const wing = shades(o.wing);
  placed(ctx, o, () => {
    line(ctx, [[0.6, -2.8], [0.4, 0]], INK, 0.8);
    line(ctx, [[-0.9, -2.8], [-1.1, 0]], INK, 0.8);
    shape(ctx, [[-3.4, -4.8], [-9.4, -2.5], [-8.6, -1.2], [-2.8, -3.2]], { fill: wing.shade, stroke: INK, width: OUTLINE });
    ellipse(ctx, 0, -5.2, 4.8, 3.5, { rotation: -0.35, fill: linearGradient(ctx, -3, -9, 3, -1, [tones.highlight, tones.base, tones.shade]), stroke: INK, width: OUTLINE });
    ellipse(ctx, 1.4, -3.9, 2.7, 1.9, { rotation: -0.3, fill: o.belly });
    ellipse(ctx, -1.4, -5.4, 3.3, 1.8, { rotation: 0.3, fill: wing.base, stroke: INK, width: 0.7 });
    line(ctx, [[-3.2, -4.6], [0.2, -4.2]], rgba(wing.highlight, 0.7), 0.6);
    dot(ctx, 3.9, -8.7, 2.7 + OUTLINE * 0.5, INK);
    dot(ctx, 3.9, -8.7, 2.7, linearGradient(ctx, 2, -11, 6, -6, [tones.highlight, tones.base, tones.shade]));
    shape(ctx, [[6.2, -9.2], [8.8, -8.3], [6.3, -7.7]], { fill: BEAK, stroke: INK, width: 0.7 });
    dot(ctx, 4.8, -9.3, 0.6, INK);
    dot(ctx, 4.95, -9.45, 0.22, '#ffffff');
  });
}

export interface CrowStyle extends Placement {
  /** Standing upright, or with the head down to peck at the ground. */
  pose?: 'stand' | 'peck';
}

/** A crow or raven on its feet, black with a blue sheen. */
export function drawCrow(ctx: Ctx2D, o: CrowStyle): void {
  const peck = o.pose === 'peck';
  placed(ctx, o, () => {
    line(ctx, [[0.9, -3.4], [0.7, 0], [2.2, 0.2]], INK, 0.9);
    line(ctx, [[-1.2, -3.4], [-1.5, 0], [0.1, 0.2]], INK, 0.9);
    shape(ctx, [[-4.6, -6.2], [-12.6, -2.4], [-11.4, -0.3], [-3.6, -3.4]], { fill: CROW.deep, stroke: INK, width: OUTLINE });
    const body = linearGradient(ctx, -4, -11, 4, -3, [CROW.light, CROW.base, CROW.deep]);
    ellipse(ctx, 0, -7.2, 6.3, 3.9, { rotation: peck ? -0.7 : -0.38, fill: body, stroke: INK, width: OUTLINE });
    ellipse(ctx, -1.6, -7.4, 4.9, 2.5, { rotation: peck ? -0.6 : -0.28, fill: CROW.base, stroke: INK, width: 0.7 });
    line(ctx, [[-5, -6.4], [-0.6, -5.8]], rgba(CROW.light, 0.8), 0.7);
    const head: Vec2 = peck ? [6.4, -5.8] : [5, -11.6];
    dot(ctx, head[0], head[1], 3 + OUTLINE * 0.5, INK);
    dot(ctx, head[0], head[1], 3, linearGradient(ctx, head[0] - 3, head[1] - 3, head[0] + 3, head[1] + 3, [CROW.light, CROW.base, CROW.deep]));
    const beak: Vec2[] = peck
      ? [[8.7, -6.4], [12.6, -3.3], [8.1, -4.4]]
      : [[7.4, -12.4], [12.2, -10.9], [7.7, -9.4]];
    shape(ctx, beak, { fill: CROW.beak, stroke: INK, width: 0.7 });
    line(ctx, [beak[0]!, [(beak[0]![0] + beak[1]![0]) / 2, (beak[0]![1] + beak[1]![1]) / 2 - 0.1]], rgba(CROW.light, 0.9), 0.5);
    dot(ctx, head[0] + 0.9, head[1] - 0.8, 0.62, CROW.eye);
  });
}

export interface FlyingCrowStyle extends Placement {
  /** Wings raised or beating down. */
  wings?: 'up' | 'down';
}

const WING_UP: readonly Vec2[] = [[0.4, -1.4], [1.2, -6.5], [-0.6, -10.8], [-3.6, -12.6], [-4.2, -9.6], [-6.2, -10.2], [-5.4, -7], [-7.6, -7.2], [-5.6, -3.8], [-3.4, -0.8]];

/** A crow in flight, centred on its body. */
export function drawFlyingCrow(ctx: Ctx2D, o: FlyingCrowStyle): void {
  const flip = o.wings === 'down' ? -0.8 : 1;
  const wing = (dx: number, dy: number, k: number): Vec2[] => WING_UP.map(([px, py]): Vec2 => [px * k + dx, py * k * flip + dy]);
  placed(ctx, o, () => {
    shape(ctx, wing(2.6, 0.4, 0.86), { fill: CROW.deep, stroke: INK, width: 0.8 });
    shape(ctx, [[-3.4, -0.2], [-9, 1.4], [-8.6, -1.2]], { fill: CROW.deep, stroke: INK, width: 0.8 });
    ellipse(ctx, 0, 0, 4.6, 2.2, { rotation: -0.15, fill: linearGradient(ctx, -3, -3, 3, 3, [CROW.light, CROW.base, CROW.deep]), stroke: INK, width: OUTLINE });
    dot(ctx, 4.6, -0.9, 2.1 + 0.4, INK);
    dot(ctx, 4.6, -0.9, 2.1, CROW.base);
    shape(ctx, [[6.3, -1.4], [9.6, -0.4], [6.3, 0.4]], { fill: CROW.beak, stroke: INK, width: 0.7 });
    shape(ctx, wing(0, 0, 1), { fill: linearGradient(ctx, -6, -12, 2, 0, [CROW.light, CROW.base, CROW.deep]), stroke: INK, width: OUTLINE });
  });
}
