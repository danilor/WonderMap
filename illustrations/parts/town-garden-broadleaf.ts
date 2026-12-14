import { LEAF } from './town-garden';
import type { Species, Variant } from './town-garden-species';
import type { WillowVariant } from './town-garden-willow';

/** Leaves and petals that lie under or fall from a tree. */
const FALLEN = ['#cc7b2b', '#b5552a', '#d3a83c', '#a8472a'] as const;
const GOLDEN = ['#e0b43e', '#c9902f', '#d8a63a', '#b98a30'] as const;
const PINK = ['#f6c0d4', '#fbd8e4', '#f09bbb'] as const;
const WHITE = ['#ffffff', '#f7ecee', '#fde6ea'] as const;

const litter = (colors: readonly string[], count = 18) => ({ colors, count });
const falling = (colors: readonly string[], count = 9) => ({ colors, count });
const bare = (extra: Partial<Variant> = {}): Variant => ({ leaf: LEAF.summer, leaves: 0, ...extra });
const snowy = (extra: Partial<Variant> = {}): Variant => bare({ snow: true, ...extra });

/* ------------------------------------------------------------------------------------ */
/* Oak                                                                                  */
/* ------------------------------------------------------------------------------------ */

export const OAK: Species = {
  crown: { top: 0.07, bottom: 0.73, half: 0.44, widest: 0.52, round: 0.8, size: 14, squash: 0.9, skip: 0.04 },
  trunk: { topY: 0.56, w0: 15, w1: 11, bark: 'furrow', color: '#755434', gnarl: 0.7, flare: 0.5, roots: 3 },
  limbs: 3,
  shadow: 0.42,
};

export const OAK_VARIANTS: readonly Variant[] = [
  { leaf: LEAF.summer, leaves: 1 },
  { leaf: LEAF.lush, leaves: 1, wide: 1.04, lean: -6, knot: true },
  { leaf: LEAF.spring, leaves: 1, tall: 0.94, lean: 5 },
  { leaf: LEAF.autumn, leaves: 1, wide: 0.96, litter: litter(FALLEN) },
  { leaf: LEAF.red, leaves: 1, lean: 4, knot: true, litter: litter(FALLEN), fall: falling(FALLEN) },
  { leaf: LEAF.gold, leaves: 1, tall: 1.05, lean: -4, litter: litter(FALLEN) },
  { leaf: LEAF.dry, leaves: 0.55, lean: 3, litter: litter(FALLEN), fall: falling(FALLEN) },
  bare({ knot: true }),
  snowy({ lean: -4 }),
  { leaf: LEAF.lush, leaves: 1, wide: 0.92, tall: 1.06, lean: 3 },
];

/* ------------------------------------------------------------------------------------ */
/* Linden: dense, heart-shaped, planted along streets                                   */
/* ------------------------------------------------------------------------------------ */

export const LINDEN: Species = {
  crown: { top: 0.06, bottom: 0.76, half: 0.45, widest: 0.36, round: 1.2, size: 11.5, squash: 0.92, skip: 0.03 },
  trunk: { topY: 0.6, w0: 12, w1: 8.5, bark: 'furrow', color: '#6d5c47', gnarl: 0.25, flare: 0.4, roots: 2 },
  shadow: 0.4,
};

export const LINDEN_VARIANTS: readonly Variant[] = [
  { leaf: LEAF.summer, leaves: 1 },
  { leaf: LEAF.lush, leaves: 1, wide: 0.84, tall: 1.06, lean: 2 },
  { leaf: LEAF.spring, leaves: 1, wide: 1.04, lean: -5 },
  { leaf: LEAF.summer, leaves: 1, tall: 0.95, lean: 4, blossom: { petals: ['#f4eaa4', '#fbf3c4'], count: 22, r: 1.7 } },
  { leaf: LEAF.gold, leaves: 1, lean: -3, litter: litter(GOLDEN) },
  { leaf: LEAF.gold, leaves: 0.6, wide: 0.92, litter: litter(GOLDEN), fall: falling(GOLDEN) },
  bare({ lean: 3 }),
  snowy({ lean: -3 }),
  { leaf: LEAF.lush, leaves: 1, wide: 0.92, lean: -3 },
];

/* ------------------------------------------------------------------------------------ */
/* Poplar: tall and narrow                                                              */
/* ------------------------------------------------------------------------------------ */

