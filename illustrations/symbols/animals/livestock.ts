import { FEET, animalSymbol, belt, makePen, patches, speckles, together } from '../../parts/town-animals';
import { BULL_BUILD, CALF_BUILD, type GoatLook, type PigLook, type SheepLook, OX_BUILD, drawGoat, drawPig, drawSheep, yokeOf } from '../../parts/town-animals-farm';
import { type HorseLook, drawHorse } from '../../parts/town-animals-horses';
import { type CowLook, drawCow } from '../../parts/town-animals-kinds';
import type { Ctx2D, Rng } from '../../kit/types';

/** The pen of an animal: its middle sits in the middle of the box, the feet a few pixels above the bottom edge. */
const penFor = (ctx: Ctx2D, rand: Rng, w: number, h: number, variant: number) =>
  makePen(ctx, rand, { x: w / 2, y: h - FEET, dir: variant % 2 === 0 ? 1 : -1, inkW: 0.95 });

const CREAM = '#f1ece0';
const BLACK = '#2d2926';
const HORN = '#eadfc4';

const COWS: CowLook[] = [
  { coat: CREAM, spot: BLACK, spots: 7, bell: true, udder: true },
  { coat: '#8d5a3a', bell: true, neck: 'graze' },
  { coat: '#a8582e', face: '#f0e8da', spot: '#f0e8da', spots: 3, gait: 'walk' },
  { coat: '#312c2b', neck: 'up' },
  { coat: CREAM, spot: BLACK, spots: 5, lie: true },
  { coat: CREAM, spot: '#8d5a3a', spots: 6, neck: 'back', bell: true },
  { coat: '#b8672f', horns: { color: HORN, size: 1, curve: 1 }, neck: 'up' },
  { coat: '#322d2c', extra: belt(CREAM, 2, 9), gait: 'walk', bell: true },
  { coat: '#e6d9bc', neck: 'graze', udder: true },
  { coat: '#6a4630', face: '#6a4630', spot: CREAM, spots: 3, gait: 'walk', neck: 'low', bell: true },
];

const BULLS: CowLook[] = [
  { coat: '#4a3024', build: BULL_BUILD, horns: { color: HORN, size: 1.2, curve: 0.9 }, ring: true, headSize: 1.1 },
  { coat: '#2b2726', build: BULL_BUILD, horns: { color: HORN, size: 1, curve: 0.8 }, ring: true, neck: 'low', headSize: 1.1 },
  { coat: '#a8502a', face: '#f0e8da', spot: '#f0e8da', spots: 2, build: BULL_BUILD, horns: { color: HORN, size: 1.1, curve: 1 }, gait: 'walk', headSize: 1.1 },
  { coat: CREAM, spot: BLACK, spots: 6, build: BULL_BUILD, horns: { color: HORN, size: 1, curve: 0.8 }, ring: true, neck: 'back', headSize: 1.1 },
  { coat: '#c9a06a', build: BULL_BUILD, horns: { color: '#d9ceb0', size: 1.1, curve: 0.9 }, neck: 'graze', headSize: 1.1 },
  { coat: '#5a3a28', build: BULL_BUILD, horns: { color: HORN, size: 1, curve: 0.8 }, lie: true, ring: true, headSize: 1.1 },
  { coat: '#2f2a28', extra: belt(CREAM, 3, 10), build: BULL_BUILD, horns: { color: HORN, size: 1.1, curve: 1 }, ring: true, headSize: 1.1 },
  { coat: '#efe6d2', muzzle: '#d8aaa0', build: BULL_BUILD, horns: { color: '#d9ceb0', size: 0.9, curve: 0.8 }, neck: 'up', headSize: 1.1, ring: true },
];

