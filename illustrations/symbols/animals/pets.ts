import type { Ctx2D, Rng } from '../../kit/types';
import { FEET, animalSymbol, band, makePen, patches, speckles, spot, together } from '../../parts/town-animals';
import { type DeerLook, type DogLook, drawDeer, drawDog, drawSittingDog } from '../../parts/town-animals-pets';
import { type BunLook, type CatLook, drawBunny, drawCat, drawSittingCat, drawSleepingCat, stripes } from '../../parts/town-animals-small';

const penFor = (ctx: Ctx2D, rand: Rng, w: number, h: number, variant: number, k = 1) =>
  makePen(ctx, rand, { x: w / 2, y: h - FEET, dir: variant % 2 === 0 ? 1 : -1, inkW: 0.95, k });

const WHITE = '#f4efe4';
const BLACK = '#2b2623';

const DOGS: (DogLook & { sit?: boolean })[] = [
  { coat: '#c68a4c', ear: '#8a5430', kind: 'flop', tail: 'up', muzzle: '#ecd5a8', marks: spot(WHITE, 5.4, -6.4, 2.6, 3.4), legs: band(WHITE, -3.4, 3) },
  { coat: '#b9833f', ear: BLACK, kind: 'prick', tail: 'bushy', tailColor: BLACK, muzzle: BLACK, marks: band(BLACK, -9.6, -40), gait: 'walk' },
  { coat: WHITE, ear: '#8a5a34', kind: 'fold', tail: 'curl', patch: '#8a5a34', marks: patches({ color: '#8a5a34', count: 2, size: [2.4, 3.6] }), size: 0.82 },
  { coat: '#c68a4c', ear: '#8a5430', kind: 'flop', tail: 'down', muzzle: '#ecd5a8', lie: true, neck: 'graze', asleep: true, legs: band(WHITE, -3.4, 3) },
  { coat: WHITE, ear: '#9a6a3c', kind: 'fold', tail: 'down', patch: '#9a6a3c', marks: patches({ color: '#9a6a3c', count: 2, size: [2.4, 3.6] }), sit: true },
  { coat: '#2f2a28', ear: '#2f2a28', kind: 'flop', tail: 'down', muzzle: '#4a423e', tongue: true, gait: 'walk' },
  { coat: WHITE, ear: BLACK, kind: 'flop', tail: 'up', muzzle: WHITE, marks: speckles({ color: BLACK, count: 14, size: [0.8, 1.5] }), gait: 'trot' },
  { coat: BLACK, ear: BLACK, kind: 'prick', tail: 'bushy', tailColor: BLACK, muzzle: BLACK, blaze: WHITE, marks: spot(WHITE, 5.6, -6.6, 2.8, 3.6), legs: band(WHITE, -3, 3), neck: 'low' },
  { coat: '#8a6038', ear: '#5a3a22', kind: 'flop', tail: 'up', muzzle: '#c9a070', neck: 'graze' },
  { coat: '#c68a4c', ear: '#8a5430', kind: 'flop', tail: 'down', muzzle: '#ecd5a8', sit: true, tongue: true },
];

const DEERS: DeerLook[] = [
  { coat: '#a56a38', pale: '#e9d9b8', socks: '#6a4a30', antlers: { color: '#d9c9a2', tines: 3, size: 1 }, neck: 'up' },
  { coat: '#b88048', pale: '#ecdcba', socks: '#7a5a3a' },
  { coat: '#b88048', pale: '#ecdcba', fawn: true, dapples: speckles({ color: '#f6eee0', count: 18, size: [0.8, 1.3] }) },
  { coat: '#b88048', pale: '#ecdcba', socks: '#7a5a3a', neck: 'graze', gait: 'walk' },
  { coat: '#946030', pale: '#e4d2ae', socks: '#5a3e28', antlers: { color: '#d9c9a2', tines: 2, size: 1.1 }, gait: 'walk', neck: 'low' },
  { coat: '#b88048', pale: '#ecdcba', socks: '#7a5a3a', neck: 'back' },
  { coat: '#a56a38', pale: '#e9d9b8', antlers: { color: '#d9c9a2', tines: 3, size: 1 }, lie: true, neck: 'up' },
  { coat: '#b88048', pale: '#ecdcba', fawn: true, lie: true, dapples: speckles({ color: '#f6eee0', count: 18, size: [0.8, 1.3] }) },
];

