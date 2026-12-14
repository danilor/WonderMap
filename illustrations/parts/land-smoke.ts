import { mix } from '../kit/colors';
import { softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';

const PUFFS = 9;
/** Black smoke of burning timber and pale smoke of smouldering embers: the foot and the top of the column. */
const SOOT = ['#2b2622', '#6d665f'] as const;
const ASH = ['#6f6a64', '#bdb7ad'] as const;
/** How much wider the top of the column is than its foot. */
const WIDENING = 1.4;
const SWAY = 0.3;

export interface SmokeStyle {
  /** The foot of the column. */
  x: number;
  y: number;
  /** How far up the column rises. */
  height: number;
  /** Radius of the lowest puff. */
  width: number;
  /** Sideways drift of the top, positive to the right. */
  drift?: number;
  /** Black smoke of a burning timber instead of the pale grey of embers. */
  dark?: boolean;
}

/** A column of smoke made of soft puffs that grow, lighten and thin out as they rise. */
export function drawSmokeColumn(ctx: Ctx2D, rand: Rng, o: SmokeStyle): void {
  const [low, high] = o.dark ? SOOT : ASH;
  const phase = rand.range(0, TAU);
  const strength = o.dark ? 0.82 : 0.6;
  for (let i = 0; i < PUFFS; i++) {
    const t = i / (PUFFS - 1);
    const r = o.width * (1 + WIDENING * t);
    const x = o.x + (o.drift ?? 0) * t * t + Math.sin(phase + t * 5) * o.width * SWAY * t;
    softBlob(ctx, x, o.y - o.height * t, r, r * 0.9, mix(low, high, t), strength * (1 - 0.7 * t));
  }
}