const WOOD = '#8a5a30';
const OXEN: CowLook[] = [
  { coat: '#b98a56', build: OX_BUILD, horns: { color: HORN, size: 1.3, curve: 1.1 }, front: yokeOf(WOOD, '#c8b27a'), headSize: 1.05 },
  { coat: '#6a4630', build: OX_BUILD, horns: { color: HORN, size: 1.2, curve: 1 }, front: yokeOf('#76502c', '#c8b27a'), gait: 'walk', headSize: 1.05 },
  { coat: '#c9c2b4', build: OX_BUILD, horns: { color: '#d8cfb4', size: 1.4, curve: 1.2 }, front: yokeOf(WOOD, '#9a7a46'), headSize: 1.05 },
  { coat: '#322d2c', build: OX_BUILD, horns: { color: HORN, size: 1.2, curve: 1 }, front: yokeOf('#9a6a3a', '#c8b27a'), neck: 'low', gait: 'walk', headSize: 1.05 },
  { coat: '#a8502a', face: '#f0e8da', spot: '#f0e8da', spots: 2, build: OX_BUILD, horns: { color: HORN, size: 1.2, curve: 1 }, front: yokeOf(WOOD, '#c8b27a'), headSize: 1.05 },
  { coat: '#b98a56', build: OX_BUILD, horns: { color: HORN, size: 1.2, curve: 1 }, front: yokeOf(WOOD, '#c8b27a'), lie: true, headSize: 1.05 },
  { coat: '#8d5a3a', build: OX_BUILD, horns: { color: HORN, size: 1.3, curve: 1.1 }, neck: 'back', headSize: 1.05 },
  { coat: '#7a5a42', build: OX_BUILD, horns: { color: HORN, size: 1.3, curve: 1.1 }, neck: 'graze', headSize: 1.05 },
];

const CALVES: CowLook[] = [
  { coat: '#e6d2ae', build: CALF_BUILD, tailLen: 8, headSize: 0.88 },
  { coat: '#8d5a3a', build: CALF_BUILD, tailLen: 8, headSize: 0.88, neck: 'graze' },
  { coat: CREAM, spot: BLACK, spots: 4, build: CALF_BUILD, tailLen: 8, headSize: 0.88, gait: 'walk' },
  { coat: '#312c2b', build: CALF_BUILD, tailLen: 8, headSize: 0.88, neck: 'up' },
  { coat: '#a8582e', face: '#f0e8da', spot: '#f0e8da', spots: 2, build: CALF_BUILD, tailLen: 8, headSize: 0.88, lie: true },
  { coat: CREAM, spot: '#8d5a3a', spots: 4, build: CALF_BUILD, tailLen: 8, headSize: 0.88, neck: 'back' },
  { coat: '#b8672f', build: CALF_BUILD, tailLen: 8, headSize: 0.88, gait: 'walk', neck: 'low' },
  { coat: '#4a3024', build: CALF_BUILD, tailLen: 8, headSize: 0.88, lie: true, neck: 'up' },
];

const WOOL = '#f3efe4';
const SHEEP: SheepLook[] = [
  { wool: WOOL, face: '#3b302b' },
  { wool: WOOL, face: '#e3d3b8', neck: 'graze' },
  { wool: '#e9dfc8', face: '#6a4a3a', gait: 'walk' },
  { wool: '#4a423e', face: '#2a2420' },
  { wool: '#ece4d0', face: '#6a4a3a', horns: '#c9a46a' },
  { wool: WOOL, face: '#4a3a34', lamb: true },
  { wool: WOOL, face: '#3b302b', lie: true },
  { wool: '#efdcd0', face: '#e3c8b8', shorn: true },
  { wool: WOOL, face: '#2d2623', horns: '#3a3028', marks: patches({ color: '#3a3430', count: 4, size: [2.6, 4.4], squash: 0.9 }) },
  { wool: '#d9d3c8', face: '#5a4a42', neck: 'back' },
];

const GOATS: GoatLook[] = [
  { coat: '#f1ece2', horns: { color: '#cfc3a8', size: 0.8 }, neck: 'up' },
  { coat: '#a8703c', points: '#2f2520', horns: { color: '#cfc3a8', size: 1 }, gait: 'walk' },
  { coat: '#2f2a28', horns: { color: '#6a6054', size: 1.1 }, neck: 'back' },
  { coat: '#f1ece2', marks: patches({ color: '#6a4a34', count: 4, size: [2.4, 4], squash: 0.9 }), neck: 'graze' },
  { coat: '#7a5a40', horns: { color: '#2f2a24', size: 1.3 }, beard: '#2a2420', headSize: 1.1 },
  { coat: '#e8dfce', kid: true },
  { coat: '#c9b48a', points: '#6a5030', lie: true, horns: { color: '#cfc3a8', size: 0.9 } },
  { coat: '#8d8a84', face: '#d8d2c6', points: '#4a4642', horns: { color: '#d8d2c6', size: 1 } },
];

