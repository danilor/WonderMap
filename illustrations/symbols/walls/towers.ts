import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng, SymbolDef } from '../../kit/types';
import { ROOF } from '../../parts/building';
import { STONES, type Stone } from '../../parts/town-fortify';
import { boxTower, type BoxTop } from '../../parts/town-fortify-box';
import { CLOTH } from '../../parts/town-fortify-detail';
import { roundTower, type Mark, type TowerTop } from '../../parts/town-fortify-towers';

interface DrumSpec {
  stone: Stone;
  h: number;
  top: TowerTop;
  marks: Mark[];
  weather?: number;
}

type Painter = { ctx: Ctx2D; rand: Rng; variant: number };

const ROUND_BASE = 119;

const ROUND: readonly DrumSpec[] = [
  {
    stone: STONES.grey,
    h: 64,
    top: { kind: 'cone', color: ROOF.slate, pattern: 'slate', height: 37, pennant: CLOTH.red },
    marks: [
      { kind: 'door' },
      { kind: 'loop', theta: -0.62, z: 30 },
      { kind: 'loop', theta: 0.62, z: 36 },
      { kind: 'loop', theta: 0, z: 40, cross: true },
    ],
  },
  {
    stone: STONES.warm,
    h: 64,
    top: { kind: 'cone', color: ROOF.red, pattern: 'tile', height: 36, pennant: CLOTH.gold },
    marks: [
      { kind: 'door', arch: 'pointed', h: 19 },
      { kind: 'window', theta: 0, z: 38 },
      { kind: 'loop', theta: -0.7, z: 28 },
      { kind: 'loop', theta: 0.7, z: 34 },
    ],
  },
  {
    stone: STONES.pale,
    h: 76,
    top: { kind: 'ring', pole: CLOTH.red },
    marks: [
      { kind: 'door', open: true },
      { kind: 'ivy', theta: -0.55, w: 22, h: 48, vines: 4 },
      { kind: 'loop', theta: 0.05, z: 44, cross: true },
      { kind: 'loop', theta: 0.58, z: 22 },
      { kind: 'banner', theta: 0.62, z: 72, color: CLOTH.blue, emblem: 'chevron' },
    ],
  },
  {
    stone: STONES.cool,
    h: 64,
    top: { kind: 'cone', color: ROOF.teal, pattern: 'tile', height: 38, pennant: CLOTH.green },
    marks: [
      { kind: 'door', arch: 'pointed' },
      { kind: 'ivy', theta: 0.45, w: 26, h: 56, vines: 5 },
      { kind: 'loop', theta: -0.55, z: 32 },
      { kind: 'loop', theta: 0.05, z: 42 },
    ],
    weather: 0.6,
  },
  {
    stone: STONES.dark,
    h: 64,
    top: { kind: 'cone', color: ROOF.brown, pattern: 'plain', height: 35, flare: 0.1, pennant: CLOTH.blue },
    marks: [
      { kind: 'door', theta: -0.12 },
      { kind: 'torch', theta: 0.5, z: 8 },
      { kind: 'moss', theta: -0.5, w: 28, h: 24, count: 8 },
      { kind: 'crack', theta: 0.3, z: 58, len: 26 },
      { kind: 'loop', theta: 0.15, z: 36 },
    ],
    weather: 0.7,
  },
  {
    stone: STONES.warm,
    h: 76,
    top: { kind: 'ring', brazier: true },
    marks: [
      { kind: 'door', arch: 'flat', w: 10, h: 15 },
      { kind: 'loop', theta: -0.6, z: 32 },
      { kind: 'loop', theta: 0.6, z: 40 },
      { kind: 'window', theta: 0.05, z: 46 },
    ],
  },
];

function drawRound({ ctx, rand, variant }: Painter): void {
  const s = ROUND[variant % ROUND.length]!;
  roundTower(ctx, { x: 45, y: ROUND_BASE, r: 28, h: s.h, stone: s.stone, rand, top: s.top, marks: s.marks, weather: s.weather });
}

const round = defineSymbol({
  id: 'wall.tower.round',
  name: 'Round Tower',
  category: 'walls',
  size: [90, 136],
  anchor: [0.5, ROUND_BASE / 136],
  variants: 6,
  order: 200,
  tags: ['tower', 'wall', 'town', 'round', 'stone', 'fortification', 'castle'],
  placement: 'land',
  draw: drawRound,
});

const TURRET_BASE = 100;

const TURRET: readonly DrumSpec[] = [
  {
    stone: STONES.grey,
    h: 48,
    top: { kind: 'cone', color: ROOF.slate, pattern: 'slate', height: 38, pennant: CLOTH.red, pennantLen: 15 },
    marks: [{ kind: 'loop', theta: -0.2, z: 20, h: 11 }, { kind: 'loop', theta: 0.2, z: 32, h: 9 }],
  },
  {
    stone: STONES.warm,
    h: 48,
    top: { kind: 'cone', color: ROOF.red, pattern: 'tile', height: 38, ball: '#e0b64a' },
    marks: [{ kind: 'window', theta: 0, z: 26 }, { kind: 'loop', theta: 0.5, z: 14, h: 9 }],
  },
  {
    stone: STONES.cool,
    h: 48,
    top: { kind: 'cone', color: ROOF.teal, pattern: 'tile', height: 40, pennant: CLOTH.gold, pennantLen: 15 },
    marks: [{ kind: 'ivy', theta: -0.3, w: 16, h: 38, vines: 3 }, { kind: 'loop', theta: 0.35, z: 26, h: 10 }],
    weather: 0.55,
  },
  {
    stone: STONES.pale,
    h: 54,
    top: { kind: 'ring', pole: CLOTH.blue, poleLen: 20 },
    marks: [{ kind: 'loop', theta: -0.3, z: 22, h: 10 }, { kind: 'loop', theta: 0.35, z: 30, h: 10 }, { kind: 'door', w: 8, h: 13 }],
  },
  {
    stone: STONES.dark,
    h: 48,
    top: { kind: 'cone', color: ROOF.brown, pattern: 'plain', height: 36, flare: 0.1, pennant: CLOTH.green, pennantLen: 15 },
    marks: [{ kind: 'moss', theta: 0.1, w: 16, h: 18, count: 5 }, { kind: 'loop', theta: -0.4, z: 24, h: 10 }, { kind: 'torch', theta: 0.55, z: 8 }],
    weather: 0.7,
  },
];

