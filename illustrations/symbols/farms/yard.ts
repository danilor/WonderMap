import { defineSymbol } from '../../kit/define';
import type { SymbolDef } from '../../kit/types';
import { BOARD, TRIM } from '../../parts/town-farm';
import { drawCoop } from '../../parts/town-farm-coop';
import type { CoopSpec } from '../../parts/town-farm-coop';
import { drawSty } from '../../parts/town-farm-sty';
import type { StySpec } from '../../parts/town-farm-sty';
import { drawShed } from '../../parts/town-farm-shed';
import type { ShedSpec } from '../../parts/town-farm-shed';

const COOP_BASE = { a: 17, b: 14, h: 8.5, rise: 5, z0: 7, trim: TRIM, wood: '#8a6a45', straw: false, nest: false, extra: 'none' } as const;

const COOPS: CoopSpec[] = [
  {
    ...COOP_BASE,
    wall: { kind: 'planks', color: BOARD.white },
    roof: { cover: 'shingle', color: '#7c5a3c', trim: '#6b4a2b' },
    mono: false,
    fence: { kind: 'pickets', color: '#e6dcc2', h: 7 },
    ground: '#a98d62',
    straw: true,
    nest: true,
    extra: 'bowl',
    hens: [[8, -6, 'brown', 1], [20, -4, 'white', -1, 'peck'], [4, -13, 'black', 1], [22, -12, 'speckled', -1], [13, -13, 'brown', 1, 'rooster']],
  },
  {
    ...COOP_BASE,
    wall: { kind: 'planks', color: BOARD.red },
    roof: { cover: 'plank', color: '#7d848a', trim: '#5b5148' },
    mono: true,
    fence: { kind: 'mesh', color: '#7a6246', h: 8 },
    ground: '#9c8a6b',
    extra: 'bucket',
    hens: [[9, -6, 'black', 1], [21, -7, 'speckled', -1, 'peck'], [5, -13, 'white', 1], [19, -14, 'black', -1]],
  },
  {
    ...COOP_BASE,
    a: 18,
    wall: { kind: 'planks', color: BOARD.grey },
    roof: { cover: 'thatch', color: '#b99a55' },
    mono: false,
    trim: '#cdbf9e',
    fence: { kind: 'wattle', color: '#a98757', h: 7 },
    ground: '#a99668',
    straw: true,
    nest: true,
    extra: 'hay',
    hens: [[10, -5, 'speckled', 1, 'peck'], [22, -6, 'brown', -1], [6, -13, 'brown', 1], [24, -13, 'white', -1], [15, -11, 'black', 1]],
  },
  {
    ...COOP_BASE,
    wall: { kind: 'planks', color: BOARD.green },
    roof: { cover: 'tile', color: '#a8553a', trim: '#5b4331' },
    mono: false,
    z0: 8,
    fence: { kind: 'rails', color: '#8a6a45', h: 7 },
    ground: '#9c9166',
    nest: true,
    extra: 'bowl',
    hens: [[9, -6, 'white', 1, 'rooster'], [20, -5, 'white', -1], [5, -13, 'white', 1, 'peck'], [22, -13, 'speckled', -1]],
  },
  {
    ...COOP_BASE,
    wall: { kind: 'logs', color: '#8a6440' },
    roof: { cover: 'turf', color: '#6f8f45' },
    mono: true,
    wood: '#6b4a2b',
    trim: '#b79a6c',
    fence: { kind: 'stone', color: '#a8a090', h: 6 },
    ground: '#8f8466',
    extra: 'hay',
    hens: [[8, -6, 'brown', 1], [19, -7, 'brown', -1, 'peck'], [13, -13, 'speckled', 1], [23, -12, 'black', -1]],
  },
];

const coop = defineSymbol({
  id: 'farm.coop',
  category: 'farms',
  name: 'Chicken Coop',
  tags: ['farm', 'chickens', 'hens', 'coop', 'poultry', 'animals'],
  order: 80,
  size: [72, 64],
  anchor: [0.5, 0.85],
  variants: COOPS.length,
  placement: 'land',
  draw: ({ ctx, w, h, rand, variant }) => drawCoop(ctx, w, h, rand, COOPS[variant]!),
});

const STY_BASE = { a: 27, b: 18, h: 9, rise: 5, trim: TRIM, wood: '#8a6a45', mud: '#7b5a3a', puddles: 3, straw: false, arch: false, extra: 'trough' } as const;

