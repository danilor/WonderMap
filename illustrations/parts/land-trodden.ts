import { mix, rgba } from '../kit/colors';
import { linearGradient, shape, softBlob, taper } from '../kit/draw';
import { blob } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, sprinkle } from './nature-common';

export interface TroddenStyle {
  x: number;
  y: number;
  rx: number;
  ry: number;
  earth: string;
  /** Pale dusty tracks that cross at the centre, the way a crossroads is worn into the ground. */
  tracks?: boolean;
}

/** A worn track fading out at both ends: two tapers meeting in the middle. */
function track(ctx: Ctx2D, a: Vec2, mid: Vec2, b: Vec2, width: number, color: string): void {
  taper(ctx, [a, [(a[0] + mid[0]) / 2, (a[1] + mid[1]) / 2], mid], 1, width, color);
  taper(ctx, [mid, [(mid[0] + b[0]) / 2, (mid[1] + b[1]) / 2], b], width, 1, color);
}

/** A patch of bare, trampled earth with speckles, optionally worn by two tracks that cross. */
export function drawTrodden(ctx: Ctx2D, rand: Rng, o: TroddenStyle): void {
  softBlob(ctx, o.x + o.rx * 0.08, o.y + o.ry * 0.12, o.rx * 1.12, o.ry * 1.2, '#1d160c', 0.2);
  const patch = blob(rand, o.x, o.y, o.rx * 0.92, o.ry * 0.86, { points: 18, jitter: 0.17, lobes: 3, lobeAmp: 0.1 });
  shape(ctx, patch, {
    fill: linearGradient(ctx, o.x - o.rx, o.y - o.ry, o.x + o.rx * 0.8, o.y + o.ry, [[0, mix(o.earth, '#fff1c8', 0.2)], [1, mix(o.earth, '#2b2552', 0.28)]]),
    stroke: rgba(INK, 0.4),
    width: 0.8,
    smooth: true,
    alpha: 0.92,
  });
  if (o.tracks) {
    const pale = rgba(mix(o.earth, '#f3e7c4', 0.66), 0.95);
    track(ctx, [o.x - o.rx * 0.98, o.y + 1.2], [o.x, o.y + 0.2], [o.x + o.rx * 0.98, o.y - 0.9], 3.8, pale);
    track(ctx, [o.x + 2.6, o.y + o.ry * 0.72], [o.x, o.y], [o.x - 2.8, o.y - o.ry * 0.7], 5, pale);
  }
  sprinkle(ctx, rand, o.x, o.y, o.rx * 0.8, o.ry * 0.7, 16, rgba(INK, 0.4), 0.6);
  sprinkle(ctx, rand, o.x, o.y, o.rx * 0.8, o.ry * 0.7, 10, rgba(mix(o.earth, '#fff1c8', 0.6), 0.6), 0.6);
}