export const POPLAR: Species = {
  crown: { top: 0.03, bottom: 0.8, half: 0.45, widest: 0.52, round: 1.5, size: 9.5, squash: 1.1, skip: 0.04 },
  trunk: { topY: 0.64, w0: 7, w1: 5, bark: 'furrow', color: '#7d725d', flare: 0.35, roots: 2 },
  fan: 0.5,
  shadow: 0.46,
};

export const POPLAR_VARIANTS: readonly Variant[] = [
  { leaf: LEAF.summer, leaves: 1 },
  { leaf: LEAF.silver, leaves: 1, lean: 3 },
  { leaf: LEAF.lush, leaves: 1, wide: 0.9, tall: 1.03, lean: -2 },
  { leaf: LEAF.spring, leaves: 1, wide: 1.08, lean: 4 },
  { leaf: LEAF.silver, leaves: 1, wide: 0.92, lean: -6 },
  { leaf: LEAF.gold, leaves: 1, tall: 0.96, litter: litter(GOLDEN, 12) },
  { leaf: LEAF.dry, leaves: 0.55, lean: 2, litter: litter(GOLDEN, 12), fall: falling(GOLDEN, 7) },
  bare({ lean: -3 }),
  snowy({ lean: 3 }),
];

/* ------------------------------------------------------------------------------------ */
/* Apple: low and spreading, with fruit or blossom                                      */
/* ------------------------------------------------------------------------------------ */

export const APPLE: Species = {
  crown: { top: 0.2, bottom: 0.74, half: 0.48, widest: 0.5, round: 0.8, size: 12, squash: 0.88, skip: 0.03 },
  trunk: { topY: 0.6, w0: 12, w1: 8.5, bark: 'furrow', color: '#6c5139', gnarl: 0.6, flare: 0.45, roots: 3, sway: 2 },
  limbs: 3,
  shadow: 0.44,
};

const RED_APPLES = { color: '#c8372c', alt: '#e4683a' };
const GREEN_APPLES = { color: '#9bbf45', alt: '#c5d95d' };

export const APPLE_VARIANTS: readonly Variant[] = [
  { leaf: LEAF.summer, leaves: 1, fruit: { ...RED_APPLES, count: 15, fallen: 2 } },
  { leaf: LEAF.lush, leaves: 1, lean: -5, fruit: { ...GREEN_APPLES, count: 14 } },
  { leaf: LEAF.spring, leaves: 1, lean: 4, blossom: { petals: WHITE, count: 30 }, fall: falling(WHITE, 10), litter: litter(WHITE, 16) },
  { leaf: LEAF.spring, leaves: 1, wide: 1.04, blossom: { petals: PINK, count: 30 }, fall: falling(PINK, 10), litter: litter(PINK, 16) },
  { leaf: LEAF.summer, leaves: 1, wide: 0.95, tall: 1.06, lean: 3, fruit: { color: '#e2b83c', alt: '#c8372c', count: 18, fallen: 3 } },
  { leaf: LEAF.autumn, leaves: 1, litter: litter(FALLEN), fruit: { ...RED_APPLES, count: 10, fallen: 4 } },
  { leaf: LEAF.dry, leaves: 0.55, lean: -3, litter: litter(FALLEN), fall: falling(FALLEN), fruit: { ...RED_APPLES, count: 8, fallen: 3 } },
  bare({ lean: 3 }),
  snowy({ lean: -3 }),
  { leaf: LEAF.lush, leaves: 1, wide: 1.06, lean: 6, fruit: { ...RED_APPLES, count: 22 } },
];

/* ------------------------------------------------------------------------------------ */
/* Cherry: blossom, falling petals, later cherries                                      */
/* ------------------------------------------------------------------------------------ */

export const CHERRY: Species = {
  crown: { top: 0.08, bottom: 0.7, half: 0.48, widest: 0.46, round: 0.85, size: 12, squash: 0.9, skip: 0.03 },
  trunk: { topY: 0.55, w0: 11, w1: 7.5, bark: 'cherry', color: '#6f4437', gnarl: 0.4, flare: 0.4, roots: 3, sway: 3 },
  limbs: 3,
  shadow: 0.42,
};

const BLOSSOM = { petals: ['#ffffff', '#fbd5e3', '#f6a9c6'], count: 22, r: 2.1 };
const CHERRIES = { color: '#b3202e', alt: '#e0453a', count: 18, r: 2.1 };

