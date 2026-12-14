import { TAU } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { fitInBox, ovoid, profileLobes, type Profile } from './town-garden';
import { drawBroadleaf, type TreeLook } from './town-garden-tree';
import type { Bark } from './town-garden-trunk';

export interface Species {
  crown: {
    /** Top and bottom of the crown, as fractions of the box height. */
    top: number;
    bottom: number;
    /** Half width at the widest point, as a fraction of the box width. */
    half: number;
    /** Where the widest point lies (0 = top, 1 = bottom). */
    widest: number;
    /** 1 is an ellipse, below 1 the crown is boxier, above 1 it is pointed. */
    round: number;
    /** Lobe radius in px. */
    size: number;
    squash?: number;
    skip?: number;
  };
  trunk: { topY: number; w0: number; w1: number; bark: Bark; color: string; gnarl?: number; flare?: number; roots?: number; sway?: number };
  limbs?: number;
  /** How widely the limbs fan out (radians); narrow trees keep them close to the stem. */
  fan?: number;
  /** Half width of the cast shadow, as a fraction of the box width. */
  shadow: number;
}

export interface Variant extends TreeLook {
  wide?: number;
  tall?: number;
  /** Sideways lean of the crown in px. */
  lean?: number;
  knot?: boolean;
}

export function drawSpecies(ctx: Ctx2D, rand: Rng, sp: Species, v: Variant, w: number, h: number): void {
  const c = sp.crown;
  const lean = v.lean ?? 0;
  const bottom = h * c.bottom;
  const top = bottom - h * (c.bottom - c.top) * (v.tall ?? 1);
  const half = ovoid(c.widest, c.round);
  const reach = w * c.half * (v.wide ?? 1);
  // Slow waves in the width and the axis keep every crown from being a perfect ellipse.
  const [p1, p2] = [rand.range(0, TAU), rand.range(0, TAU)];
  const wave = rand.range(0.05, 0.1);
  const profile: Profile = {
    top,
    bottom,
    half: (t) => reach * half(t) * (1 + wave * Math.sin(t * 7 + p1)),
    shift: (t) => lean * (1 - 0.5 * t) + w * wave * 0.7 * Math.sin(t * 4 + p2),
  };
  const full = { cx: w / 2, size: c.size, squash: c.squash, skip: c.skip };
  drawBroadleaf(ctx, rand, {
    x: w / 2,
    baseY: h * 0.94,
    lobes: fitInBox(profileLobes(rand, profile, full), w, 5),
    size: c.size,
    trunk: { ...sp.trunk, topY: h * sp.trunk.topY, lean: lean * 0.5 },
    look: v,
    shadow: w * sp.shadow,
    limbs: sp.limbs,
    fan: sp.fan,
    knot: v.knot,
  });
}
