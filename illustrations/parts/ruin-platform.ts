import { mix, rgba } from '../kit/colors';
import { ellipse, shades } from '../kit/draw';
import { lerp } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { MOSS, mossFringe } from './ruin-wear';
import { drawPrism, ringPoints, sideFaces } from './settle-castle';
import { inFace, shadowOf, tuft } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_STEPS = 2;
const DEFAULT_RISE = 2.6;
const DEFAULT_INSET = 2.4;
const DEFAULT_STONE = '#d2c9b3';
const RING_SIDES = 22;
/** Keeps a facet of the round platform from lining up exactly with the view axes. */
const RING_TURN = 0.14;
const STEP_LINE = 0.9;
const BLOCK_LENGTH = 8.5;
const STEP_LIGHTEN = 0.06;
const SHADOW_REACH = 0.7;
const MOSS_HEIGHT = 0.9;
const SPOT_INSET = 0.8;
const SPOT_MARGIN = 0.06;
const TUFT_SIZE = 3;
const TUFT_GRASS = '#7d9a48';
const PATCH_ALPHA = 0.42;

export type StepShape =
  | { kind: 'rect'; u0: number; v0: number; u1: number; v1: number }
  | { kind: 'ring'; u: number; v: number; r: number };

export interface StepsOpts {
  steps?: number;
  /** Height of each step in px. */
  rise?: number;
  /** How far each step is set back from the one below, in grid units. */
  inset?: number;
  stone?: string;
  /** Grass tufts growing in the joints of the edges the viewer sees. */
  tufts?: number;
  /** Moss patches on the treads. */
  moss?: number;
}

/** A low stepped platform of dressed stone. Returns its total height, so that columns can stand on it with `raised`. */
export function addSteps(st: Stage, shape: StepShape, o: StepsOpts = {}): number {
  const { ctx, iso, scene, rand } = st;
  const count = o.steps ?? DEFAULT_STEPS;
  const rise = o.rise ?? DEFAULT_RISE;
  const inset = o.inset ?? DEFAULT_INSET;
  const stone = o.stone ?? DEFAULT_STONE;
  const outline = (k: number): Vec2[] => {
    const d = k * inset;
    if (shape.kind === 'ring') return ringPoints(shape.u, shape.v, shape.r - d, RING_SIDES, RING_TURN);
    return [[shape.u0 + d, shape.v0 + d], [shape.u1 - d, shape.v0 + d], [shape.u1 - d, shape.v1 - d], [shape.u0 + d, shape.v1 - d]];
  };
  const centre: Vec2 = shape.kind === 'ring' ? [shape.u, shape.v] : [(shape.u0 + shape.u1) / 2, (shape.v0 + shape.v1) / 2];
  const far = shape.kind === 'ring' ? shape.u + shape.v + shape.r * Math.SQRT2 : shape.u1 + shape.v1;
  const seed = rand.fork(rand.int(0, 1e9));
  const total = count * rise;
  const visible = Array.from({ length: count }, (_, k) => sideFaces(iso, outline(k), 0));
  const spot = (): { at: Vec2; k: number } => {
    const k = seed.int(0, count - 1);
    const edge = seed.pick(visible[k]!);
    const t = seed.range(SPOT_MARGIN, 1 - SPOT_MARGIN);
    const p: Vec2 = [lerp(edge.a[0], edge.b[0], t), lerp(edge.a[1], edge.b[1], t)];
    const away = Math.hypot(centre[0] - p[0], centre[1] - p[1]) || 1;
    const q: Vec2 = [p[0] + ((centre[0] - p[0]) / away) * SPOT_INSET, p[1] + ((centre[1] - p[1]) / away) * SPOT_INSET];
    return { at: iso(q[0], q[1], (k + 1) * rise), k };
  };
  const tufts = Array.from({ length: o.tufts ?? 0 }, () => ({ ...spot(), size: TUFT_SIZE * seed.range(0.8, 1.2) }));
  const patches = Array.from({ length: o.moss ?? 0 }, () => {
    const rx = seed.range(1.8, 3.6);
    return { ...spot(), rx, ry: rx * 0.5 };
  });

  scene.shadow(shadowOf(outline(0).map((g): Vec2 => iso(g[0], g[1])), total, SHADOW_REACH));
  scene.add(far + 0.2, () => {
    for (let k = 0; k < count; k++) {
      const tones = shades(mix(stone, '#ffffff', STEP_LIGHTEN * k));
      const { faces } = drawPrism(ctx, iso, {
        poly: outline(k),
        z0: k * rise,
        h: rise,
        stone,
        tones,
        rand: seed,
        block: BLOCK_LENGTH,
        lineWidth: STEP_LINE,
        top: mix(tones.highlight, tones.light, 0.4),
      });
      for (const f of faces) inFace(ctx, f.frame, () => mossFringe(ctx, f.len, rise * MOSS_HEIGHT, seed));
    }
    for (const p of patches) ellipse(ctx, p.at[0], p.at[1], p.rx, p.ry, { fill: rgba(MOSS.base, PATCH_ALPHA) });
    for (const t of tufts) tuft(ctx, t.at[0], t.at[1], t.size, TUFT_GRASS, seed);
  });
  return total;
}
