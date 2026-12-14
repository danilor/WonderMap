import { defineSymbol } from '../../kit/define';
import type { SymbolDef } from '../../kit/types';
import { BOARD, TRIM } from '../../parts/town-farm';
import { drawDovecote } from '../../parts/town-farm-dove';
import type { DoveSpec } from '../../parts/town-farm-dove';
import { drawWindmill } from '../../parts/town-farm-mill';
import type { MillSpec } from '../../parts/town-farm-mill';
import { drawPostMill } from '../../parts/town-farm-postmill';
import type { PostSpec } from '../../parts/town-farm-postmill';
import { drawSilo } from '../../parts/town-farm-silo';
import type { SiloSpec } from '../../parts/town-farm-silo';

const SILO_BASE = { r: 16.5, h: 82, taper: 0.05, wood: '#6b4a2b', frame: '#d9cfb4', slits: 3, extra: 'none' } as const;

const SILOS: SiloSpec[] = [
  { ...SILO_BASE, surface: 'stone', color: '#b9ae96', cap: { cover: 'slate', color: '#6b7480', dome: true, h: 17, over: 2.4 }, extra: 'ladder' },
  { ...SILO_BASE, surface: 'planks', color: '#a9885a', hoops: [0.12, 0.3, 0.48, 0.66, 0.84], cap: { cover: 'metal', color: '#8d949b', dome: true, h: 16, over: 2 }, slits: 0 },
  {
    ...SILO_BASE,
    h: 72,
    surface: 'planks',
    color: '#8c7a60',
    hoops: [0.2, 0.55, 0.88],
    cap: { cover: 'shingle', color: '#6b5640', dome: false, h: 18, over: 2.4 },
    slits: 0,
    lean: { a: 16, b: 24, h: 22, wall: { kind: 'planks', color: BOARD.red }, roof: { cover: 'plank', color: '#6b5d4f' } },
  },
  { ...SILO_BASE, surface: 'plaster', color: '#e6dcc6', taper: 0.03, cap: { cover: 'tile', color: '#a65a3d', dome: true, h: 18, over: 2.6 }, extra: 'ladder', slits: 2 },
  { ...SILO_BASE, surface: 'brick', color: '#a5573e', h: 76, taper: 0.07, cap: { cover: 'metal', color: '#7f8890', dome: false, h: 22, over: 2.2 }, extra: 'chute', slits: 2 },
];

const silo = defineSymbol({
  id: 'farm.silo',
  name: 'Silo',
  category: 'farms',
  size: [64, 128],
  anchor: [0.5, 0.9],
  order: 40,
  tags: ['silo', 'grain', 'tower', 'farm', 'storage', 'building', 'agriculture'],
  placement: 'land',
  variants: SILOS.length,
  draw({ ctx, w, h, rand, variant }) {
    drawSilo(ctx, w, h, rand, SILOS[variant % SILOS.length]!);
  },
});

const MILL_BASE = { r: 26, h: 82, taper: 0.3, windows: 3, gallery: false, tail: false, props: 'sacks' } as const;
const CLOTH = '#e8dcc0';

const MILLS: MillSpec[] = [
  {
    ...MILL_BASE,
    surface: 'brick',
    color: '#b4573f',
    plinth: '#9a9283',
    cap: { cover: 'shingle', color: '#4a4036', dome: true, h: 26, over: 2.5 },
    sails: { kind: 'cloth', cloth: CLOTH, wood: '#6b4a2b', len: 50, rot: 0.35, face: 'left' },
    gallery: true,
    tail: true,
  },
  {
    ...MILL_BASE,
    surface: 'plaster',
    color: '#e7dec8',
    plinth: '#a69f90',
    windows: 2,
    cap: { cover: 'thatch', color: '#b99a55', dome: true, h: 28, over: 3 },
    sails: { kind: 'lattice', cloth: CLOTH, wood: '#7b5a38', len: 50, rot: 0.6, face: 'right' },
    props: 'barrels',
  },
  {
    ...MILL_BASE,
    surface: 'stone',
    color: '#a79f90',
    plinth: '#8d8678',
    cap: { cover: 'slate', color: '#4f5864', dome: false, h: 30, over: 2.8 },
    sails: { kind: 'shutter', cloth: '#b8935a', wood: '#5d4630', len: 50, rot: 0.2, face: 'left' },
    gallery: true,
    tail: true,
    props: 'hay',
  },
  {
    ...MILL_BASE,
    surface: 'planks',
    color: '#6d5a45',
    plinth: '#8d8678',
    hoops: [0.3, 0.6],
    windows: 2,
    cap: { cover: 'plank', color: '#5b4a3a', dome: true, h: 24, over: 2.4 },
    sails: { kind: 'bare', cloth: '#9b8a6c', wood: '#6b5d4f', len: 48, rot: 0.9, face: 'right' },
    props: 'none',
  },
  {
    ...MILL_BASE,
    surface: 'plaster',
    color: '#d6b46a',
    plinth: '#9a9283',
    cap: { cover: 'tile', color: '#a65a3d', dome: false, h: 30, over: 2.8 },
    sails: { kind: 'cloth', cloth: '#c3ccd6', wood: '#5d4630', len: 50, rot: 0.15, face: 'left' },
    gallery: true,
    props: 'barrels',
  },
];

