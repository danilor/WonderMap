import { rgba } from '../kit/colors';
import { dot, ellipse, linearGradient, shades, shape, softBlob, taper } from '../kit/draw';
import type { Stops } from '../kit/draw';
import { bounds } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import type { DragonSkin } from './dragon-skin';
import { INK, litOffset, quadPts } from './nature-common';

export type HornStyle = 'swept' | 'ram' | 'spikes' | 'crest' | 'short';

export interface HeadStyle {
  horns: HornStyle;
  /** Length of the head from the neck to the snout, in px. */
  size?: number;
  /** Glow of the maw (embers, frost breath). */
  maw?: string;
  /** Eyes shut: a sleeping dragon. */
  asleep?: boolean;
  /** Burning eyes, a seam of embers along the snout and a heat haze around a dark head. */
  glow?: boolean;
}

/** Outline of one half of the skull seen from above: [forward, sideways] in head lengths. */
const SKULL: readonly Vec2[] = [[-0.04, 0.14], [0.06, 0.21], [0.2, 0.235], [0.34, 0.205], [0.5, 0.15], [0.7, 0.125], [0.86, 0.12], [0.96, 0.075], [1, 0.02]];
const DEFAULT_SIZE = 34;
const LIGHT = [-0.7, -0.7] as const;
const EYE_AT: Vec2 = [0.37, 0.145];
const NOSTRIL_AT: Vec2 = [0.9, 0.045];
const CREST_SPIKES = 5;
/** A shut eye is a short arc: half its length and how far it bows outwards, in head lengths. */
const LID_HALF = 0.06;
const LID_DROOP = 0.04;
/** A burning head: heat haze around it (radii in head lengths, alpha), the ember seam along the snout and the swollen eyes. */
const HAZE: Vec2 = [0.62, 0.4];
const HAZE_ALPHA = 0.22;
const SEAM: readonly number[] = [0.4, 0.55, 0.7, 0.84, 0.94];
const BURNING_EYE = 1.3;

/**
 * A horned dragon head seen from above, its neck at `at` and its snout pointing along the unit vector `dir`.
 * Draws the horns first so they tuck under the skull.
 */
export function drawDragonHead(ctx: Ctx2D, at: Vec2, dir: Vec2, skin: DragonSkin, style: HeadStyle): void {
  const s = style.size ?? DEFAULT_SIZE;
  const n: Vec2 = [-dir[1], dir[0]];
  const place = (b: number, a: number): Vec2 => [at[0] + (dir[0] * b + n[0] * a) * s, at[1] + (dir[1] * b + n[1] * a) * s];
  const litSide = n[0] * LIGHT[0] + n[1] * LIGHT[1] >= 0 ? 1 : -1;
  const tones = shades(skin.body);
  const fire = style.glow ? skin.glow : undefined;

  if (fire) softBlob(ctx, ...place(0.45, 0), s * HAZE[0], s * HAZE[1], fire, HAZE_ALPHA);
  for (const side of [-1, 1]) paintHorns(ctx, place, side, litSide, s, skin, style.horns);
  if (style.horns === 'crest') paintCrest(ctx, place, s, skin);
  for (const side of [-1, 1]) cheekSpike(ctx, place, side, skin.horn);

  const skull = [...SKULL.map(([b, a]) => place(b, a)), ...SKULL.slice().reverse().map(([b, a]) => place(b, -a))];
  const box = bounds(skull);
  const coat: Stops = fire
    ? [[0, tones.highlight], [0.45, tones.light], [1, tones.base]]
    : [[0, tones.highlight], [0.35, tones.light], [0.7, tones.base], [1, tones.shade]];
  shape(ctx, skull, { fill: INK, stroke: INK, width: 2.4, smooth: true });
  shape(ctx, skull, { fill: linearGradient(ctx, box.minX, box.minY, box.maxX, box.maxY, coat), smooth: true });

  if (fire) {
    const seam = SEAM.map((b) => place(b, litSide * 0.02));
    taper(ctx, seam, 4, 1.6, rgba(fire, 0.3));
    taper(ctx, seam, 1.7, 0.6, fire);
  } else {
    const ridge = [0.1, 0.3, 0.5, 0.7, 0.92].map((b) => place(b, litSide * 0.02));
    shape(ctx, ridge, { stroke: rgba(tones.highlight, 0.55), width: 1.5, closed: false, smooth: true });
  }
  softBlob(ctx, ...place(0.3, -litSide * 0.12), s * 0.2, s * 0.14, tones.deep, 0.32);
  for (const side of [-1, 1]) {
    shape(ctx, [place(EYE_AT[0] - 0.07, side * 0.07), place(EYE_AT[0] + 0.1, side * 0.2)], { stroke: rgba(tones.deep, 0.85), width: 1.6, closed: false });
    const [ex, ey] = place(EYE_AT[0], side * EYE_AT[1]);
    if (style.asleep) {
      shape(ctx, quadPts(place(EYE_AT[0] - LID_HALF, side * (EYE_AT[1] - 0.01)), place(EYE_AT[0], side * (EYE_AT[1] + LID_DROOP)), place(EYE_AT[0] + LID_HALF, side * (EYE_AT[1] - 0.01)), 4), { stroke: INK, width: 1.1, closed: false });
    } else {
      const grow = fire ? BURNING_EYE : 1;
      if (fire) softBlob(ctx, ex, ey, s * 0.16, s * 0.12, fire, 0.8);
      ellipse(ctx, ex, ey, s * 0.062 * grow, s * 0.042 * grow, { fill: skin.eye, stroke: INK, width: 0.8, rotation: Math.atan2(dir[1], dir[0]) + side * 0.5 });
      dot(ctx, ex, ey, s * 0.02, INK);
    }
    const [nx, ny] = place(NOSTRIL_AT[0], side * NOSTRIL_AT[1]);
    dot(ctx, nx, ny, Math.max(0.7, s * 0.02), INK);
  }
  if (style.maw) {
    const [mx, my] = place(1.08, 0);
    softBlob(ctx, mx, my, s * 0.22, s * 0.18, style.maw, 0.55);
  }
}

