import type { Ctx2D, Rng } from '../../kit/types';
import { FEET, animalSymbol, makePen, patches, speckles, spot } from '../../parts/town-animals';
import { type BirdLook, type BirdPose, drawBird } from '../../parts/town-animals-birds';
import { stripes } from '../../parts/town-animals-small';

/** The pen of a bird: its middle sits in the middle of the box, the feet a few pixels above the bottom edge. */
const penFor = (ctx: Ctx2D, rand: Rng, w: number, h: number, variant: number, k = 1) =>
  makePen(ctx, rand, { x: w / 2, y: h - FEET, dir: variant % 2 === 0 ? 1 : -1, inkW: 0.8, k });

const COMB = '#d23a2e';
const BEAK = '#e8b43c';
const LEG = '#e0a43a';
const WHITE = '#f4efe4';
const ORANGE = '#e8902e';

type Look = Omit<BirdLook, 'kind'>;

const HEN: Look = { body: '#a8532c', belly: '#bf6a38', wing: '#8f4222', wingTip: '#5a2a18', tail: '#3b2a22', comb: COMB, beak: BEAK, legs: LEG };
const CHICK: Look = { body: '#f6d84a', belly: '#fbe98a', wing: '#e8c030', beak: '#e8902c', legs: '#e8902c' };

const CHICKENS: BirdLook[] = [
  { kind: 'hen', ...HEN },
  { kind: 'hen', body: WHITE, wing: '#ebe4d4', tail: '#e4ddcc', comb: COMB, beak: BEAK, legs: LEG, pose: 'peck' },
  { kind: 'hen', body: '#2c2c36', wing: '#25252e', tail: '#22222a', sheen: '#7a8aaa', comb: COMB, beak: '#7a6a48', legs: '#7a6a48', pose: 'walk' },
  {
    kind: 'rooster',
    size: 0.95,
    body: '#a8402a',
    neck: '#e0a036',
    breast: '#2e2a2e',
    wing: '#8a3220',
    wingTip: '#2f5a46',
    tail: '#2f5a46',
    plume: ['#2f5a46', '#b8662a'],
    comb: COMB,
    beak: BEAK,
    legs: LEG,
  },
  { kind: 'hen', body: '#efe6d2', marks: speckles({ color: '#6a4a32', count: 30, size: [0.4, 0.8] }), wing: '#e4d8bf', tail: '#3b2a22', comb: COMB, beak: BEAK, legs: LEG },
  { kind: 'chick', ...CHICK },
  { kind: 'hen', body: '#d9a24a', wing: '#c48a34', wingTip: '#8a5a2a', tail: '#8a5a2a', comb: COMB, beak: BEAK, legs: LEG, pose: 'sit', nest: '#d8b45a' },
  { kind: 'hen', body: '#d8d6d0', marks: stripes('#4a4a54', 7, 0.95), wing: '#cfccc4', tail: '#4a4a54', comb: COMB, beak: BEAK, legs: LEG, pose: 'peck' },
  {
    kind: 'rooster',
    size: 0.95,
    body: WHITE,
    neck: '#f0d890',
    wing: '#ebe4d4',
    tail: '#e4ddcc',
    plume: ['#d8d0be', '#c9c1ae'],
    comb: COMB,
    beak: BEAK,
    legs: LEG,
    pose: 'alert',
    call: true,
  },
  {
    kind: 'rooster',
    size: 0.95,
    body: '#2c2c36',
    neck: '#d9902c',
    sheen: '#7a8aaa',
    wing: '#25252e',
    wingTip: '#2f5a46',
    tail: '#22303a',
    plume: ['#2f5a46', '#2c4a6a'],
    comb: COMB,
    beak: BEAK,
    legs: LEG,
    pose: 'walk',
  },
  { kind: 'chick', ...CHICK, pose: 'peck' },
];

const GOOSE: Look = { body: '#f6f2e8', wing: '#ece6d6', wingTip: '#d9d2bf', tail: '#e6dfcd', beak: ORANGE, legs: ORANGE };

const GEESE: BirdLook[] = [
  { kind: 'goose', ...GOOSE },
  { kind: 'goose', ...GOOSE, pose: 'peck' },
  { kind: 'goose', ...GOOSE, pose: 'alert', call: true },
  { kind: 'goose', ...GOOSE, pose: 'alert', call: true, flap: true },
  { kind: 'goose', body: '#a39a8a', belly: '#d2cabb', wing: '#8a8174', wingTip: '#5a5348', bars: '#6a6256', tail: '#7a7266', beak: ORANGE, legs: '#d8806a' },
  { kind: 'goose', ...GOOSE, pose: 'walk' },
  { kind: 'goose', body: '#d4c4a4', neck: '#8c6c46', head: '#8c6c46', wing: '#c4b08c', wingTip: '#8c6c46', tail: '#a8946e', beak: '#2e2824', legs: ORANGE },
  { kind: 'goose', ...GOOSE, pose: 'sit' },
  { kind: 'duckling', size: 1.15, body: '#e4d68a', belly: '#f0e6b0', wing: '#d2c26a', beak: '#9a8a5a', legs: '#c88a4a' },
];

