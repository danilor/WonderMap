import { dot } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { LEAF } from './town-garden';
import { drawConifer, type ConiferSpec } from './town-garden-conifer';

export interface FirVariant extends ConiferSpec {
  /** Number of snowflakes in the air around the tree. */
  flurry?: number;
}

/** A fir weighed down with snow; some flakes may still be falling. */
export function drawFirTree(ctx: Ctx2D, rand: Rng, v: FirVariant, w: number, h: number): void {
  drawConifer(ctx, rand, v, w, h);
  for (let i = 0; i < (v.flurry ?? 0); i++) {
    const x = rand.range(5, w - 5);
    const y = rand.range(5, h * 0.88);
    dot(ctx, x, y, rand.range(0.9, 1.5) + 0.5, 'rgba(120,140,170,0.55)');
    dot(ctx, x, y, rand.range(0.9, 1.5), '#ffffff');
  }
}

export const FIR_VARIANTS: readonly FirVariant[] = [
  { leaf: LEAF.spruce, tiers: 6, snow: 0.95, droop: 1.3 },
  { leaf: LEAF.pine, tiers: 6, snow: 0.7 },
  { leaf: LEAF.spruce, tiers: 5, snow: 0.45 },
  { leaf: LEAF.blue, tiers: 6, snow: 0.8, wide: 1.05 },
  { leaf: LEAF.pine, tiers: 4, tall: 0.72, wide: 0.82, snow: 0.7 },
  { leaf: LEAF.spruce, tiers: 8, wide: 0.66, snow: 0.85 },
  { leaf: LEAF.pine, tiers: 5, wide: 1.12, droop: 1.6, snow: 0.85 },
  { leaf: LEAF.spruce, tiers: 6, lean: 12, snow: 0.7, droop: 1.1 },
  { leaf: LEAF.spruce, tiers: 6, snow: 1, droop: 1.8 },
  { leaf: LEAF.blue, tiers: 6, snow: 0.55, flurry: 14 },
];
