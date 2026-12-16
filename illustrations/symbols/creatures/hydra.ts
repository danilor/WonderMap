import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { drawHydra } from '../../parts/creature-hydra';
import type { HydraLook, Neck } from '../../parts/creature-hydra';
import type { Skin } from '../../parts/sea-creature';
import { makePen } from '../../parts/ship-types';

const SIZE: Vec2 = [150, 132];

const GREEN: Skin = { base: '#4d8a4a', belly: '#cfd68a', fin: '#8a3f2c', eye: '#f2d33a' };
const MARSH: Skin = { base: '#5b7f55', belly: '#d9d19a', fin: '#6a4a7a', eye: '#e8e64a' };

const REEDS: HydraLook['reeds'] = [
  { at: [16, 115], h: 24, lean: -5, tuft: true },
  { at: [25, 119], h: 18, lean: -2 },
  { at: [134, 116], h: 26, lean: 4, tuft: true },
  { at: [126, 120], h: 18, lean: 3 },
];

const THREE: Neck[] = [
  { head: [48, 40], root: [46, 92], facing: -1, bend: 7, look: { size: 0.56, open: 0.5, tilt: 0.12 } },
  { head: [72, 16], root: [76, 90], facing: 1, bend: -6, lean: 5, look: { size: 0.64, open: 0.62, tilt: 0.05 } },
  { head: [104, 46], root: [104, 92], facing: 1, bend: -7, look: { size: 0.56, open: 0.3, tilt: 0.2 } },
];

const FIVE: Neck[] = [
  { head: [22, 64], root: [38, 94], facing: -1, bend: 4, rise: 2, lean: 5, width: [5, 9], look: { size: 0.5, open: 0.25, tilt: 0.3 }, behind: true },
  { head: [126, 62], root: [112, 94], facing: 1, bend: -4, rise: 2, width: [5, 9], look: { size: 0.5, open: 0.5, tilt: 0.25 }, behind: true },
  { head: [40, 32], root: [54, 91], facing: -1, bend: 8, width: [5, 9.5], look: { size: 0.52, open: 0.55, tilt: 0.1 } },
  { head: [104, 28], root: [98, 91], facing: 1, bend: -8, width: [5, 9.5], look: { size: 0.52, open: 0.35, tilt: 0.15 } },
  { head: [72, 12], root: [76, 88], facing: 1, bend: -8, lean: 6, width: [5.5, 11], look: { size: 0.6, open: 0.6 } },
];

const SEVEN: Neck[] = [
  { head: [16, 70], root: [32, 96], facing: -1, bend: 3, rise: 2, width: [3.8, 7.5], look: { size: 0.4, open: 0.3, tilt: 0.25 }, behind: true },
  { head: [132, 70], root: [118, 96], facing: 1, bend: -3, rise: 2, width: [3.8, 7.5], look: { size: 0.4, open: 0.4, tilt: 0.25 }, behind: true },
  { head: [26, 46], root: [42, 92], facing: -1, bend: 6, width: [3.8, 7.5], look: { size: 0.42, open: 0.5, tilt: 0.1 }, behind: true },
  { head: [122, 46], root: [108, 92], facing: 1, bend: -6, width: [3.8, 7.5], look: { size: 0.42, open: 0.25, tilt: 0.2 }, behind: true },
  { head: [46, 24], root: [58, 90], facing: -1, bend: 6, width: [4, 8], look: { size: 0.44, open: 0.35 } },
  { head: [100, 22], root: [94, 90], facing: 1, bend: -6, width: [4, 8], look: { size: 0.44, open: 0.55 } },
  { head: [74, 10], root: [76, 88], facing: 1, bend: -5, lean: 5, width: [4.4, 9], look: { size: 0.5, open: 0.6 } },
];

const FORKED: Neck[] = [
  { head: [28, 54], root: [44, 93], facing: -1, bend: 6, look: { size: 0.54, open: 0.5 } },
  { head: [124, 60], root: [108, 94], facing: 1, bend: -5, look: { size: 0.54, open: 0.2, tilt: 0.3 } },
  { head: [58, 14], root: [76, 88], facing: -1, bend: 4, lean: 4, width: [5, 10.5], look: { size: 0.56, open: 0.5 } },
  { head: [102, 22], facing: 1, bend: -8, rise: 12, width: [4.4, 7], behind: true, fork: { of: 2, at: 0.62 }, look: { size: 0.5, open: 0.45 } },
];

const TAIL: Vec2[] = [[116, 104], [130, 110], [142, 104], [146, 92]];

/** Four hydras standing in a marsh pool: three, five and seven heads, and one with forked necks. */
const hydra = defineSymbol({
  id: 'creature.hydra',
  name: 'Hydra',
  category: 'creatures',
  size: SIZE,
  anchor: [0.5, 0.9],
  order: 40,
  tags: ['hydra', 'monster', 'many-headed', 'serpent', 'heads', 'marsh', 'swamp', 'beast', 'creature'],
  placement: 'land',
  rotatable: false,
  layer: 'object',
  variants: 4,
  draw({ ctx, w, rand, variant }) {
    const pen = makePen(ctx, rand);
    switch (variant % 4) {
      case 0:
        drawHydra(pen, w, { skin: GREEN, necks: THREE, tail: TAIL, spikes: 0.7, reeds: REEDS });
        break;
      case 1:
        drawHydra(pen, w, { skin: MARSH, necks: FIVE, tail: TAIL, spikes: 0.55, mirror: true, reeds: REEDS });
        break;
      case 2:
        drawHydra(pen, w, { skin: GREEN, necks: SEVEN, tail: TAIL, reeds: REEDS });
        break;
      default:
        drawHydra(pen, w, { skin: MARSH, necks: FORKED, tail: TAIL, spikes: 0.5, mirror: true, reeds: REEDS });
    }
  },
});

export default hydra;