const STIES: StySpec[] = [
  {
    ...STY_BASE,
    wall: { kind: 'planks', color: BOARD.rust },
    roof: { cover: 'shingle', color: '#7c5a3c', trim: '#6b4a2b' },
    mono: false,
    fence: { kind: 'rails', color: '#8a6a45', h: 6 },
    pigs: [[31, -7, 'pink', -1, 0.6], [10, -14, 'spotted', 1, 0.55], [40, -10, 'pink', -1, 0.5]],
  },
  {
    ...STY_BASE,
    wall: { kind: 'stone', color: '#9a9283' },
    roof: { cover: 'turf', color: '#6f8f45' },
    mono: false,
    trim: '#b7ab93',
    fence: { kind: 'stone', color: '#a8a090', h: 5 },
    mud: '#6e5438',
    straw: true,
    extra: 'bucket',
    pigs: [[31, -8, 'dark', -1, 0.65], [12, -15, 'dark', 1, 0.55, true]],
  },
  {
    ...STY_BASE,
    wall: { kind: 'frame', color: '#e3d6b4', trim: '#5b3f26' },
    roof: { cover: 'thatch', color: '#b99a55' },
    mono: false,
    trim: '#5b3f26',
    fence: { kind: 'pickets', color: '#e6dcc2', h: 6 },
    mud: '#8a6b45',
    puddles: 2,
    pigs: [[32, -7, 'spotted', -1, 0.6], [22, -11, 'spotted', 1, 0.4], [10, -14, 'spotted', 1, 0.55]],
  },
  {
    ...STY_BASE,
    wall: { kind: 'planks', color: BOARD.tar },
    roof: { cover: 'plank', color: '#7d848a', trim: '#5b5148' },
    mono: true,
    fence: { kind: 'rails', color: '#7a6246', h: 6 },
    mud: '#5f4630',
    puddles: 5,
    straw: true,
    pigs: [[30, -8, 'pink', 1, 0.7, true], [20, -13, 'pink', -1, 0.4], [14, -7, 'spotted', 1, 0.4], [38, -14, 'pink', -1, 0.4]],
  },
  {
    ...STY_BASE,
    wall: { kind: 'brick', color: '#b0674a' },
    roof: { cover: 'slate', color: '#66727a' },
    mono: false,
    trim: '#d8cdb0',
    arch: true,
    fence: { kind: 'pickets', color: '#e9e3d2', h: 6 },
    mud: '#8c7048',
    puddles: 2,
    extra: 'bucket',
    pigs: [[32, -8, 'pink', -1, 0.65], [11, -14, 'spotted', 1, 0.5]],
  },
];

const pigsty = defineSymbol({
  id: 'farm.pigsty',
  category: 'farms',
  name: 'Pigsty',
  tags: ['farm', 'pigs', 'pigsty', 'sty', 'pen', 'animals', 'mud'],
  order: 90,
  size: [92, 66],
  anchor: [0.5, 0.85],
  variants: STIES.length,
  placement: 'land',
  draw: ({ ctx, w, h, rand, variant }) => drawSty(ctx, w, h, rand, STIES[variant]!),
});

const SHED_BASE = { a: 32, b: 18, h: 14, rise: 4, trim: '#5b4331', wood: '#8a6a45', ground: '#a58b62', paint: '#6a7b5a' } as const;

const SHEDS: ShedSpec[] = [
  {
    ...SHED_BASE,
    wall: { kind: 'planks', color: BOARD.grey },
    roof: { cover: 'shingle', color: '#7c5a3c', trim: '#6b4a2b' },
    front: 'open',
    items: [['logs', -7, 4, 3, 12], ['barrow', 35, -9, 'soil', -1], ['tool', 2.6, -1.2, 'rake', 0.14], ['tool', 5, -1.2, 'spade', -0.1]],
  },
  {
    ...SHED_BASE,
    wall: { kind: 'stone', color: '#9a9283' },
    roof: { cover: 'turf', color: '#6f8f45' },
    trim: '#b7ab93',
    front: 'door',
    paint: '#6d8aa0',
    items: [['barrel', -4, -3], ['barrel', 3, -6], ['can', 30, -5], ['logs', -7, 5, 2, 9]],
  },
  {
    ...SHED_BASE,
    wall: { kind: 'frame', color: '#e3d6b4', trim: '#5b3f26' },
    roof: { cover: 'thatch', color: '#b99a55' },
    front: 'open',
    items: [['barrow', 34, -10, 'hay', -1], ['tool', 2.8, -1.2, 'scythe', 0.05], ['tool', 6, -1.2, 'fork', 0.12], ['sacks', 33, -2]],
  },
  {
    ...SHED_BASE,
    wall: { kind: 'planks', color: BOARD.white },
    roof: { cover: 'plank', color: '#7d848a', trim: '#5b5148' },
    trim: '#7a4a3a',
    front: 'doors',
    paint: '#8a8f93',
    items: [['block', 14, -10], ['can', 31, -5], ['sacks', -4, -1]],
  },
  {
    ...SHED_BASE,
    wall: { kind: 'logs', color: '#8a6440' },
    roof: { cover: 'shingle', color: '#6b5640', trim: '#4e3b2a' },
    front: 'open',
    paint: '#a8442f',
    items: [['logs', -7, 3, 4, 14], ['block', 34, -8], ['barrow', 10, -11, 'logs', -1]],
  },
];

const shed = defineSymbol({
  id: 'farm.shed',
  category: 'farms',
  name: 'Tool Shed',
  tags: ['farm', 'shed', 'tools', 'firewood', 'wheelbarrow', 'garden', 'storage'],
  order: 100,
  size: [84, 70],
  anchor: [0.5, 0.85],
  variants: SHEDS.length,
  placement: 'land',
  draw: ({ ctx, w, h, rand, variant }) => drawShed(ctx, w, h, rand, SHEDS[variant]!),
});

export default [coop, pigsty, shed] as SymbolDef[];
