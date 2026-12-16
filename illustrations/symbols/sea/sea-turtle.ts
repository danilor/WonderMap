import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { drawTurtle } from '../../parts/sea-turtle';
import type { Dome, TurtleLook, TurtleSkin } from '../../parts/sea-turtle';
import { barnacles, coral, island, moss } from '../../parts/sea-turtle-decor';
import { makePen } from '../../parts/ship-types';
import type { Pen } from '../../parts/ship-parts';

const SIZE: Vec2 = [132, 84];
const WL = Math.round(SIZE[1] * 0.76);

const GREEN: TurtleSkin = { shell: '#7d8c3e', seam: '#3d3a1a', skin: '#97a05a', scale: '#5f6b32', beak: '#dcd29c' };
const ANCIENT: TurtleSkin = { shell: '#6d8a68', seam: '#2c3a2a', skin: '#8fa27a', scale: '#566a4c', beak: '#cfc79c' };
const MOSSY: TurtleSkin = { shell: '#4f7a68', seam: '#1f302b', skin: '#7e978a', scale: '#4a6158', beak: '#c9c3a0' };
const AMBER: TurtleSkin = { shell: '#a9742f', seam: '#3b2410', skin: '#bba66b', scale: '#8a6b34', beak: '#e8dca8' };

const dome = (x: number, rx: number, ry: number, wl = WL): Dome => ({ x, wl, rx, ry });

/** The turtles in a picture, back to front; `scale` thins the ink of the small ones. */
function variants(pen: Pen): Array<Array<{ look: TurtleLook; ink?: number }>> {
  return [
    // A green turtle paddling along with its head up.
    [{ look: { dome: dome(72, 38, 25), skin: GREEN, head: { dx: 8, rise: 30 }, paddle: 0.9, wake: 22 } }],
    // The island that is really a very old turtle.
    [{ look: { dome: dome(72, 50, 24), skin: ANCIENT, head: { dx: 7, rise: 21, tilt: 0.05, sleepy: true }, paddle: 0.2, onTop: (d) => island(pen, d) } }],
    // Dozing, with moss and barnacles on its shell and coral on its back.
    [
      {
        look: {
          dome: dome(68, 36, 23),
          skin: MOSSY,
          head: { dx: 6, rise: 17, size: 1.1, tilt: -0.02, sleepy: true },
          paddle: 0.25,
          onShell: (d) => {
            moss(pen, d, [[-0.5, 0.78, 8], [0.25, 0.62, 10], [0.88, 0.3, 6], [-0.05, 0.98, 6]]);
            barnacles(pen, d.x + d.rx * 0.45, d.wl - d.ry * 0.3, 5, 6);
            barnacles(pen, d.x - d.rx * 0.5, d.wl - d.ry * 0.28, 3, 4);
          },
          onTop: (d) => {
            coral(pen, d.x + d.rx * 0.2, d.wl - d.ry * 0.92, 25, '#e8707c');
            coral(pen, d.x - d.rx * 0.22, d.wl - d.ry * 0.94, 18, '#f0a35a');
          },
        },
      },
    ],
    // A mother with two hatchlings swimming after her.
    [
      { look: { dome: dome(92, 32, 20), skin: AMBER, head: { dx: 7, rise: 19 }, paddle: 0.5, wake: 12 } },
      { look: { dome: dome(18, 8, 5.5, WL - 3), skin: GREEN, head: { dx: 3, rise: 8, size: 2, tilt: 0.2 }, paddle: 1 }, ink: 0.55 },
      { look: { dome: dome(46, 8.5, 6, WL + 5), skin: GREEN, head: { dx: 3, rise: 8.5, size: 2, tilt: 0.2 }, paddle: 1 }, ink: 0.55 },
    ],
  ];
}

/** Four sea turtles: a swimmer, a turtle with an island on its back, an old one grown over with moss and coral, and a mother with her young. */
const turtle = defineSymbol({
  id: 'sea.turtle',
  name: 'Sea turtle',
  category: 'sea',
  size: SIZE,
  anchor: [0.5, 0.76],
  order: 45,
  tags: ['turtle', 'sea turtle', 'tortoise', 'island', 'world turtle', 'animal', 'shell', 'hatchling'],
  placement: 'sea',
  rotatable: false,
  layer: 'object',
  variants: 4,
  draw({ ctx, w, h, rand, variant }) {
    const pen = makePen(ctx, rand);
    for (const t of variants(pen)[variant % 4]!) drawTurtle(t.ink ? { ...pen, u: t.ink } : pen, w, h, t.look);
  },
});

export default turtle;
