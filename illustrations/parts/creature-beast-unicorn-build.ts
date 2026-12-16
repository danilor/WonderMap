import type { Vec2 } from '../kit/types';
import type { LegStyle } from './creature-beast-rig';
import { oval } from './town-animals';
import type { Anat, Build } from './town-animals-rig';

/** A slender horse in town-animal units: long legs, a deep chest and a high arched neck. */
export const UNICORN_BUILD: Build = {
  len: 28,
  depth: 12.8,
  leg: 18.6,
  legW: 3.4,
  hoof: 0,
  round: 2.7,
  back: -0.2,
  hip: 0.4,
  tuck: 2.6,
  chest: 1.2,
  bend: 2.6,
  hindW: 1.2,
  stance: 0.6,
  neck: { len: 19, w0: 10.4, w1: 5, rise: 0.92, arch: 0.3, at: 0.04 },
};

/** The hoof, in units of the foot size from the ground contact point: a short wedge that leans forward. */
export const HOOF: readonly Vec2[] = [[-0.55, -1], [0.35, -1], [0.62, 0], [-0.62, 0]];

/** Width and height of a hoof. */
export const FOOT: readonly [number, number] = [3, 2.7];

export const UNICORN_LEGS: LegStyle = { taper: [1.5, 1, 0.8, 0.58, 0.55, 0.72], foot: FOOT, bulk: [4.4, 6], paw: HOOF };

/** The chest and the haunch: rounded muscle that joins the silhouette of the barrel. */
export function bulges(a: Anat): Vec2[][] {
  const { foreX, hindX } = a.legs;
  return [oval(foreX + 2.2, a.bot(foreX) - 5, 5.4, 6.6, 14), oval(hindX - 2, a.top(hindX) + 6.4, 6.4, 7.4, 14)];
}