const PINK = '#efb1a6';
const PIGS: PigLook[] = [
  { coat: PINK },
  { coat: '#f0b8ad', marks: patches({ color: '#3a3433', count: 4, size: [3, 5], squash: 0.85 }), gait: 'walk' },
  { coat: '#3a3433', snout: '#6a5a56', ear: '#2a2523' },
  { coat: '#b5683a', snout: '#d89a74', ear: '#8a4a28', neck: 'low' },
  { coat: '#3a3433', marks: belt('#efe6dc', 2, 9), snout: '#c9b4a8', ear: '#2a2523' },
  { coat: PINK, piglet: true },
  { coat: '#e9a6a0', lie: true, mud: true },
  { coat: '#efc2b4', neck: 'back' },
  { coat: '#d9a090', marks: together(patches({ color: '#8a5a44', count: 5, size: [2.6, 4.4], squash: 0.9 }), speckles({ color: '#c9806c', count: 20, size: [0.5, 1], alpha: 0.5 })), neck: 'graze' },
];

const HORSES: HorseLook[] = [
  { coat: '#7a4a2a', mane: '#2a1c16' },
  { coat: '#a85a2c', mane: '#d9a45c', blaze: '#f6f1e6', socks: { color: '#f6f1e6', h: 5 }, gait: 'walk' },
  { coat: '#b9b6b0', mane: '#8a8680', marks: speckles({ color: '#8f8c86', count: 40, size: [0.6, 1.2], alpha: 0.6 }), neck: 'graze' },
  { coat: '#2f2a2a', mane: '#1a1616', gait: 'trot', neck: 'up', tailLift: 0.7 },
  { coat: '#d9ae62', mane: '#f0e4c4', blaze: '#f6f1e6', neck: 'low' },
  { coat: '#efe9db', mane: '#6a4028', marks: patches({ color: '#6a4028', count: 5, size: [3.5, 6], squash: 0.8 }), neck: 'back' },
  { coat: '#c49a5a', mane: '#2a1c16', gait: 'walk', socks: { color: '#2a1c16', h: 7 } },
  { coat: '#f0ece4', mane: '#b6b0a6', lie: true, neck: 'up' },
];

const TACK = '#5a3820';
const SADDLED: HorseLook[] = [
  { coat: '#7a4a2a', mane: '#2a1c16', gear: { blanket: '#b23a32', trim: '#e0b94a', leather: TACK, reins: true } },
  { coat: '#a85a2c', mane: '#d9a45c', blaze: '#f6f1e6', gait: 'walk', gear: { blanket: '#3a6aa8', trim: '#f0e4c4', leather: '#6a3f22', reins: true } },
  { coat: '#b9b6b0', mane: '#8a8680', neck: 'low', gear: { blanket: '#4a8a4c', trim: '#e0b94a', leather: TACK, reins: true } },
  { coat: '#2f2a2a', mane: '#1a1616', gait: 'trot', tailLift: 0.7, gear: { blanket: '#c9a45a', trim: '#7a2a2a', leather: '#6a3f22', reins: true } },
  { coat: '#d9ae62', mane: '#f0e4c4', blaze: '#f6f1e6', neck: 'up', gear: { blanket: '#7a4a9a', trim: '#e8d9a0', leather: TACK, reins: true } },
  { coat: '#efe9db', mane: '#a49a8a', gait: 'walk', gear: { blanket: '#a8322e', trim: '#f0e4c4', leather: '#4a2f1c', reins: true } },
  { coat: '#c49a5a', mane: '#2a1c16', neck: 'graze', socks: { color: '#2a1c16', h: 7 }, gear: { blanket: '#d9d0b6', trim: '#3a6aa8', leather: TACK } },
  { coat: '#efe9db', mane: '#6a4028', marks: patches({ color: '#6a4028', count: 5, size: [3.5, 6], squash: 0.8 }), neck: 'back', gear: { blanket: '#2f4a7a', trim: '#e0b94a', leather: TACK, reins: true } },
];

