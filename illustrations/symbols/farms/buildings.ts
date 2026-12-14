import { defineSymbol } from '../../kit/define';
import type { SymbolDef } from '../../kit/types';
import { BOARD, TRIM } from '../../parts/town-farm';
import { drawBarn } from '../../parts/town-farm-barn';
import type { BarnSpec } from '../../parts/town-farm-barn';
import { drawGranary } from '../../parts/town-farm-granary';
import type { GranarySpec } from '../../parts/town-farm-granary';

const BARN_BASE = { a: 64, b: 112, h: 34, rise: 28, trim: TRIM, windows: 4 } as const;

const BARNS: BarnSpec[] = [
  {
    ...BARN_BASE,
    gambrel: true,
    side: { kind: 'planks', color: BOARD.red, plinth: 3 },
    end: { kind: 'planks', color: BOARD.red, plinth: 3 },
    roof: { cover: 'shingle', color: '#6d675f', trim: TRIM },
    wood: '#8f3b2a',
    loft: 'hay',
    door: 'x',
    cupola: { cover: 'slate', color: '#5f6b7a' },
    hoist: true,
    yard: 'hay',
  },
  {
    ...BARN_BASE,
    rise: 22,
    windows: 3,
    gambrel: false,
    side: { kind: 'planks', color: BOARD.grey },
    end: { kind: 'planks', color: BOARD.silver },
    roof: { cover: 'plank', color: '#6b5d4f' },
    trim: '#cdbf9e',
    wood: '#7a6a55',
    loft: 'open',
    door: 'plank',
    yard: 'barrels',
  },
  {
    ...BARN_BASE,
    b: 100,
    rise: 32,
    windows: 2,
    gambrel: false,
    side: { kind: 'frame', color: '#dccda8', trim: '#5b4331', plinth: 4 },
    end: { kind: 'frame', color: '#dccda8', trim: '#5b4331', plinth: 4 },
    roof: { cover: 'thatch', color: '#b99a55' },
    trim: '#e6d9b8',
    wood: '#6b4a2b',
    loft: 'shut',
    door: 'x',
    yard: 'sacks',
  },
  {
    ...BARN_BASE,
    windows: 3,
    gambrel: true,
    side: { kind: 'planks', color: BOARD.red, plinth: 5 },
    end: { kind: 'planks', color: BOARD.red, plinth: 5 },
    roof: { cover: 'shingle', color: '#7c5a3c', trim: TRIM },
    wood: '#8f3b2a',
    loft: 'hay',
    door: 'x',
    cupola: { cover: 'shingle', color: '#7c5a3c' },
    lean: { c: 24, from: 0.3, to: 0.88, roof: { cover: 'plank', color: '#7c5a3c' }, wall: { kind: 'planks', color: BOARD.rust }, open: true },
    yard: 'tools',
  },
  {
    ...BARN_BASE,
    rise: 24,
    gambrel: false,
    side: { kind: 'planks', color: BOARD.tar },
    end: { kind: 'planks', color: BOARD.tar },
    roof: { cover: 'tile', color: '#a65a3d', trim: '#f0e8d4' },
    trim: '#f0e8d4',
    wood: '#4a3a2c',
    loft: 'shut',
    door: 'x',
    hoist: true,
    yard: 'barrels',
  },
  {
    ...BARN_BASE,
    b: 96,
    rise: 24,
    windows: 3,
    gambrel: false,
    side: { kind: 'stone', color: '#c3b394' },
    end: { kind: 'stone', color: '#c3b394' },
    roof: { cover: 'tile', color: '#a14d36' },
    trim: '#d8cdb0',
    wood: '#5d4630',
    loft: 'open',
    door: 'plank',
    yard: 'hay',
  },
];

const barn = defineSymbol({
  id: 'farm.barn',
  name: 'Barn',
  category: 'farms',
  size: [180, 160],
  anchor: [0.5, 0.9],
  order: 10,
  tags: ['barn', 'farm', 'hayloft', 'stable', 'cowshed', 'building', 'agriculture', 'granary'],
  placement: 'land',
  variants: BARNS.length,
  draw({ ctx, w, h, rand, variant }) {
    drawBarn(ctx, w, h, rand, BARNS[variant % BARNS.length]!);
  },
});

const SMALL_BASE = { a: 42, b: 62, h: 22, rise: 17, trim: TRIM, windows: 2 } as const;