function drawTurret({ ctx, rand, variant }: Painter): void {
  const s = TURRET[variant % TURRET.length]!;
  roundTower(ctx, { x: 30, y: TURRET_BASE, r: 15, h: s.h, stone: s.stone, rand, top: s.top, marks: s.marks, weather: s.weather });
}

const turret = defineSymbol({
  id: 'wall.tower.turret',
  name: 'Corner Turret',
  category: 'walls',
  size: [60, 112],
  anchor: [0.5, TURRET_BASE / 112],
  variants: 5,
  order: 210,
  tags: ['tower', 'turret', 'wall', 'town', 'corner', 'round', 'small', 'stone'],
  placement: 'land',
  draw: drawTurret,
});

interface BoxSpec {
  stone: Stone;
  w: number;
  d: number;
  h: number;
  top: BoxTop;
  marks: Mark[];
  weather?: number;
}

const SQUARE_BASE = 130;

const SQUARE: readonly BoxSpec[] = [
  {
    stone: STONES.grey,
    w: 48,
    d: 48,
    h: 74,
    top: { kind: 'battlements', pole: CLOTH.red },
    marks: [
      { kind: 'door' },
      { kind: 'loop', x: -12, z: 32 },
      { kind: 'loop', x: 12, z: 32 },
      { kind: 'loop', x: 0, z: 54, cross: true },
    ],
  },
  {
    stone: STONES.warm,
    w: 50,
    d: 46,
    h: 62,
    top: { kind: 'hip', color: ROOF.slate, pattern: 'slate', height: 36, ridge: 14, pennant: CLOTH.red, pennantLen: 15 },
    marks: [
      { kind: 'door', arch: 'pointed', h: 18 },
      { kind: 'window', x: 0, z: 34 },
      { kind: 'loop', x: -15, z: 22, h: 11 },
      { kind: 'loop', x: 15, z: 22, h: 11 },
    ],
  },
  {
    stone: STONES.pale,
    w: 52,
    d: 48,
    h: 72,
    top: { kind: 'battlements', turret: { color: ROOF.red } },
    marks: [
      { kind: 'door', open: true },
      { kind: 'banner', x: -17, z: 68, color: CLOTH.blue, emblem: 'chevron' },
      { kind: 'window', x: 5, z: 42 },
      { kind: 'loop', x: 17, z: 30 },
    ],
  },
  {
    stone: STONES.dark,
    w: 46,
    d: 46,
    h: 64,
    top: { kind: 'hip', color: ROOF.brown, pattern: 'plain', height: 34, ball: '#c9a24a' },
    marks: [
      { kind: 'door', arch: 'flat', w: 11, h: 16 },
      { kind: 'torch', x: 18, z: 8 },
      { kind: 'moss', x: -10, w: 24, h: 22, count: 8 },
      { kind: 'crack', x: 9, z: 52, len: 22 },
      { kind: 'loop', x: 0, z: 36 },
    ],
    weather: 0.7,
  },
  {
    stone: STONES.cool,
    w: 48,
    d: 48,
    h: 66,
    top: { kind: 'hip', color: ROOF.teal, pattern: 'tile', height: 38, ball: '#e0b64a', pennant: CLOTH.gold, pennantLen: 14 },
    marks: [
      { kind: 'door', arch: 'pointed' },
      { kind: 'ivy', x: -14, w: 20, h: 54, vines: 4 },
      { kind: 'window', x: 6, z: 38 },
      { kind: 'loop', x: 16, z: 22, h: 11 },
    ],
    weather: 0.55,
  },
  {
    stone: STONES.warm,
    w: 50,
    d: 50,
    h: 76,
    top: { kind: 'battlements', brazier: true },
    marks: [
      { kind: 'door', arch: 'flat', w: 10, h: 15 },
      { kind: 'loop', x: -13, z: 34 },
      { kind: 'loop', x: 13, z: 34 },
      { kind: 'window', x: 0, z: 54 },
    ],
  },
];

function drawSquare({ ctx, rand, variant }: Painter): void {
  const s = SQUARE[variant % SQUARE.length]!;
  boxTower(ctx, { x: 45, y: SQUARE_BASE, w: s.w, d: s.d, h: s.h, stone: s.stone, rand, top: s.top, marks: s.marks, weather: s.weather });
}

const square = defineSymbol({
  id: 'wall.tower.square',
  name: 'Square Tower',
  category: 'walls',
  size: [90, 140],
  anchor: [0.5, SQUARE_BASE / 140],
  variants: 6,
  order: 205,
  tags: ['tower', 'wall', 'town', 'square', 'stone', 'fortification', 'castle'],
  placement: 'land',
  draw: drawSquare,
});

export default [round, square, turret] satisfies SymbolDef[];
