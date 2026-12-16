import { defineSymbol } from '../../kit/define';
import { type BearFigure, type BearLook, drawBears } from '../../parts/creature-beast-bear';
import { knoll } from '../../parts/creature-beast-ground';
import { type MammothFigure, type MammothLook, drawMammoths } from '../../parts/creature-beast-mammoth';
import { type UnicornLook, type UnicornScene, drawUnicorn } from '../../parts/creature-beast-unicorn';
import { type WolfFigure, type WolfLook, drawWolves } from '../../parts/creature-beast-wolf';
import { makePen } from '../../parts/town-animals';

const WOLF_EYES = '#e0b030';
const GREY: WolfLook = { coat: '#8f8c86', dark: '#5f5b57', pale: '#d9d3c4', eyes: WOLF_EYES, tail: 'low' };
const SLATE: WolfLook = { ...GREY, coat: '#7b7a79', dark: '#4d4b4a', pale: '#c6c0b2' };
const BLACK: WolfLook = { coat: '#3c3d4a', dark: '#26272f', pale: '#6c6e7c', eyes: WOLF_EYES, tail: 'down' };
const WHITE: WolfLook = { coat: '#ecebe6', dark: '#bfc6d2', pale: '#fbfaf6', eyes: '#d8a020', tail: 'out', stride: 'trot' };
const BROWN: WolfLook = { coat: '#8a5c3a', dark: '#5c3a22', pale: '#d8b48a', eyes: '#d89a20', tail: 'low' };
const PUP: WolfLook = { ...BROWN, coat: '#a87a52', dark: '#7a5236', pale: '#e6caa2', tail: 'down', pup: true };

interface WolfScene {
  /** A grassy rise under the figures: where it stands and its size. */
  rise?: { x: number; y: number; rx: number; height: number };
  /** Back to front. */
  figures: WolfFigure[];
}

const WOLF_SCENES: readonly WolfScene[] = [
  {
    figures: [
      { x: 110, y: 69, k: 2.0, look: { ...SLATE, stride: 'walk', carriage: 'fwd' } },
      { x: 56, y: 84, k: 2.5, look: { ...GREY, stride: 'walk', carriage: 'low' } },
    ],
  },
  {
    rise: { x: 72, y: 85, rx: 42, height: 10 },
    figures: [{ x: 72, y: 77, k: 3, look: { ...BLACK, carriage: 'up', pitch: -0.85, jaw: 0.5 } }],
  },
  {
    figures: [
      { x: 34, y: 63, k: 1.7, look: WHITE },
      { x: 68, y: 73, k: 1.9, look: { ...WHITE, coat: '#e4e5e8' } },
      { x: 104, y: 85, k: 2.1, look: WHITE },
    ],
  },
  {
    figures: [
      { x: 72, y: 73, k: 2.5, look: BROWN },
      { x: 38, y: 87, k: 1.9, look: { ...PUP, carriage: 'low' } },
      { x: 108, y: 88, k: 1.9, dir: -1, look: PUP },
    ],
  },
];

const BROWN_BEAR: BearLook = { kind: 'brown', coat: '#7b5434', dark: '#4f3421', pale: '#b58a5d', claws: '#e8dcc0', frost: '#c9a272' };
const POLAR_BEAR: BearLook = { kind: 'polar', coat: '#f1efe6', dark: '#d6c8c4', pale: '#fbf9f1', claws: '#4a4038' };
const BLACK_BEAR: BearLook = { kind: 'brown', coat: '#3a3532', dark: '#241f1e', pale: '#a98a60', claws: '#cdbfa4', blaze: '#e8dcc0' };
const CUB: BearLook = { kind: 'cub', coat: '#7a5a43', dark: '#53392a', pale: '#c4a27c', claws: '#e2d6bc' };

const BEAR_SCENES: readonly (readonly BearFigure[])[] = [
  [{ x: 60, y: 82, k: 3.4, look: { ...BROWN_BEAR, stride: 'walk', carriage: 'fwd' } }],
  [{ x: 56, y: 84, k: 2.7, look: { ...BROWN_BEAR, coat: '#6e4a2c', rear: true } }],
  [{ x: 60, y: 82, k: 3.4, look: { ...POLAR_BEAR, stride: 'walk', carriage: 'low' } }],
  [
    { x: 46, y: 76, k: 2.6, look: { ...BLACK_BEAR, stride: 'walk' } },
    { x: 96, y: 87, k: 2.2, look: { ...CUB, stride: 'walk' } },
  ],
];

