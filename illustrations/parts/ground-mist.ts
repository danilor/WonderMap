import { rgba } from '../kit/colors';
import { radialGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Stage } from './settle-geom';

/** Cool, slightly blue white; the engine grades it per theme like every other colour. */
const MIST = '#e6eded';
const DEFAULT_PUFFS = 8;
const DEFAULT_SIZE = 11;
const DEFAULT_ALPHA = 0.17;
const DEFAULT_LIFT = 2;
/** Puffs are wide and flat, lying along the grid's u axis as it appears on screen: fog hugs the ground. */
const PUFF_FLATNESS = 0.34;
const DRIFT_ANGLE = -Math.PI / 6;
/** The ends of a bank thin out to this fraction of the middle. */
const END_FRACTION = 0.45;
const ALONG_JITTER = 1.6;
const SIZE_SPREAD = 0.3;
const MIDDLE_STOP = 0.55;
const MIDDLE_ALPHA = 0.55;
/** Each puff is painted this far in front of its own depth, so fog covers the feet of stones next to it. */
const DEPTH_BIAS = 1.5;

export interface MistOpts {
  /** Half length of the bank along u and how far it wanders sideways along v, in grid units. */
  a: number;
  b: number;
  puffs?: number;
  /** Radius of a puff in px along its long axis. */
  size?: number;
  /** Opacity of one puff: overlapping puffs build up towards the middle of the bank. */
  alpha?: number;
  /** Height of the bank above the ground in px. */
  lift?: number;
  color?: string;
}

/** A low drift of fog made of overlapping soft puffs. Each puff has its own painting depth, so the fog weaves between the stones. */
export function addMist(st: Stage, u: number, v: number, o: MistOpts): void {
  const { ctx, iso, scene, rand } = st;
  const n = o.puffs ?? DEFAULT_PUFFS;
  const size = o.size ?? DEFAULT_SIZE;
  const color = o.color ?? MIST;
  const alpha = o.alpha ?? DEFAULT_ALPHA;
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
    const fade = 1 - (1 - END_FRACTION) * t * t;
    const pu = u + t * o.a + rand.range(-ALONG_JITTER, ALONG_JITTER);
    const pv = v + rand.range(-o.b, o.b);
    const [x, y] = iso(pu, pv, o.lift ?? DEFAULT_LIFT);
    const r = size * fade * rand.range(1 - SIZE_SPREAD, 1 + SIZE_SPREAD);
    const a = alpha * fade;
    scene.add(pu + pv - DEPTH_BIAS, () => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(DRIFT_ANGLE);
      ctx.scale(1, PUFF_FLATNESS);
      ctx.fillStyle = radialGradient(ctx, 0, 0, 0, r, [[0, rgba(color, a)], [MIDDLE_STOP, rgba(color, a * MIDDLE_ALPHA)], [1, rgba(color, 0)]]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }
}
