import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng, SymbolDef } from '../../kit/types';
import { STONES, wallRun, type Stone } from '../../parts/town-fortify';
import { angularBastion, type Deck } from '../../parts/town-fortify-bastion';
import { CLOTH } from '../../parts/town-fortify-detail';
import { roundTower, type Mark, type TowerTop } from '../../parts/town-fortify-towers';

type Painter = { ctx: Ctx2D; rand: Rng; variant: number };

const W = 140;
const H = 112;
const WALL_LINE = 82;
const CX = W / 2;

interface BastionSpec {
  stone: Stone;
  weather?: number;
  /** Angular bastions: marks on the two faces and things on the platform. */
  left?: Mark[];
  right?: Mark[];
  deck?: Deck[];
  /** Round bastions. */
  round?: { r: number; h: number; top: TowerTop; marks: Mark[] };
  h?: number;
}

const BASTIONS: readonly BastionSpec[] = [
  {
    stone: STONES.grey,
    h: 58,
    left: [{ kind: 'gunport', gun: 'cannon', x: -9, z: 18 }, { kind: 'gunport', gun: 'cannon', x: 9, z: 18 }, { kind: 'loop', x: 0, z: 38 }],
    right: [{ kind: 'gunport', gun: 'cannon', x: -9, z: 18 }, { kind: 'gunport', gun: 'cannon', x: 9, z: 18 }, { kind: 'loop', x: 0, z: 38 }],
    deck: [
      { kind: 'cannon', X: -20, Z: 6, dir: -1 },
      { kind: 'cannon', X: 20, Z: 6, dir: 1 },
      { kind: 'pole', X: 0, Z: -8, color: CLOTH.red, len: 20 },
    ],
  },
  {
    stone: STONES.warm,
    h: 58,
    left: [
      { kind: 'gunport', gun: 'ballista', x: -12, z: 22 },
      { kind: 'gunport', gun: 'ballista', x: 12, z: 22 },
      { kind: 'banner', x: 0, z: 54, color: CLOTH.blue, emblem: 'chevron', w: 11, h: 28 },
    ],
    right: [
      { kind: 'gunport', gun: 'ballista', x: -12, z: 22 },
      { kind: 'gunport', gun: 'ballista', x: 12, z: 22 },
      { kind: 'banner', x: 0, z: 54, color: CLOTH.blue, emblem: 'chevron', w: 11, h: 28 },
    ],
    deck: [
      { kind: 'ballista', X: -22, Z: 8, dir: -1 },
      { kind: 'ballista', X: 22, Z: 8, dir: 1 },
      { kind: 'pole', X: 0, Z: -8, color: CLOTH.gold, len: 20 },
    ],
  },
  {
    stone: STONES.cool,
    h: 58,
    weather: 0.6,
    left: [
      { kind: 'ivy', x: -10, w: 22, h: 44, vines: 4 },
      { kind: 'gunport', gun: 'cannon', x: 6, z: 20 },
      { kind: 'loop', x: -2, z: 40 },
    ],
    right: [
      { kind: 'gunport', gun: 'cannon', x: -6, z: 20 },
      { kind: 'moss', x: 8, w: 22, h: 18, count: 6 },
      { kind: 'torch', x: 10, z: 30 },
    ],
    deck: [
      { kind: 'brazier', X: 0, Z: 2 },
      { kind: 'cannon', X: -22, Z: 2, dir: -1 },
      { kind: 'balls', X: 26, Z: 10 },
    ],
  },
  {
    stone: STONES.pale,
    round: {
      r: 36,
      h: 56,
      top: { kind: 'ring', brazier: true, open: true },
      marks: [
        { kind: 'gunport', gun: 'cannon', theta: -0.62, z: 18 },
        { kind: 'gunport', gun: 'cannon', theta: 0.05, z: 18 },
        { kind: 'gunport', gun: 'cannon', theta: 0.7, z: 18 },
        { kind: 'loop', theta: -0.3, z: 38 },
        { kind: 'loop', theta: 0.35, z: 38 },
      ],
    },
  },
  {
    stone: STONES.dark,
    weather: 0.7,
    round: {
      r: 34,
      h: 54,
      top: { kind: 'ring', pole: CLOTH.green, poleLen: 20, open: true },
      marks: [
        { kind: 'ivy', theta: -0.7, w: 24, h: 46, vines: 5 },
        { kind: 'gunport', gun: 'ballista', theta: -0.2, z: 22 },
        { kind: 'gunport', gun: 'cannon', theta: 0.5, z: 16 },
        { kind: 'moss', theta: 0.15, w: 24, h: 16, count: 6 },
        { kind: 'crack', theta: 0.8, z: 50, len: 20 },
      ],
    },
  },
];

function drawBastion({ ctx, rand, variant }: Painter): void {
  const s = BASTIONS[variant % BASTIONS.length]!;
  if (s.round) {
    const { r } = s.round;
    wallRun(ctx, 0, CX - r + 4, { stone: s.stone, rand, y: WALL_LINE, weather: s.weather });
    wallRun(ctx, CX + r - 4, W, { stone: s.stone, rand, y: WALL_LINE, weather: s.weather });
    roundTower(ctx, { x: CX, y: WALL_LINE, r, h: s.round.h, stone: s.stone, rand, top: s.round.top, marks: s.round.marks, weather: s.weather });
    return;
  }
  const half = 42;
  wallRun(ctx, 0, CX - half, { stone: s.stone, rand, y: WALL_LINE, weather: s.weather });
  wallRun(ctx, CX + half, W, { stone: s.stone, rand, y: WALL_LINE, weather: s.weather });
  angularBastion(ctx, { x: CX, y: WALL_LINE, h: s.h ?? 58, stone: s.stone, rand, half, left: s.left, right: s.right, deck: s.deck, weather: s.weather });
}

const bastion = defineSymbol({
  id: 'wall.bastion',
  name: 'Bastion',
  category: 'walls',
  size: [W, H],
  anchor: [0.5, WALL_LINE / H],
  variants: 5,
  order: 240,
  tags: ['bastion', 'wall', 'town', 'fortification', 'cannon', 'ballista', 'stone', 'platform'],
  placement: 'land',
  draw: drawBastion,
});

export default [bastion] satisfies SymbolDef[];