const MALLARD: Look = {
  body: '#a9a79f',
  belly: '#c4c1b6',
  breast: '#7a4a34',
  head: '#2f7a52',
  neck: '#2f7a52',
  ring: WHITE,
  wing: '#8d8a82',
  bars: '#3a5ea8',
  tail: '#3a3a40',
  beak: '#e8c43c',
  legs: ORANGE,
  marks: spot('#27262c', -5.4, -4.6, 2.4, 2),
};
const MALLARD_HEN: Look = {
  body: '#a07a4c',
  belly: '#b89466',
  wing: '#8f6a40',
  bars: '#4a5a9a',
  tail: '#7a5a38',
  beak: '#d39a3c',
  legs: ORANGE,
  marks: speckles({ color: '#5a3e26', count: 26, size: [0.5, 0.9] }),
};
const PEKIN: Look = { body: '#f6f2e6', wing: '#ece6d6', tail: '#e6dfcd', beak: '#ee9a30', legs: '#ee9a30' };

const DUCKS: BirdLook[] = [
  { kind: 'duck', ...MALLARD },
  { kind: 'duck', ...MALLARD_HEN, pose: 'walk' },
  { kind: 'duck', ...PEKIN, pose: 'peck' },
  { kind: 'duck', ...MALLARD, pose: 'sleep' },
  { kind: 'duck', ...MALLARD_HEN, pose: 'peck' },
  { kind: 'duckling', body: '#f4d548', belly: '#fbe58a', wing: '#e8c030', beak: ORANGE, legs: ORANGE },
  { kind: 'duck', ...MALLARD, pose: 'alert', call: true },
  { kind: 'duck', body: '#2c2c36', sheen: '#3f9a7a', wing: '#f2eee2', tail: '#25252e', beak: '#8c4a3a', legs: '#c0653a' },
  { kind: 'duck', ...MALLARD_HEN, pose: 'sit' },
  { kind: 'duck', ...PEKIN },
];

const CROW: Look = { body: '#25232b', sheen: '#6a7a9a', wing: '#2c2a34', tail: '#222028', beak: '#3a3a42', legs: '#2f2a2c', eye: '#9a9aa6' };

const CROWS: BirdLook[] = [
  { kind: 'crow', ...CROW },
  { kind: 'crow', ...CROW, pose: 'peck' },
  { kind: 'crow', ...CROW, pose: 'alert', call: true },
  { kind: 'crow', ...CROW, pose: 'walk' },
  { kind: 'crow', ...CROW, perch: 'post', pose: 'alert' },
  { kind: 'crow', ...CROW, perch: 'stump', call: true },
  { kind: 'crow', ...CROW, flap: true, pose: 'alert', call: true },
  { kind: 'crow', ...CROW, size: 1.18, sheen: '#7a6a9a', body: '#1f1d26' },
  { kind: 'crow', ...CROW, pose: 'sit', perch: 'post' },
];

const PIGEON: Look = {
  body: '#8f96a3',
  belly: '#a4abb8',
  head: '#7c8496',
  neck: '#7c8496',
  collar: '#4f9a86',
  wing: '#a2a9b6',
  bars: '#3c4250',
  tail: '#5a6070',
  tailTip: '#2f3440',
  beak: '#6a6a72',
  legs: '#d8707a',
  eye: '#e8903a',
};
const PIGEON_LOOKS: Look[] = [
  PIGEON,
  { ...PIGEON, body: '#f1ede4', belly: '#fffaf0', head: '#f1ede4', neck: '#f1ede4', collar: undefined, wing: '#e8e3d6', bars: undefined, tail: '#e1dccf', tailTip: undefined, beak: '#9a8a8a' },
  { ...PIGEON, body: '#6a6e7c', belly: '#7a7e8c', head: '#5a5e6c', neck: '#5a5e6c', collar: '#7a5a9a', wing: '#7e8290', bars: '#2c303a' },
  { ...PIGEON, body: '#9a6a52', belly: '#b08068', head: '#85584a', neck: '#85584a', collar: '#5a8a6a', wing: '#a87a60', bars: '#5a3a30', tail: '#6a4a3c' },
  { ...PIGEON, body: '#efeae0', belly: '#fffaf0', marks: patches({ color: '#8f96a3', count: 3, size: [1.6, 2.6] }), wing: '#d9d4c8', bars: '#8f96a3', tail: '#9aa0ac' },
];

interface Member {
  x: number;
  y: number;
  dir: 1 | -1;
  pose: BirdPose;
  look: number;
}