export const CHERRY_VARIANTS: readonly Variant[] = [
  { leaf: LEAF.pink, leaves: 1, blossom: BLOSSOM, fall: falling(PINK, 16), litter: litter(PINK, 26) },
  { leaf: LEAF.white, leaves: 1, lean: -5, blossom: { ...BLOSSOM, petals: ['#ffffff', '#fdeaf0'] }, fall: falling(WHITE, 16), litter: litter(WHITE, 26) },
  { leaf: LEAF.magenta, leaves: 1, wide: 1.04, lean: 4, blossom: { ...BLOSSOM, petals: ['#f6a9c6', '#e873a3'] }, fall: falling(PINK, 14), litter: litter(PINK, 22) },
  { leaf: LEAF.spring, leaves: 1, tall: 1.04, lean: -3, blossom: { ...BLOSSOM, count: 44 }, fall: falling(PINK, 16), litter: litter(PINK, 20) },
  { leaf: LEAF.pink, leaves: 0.62, lean: 5, blossom: { ...BLOSSOM, count: 14 }, fall: falling(PINK, 18), litter: litter(PINK, 30) },
  { leaf: LEAF.summer, leaves: 1, fruit: { ...CHERRIES, fallen: 2 } },
  { leaf: LEAF.lush, leaves: 1, wide: 0.94, lean: -4, fruit: { color: '#e8b13a', alt: '#e0453a', count: 18, r: 2.1 } },
  { leaf: LEAF.red, leaves: 1, lean: 3, litter: litter(FALLEN), fall: falling(FALLEN) },
  bare({ lean: -3 }),
  snowy({ lean: 3 }),
];

/* ------------------------------------------------------------------------------------ */
/* Birch: white stem with dark marks, an airy light crown                               */
/* ------------------------------------------------------------------------------------ */

export const BIRCH: Species = {
  crown: { top: 0.05, bottom: 0.7, half: 0.46, widest: 0.46, round: 1, size: 9, squash: 1, skip: 0.27 },
  trunk: { topY: 0.46, w0: 8.5, w1: 5.2, bark: 'birch', color: '#e2dccd', flare: 0.3, roots: 2, sway: 3 },
  limbs: 3,
  shadow: 0.42,
};

export const BIRCH_VARIANTS: readonly Variant[] = [
  { leaf: LEAF.spring, leaves: 1 },
  { leaf: LEAF.summer, leaves: 1, wide: 0.9, lean: 5 },
  { leaf: LEAF.silver, leaves: 1, tall: 1.04, lean: -4 },
  { leaf: LEAF.spring, leaves: 1, wide: 1.06, lean: -2, tall: 0.94 },
  { leaf: LEAF.gold, leaves: 1, lean: 3, litter: litter(GOLDEN) },
  { leaf: LEAF.gold, leaves: 0.55, lean: -5, litter: litter(GOLDEN), fall: falling(GOLDEN) },
  bare({ lean: 4 }),
  snowy({ lean: -4 }),
  { leaf: LEAF.summer, leaves: 1, wide: 0.86, tall: 1.06, lean: 2 },
];

/* ------------------------------------------------------------------------------------ */
/* Willow: a dome with curtains of hanging twigs (drawn by town-garden-willow)           */
/* ------------------------------------------------------------------------------------ */

export const WILLOW_VARIANTS: readonly WillowVariant[] = [
  { leaf: LEAF.willow, leaves: 1 },
  { leaf: LEAF.spring, leaves: 1, wide: 1.05, lean: -5, skirt: 0.92 },
  { leaf: LEAF.lush, leaves: 1, wide: 0.92, tall: 1.06, lean: 4, knot: true },
  { leaf: LEAF.willow, leaves: 1, wide: 1.1, tall: 0.94, lean: 8, skirt: 0.86 },
  { leaf: LEAF.gold, leaves: 1, lean: -3, skirt: 0.95, litter: litter(GOLDEN) },
  { leaf: LEAF.dry, leaves: 0.6, lean: 3, litter: litter(GOLDEN), fall: falling(GOLDEN) },
  { leaf: LEAF.willow, leaves: 0, lean: -4, knot: true },
  { leaf: LEAF.willow, leaves: 0, snow: true, lean: 3 },
];
