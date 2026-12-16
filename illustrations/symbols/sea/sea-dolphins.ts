import { defineSymbol } from '../../kit/define';
import { DEG } from '../../kit/math';
import type { Vec2 } from '../../kit/types';
import { splashBurst } from '../../parts/sea-fx';
import { drawWhale } from '../../parts/sea-whale';
import type { WhaleLook } from '../../parts/sea-whale';
import { makePen } from '../../parts/ship-types';

const SIZE: Vec2 = [152, 96];
/** Where the surface lies; `drawWhale` puts it at 78 % of the height. */
const WL = Math.round(SIZE[1] * 0.78);

/** Segment lengths from the snout to the tail tip, and the body width at each joint of a dolphin 1 unit big. */
const LENS = [11, 9, 17, 18, 15, 12];
const WIDTHS = [2, 5.5, 14, 17, 13, 7, 4.5];

type Skin = WhaleLook['skin'];
const BOTTLENOSE: Skin = { base: '#5f82a3', belly: '#e8f0f0', fin: '#4c6f90', eye: '#1b2430' };
const PALE: Skin = { base: '#7b9ab5', belly: '#f0f5f2', fin: '#6485a2', eye: '#1b2430' };
const DUSKY: Skin = { base: '#4a6580', belly: '#d9e4e6', fin: '#3d566f', eye: '#1b2430' };

interface Swimmer {
  look: WhaleLook;
  /** A splash on the water line: x and scale. */
  splash?: [number, number];
}

interface Pose {
  /** The snout. */
  at: Vec2;
  /** Heading of the first segment in degrees: 0 runs right, positive turns clockwise (down). */
  angle: number;
  /** Turn after each of the first five segments, in degrees. */
  bends: readonly number[];
  scale?: number;
  skin?: Skin;
  splash?: [number, number];
}

/** A dolphin facing left, its spine bent along `pose`. */
function dolphin(pose: Pose): Swimmer {
  const s = pose.scale ?? 1;
  const spine: Vec2[] = [pose.at];
  let a = pose.angle;
  const headings: number[] = [];
  LENS.forEach((len, i) => {
    const q = spine[i]!;
    headings.push(a);
    spine.push([q[0] + Math.cos(a * DEG) * len * s, q[1] + Math.sin(a * DEG) * len * s]);
    a += pose.bends[i] ?? 0;
  });

  // The flipper hangs from the belly and trails back; rotate it with the body there.
  const turn = (headings[2] ?? 0) * DEG;
  const flipper = ([[0, 0], [2, 6], [7, 11]] as Vec2[]).map(([x, y]) => [(x * Math.cos(turn) - y * Math.sin(turn)) * s, (x * Math.sin(turn) + y * Math.cos(turn)) * s] as Vec2);

  // Foam where the body crosses the surface.
  const foam: Array<[number, number]> = [];
  for (let i = 1; i < spine.length; i++) {
    const [x0, y0] = spine[i - 1]!;
    const [x1, y1] = spine[i]!;
    if ((y0 - WL) * (y1 - WL) > 0) continue;
    const x = x0 + ((WL - y0) / (y1 - y0 || 1)) * (x1 - x0);
    foam.push([x - 9 * s, x + 9 * s]);
  }

  const tail = spine[spine.length - 1]!;
  const skin = pose.skin ?? BOTTLENOSE;
  return {
    look: {
      skin,
      spine,
      widths: WIDTHS.map((w) => w * s),
      belly: 1,
      plates: 0.34,
      eye: { t: 0.15, k: 0.18 },
      mouth: { t0: 0, t1: 0.2, k: 0.34, lift: 0.08 },
      dorsal: { t: 0.5, h: 12 * s, sweep: 7 * s, wide: 6 * s },
      flipper: { t: 0.3, path: flipper, w: 6 * s, color: skin.fin },
      flukes: { size: 0.55 * s, span: 1, len: 0.9, air: tail[1] < WL - 3 },
      foam,
      shadow: 46 * s,
    },
    splash: pose.splash,
  };
}

/** Four pods: two dolphins leaping together, a trio breaking the surface, a high leap, and a mother with her calf. */
const PODS: Swimmer[][] = [
  [
    dolphin({ at: [74, 46], angle: -62, bends: [23, 23, 23, 23, 23], scale: 0.86, skin: PALE }),
    dolphin({ at: [26, 56], angle: -62, bends: [23, 23, 23, 23, 23], splash: [26, 0.55] }),
  ],
  [
    dolphin({ at: [104, 77], angle: -24, bends: [10, 10, 10, 10, 10], scale: 0.6, skin: DUSKY }),
    dolphin({ at: [62, 75], angle: -36, bends: [14, 14, 14, 14, 14], scale: 0.82, skin: PALE }),
    dolphin({ at: [6, 58], angle: -50, bends: [20, 20, 20, 20, 20], scale: 0.82 }),
  ],
  [dolphin({ at: [40, 3], angle: 50, bends: [6, 10, 14, 18, 22], splash: [56, 0.8] })],
  [
    dolphin({ at: [104, 62], angle: -60, bends: [22, 22, 22, 22, 22], scale: 0.5, skin: PALE, splash: [104, 0.4] }),
    dolphin({ at: [10, 73], angle: -34, bends: [15, 15, 15, 15, 15], scale: 1.05 }),
  ],
];

/** Dolphins: pods that leap clear of the water or just break the surface. */
const dolphins = defineSymbol({
  id: 'sea.dolphins',
  name: 'Dolphins',
  category: 'sea',
  size: SIZE,
  anchor: [0.5, 0.78],
  order: 46,
  tags: ['dolphin', 'dolphins', 'porpoise', 'sea', 'animal', 'jump', 'pod'],
  placement: 'sea',
  rotatable: false,
  layer: 'object',
  variants: PODS.length,
  draw({ ctx, w, h, rand, variant }) {
    const pen = makePen(ctx, rand);
    for (const { look, splash } of PODS[variant % PODS.length]!) {
      drawWhale(pen, w, h, look);
      if (splash) splashBurst(ctx, rand, splash[0], WL, splash[1]);
    }
  },
});

export default dolphins;
