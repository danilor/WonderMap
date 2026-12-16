import { resample } from '@wondermap/illustrations/kit';
import type { Context } from './context';
import type { River } from './rivers';

/** Rivers as they are drawn: the course the planning found, and a strip of the layout kept free of towns and names. */

/** Spacing in px of the squares that keep towns and names off the river, and how far from its bank they reach. */
const KEEP_STEP = 28;
const KEEP_MARGIN = 14;

/** The line of a river is already shaped; the builder only has to join the dots finely. */
const FINE_BEND = 30;

export function drawRivers(ctx: Context, rivers: readonly River[]): void {
  const { builder, layout } = ctx;
  for (const river of rivers) {
    builder.path('river', river.points, river.width * 1, { wiggle: 0, bend: FINE_BEND });
    const reach = river.width / 2 + KEEP_MARGIN;
    for (const [x, y] of resample(river.points, KEEP_STEP)) layout.add({ cx: x, cy: y, halfW: reach, halfH: reach, rotation: 0 }, true);
  }
}