const GREY = '#a7a29a';
const DONKEYS: HorseLook[] = [
  { coat: GREY, mane: '#5a554e', donkey: true, muzzle: '#e6dccb' },
  { coat: GREY, mane: '#5a554e', donkey: true, pack: { basket: '#b98a4a', load: 'hay', cloth: '#9a4a3a' }, gait: 'walk' },
  { coat: '#7a5a42', mane: '#3a2a20', donkey: true, pack: { basket: '#a07a3e', load: 'apples', cloth: '#4a6a8a' }, gait: 'walk' },
  { coat: '#e4ddcf', mane: '#9a948a', donkey: true, pack: { basket: '#b98a4a', load: 'sacks', cloth: '#7a5a8a' } },
  { coat: '#b8a07a', mane: '#4a3a2a', donkey: true, pack: { basket: '#a07a3e', load: 'jugs', cloth: '#a8603a' }, gait: 'walk' },
  { coat: GREY, mane: '#5a554e', donkey: true, lie: true },
  { coat: GREY, mane: '#5a554e', donkey: true, neck: 'up', pack: { basket: '#b98a4a', load: 'none', cloth: '#4a8a6a' } },
  { coat: '#5a4636', mane: '#2a2018', donkey: true, neck: 'graze' },
  { coat: '#9a958d', mane: '#4a463f', donkey: true, neck: 'back', pack: { basket: '#a07a3e', load: 'hay', cloth: '#8a3a3a' } },
];

export default [
  animalSymbol({
    id: 'animal.cow',
    name: 'Cow',
    size: [56, 40],
    variants: COWS.length,
    order: 10,
    tags: ['animal', 'livestock', 'cow', 'cattle', 'farm', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawCow(penFor(ctx, rand, w, h, variant), COWS[variant % COWS.length]!),
  }),
  animalSymbol({
    id: 'animal.bull',
    name: 'Bull',
    size: [62, 44],
    variants: BULLS.length,
    order: 20,
    tags: ['animal', 'livestock', 'bull', 'cattle', 'horns', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => drawCow(penFor(ctx, rand, w, h, variant), BULLS[variant % BULLS.length]!),
  }),
  animalSymbol({
    id: 'animal.calf',
    name: 'Calf',
    size: [38, 30],
    variants: CALVES.length,
    order: 30,
    tags: ['animal', 'livestock', 'calf', 'cattle', 'young', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => drawCow(penFor(ctx, rand, w, h, variant), CALVES[variant % CALVES.length]!),
  }),
  animalSymbol({
    id: 'animal.sheep',
    name: 'Sheep',
    size: [34, 26],
    variants: SHEEP.length,
    order: 40,
    tags: ['animal', 'livestock', 'sheep', 'wool', 'lamb', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => drawSheep(penFor(ctx, rand, w, h, variant), SHEEP[variant % SHEEP.length]!),
  }),
  animalSymbol({
    id: 'animal.goat',
    name: 'Goat',
    size: [38, 34],
    variants: GOATS.length,
    order: 50,
    tags: ['animal', 'livestock', 'goat', 'horns', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => drawGoat(penFor(ctx, rand, w, h, variant), GOATS[variant % GOATS.length]!),
  }),
  animalSymbol({
    id: 'animal.pig',
    name: 'Pig',
    size: [40, 26],
    variants: PIGS.length,
    order: 60,
    tags: ['animal', 'livestock', 'pig', 'swine', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => drawPig(penFor(ctx, rand, w, h, variant), PIGS[variant % PIGS.length]!),
  }),
  animalSymbol({
    id: 'animal.ox',
    name: 'Ox',
    size: [62, 44],
    variants: OXEN.length,
    order: 70,
    tags: ['animal', 'livestock', 'ox', 'draught', 'yoke', 'cattle', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => drawCow(penFor(ctx, rand, w, h, variant), OXEN[variant % OXEN.length]!),
  }),
  animalSymbol({
    id: 'animal.horse',
    name: 'Horse',
    size: [66, 52],
    variants: HORSES.length,
    order: 80,
    tags: ['animal', 'livestock', 'horse', 'mount', 'farm', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawHorse(penFor(ctx, rand, w, h, variant), HORSES[variant % HORSES.length]!),
  }),
  animalSymbol({
    id: 'animal.horse.saddled',
    name: 'Saddled horse',
    size: [68, 54],
    variants: SADDLED.length,
    order: 90,
    tags: ['animal', 'horse', 'saddle', 'mount', 'rider', 'stable', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawHorse(penFor(ctx, rand, w, h, variant), SADDLED[variant % SADDLED.length]!),
  }),
  animalSymbol({
    id: 'animal.donkey',
    name: 'Donkey',
    size: [54, 46],
    variants: DONKEYS.length,
    order: 100,
    tags: ['animal', 'livestock', 'donkey', 'pack', 'baskets', 'farm', 'market'],
    draw: ({ ctx, w, h, rand, variant }) => drawHorse(penFor(ctx, rand, w, h, variant), DONKEYS[variant % DONKEYS.length]!),
  }),
];