/** Three to five pigeons on the ground, the near ones in front: a loose group where every bird does something else. */
const PIGEON_GROUPS: Member[][] = [
  [
    { x: -9, y: -3.5, dir: 1, pose: 'peck', look: 0 },
    { x: 1, y: 0.5, dir: -1, pose: 'stand', look: 2 },
    { x: 10, y: -2, dir: 1, pose: 'peck', look: 0 },
  ],
  [
    { x: -11, y: -1, dir: 1, pose: 'peck', look: 0 },
    { x: -2, y: -4, dir: -1, pose: 'stand', look: 1 },
    { x: 5, y: 1, dir: 1, pose: 'peck', look: 2 },
    { x: 12, y: -2.5, dir: -1, pose: 'peck', look: 0 },
  ],
  [
    { x: -12, y: -3, dir: 1, pose: 'stand', look: 0 },
    { x: -5, y: 1, dir: 1, pose: 'peck', look: 3 },
    { x: 3, y: -2.5, dir: -1, pose: 'peck', look: 0 },
    { x: 10, y: 1, dir: -1, pose: 'walk', look: 2 },
    { x: 14, y: -4, dir: 1, pose: 'stand', look: 1 },
  ],
  [
    { x: -8, y: 0, dir: 1, pose: 'walk', look: 1 },
    { x: 2, y: -3, dir: 1, pose: 'peck', look: 1 },
    { x: 9, y: 1, dir: -1, pose: 'peck', look: 4 },
    { x: 14, y: -2, dir: -1, pose: 'stand', look: 1 },
  ],
  [
    { x: -10, y: -2, dir: -1, pose: 'peck', look: 3 },
    { x: -1, y: 1.5, dir: 1, pose: 'peck', look: 0 },
    { x: 8, y: -3, dir: 1, pose: 'stand', look: 2 },
  ],
  [
    { x: -13, y: -1, dir: 1, pose: 'peck', look: 0 },
    { x: -5, y: -4, dir: -1, pose: 'stand', look: 3 },
    { x: 2, y: 1, dir: 1, pose: 'peck', look: 4 },
    { x: 9, y: -2, dir: -1, pose: 'peck', look: 2 },
    { x: 14, y: 1.5, dir: 1, pose: 'walk', look: 0 },
  ],
  [
    { x: -6, y: -2, dir: 1, pose: 'peck', look: 1 },
    { x: 4, y: 1, dir: -1, pose: 'stand', look: 1 },
    { x: 11, y: -3, dir: 1, pose: 'peck', look: 1 },
  ],
  [
    { x: -12, y: 0, dir: 1, pose: 'peck', look: 2 },
    { x: -3, y: -3.5, dir: 1, pose: 'peck', look: 0 },
    { x: 5, y: 1, dir: -1, pose: 'walk', look: 3 },
    { x: 13, y: -2, dir: -1, pose: 'stand', look: 0 },
  ],
];

export default [
  animalSymbol({
    id: 'animal.chicken',
    name: 'Chicken',
    size: [20, 20],
    variants: CHICKENS.length,
    order: 140,
    tags: ['animal', 'poultry', 'chicken', 'hen', 'rooster', 'chick', 'farm', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawBird(penFor(ctx, rand, w, h, variant), CHICKENS[variant % CHICKENS.length]!),
  }),
  animalSymbol({
    id: 'animal.goose',
    name: 'Goose',
    size: [24, 22],
    variants: GEESE.length,
    order: 150,
    tags: ['animal', 'poultry', 'goose', 'gosling', 'farm', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawBird(penFor(ctx, rand, w, h, variant, 0.8), GEESE[variant % GEESE.length]!),
  }),
  animalSymbol({
    id: 'animal.duck',
    name: 'Duck',
    size: [20, 16],
    variants: DUCKS.length,
    order: 160,
    tags: ['animal', 'poultry', 'duck', 'mallard', 'duckling', 'farm', 'pond', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawBird(penFor(ctx, rand, w, h, variant, 0.85), DUCKS[variant % DUCKS.length]!),
  }),
  animalSymbol({
    id: 'animal.crow',
    name: 'Crow',
    size: [18, 18],
    variants: CROWS.length,
    order: 170,
    tags: ['animal', 'bird', 'crow', 'raven', 'pest', 'farm', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => drawBird(penFor(ctx, rand, w, h, variant, 0.8), CROWS[variant % CROWS.length]!),
  }),
  animalSymbol({
    id: 'animal.pigeons',
    name: 'Pigeons',
    size: [34, 20],
    variants: PIGEON_GROUPS.length,
    order: 180,
    tags: ['animal', 'bird', 'pigeon', 'dove', 'flock', 'square', 'town'],
    draw: ({ ctx, w, h, rand, variant }) => {
      const group = PIGEON_GROUPS[variant % PIGEON_GROUPS.length]!;
      [...group]
        .sort((a, b) => a.y - b.y)
        .forEach((m, i) => {
          const pen = makePen(ctx, rand.fork(`pigeon${i}`), { x: w / 2 + m.x, y: h - FEET + m.y, dir: m.dir, inkW: 0.75, k: 0.64 });
          drawBird(pen, { ...PIGEON_LOOKS[m.look]!, kind: 'pigeon', pose: m.pose });
        });
    },
  }),
];
