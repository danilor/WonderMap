import { mix, rgba } from '../kit/colors';
import { clipped, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import { blob } from '../kit/shapes';
import { INK } from './settle-geom';
import type { Stage } from './settle-geom';

export interface BurntGroundOptions {
  color?: string;
  alpha?: number;
}

/** Ground is painted before everything else at this depth. */
const GROUND_DEPTH = 1e6;
const CHAR = '#2c251f';
const CHAR_ALPHA = 0.84;
const ASH = '#8a867f';
const RAGGED = { points: 22, jitter: 0.05, lobes: 5, lobeAmp: 0.09 } as const;
const FRINGE = { rx: 1.14, ry: 1.28, alpha: 0.3 } as const;
const OUTLINE_MIX = 0.5;
const OUTLINE_ALPHA = 0.6;
/** One speck of ash or soot for every this many square pixels. */
const SPECK_AREA = 55;

/** A ragged patch of blackened earth in screen space, with ash and soot flecks; it reads on grass, snow and sand alike. */
export function addBurntGround(st: Stage, x: number, y: number, rx: number, ry: number, o: BurntGroundOptions = {}): void {
  const { ctx, scene } = st;
  const color = o.color ?? CHAR;
  const alpha = o.alpha ?? CHAR_ALPHA;
  const seed = st.rand.fork(st.rand.int(0, 1e9));
  const outline = blob(seed, x, y, rx, ry, RAGGED);
  scene.add(GROUND_DEPTH, () => {
    softBlob(ctx, x, y, rx * FRINGE.rx, ry * FRINGE.ry, color, FRINGE.alpha);
    shape(ctx, outline, { fill: rgba(color, alpha), stroke: rgba(mix(color, INK, OUTLINE_MIX), OUTLINE_ALPHA), width: 1, smooth: true });
    clipped(ctx, outline, () => {
      softBlob(ctx, x + rx * 0.1, y + ry * 0.1, rx * 0.7, ry * 0.7, '#120c08', 0.35);
      const n = Math.round((TAU * rx * ry) / 2 / SPECK_AREA);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = seed.chance(0.55) ? rgba(ASH, 0.34) : rgba('#0f0a06', 0.4);
        ctx.fillRect(x + seed.range(-1, 1) * rx, y + seed.range(-1, 1) * ry, seed.range(0.8, 1.7), seed.range(0.6, 1.1));
      }
    }, true);
  });
}
