import { mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import { OUTLINE, SHADOW, STEEL } from './land-weapons';

/** How much a shield lying on the ground is foreshortened. */
const FLAT = 0.5;
const ROUND_POINTS = 22;
const EDGE_WOOD = '#5b3f26';
/** Radius of the steel boss relative to the shield's. */
const BOSS = 0.27;
const BITE_WIDTH = 0.7;
const BITE_DEPTH = 0.36;
const KITE: readonly Vec2[] = [[-1, -1.05], [-0.5, -1.18], [0, -1.2], [0.5, -1.18], [1, -1.05], [1.02, -0.55], [0.86, 0.1], [0.5, 0.78], [0, 1.5], [-0.5, 0.78], [-0.86, 0.1], [-1.02, -0.55]];

export type ShieldDevice = 'plain' | 'cross' | 'bend' | 'split' | 'chevron';

export interface ShieldStyle {
  /** Centre of the face. */
  x: number;
  y: number;
  /** Half the width of the face. */
  r: number;
  kind: 'round' | 'kite';
  /** Lying on the ground, or standing upright and facing us. */
  pose: 'flat' | 'upright';
  /** Rotation of the face in radians. */
  turn?: number;
  field: string;
  charge?: string;
  device?: ShieldDevice;
  /** A chewed rim and a crack across the face. */
  broken?: boolean;
}

/** Painted devices in the shield's own unit space (the face spans about -1 to 1). */
const DEVICES: Record<Exclude<ShieldDevice, 'plain'>, Vec2[][]> = {
  cross: [[[-0.17, -1.3], [0.17, -1.3], [0.17, 1.6], [-0.17, 1.6]], [[-1.2, -0.55], [1.2, -0.55], [1.2, -0.2], [-1.2, -0.2]]],
  bend: [[[-1.3, -0.5], [-0.5, -1.3], [1.3, 0.5], [0.5, 1.3]]],
  split: [[[0, -1.3], [1.3, -1.3], [1.3, 1.6], [0, 1.6]]],
  chevron: [[[-1.2, 0.1], [0, -0.7], [1.2, 0.1], [1.2, 0.55], [0, -0.15], [-1.2, 0.55]]],
};

/** The face's silhouette in unit space, with a bite taken out of it when broken. */
function silhouette(o: ShieldStyle, rand: Rng): Vec2[] {
  const base: Vec2[] = o.kind === 'round' ? Array.from({ length: ROUND_POINTS }, (_, i): Vec2 => [Math.cos((i / ROUND_POINTS) * TAU), Math.sin((i / ROUND_POINTS) * TAU)]) : [...KITE];
  if (!o.broken) return base;
  const bite = rand.range(0, TAU);
  return base.map(([a, b]): Vec2 => {
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(b, a) - bite), Math.cos(Math.atan2(b, a) - bite)));
    if (off > BITE_WIDTH) return [a, b];
    const k = 1 - BITE_DEPTH * (1 - off / BITE_WIDTH) * rand.range(0.7, 1);
    return [a * k, b * k];
  });
}

/** A round or kite shield with a painted device, either lying on the ground or standing up. */
export function drawShield(ctx: Ctx2D, rand: Rng, o: ShieldStyle): void {
  const flat = o.pose === 'flat';
  const turn = o.turn ?? 0;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const map = (a: number, b: number): Vec2 => [o.x + (a * cos - b * sin) * o.r, o.y + (a * sin + b * cos) * o.r * (flat ? FLAT : 1)];
  const face = silhouette(o, rand).map(([a, b]) => map(a, b));
  const smooth = o.kind === 'round';
  const edge: Vec2 = flat ? [0, o.r * 0.2] : [o.r * 0.1, o.r * 0.1];
  const steel = shades(STEEL);
  const lit = linearGradient(ctx, ...map(-1, -1), ...map(1, 1), [[0, 'rgba(255,255,255,0.3)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(20,10,0,0.4)']]);

  if (flat) softBlob(ctx, o.x + o.r * 0.12, o.y + o.r * 0.34, o.r * 1.2, o.r * 0.55, SHADOW, 0.4);
  else softBlob(ctx, o.x + o.r * 0.3, o.y + o.r * (o.kind === 'kite' ? 1.45 : 1), o.r * 0.95, o.r * 0.26, SHADOW, 0.5);
  const slab = face.map(([x, y]): Vec2 => [x + edge[0], y + edge[1]]);
  shape(ctx, slab, { fill: EDGE_WOOD, stroke: INK, width: OUTLINE * 2, smooth });
  shape(ctx, face, { fill: INK, stroke: INK, width: OUTLINE * 2, smooth });
  shape(ctx, face, { fill: o.field, smooth });
  clipped(
    ctx,
    face,
    () => {
      for (const part of o.device && o.device !== 'plain' ? DEVICES[o.device] : []) {
        shape(ctx, part.map(([a, b]) => map(a, b)), { fill: o.charge ?? mix(o.field, '#f0e6c8', 0.6) });
      }
      if (o.kind === 'round') {
        for (const a of [-0.55, 0, 0.55]) line(ctx, [map(a, -1.1), map(a, 1.1)], rgba(INK, 0.28), 0.5);
      }
      shape(ctx, face, { fill: lit, smooth });
      shape(ctx, face, { stroke: o.kind === 'round' ? steel.shade : rgba(INK, 0.4), width: o.r * 0.26, smooth });
      if (o.broken) line(ctx, [map(0.7, -0.9), map(0.35, -0.45), map(0.5, -0.1), map(0.05, 0.35), map(0.15, 0.7)], rgba(INK, 0.85), 0.8);
    },
    smooth,
  );
  shape(ctx, face, { stroke: INK, width: OUTLINE, smooth });
  if (o.kind === 'round') {
    const [bx, by] = map(0, 0);
    const rx = o.r * BOSS;
    const ry = rx * (flat ? FLAT : 1);
    ellipse(ctx, bx, by, rx + OUTLINE, ry + OUTLINE, { fill: INK });
    ellipse(ctx, bx, by, rx, ry, { fill: linearGradient(ctx, bx - rx, by - ry, bx + rx, by + ry, [steel.highlight, steel.base, steel.deep]) });
    dot(ctx, bx - rx * 0.3, by - ry * 0.3, Math.max(0.4, rx * 0.18), '#ffffff');
  }
}