const CATS: (CatLook & { pose: 'walk' | 'sit' | 'sleep' })[] = [
  { coat: '#9a8468', pose: 'sit', marks: stripes('#4a3c2c', 6), muzzle: '#d9cdb4', wrap: true },
  { coat: '#2c2828', pose: 'sit', eyes: '#e8c840', muzzle: '#3c3636', wrap: true },
  { coat: '#d9893c', pose: 'sleep', marks: stripes('#a8581e', 5, 0.55), muzzle: '#f2d9b0' },
  { coat: '#9a8468', pose: 'walk', marks: stripes('#4a3c2c', 5), muzzle: '#d9cdb4', face: stripes('#4a3c2c', 3, 0.5) },
  { coat: '#2c2828', pose: 'walk', eyes: '#e8c840', muzzle: WHITE, marks: spot(WHITE, 4.6, -6.6, 2.2, 2.8), legs: band(WHITE, -2.6, 3) },
  { coat: '#f2ede2', pose: 'sit', eyes: '#6ab0d8', muzzle: '#fffaf0', ear: '#e3d9c6', wrap: true },
  { coat: '#f2ede2', pose: 'sleep', marks: together(patches({ color: '#d9893c', count: 2, size: [2.2, 3.2] }), patches({ color: '#2c2828', count: 2, size: [1.8, 2.8] })) },
  { coat: '#8f959c', pose: 'sit', eyes: '#d8c64a', muzzle: '#b9bec4', marks: stripes('#6a7078', 5, 0.6) },
  { coat: '#d9893c', pose: 'walk', marks: stripes('#a8581e', 5), muzzle: '#f2d9b0', gait: 'walk' },
  { coat: '#eadcc0', pose: 'sit', eyes: '#78b6dc', muzzle: '#5a4636', ear: '#5a4636', face: spot('#5a4636', 5, 1.2, 3, 2.4), legs: band('#5a4636', -2.6, 3), tail: '#5a4636', wrap: true },
  { coat: '#2c2828', pose: 'sleep', muzzle: '#3c3636' },
];

const BUNNIES: BunLook[] = [
  { coat: '#a8774a', pale: '#e4cfa8', pose: 'sit' },
  { coat: '#f4efe4', pale: '#ffffff', pose: 'sit' },
  { coat: '#8f959c', pale: '#c4c8cc', pose: 'sit', lop: true },
  { coat: '#2f2a28', pale: '#4a423e', inner: '#8a5a58', pose: 'graze' },
  { coat: '#f4efe4', pale: '#ffffff', pose: 'hop', marks: patches({ color: '#3a3430', count: 3, size: [1.8, 2.8] }) },
  { coat: '#a8774a', pale: '#e4cfa8', pose: 'loaf' },
  { coat: '#f4efe4', pale: '#ffffff', pose: 'loaf', lop: true },
  { coat: '#c88a52', pale: '#ecd2a6', pose: 'sit' },
  { coat: '#8f959c', pale: '#c4c8cc', pose: 'hop' },
];

export default [
  animalSymbol({
    id: 'animal.cat',
    name: 'Cat',
    size: [24, 22],
    variants: CATS.length,
    order: 120,
    tags: ['animal', 'pet', 'cat', 'tabby', 'kitten', 'town', 'house'],
    draw: ({ ctx, w, h, rand, variant }) => {
      const look = CATS[variant % CATS.length]!;
      const p = penFor(ctx, rand, w, h, variant);
      if (look.pose === 'sit') drawSittingCat(p, look);
      else if (look.pose === 'sleep') drawSleepingCat(p, look);
      else drawCat(p, look);
    },
  }),
  animalSymbol({
    id: 'animal.rabbit',
    name: 'Rabbit',
    size: [22, 24],
    variants: BUNNIES.length,
    order: 130,
    tags: ['animal', 'pet', 'rabbit', 'bunny', 'hare', 'farm', 'garden'],
    draw: ({ ctx, w, h, rand, variant }) => drawBunny(penFor(ctx, rand, w, h, variant), BUNNIES[variant % BUNNIES.length]!),
  }),
  animalSymbol({
    id: 'animal.dog',
    name: 'Dog',
    size: [28, 22],
    variants: DOGS.length,
    order: 110,
    tags: ['animal', 'pet', 'dog', 'hound', 'shepherd', 'terrier', 'town', 'farm'],
    draw: ({ ctx, w, h, rand, variant }) => {
      const look = DOGS[variant % DOGS.length]!;
      const p = penFor(ctx, rand, w, h, variant, 0.8);
      if (look.sit) drawSittingDog(p, look);
      else drawDog(p, look);
    },
  }),
  animalSymbol({
    id: 'animal.deer',
    name: 'Deer',
    size: [50, 50],
    variants: DEERS.length,
    order: 190,
    tags: ['animal', 'deer', 'stag', 'doe', 'fawn', 'wild', 'forest', 'outskirts'],
    draw: ({ ctx, w, h, rand, variant }) => drawDeer(penFor(ctx, rand, w, h, variant, 0.82), DEERS[variant % DEERS.length]!),
  }),
];