const WOOLLY: MammothLook = { kind: 'woolly', coat: '#855636', dark: '#52341f', ivory: '#f2e8c8' };
const CALF: MammothLook = { kind: 'calf', coat: '#a06a40', dark: '#6a4428', ivory: '#f2e8c8' };

const MAMMOTH_SCENES: readonly (readonly MammothFigure[])[] = [
  [{ x: 90, y: 115, k: 3.4, look: { ...WOOLLY, stride: 'walk' } }],
  [{ x: 88, y: 116, k: 2.9, look: { ...WOOLLY, coat: '#9a6a3e', dark: '#60401f', trumpet: true, carriage: 'up' } }],
  [
    { x: 76, y: 111, k: 2.8, look: { ...WOOLLY, coat: '#6c4630', stride: 'walk' } },
    { x: 144, y: 118, k: 2.4, look: { ...CALF, stride: 'walk' } },
  ],
  [{ x: 92, y: 116, k: 3.2, dir: -1, look: { ...WOOLLY, coat: '#8d8071', dark: '#554a3f', stride: 'walk', carriage: 'low' } }],
];

const PEARL: UnicornLook = { pose: 'proud', coat: '#f7f4f0', hair: ['#f2a7c8', '#c0a4ea', '#94cdf0'], hoof: '#e7cf8c' };
const GOLDEN: UnicornLook = { pose: 'rear', coat: '#fbf0d6', hair: ['#f6c76a', '#f1a15c', '#fbdf9c'], hoof: '#d9b66a' };
const LILAC: UnicornLook = { pose: 'drink', coat: '#f0ebf8', hair: ['#86d6c2', '#7db4e6', '#b8e8da'], hoof: '#b8a4d6' };
const MOON: UnicornLook = { pose: 'trot', coat: '#e0e5ef', hair: ['#8d7fd4', '#c28ae0', '#6f94e0'], hoof: '#a4abc6' };

const UNICORN_SCENES: readonly UnicornScene[] = [
  { x: 58, y: 93, k: 1.6, look: PEARL, glints: [[31, -53, 2.2], [2.5, -44, 1.5], [-27.5, -25.6, 1.3]] },
  { x: 50, y: 95, k: 1.45, look: GOLDEN, glints: [[34.5, -34.5, 2], [-19, -52, 1.3]] },
  { x: 58, y: 93, k: 1.6, look: LILAC, glints: [[1.3, -43, 1.8], [21, -38, 1.2]] },
  { x: 62, y: 93, k: 1.4, look: MOON, glints: [[-15.7, -53.6, 1.6], [24, -60.7, 2], [-24, -44, 1.2]] },
];

export default [
  defineSymbol({
    id: 'creature.wolves',
    name: 'Wolf Pack',
    category: 'creatures',
    size: [148, 92],
    anchor: [0.5, 0.9],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 10,
    tags: ['wolf', 'wolves', 'pack', 'beast', 'animal'],
    draw({ ctx, rand, variant }) {
      const scene = WOLF_SCENES[variant % WOLF_SCENES.length]!;
      if (scene.rise) knoll(makePen(ctx, rand, { x: scene.rise.x, y: scene.rise.y, inkW: 1.4 }), scene.rise.rx, scene.rise.height, '#86a455');
      drawWolves(ctx, rand, scene.figures);
    },
  }),
  defineSymbol({
    id: 'creature.bear',
    name: 'Bear',
    category: 'creatures',
    size: [120, 92],
    anchor: [0.5, 0.9],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 11,
    tags: ['bear', 'grizzly', 'polar', 'beast', 'animal'],
    draw({ ctx, rand, variant }) {
      drawBears(ctx, rand, BEAR_SCENES[variant % BEAR_SCENES.length]!);
    },
  }),
  defineSymbol({
    id: 'creature.mammoth',
    name: 'Mammoth',
    category: 'creatures',
    size: [176, 128],
    anchor: [0.5, 0.9],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 12,
    tags: ['mammoth', 'elephant', 'tusk', 'beast', 'animal'],
    draw({ ctx, rand, variant }) {
      drawMammoths(ctx, rand, MAMMOTH_SCENES[variant % MAMMOTH_SCENES.length]!);
    },
  }),
  defineSymbol({
    id: 'creature.unicorn',
    name: 'Unicorn',
    category: 'creatures',
    size: [116, 104],
    anchor: [0.5, 0.9],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 13,
    tags: ['unicorn', 'horse', 'magic', 'horn', 'beast', 'animal'],
    draw({ ctx, rand, variant }) {
      drawUnicorn(ctx, rand, UNICORN_SCENES[variant % UNICORN_SCENES.length]!);
    },
  }),
];
