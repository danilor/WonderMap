import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { drawCrab, mirrored } from '../../parts/sea-crab';
import type { Arm, CrabSkin } from '../../parts/sea-crab';
import { drawHermit } from '../../parts/sea-hermit';
import type { HermitSkin } from '../../parts/sea-hermit';
import { makePen } from '../../parts/ship-types';

const SIZE: Vec2 = [128, 92];
const WL = Math.round(SIZE[1] * 0.74);

const RED: CrabSkin = { shell: '#c4452f', claw: '#d4573a', leg: '#b83b28', spot: '#f0a07a' };
const SPIDER: CrabSkin = { shell: '#d98a5b', claw: '#e09a6c', leg: '#c97a4d', spot: '#f1c9a6' };
const FIDDLER: CrabSkin = { shell: '#3f8ea3', claw: '#4f9fb2', leg: '#357a8d', spot: '#9fd4dc' };
const HERMIT: HermitSkin = { body: '#e58a4a', claw: '#e9733c', leg: '#d8793f', shell: '#ecd6a8', band: '#9b6a3e' };

/** Four crabs: a red one with its claws up, a hermit in a spiral shell, a long-legged spider crab and a fiddler with one huge claw. */
const crab = defineSymbol({
  id: 'sea.crab',
  name: 'Crab',
  category: 'sea',
  size: SIZE,
  anchor: [0.5, 0.74],
  order: 48,
  tags: ['crab', 'claw', 'shell', 'hermit crab', 'spider crab', 'fiddler crab', 'shore', 'animal', 'beast'],
  placement: 'sea',
  rotatable: false,
  layer: 'object',
  variants: 4,
  draw({ ctx, w, h, rand, variant }) {
    const pen = makePen(ctx, rand);
    switch (variant % 4) {
      case 0: {
        const raised: Arm = { elbow: [40, -10], hand: [44, -28], dir: -100, size: 0.9, open: 22 };
        drawCrab(pen, w, h, {
          x: 64, y: WL - 8, wl: WL, sc: 0.9, skin: RED, rx: 26, ry: 13.5,
          legs: { count: 3, reach: 62, lift: 8, ground: 24, width: 4 },
          arms: [mirrored(raised), raised],
          eyes: { spread: 6, stalk: 7 },
          spots: [[-12, -2], [-3, 2], [8, -1], [14, 4], [-6, 7], [4, -7]],
        });
        break;
      }
      case 1:
        drawHermit(pen, w, h, { x: 49, y: WL - 22, wl: WL, sc: 1.1, skin: HERMIT });
        break;
      case 2: {
        const pincer: Arm = { elbow: [24, -4], hand: [26, -14], dir: -120, size: 0.55, open: 14 };
        drawCrab(pen, w, h, {
          x: 64, y: WL - 9, wl: WL, sc: 0.9, skin: SPIDER, rx: 17, ry: 12.5,
          legs: { count: 4, reach: 60, lift: 24, ground: 30, width: 2.8, fan: 0.78 },
          arms: [mirrored(pincer), pincer],
          eyes: { spread: 4.6, stalk: 6 },
          spines: 9,
          spots: [[-6, -3], [5, 0], [0, 6]],
        });
        break;
      }
      default:
        drawCrab(pen, w, h, {
          x: 54, y: WL - 8, wl: WL, sc: 0.95, skin: FIDDLER, rx: 20, ry: 12,
          legs: { count: 3, reach: 52, lift: 8, ground: 24, width: 3.4, fan: 0.55 },
          arms: [
            { elbow: [-19, 0], hand: [-22, -8], dir: 218, size: 0.62, open: 14 },
            { elbow: [30, -8], hand: [38, -20], dir: -50, size: 1.35, open: 24, color: '#e0653a' },
          ],
          eyes: { spread: 5, stalk: 7 },
          spots: [[-8, -2], [3, 3], [9, -3]],
        });
    }
  },
});

export default crab;
