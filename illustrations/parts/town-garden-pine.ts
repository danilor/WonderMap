import type { Ctx2D, Rng } from '../kit/types';
import type { Lobe } from './nature-common';
import { LEAF, footGrass, ovoid, paintCrown, profileLobes, treeShadow, type LeafPalette, type Profile } from './town-garden';
import { cone, drawConifer, type ConiferSpec } from './town-garden-conifer';
import { drawTrunk, growLimbs, paintLimbs } from './town-garden-trunk';

/** A stone pine: a bare trunk that carries a flat canopy of needle pads. */
interface StonePine {
  stone: true;
  leaf: LeafPalette;
}

export type PineVariant = ConiferSpec | StonePine;

interface Pad {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Slant of the pad: its top is shifted by this fraction of `rx` to the right of its bottom. */
  tilt: number;
}

const BARK = '#7a5538';

function paintPad(ctx: Ctx2D, rand: Rng, leaf: LeafPalette, pad: Pad): void {
  const round = ovoid(0.55, 1);
  const profile: Profile = {
    top: pad.y - pad.ry,
    bottom: pad.y + pad.ry,
    half: (t) => pad.rx * round(t),
    shift: (t) => pad.tilt * pad.rx * (0.5 - t),
  };
  // The rim of the pad sags, so it reads as a canopy and not as a disc.
  const lobes = profileLobes(rand, profile, { cx: pad.x, size: 6.2, squash: 0.85 }).map((l): Lobe => ({ ...l, y: l.y + pad.ry * 0.55 * ((l.x - pad.x) / pad.rx) ** 2 }));
  paintCrown(ctx, lobes, { leaf, rand, inkW: 1.4, tufts: 1, flecks: 2 });
}

function drawStonePine(ctx: Ctx2D, rand: Rng, v: StonePine, w: number, h: number): void {
  const x = w / 2;
  const baseY = h * 0.94;
  const pads: Pad[] = [
    { x, y: h * 0.2, rx: w * 0.34, ry: h * 0.06, tilt: 0 },
    { x: x - w * 0.24, y: h * 0.28, rx: w * 0.2, ry: h * 0.048, tilt: 0.1 },
    { x: x + w * 0.25, y: h * 0.265, rx: w * 0.2, ry: h * 0.05, tilt: -0.1 },
    { x: x + 2, y: h * 0.11, rx: w * 0.23, ry: h * 0.045, tilt: 0.1 },
  ];
  treeShadow(ctx, x, baseY, w * 0.4);
  const spine = drawTrunk(ctx, { rand, x, baseY, topY: pads[3]!.y, w0: 9.5, w1: 6, lean: 2, sway: 2, color: BARK, bark: 'plate', gnarl: 0.4, flare: 0.5, roots: 3, inkW: 1.5 });
  const from = spine[Math.round((spine.length - 1) * 0.66)]!;
  const limbs = [-0.95, -0.3, 0.35, 0.95].flatMap((fan) => growLimbs({ rand, from, angle: -Math.PI / 2 + fan, length: h * 0.15, width: 4, depth: 1, kids: 2, spread: 0.5, lift: 0.4 }));
  paintLimbs(ctx, limbs, BARK, 1.4);
  for (const pad of pads) paintPad(ctx, rand, v.leaf, pad);
  for (let k = 0; k < 3; k++) {
    const pad = rand.pick(pads);
    const u = rand.range(-0.7, 0.7);
    cone(ctx, pad.x + u * pad.rx, pad.y + pad.ry * (0.85 + 0.25 * u * u), rand.range(6, 8));
  }
  footGrass(ctx, rand, x, baseY, 12);
}

export function drawPineTree(ctx: Ctx2D, rand: Rng, v: PineVariant, w: number, h: number): void {
  if ('stone' in v) drawStonePine(ctx, rand, v, w, h);
  else drawConifer(ctx, rand, v, w, h);
}

export const PINE_VARIANTS: readonly PineVariant[] = [
  { leaf: LEAF.pine, tiers: 5 },
  { leaf: LEAF.spruce, tiers: 6, droop: 1.2, cones: 6 },
  { leaf: LEAF.blue, tiers: 5, wide: 1.05, droop: 1.1, cones: 4 },
  { leaf: LEAF.pine, tiers: 5, lean: 18, wide: 0.92, droop: 0.8 },
  { leaf: LEAF.fresh, tiers: 4, wide: 0.9, tall: 0.8 },
  { stone: true, leaf: LEAF.pine },
  { leaf: LEAF.spruce, tiers: 7, wide: 0.68 },
  { leaf: LEAF.olive, tiers: 5, lap: 1.35, lean: -8, wide: 0.9 },
  { leaf: LEAF.pine, tiers: 5, snow: 0.4 },
  { leaf: LEAF.larch, tiers: 5, droop: 1.1, cones: 3 },
];
