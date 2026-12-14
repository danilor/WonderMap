import { mix, rgba } from '../kit/colors';
import { ellipse, shape, traceSmooth } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { INK, groundPatch } from './settle-geom';
import type { Stage } from './settle-geom';

/** The trampled earth every camp stands on. Positions are grid coordinates like the other `settle-*` parts. */

const EARTH = '#a8926b';
const EDGE_POINTS = 11;
const EDGE_JITTER: readonly [number, number] = [0.84, 1.1];
/** One fleck of grit per this many square pixels of patch. */
const FLECK_AREA = 70;
const PEBBLE_COUNT = 5;
const PEBBLE = '#8d887d';
const CORE_SHARE = 0.62;
// Decals paint first, but the ground itself has to sit under the fire glow (1e6 - 0.5).
const DEPTH = 1e6;

export interface CampGroundOpts {
  color?: string;
  alpha?: number;
  /** Stretches the patch along the grid axes. */
  stretch?: readonly [number, number];
}

/** A ragged patch of bare earth with a scuffed core, grit and a few pebbles. */
export function addCampGround(st: Stage, u: number, v: number, R: number, o: CampGroundOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const seed = rand.fork(rand.int(0, 1e9));
  const color = o.color ?? EARTH;
  const alpha = o.alpha ?? 0.62;
  const [su, sv] = o.stretch ?? [1, 1];
  const rot = seed.range(0, TAU);
  const edge = Array.from({ length: EDGE_POINTS }, (_, i): Vec2 => {
    const th = rot + (i / EDGE_POINTS) * TAU;
    const r = R * seed.range(EDGE_JITTER[0], EDGE_JITTER[1]);
    return iso(u + Math.cos(th) * r * su, v + Math.sin(th) * r * sv);
  });
  const [cx, cy] = iso(u, v);
  const xs = edge.map((p) => p[0]);
  const ys = edge.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const flecks = Math.round(((x1 - x0) * (y1 - y0)) / FLECK_AREA);
  scene.add(DEPTH, () => {
    ctx.save();
    shape(ctx, edge, { fill: rgba(color, alpha), stroke: rgba(mix(color, INK, 0.45), alpha * 0.7), width: 1.1, smooth: true });
    ctx.beginPath();
    traceSmooth(ctx, edge, true);
    ctx.clip();
    groundPatch(ctx, cx, cy, ((x1 - x0) / 2) * CORE_SHARE, ((y1 - y0) / 2) * CORE_SHARE, seed, mix(color, INK, 0.5), 0.3);
    ctx.fillStyle = rgba(mix(color, INK, 0.4), 0.35);
    for (let i = 0; i < flecks; i++) ctx.fillRect(seed.range(x0, x1), seed.range(y0, y1), seed.range(0.8, 1.6), seed.range(0.7, 1.2));
    ctx.fillStyle = rgba(mix(color, '#ffffff', 0.5), 0.3);
    for (let i = 0; i < flecks / 2; i++) ctx.fillRect(seed.range(x0, x1), seed.range(y0, y1), seed.range(0.8, 1.4), 0.9);
    ctx.restore();
    for (let i = 0; i < PEBBLE_COUNT; i++) {
      const a = seed.range(0, TAU);
      const d = seed.range(0.35, 0.9);
      ellipse(ctx, cx + Math.cos(a) * ((x1 - x0) / 2) * d, cy + Math.sin(a) * ((y1 - y0) / 2) * d, seed.range(0.7, 1.3), seed.range(0.5, 0.8), { fill: PEBBLE, stroke: rgba(INK, 0.6), width: 0.4 });
    }
  });
}
