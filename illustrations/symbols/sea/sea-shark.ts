import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { breacher, cruiser, hammerhead } from '../../parts/sea-shark';
import type { SharkSkin } from '../../parts/sea-shark';
import { makePen } from '../../parts/ship-types';

const SIZE: Vec2 = [136, 90];
const WL = Math.round(SIZE[1] * 0.64);

const GREAT_WHITE: SharkSkin = { back: '#6f8499', belly: '#eef2f1', fin: '#5f7488' };
const BLUE: SharkSkin = { back: '#4b79a8', belly: '#e1ebf0', fin: '#3d6a96' };
const HAMMER: SharkSkin = { back: '#8a8f7a', belly: '#e7e5d6', fin: '#767b66' };
const REEF: SharkSkin = { back: '#56646f', belly: '#cdd5d6', fin: '#47545e' };

/** Four sharks: one cruising with its fin cutting the water, a great white leaping out of it, a hammerhead gliding under it and three circling. */
const shark = defineSymbol({
  id: 'sea.shark',
  name: 'Shark',
  category: 'sea',
  size: SIZE,
  anchor: [0.5, 0.64],
  order: 47,
  tags: ['shark', 'great white', 'hammerhead', 'fin', 'jaws', 'sea', 'animal', 'beast'],
  placement: 'sea',
  rotatable: false,
  layer: 'object',
  variants: 4,
  draw({ ctx, w, h, rand, variant }) {
    const pen = makePen(ctx, rand);
    switch (variant % 4) {
      case 0:
        cruiser(pen, w, h, { x: 12, wl: WL, sc: 0.9, skin: GREAT_WHITE, wake: 40 });
        break;
      case 1:
        breacher(pen, w, h, { x: 40, y: 2, rot: 50, sc: 0.8, wl: WL, skin: GREAT_WHITE, gape: 45, splash: 0.6 });
        break;
      case 2:
        hammerhead(pen, w, h, { x: 12, wl: WL, sc: 0.95, skin: HAMMER, wake: 30 });
        break;
      default:
        cruiser(pen, w, h, { x: 10, wl: 28, sc: 0.4, skin: REEF });
        cruiser(pen, w, h, { x: 56, wl: 45, sc: 0.56, skin: BLUE });
        cruiser(pen, w, h, { x: 2, wl: 62, sc: 0.72, skin: GREAT_WHITE });
    }
  },
});

export default shark;
