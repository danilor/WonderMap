import { mix } from '../kit/colors';
import { dot, line, shades, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D } from '../kit/types';
import { OUTLINE, SHADOW } from './land-weapons';
import { INK } from './nature-common';
import { WOOD } from './settle-geom';

const SPOKES = 8;
/** Thickness of the iron tyre, the wooden rim and the spokes as fractions of the radius. */
const TYRE = 0.13;
const FELLOE = 0.2;
const SPOKE = 0.15;
const HUB = 0.21;
/** A wheel lying on the ground is seen from above at a slant, so a circle becomes this flat. */
const FLAT = 0.5;
/** Thickness of a lying wheel as a fraction of its radius. */
const SLAB = 0.16;
const IRON = '#5b5148';
const SLAB_STEP = 0.7;

export interface WheelStyle {
  /** Where an upright wheel touches the ground, or the hub of a flat one. */
  x: number;
  y: number;
  r: number;
  pose: 'upright' | 'flat';
  /** Leans an upright wheel about its foot (radians, positive to the right) and turns the spokes of either. */
  tilt?: number;
  /** Spokes that have been knocked out. */
  missing?: readonly number[];
  /** A stretch of the rim that has broken away, between two angles. */
  gap?: readonly [number, number];
}

/** Strokes an arc of a circle squashed by `squash`, keeping the line width even all the way round. */
function arc(ctx: Ctx2D, cx: number, cy: number, squash: number, r: number, a0: number, a1: number, width: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, squash);
  ctx.beginPath();
  ctx.arc(0, 0, r, a0, a1);
  ctx.restore();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = 'butt';
  ctx.stroke();
}

/** A cart wheel: an iron tyre, a wooden rim, spokes and a hub; standing in the mud or lying on its side. */
export function drawWheel(ctx: Ctx2D, o: WheelStyle): void {
  const flat = o.pose === 'flat';
  const squash = flat ? FLAT : 1;
  const cx = o.x;
  const cy = flat ? o.y : o.y - o.r;
  const thick = flat ? o.r * SLAB : 0;
  const tyre = o.r * TYRE;
  const felloe = o.r * FELLOE;
  const rim = tyre + felloe;
  const rTyre = o.r - tyre / 2;
  const rFelloe = o.r - tyre - felloe / 2;
  const rInner = o.r - rim;
  const spoke = o.r * SPOKE;
  const hub = o.r * HUB;
  const [a0, a1] = o.gap ? [o.gap[1], o.gap[0] + TAU] : [0, TAU];
  const wood = shades(WOOD.base);
  const iron = shades(IRON);
  const turn = o.tilt ?? 0;
  const at = (angle: number, radius: number, dy = 0): [number, number] => [cx + Math.cos(angle) * radius, cy + dy + Math.sin(angle) * radius * squash];

  if (flat) softBlob(ctx, cx + o.r * 0.14, cy + thick + o.r * 0.18, o.r * 1.12, o.r * 0.6, SHADOW, 0.45);
  else softBlob(ctx, o.x + o.r * 0.4, o.y + 0.4, o.r * 0.9, o.r * 0.14, SHADOW, 0.5);

  ctx.save();
  if (!flat) {
    ctx.translate(o.x, o.y);
    ctx.rotate(turn);
    ctx.translate(-o.x, -o.y);
  }
  const rimMid = o.r - rim / 2;
  const offsets: number[] = [];
  for (let d = 0; d < thick; d += SLAB_STEP) offsets.push(d);
  offsets.push(thick);
  for (const dy of offsets) arc(ctx, cx, cy + dy, squash, rimMid, a0, a1, rim + OUTLINE * 2, INK);
  for (const dy of offsets.slice(1).reverse()) arc(ctx, cx, cy + dy, squash, rTyre, a0, a1, tyre, iron.deep);
  arc(ctx, cx, cy, squash, rFelloe, a0, a1, felloe, wood.base);
  arc(ctx, cx, cy, squash, rFelloe, Math.PI * 1.05, Math.PI * 1.55, felloe * 0.4, wood.light);
  arc(ctx, cx, cy, squash, rTyre, a0, a1, tyre, iron.base);
  arc(ctx, cx, cy, squash, rTyre, Math.PI * 1.05, Math.PI * 1.6, tyre * 0.4, mix(iron.highlight, '#ffffff', 0.15));

  const spokes = Array.from({ length: SPOKES }, (_, i) => i)
    .filter((i) => !o.missing?.includes(i))
    .map((i) => {
      const angle = (i / SPOKES) * TAU + (flat ? turn : 0);
      return [at(angle, hub * 0.6), at(angle, rInner + felloe * 0.3)] as const;
    });
  for (const [from, to] of spokes) line(ctx, [from, to], INK, spoke + OUTLINE * 1.4);
  dot(ctx, cx, cy, hub + OUTLINE, INK);
  for (const [from, to] of spokes) {
    line(ctx, [from, to], wood.base, spoke);
    line(ctx, [[from[0] - spoke * 0.15, from[1] - spoke * 0.2], [to[0] - spoke * 0.15, to[1] - spoke * 0.2]], wood.highlight, spoke * 0.3);
  }
  dot(ctx, cx, cy, hub, wood.shade);
  dot(ctx, cx - hub * 0.2, cy - hub * 0.2, hub * 0.62, wood.light);
  dot(ctx, cx, cy, hub * 0.32, iron.deep);
  ctx.restore();
}