const SMALL_BARNS: BarnSpec[] = [
  {
    ...SMALL_BASE,
    gambrel: false,
    side: { kind: 'planks', color: BOARD.red, plinth: 3 },
    end: { kind: 'planks', color: BOARD.red, plinth: 3 },
    roof: { cover: 'shingle', color: '#6d675f', trim: TRIM },
    wood: '#8f3b2a',
    loft: 'hay',
    door: 'plank',
    yard: 'hay',
  },
  {
    ...SMALL_BASE,
    rise: 15,
    gambrel: false,
    side: { kind: 'planks', color: BOARD.grey },
    end: { kind: 'planks', color: BOARD.silver },
    roof: { cover: 'plank', color: '#6b5d4f' },
    trim: '#cdbf9e',
    wood: '#7a6a55',
    loft: 'open',
    door: 'x',
    lean: { c: 18, from: 0.28, to: 0.92, roof: { cover: 'plank', color: '#6b5d4f' }, wall: { kind: 'planks', color: BOARD.grey }, open: true },
    yard: 'tools',
  },
  {
    ...SMALL_BASE,
    b: 56,
    rise: 20,
    gambrel: false,
    side: { kind: 'plaster', color: '#e3d9bf', trim: '#5b4331', plinth: 4 },
    end: { kind: 'plaster', color: '#e3d9bf', trim: '#5b4331', plinth: 4 },
    roof: { cover: 'thatch', color: '#b99a55' },
    trim: '#e6d9b8',
    wood: '#6b4a2b',
    loft: 'shut',
    door: 'plank',
    yard: 'sacks',
  },
  {
    ...SMALL_BASE,
    rise: 15,
    gambrel: false,
    side: { kind: 'stone', color: '#b9ad92' },
    end: { kind: 'stone', color: '#b9ad92' },
    roof: { cover: 'tile', color: '#a14d36' },
    trim: '#d8cdb0',
    wood: '#5d4630',
    loft: 'open',
    door: 'plank',
    yard: 'barrels',
  },
  {
    ...SMALL_BASE,
    b: 58,
    rise: 14,
    gambrel: false,
    side: { kind: 'logs', color: '#8b6a45' },
    end: { kind: 'logs', color: '#8b6a45' },
    roof: { cover: 'turf', color: '#6f8a47' },
    trim: '#a98d62',
    wood: '#5d4630',
    loft: 'shut',
    door: 'plank',
    yard: 'tools',
  },
];

const smallBarn = defineSymbol({
  id: 'farm.barn.small',
  name: 'Small Barn',
  category: 'farms',
  size: [120, 104],
  anchor: [0.5, 0.9],
  order: 20,
  tags: ['barn', 'small', 'farm', 'shed', 'stable', 'hayloft', 'building', 'agriculture'],
  placement: 'land',
  variants: SMALL_BARNS.length,
  draw({ ctx, w, h, rand, variant }) {
    drawBarn(ctx, w, h, rand, SMALL_BARNS[variant % SMALL_BARNS.length]!);
  },
});

const GRANARY_BASE = { a: 36, b: 44, h: 20, rise: 16, z0: 13 } as const;

const GRANARIES: GranarySpec[] = [
  {
    ...GRANARY_BASE,
    left: { kind: 'planks', color: BOARD.grey },
    right: { kind: 'planks', color: BOARD.silver },
    roof: { cover: 'thatch', color: '#b99a55' },
    trim: '#cdbf9e',
    wood: '#6b4a2b',
    stone: '#a8a090',
    extra: 'sacks',
  },
  {
    ...GRANARY_BASE,
    rise: 14,
    left: { kind: 'planks', color: BOARD.rust },
    right: { kind: 'planks', color: BOARD.rust },
    roof: { cover: 'shingle', color: '#6d675f', trim: TRIM },
    trim: TRIM,
    wood: '#5d4630',
    stone: '#9a9384',
    extra: 'barrel',
  },
  {
    ...GRANARY_BASE,
    left: { kind: 'logs', color: '#8b6a45' },
    right: { kind: 'logs', color: '#8b6a45' },
    roof: { cover: 'turf', color: '#6f8a47' },
    trim: '#a98d62',
    wood: '#4a3a2c',
    stone: '#8f8a7c',
    extra: 'logs',
  },
  {
    ...GRANARY_BASE,
    rise: 15,
    left: { kind: 'stone', color: '#bfb293', plinth: 3 },
    right: { kind: 'frame', color: '#dccda8', trim: '#5b4331', plinth: 3 },
    roof: { cover: 'tile', color: '#a14d36' },
    trim: '#e6d9b8',
    wood: '#5d4630',
    stone: '#b0a794',
    extra: 'sacks',
  },
  {
    ...GRANARY_BASE,
    rise: 14,
    left: { kind: 'plaster', color: '#e4dbc3' },
    right: { kind: 'plaster', color: '#e4dbc3' },
    roof: { cover: 'slate', color: '#5d6672' },
    trim: '#8a6f4b',
    wood: '#6b4a2b',
    stone: '#a29b8a',
    extra: 'none',
  },
];

const granary = defineSymbol({
  id: 'farm.granary',
  name: 'Granary',
  category: 'farms',
  size: [104, 100],
  anchor: [0.5, 0.9],
  order: 30,
  tags: ['granary', 'grain', 'store', 'barn', 'farm', 'staddle', 'building', 'agriculture'],
  placement: 'land',
  variants: GRANARIES.length,
  draw({ ctx, w, h, rand, variant }) {
    drawGranary(ctx, w, h, rand, GRANARIES[variant % GRANARIES.length]!);
  },
});

export default [barn, smallBarn, granary] as SymbolDef[];