function paintHorns(ctx: Ctx2D, place: (b: number, a: number) => Vec2, side: number, litSide: number, s: number, skin: DragonSkin, kind: HornStyle): void {
  const lit = side === litSide;
  const horn = (pts: readonly (readonly [number, number])[], w0: number, w1: number): void => {
    const path = pts.map(([b, a]) => place(b, side * a));
    taper(ctx, path, w0 + 2.2, w1 + 1.4, INK);
    taper(ctx, path, w0, w1, skin.horn);
    taper(ctx, litOffset(path, w0 * 0.2), w0 * 0.3, w1 * 0.2, rgba(shades(skin.horn).highlight, lit ? 0.9 : 0.5));
  };
  if (kind === 'swept') {
    horn([[0.22, 0.1], [0.04, 0.22], [-0.16, 0.3], [-0.38, 0.34]], s * 0.15, 0.4);
    horn([[0.1, 0.17], [-0.02, 0.28], [-0.12, 0.4]], s * 0.08, 0.3);
  } else if (kind === 'ram') {
    horn([[0.2, 0.12], [0.06, 0.28], [-0.1, 0.36], [-0.24, 0.3], [-0.24, 0.17]], s * 0.17, 0.5);
  } else if (kind === 'spikes') {
    horn([[0.2, 0.1], [0.0, 0.2], [-0.24, 0.3]], s * 0.12, 0.3);
    horn([[0.14, 0.15], [-0.02, 0.28], [-0.14, 0.44]], s * 0.09, 0.3);
    horn([[0.08, 0.18], [-0.1, 0.24], [-0.04, 0.4]], s * 0.07, 0.3);
  } else if (kind === 'short') {
    horn([[0.2, 0.1], [0.08, 0.2], [-0.06, 0.26]], s * 0.13, 0.4);
  }
}

/** A fan of spines behind the skull joined by a thin membrane. */
function paintCrest(ctx: Ctx2D, place: (b: number, a: number) => Vec2, s: number, skin: DragonSkin): void {
  const tones = shades(skin.membrane);
  const tips: Vec2[] = [];
  for (let i = 0; i < CREST_SPIKES; i++) {
    const t = i / (CREST_SPIKES - 1) - 0.5;
    tips.push(place(-0.3 - 0.12 * (1 - Math.abs(t) * 2), t * 0.95));
  }
  const root = [place(0.14, -0.15), ...tips, place(0.14, 0.15)];
  shape(ctx, root, { fill: INK, stroke: INK, width: 2 });
  shape(ctx, root, { fill: rgba(tones.base, skin.membraneAlpha) });
  for (const tip of tips) taper(ctx, [place(0.06, 0), tip], s * 0.06, 0.4, skin.bone);
}

function cheekSpike(ctx: Ctx2D, place: (b: number, a: number) => Vec2, side: number, color: string): void {
  const spike = [place(0.2, side * 0.2), place(0.0, side * 0.31), place(0.06, side * 0.19)];
  shape(ctx, spike, { fill: INK, stroke: INK, width: 1.8 });
  shape(ctx, spike, { fill: color });
}