const windmill = defineSymbol({
  id: 'farm.windmill',
  name: 'Tower Windmill',
  category: 'farms',
  size: [142, 164],
  anchor: [0.5, 0.9],
  order: 50,
  tags: ['windmill', 'mill', 'tower', 'sails', 'grain', 'flour', 'farm', 'building', 'agriculture'],
  placement: 'land',
  variants: MILLS.length,
  draw({ ctx, w, h, rand, variant }) {
    drawWindmill(ctx, w, h, rand, MILLS[variant % MILLS.length]!);
  },
});

const POST_BASE = { a: 27, b: 38, bh: 28, rise: 15, trim: TRIM, wood: '#6b4a2b', stone: '#a29b8a', props: 'sacks' } as const;

const POST_MILLS: PostSpec[] = [
  {
    ...POST_BASE,
    wall: { kind: 'planks', color: BOARD.white },
    roof: { cover: 'shingle', color: '#5b5043' },
    sails: { kind: 'cloth', cloth: CLOTH, wood: '#6b4a2b', len: 34, rot: 0.4 },
  },
  {
    ...POST_BASE,
    wall: { kind: 'planks', color: BOARD.tar },
    roof: { cover: 'plank', color: '#3f362d' },
    trim: '#cdbf9e',
    sails: { kind: 'lattice', cloth: CLOTH, wood: '#7b5a38', len: 34, rot: 0.7 },
    props: 'barrels',
  },
  {
    ...POST_BASE,
    wall: { kind: 'planks', color: BOARD.red },
    roof: { cover: 'slate', color: '#6a7078' },
    sails: { kind: 'shutter', cloth: '#b8935a', wood: '#5d4630', len: 34, rot: 0.25 },
  },
  {
    ...POST_BASE,
    wall: { kind: 'planks', color: BOARD.grey },
    roof: { cover: 'shingle', color: '#6d675f' },
    trim: '#cdbf9e',
    sails: { kind: 'bare', cloth: '#9b8a6c', wood: '#6b5d4f', len: 32, rot: 0.95 },
    props: 'none',
  },
  {
    ...POST_BASE,
    wall: { kind: 'planks', color: BOARD.ochre },
    roof: { cover: 'thatch', color: '#b99a55' },
    sails: { kind: 'cloth', cloth: '#d6c5a0', wood: '#5d4630', len: 34, rot: 0.55 },
    props: 'barrels',
  },
];

const postMill = defineSymbol({
  id: 'farm.windmill.post',
  name: 'Post Mill',
  category: 'farms',
  size: [112, 128],
  anchor: [0.5, 0.9],
  order: 60,
  tags: ['windmill', 'post mill', 'mill', 'sails', 'wooden', 'grain', 'farm', 'building', 'agriculture'],
  placement: 'land',
  variants: POST_MILLS.length,
  draw({ ctx, w, h, rand, variant }) {
    drawPostMill(ctx, w, h, rand, POST_MILLS[variant % POST_MILLS.length]!);
  },
});

const DOVE_BASE = { kind: 'round', r: 17, h: 44, lantern: false, rows: 3, wood: '#6b4a2b', doves: 3 } as const;
const NO_WALL = { kind: 'planks', color: '#e4dbc3' } as const;
const NO_ROOF = { cover: 'tile', color: '#a14d36' } as const;

const DOVECOTES: DoveSpec[] = [
  {
    ...DOVE_BASE,
    surface: 'stone',
    color: '#c6b99c',
    cap: { cover: 'tile', color: '#a65a3d', h: 30, over: 3 },
    lantern: true,
    wall: NO_WALL,
    roof: NO_ROOF,
  },
  {
    ...DOVE_BASE,
    surface: 'brick',
    color: '#a9553f',
    h: 40,
    cap: { cover: 'slate', color: '#5d6672', h: 28, over: 3 },
    wall: NO_WALL,
    roof: NO_ROOF,
  },
  {
    ...DOVE_BASE,
    kind: 'square',
    surface: 'stone',
    color: '#bfb293',
    h: 40,
    cap: { cover: 'tile', color: '#a14d36', h: 22, over: 0 },
    wall: { kind: 'stone', color: '#bfb293' },
    roof: NO_ROOF,
  },
  {
    ...DOVE_BASE,
    kind: 'pole',
    surface: 'planks',
    color: '#e4dbc3',
    cap: { cover: 'shingle', color: '#6d675f', h: 14, over: 0 },
    wall: NO_WALL,
    roof: { cover: 'shingle', color: '#6d675f' },
    rows: 2,
  },
  {
    ...DOVE_BASE,
    surface: 'plaster',
    color: '#ebe2cd',
    h: 42,
    cap: { cover: 'thatch', color: '#b99a55', h: 28, over: 3.5 },
    rows: 2,
    wall: NO_WALL,
    roof: NO_ROOF,
  },
];

const dovecote = defineSymbol({
  id: 'farm.dovecote',
  name: 'Dovecote',
  category: 'farms',
  size: [64, 104],
  anchor: [0.5, 0.9],
  order: 70,
  tags: ['dovecote', 'pigeon', 'doves', 'cote', 'tower', 'farm', 'manor', 'building', 'agriculture'],
  placement: 'land',
  variants: DOVECOTES.length,
  draw({ ctx, w, h, rand, variant }) {
    drawDovecote(ctx, w, h, rand, DOVECOTES[variant % DOVECOTES.length]!);
  },
});

export default [silo, windmill, postMill, dovecote] as SymbolDef[];
