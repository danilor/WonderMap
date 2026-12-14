import { lookSpec, personSymbol } from '../../parts/town-people-cast';
import type { Look } from '../../parts/town-people-cast';
import { darken } from '../../parts/town-people-ink';
import { CLOTH, GOLD, LEATHER } from '../../parts/town-people-palette';
import type { Layer } from '../../parts/town-people-types';

const GOLD_BELT: Layer = { kind: 'belt', color: GOLD };
const RICH = [CLOTH.burgundy, CLOTH.plum, CLOTH.navy, CLOTH.forest, CLOTH.teal, CLOTH.madder, CLOTH.woad, CLOTH.saffron];

const MERCHANTS: readonly Look[] = [
  { pose: 'offer', hair: 'short', beard: 'goatee', hat: { kind: 'turban' }, items: [{ kind: 'purse', hand: 'belt' }] },
  { pose: 'talk', hair: 'curly', beard: 'moustache', hat: { kind: 'beret' }, items: [{ kind: 'coin' }, { kind: 'purse', hand: 'belt' }] },
  { pose: 'hold', hair: 'long', beard: 'short', hat: { kind: 'feathered' }, items: [{ kind: 'scroll' }] },
  { pose: 'offer', hair: 'bald', beard: 'long', hat: { kind: 'turban' }, items: [{ kind: 'purse', hand: 'belt' }] },
  { pose: 'offer', hair: 'bun', hat: { kind: 'turban' }, items: [{ kind: 'purse', hand: 'belt' }] },
  { pose: 'wave', hair: 'bob', hat: { kind: 'beret' }, items: [{ kind: 'book', hand: 'L' }] },
  { pose: 'hold', hair: 'short', beard: 'moustache', hat: { kind: 'cap' }, items: [{ kind: 'book' }] },
  { pose: 'offer', hair: 'curly', beard: 'goatee', hat: { kind: 'feathered' }, items: [{ kind: 'purse', hand: 'belt' }, { kind: 'goblet' }] },
  { pose: 'talk', hair: 'braid', hat: { kind: 'scarf' }, items: [{ kind: 'coin' }, { kind: 'purse', hand: 'belt' }] },
  { pose: 'offer', hair: 'ponytail', beard: 'stubble', hat: { kind: 'beret' }, items: [{ kind: 'purse', hand: 'belt' }] },
];

const SELLERS: readonly Look[] = [
  { pose: 'offer', hair: 'short', hat: { kind: 'cap' }, items: [{ kind: 'loaf' }] },
  { pose: 'wave', hair: 'bun', hat: { kind: 'scarf' }, items: [{ kind: 'fish', hand: 'L' }] },
  { pose: 'hold', hair: 'curly', beard: 'stubble', items: [{ kind: 'fruit' }] },
  { pose: 'offer', hair: 'braid', hat: { kind: 'bonnet' }, items: [{ kind: 'flowers' }] },
  { pose: 'wave', hair: 'bald', beard: 'moustache', items: [{ kind: 'cheese', hand: 'L' }] },
  { pose: 'offer', hair: 'ponytail', hat: { kind: 'headband' }, items: [{ kind: 'fish' }] },
  { pose: 'offer', hair: 'long', beard: 'short', hat: { kind: 'beret' }, items: [{ kind: 'loaf', hand: 'L' }, { kind: 'mug' }] },
  { pose: 'hold', hair: 'bob', hat: { kind: 'scarf' }, items: [{ kind: 'basket', accent: CLOTH.orange }] },
  { pose: 'wave', hair: 'short', beard: 'goatee', hat: { kind: 'cap' }, items: [{ kind: 'loaf', hand: 'L' }] },
  { pose: 'offer', hair: 'bun', hat: { kind: 'bonnet' }, items: [{ kind: 'fruit', color: CLOTH.madder }] },
];

const FORGE_HAMMER = { kind: 'hammer', tilt: 0.45 } as const;

const BLACKSMITHS: readonly Look[] = [
  { pose: 'swing', hair: 'bald', beard: 'long', items: [FORGE_HAMMER] },
  { pose: 'hold', hair: 'short', beard: 'short', hat: { kind: 'headband' }, items: [{ kind: 'tongs', tilt: 0.3 }] },
  { pose: 'stand', hair: 'curly', beard: 'moustache', items: [{ kind: 'hammer', tilt: 0.25 }] },
  { pose: 'swing', hair: 'ponytail', hat: { kind: 'cap' }, items: [FORGE_HAMMER, { kind: 'tongs', hand: 'L', tilt: -0.2 }] },
  { pose: 'hips', hair: 'short', beard: 'goatee', items: [{ kind: 'hammer', hand: 'belt', tilt: 0.7 }] },
  { pose: 'point', hair: 'bald', beard: 'short', hat: { kind: 'headband' }, items: [{ kind: 'tongs', hand: 'L', tilt: -0.1 }] },
  { pose: 'swing', hair: 'braid', hat: { kind: 'bandana' }, items: [FORGE_HAMMER] },
  { pose: 'stand', hair: 'long', beard: 'long', items: [{ kind: 'tongs', hand: 'L', tilt: -0.2 }] },
];

const FISHERS: readonly Look[] = [
  { pose: 'stand', hair: 'short', beard: 'short', hat: { kind: 'oilskin' }, items: [{ kind: 'rod', tilt: 0.1 }] },
  { pose: 'walk', hair: 'curly', hat: { kind: 'oilskin' }, items: [{ kind: 'rod', tilt: 0.35 }], side: true },
  { pose: 'hold', hair: 'bald', beard: 'long', hat: { kind: 'oilskin' }, items: [{ kind: 'fish' }] },
  { pose: 'stand', hair: 'long', beard: 'stubble', hat: { kind: 'cap' }, items: [{ kind: 'net' }] },
  { pose: 'sit', hair: 'short', hat: { kind: 'oilskin' }, items: [{ kind: 'rod', tilt: 0.25 }], side: true },
  { pose: 'walk', hair: 'braid', hat: { kind: 'scarf' }, items: [{ kind: 'basket', accent: '#9fb6c4' }], side: true },
  { pose: 'talk', hair: 'short', beard: 'moustache', hat: { kind: 'oilskin' }, items: [{ kind: 'fish', hand: 'L' }] },
  { pose: 'carry', hair: 'ponytail', hat: { kind: 'bandana' }, items: [{ kind: 'bucket' }] },
  { pose: 'stand', hair: 'bun', hat: { kind: 'oilskin' }, items: [{ kind: 'net', hand: 'L', tilt: -0.1 }] },
  { pose: 'wave', hair: 'curly', beard: 'goatee', hat: { kind: 'oilskin' }, items: [{ kind: 'rod', hand: 'L', tilt: -0.2 }] },
];

const SAILORS: readonly Look[] = [
  { pose: 'stand', hair: 'short', beard: 'short', hat: { kind: 'bandana' }, items: [{ kind: 'rope', hand: 'L' }] },
  { pose: 'walk', hair: 'curly', hat: { kind: 'bandana' }, items: [{ kind: 'mug' }], side: true },
  { pose: 'hips', hair: 'bald', beard: 'long', hat: { kind: 'bandana' } },
  { pose: 'wave', hair: 'ponytail', hat: { kind: 'cap' }, items: [{ kind: 'lantern', hand: 'L' }] },
  { pose: 'talk', hair: 'long', beard: 'moustache', hat: { kind: 'bandana' }, items: [{ kind: 'sheath', hand: 'belt' }] },
  { pose: 'point', hair: 'short', beard: 'goatee', hat: { kind: 'beret' } },
  { pose: 'hold', hair: 'curly', hat: { kind: 'bandana' }, items: [{ kind: 'fish' }] },
  { pose: 'carry', hair: 'short', beard: 'stubble', hat: { kind: 'bandana' }, items: [{ kind: 'rope' }] },
  { pose: 'cheer', hair: 'braid', hat: { kind: 'bandana' } },
  { pose: 'lift', hair: 'bald', beard: 'short', hat: { kind: 'cap' }, items: [{ kind: 'sack' }], side: true },
];

const SAILOR_STRIPES = [CLOTH.navy, CLOTH.madder, CLOTH.woad, CLOTH.forest, CLOTH.teal];
const SAILOR_BANDANAS = [CLOTH.madder, CLOTH.woad, CLOTH.saffron, CLOTH.cream, CLOTH.teal];

export default [
  personSymbol({
    id: 'person.merchant',
    name: 'Merchant',
    size: [34, 36],
    anchor: [0.5, 0.9],
    variants: MERCHANTS.length,
    order: 20,
    tags: ['merchant', 'trader', 'vendor', 'rich', 'robe', 'purse', 'shop', 'market', 'stall'],
    person(c) {
      const look = MERCHANTS[c.v % MERCHANTS.length]!;
      const gown = c.pick(RICH);
      const hatColor = look.hat?.kind === 'cap' ? CLOTH.brown : c.pick([CLOTH.cream, CLOTH.madder, CLOTH.teal, CLOTH.saffron, CLOTH.plum, CLOTH.burgundy, CLOTH.navy], 3);
      const layers: Layer[] = [GOLD_BELT];
      if (c.v % 2 === 0) layers.push({ kind: 'mantle', color: darken(gown, 0.12), fur: CLOTH.cream });
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: hatColor, accent: GOLD },
        girth: 1.1,
        outfit: { kind: c.v % 3 === 2 ? 'doublet' : 'robe', body: gown, trim: c.pick([GOLD, CLOTH.cream], 1), legs: darken(gown, 0.3), boots: c.boots, layers },
      };
    },
  }),
  personSymbol({
    id: 'person.seller',
    name: 'Seller',
    size: [34, 36],
    anchor: [0.5, 0.9],
    variants: SELLERS.length,
    order: 21,
    tags: ['seller', 'vendor', 'stallholder', 'hawker', 'apron', 'baker', 'fishmonger', 'greengrocer', 'market', 'calling'],
    person(c) {
      const look = SELLERS[c.v % SELLERS.length]!;
      const woman = ['bun', 'braid', 'bob'].includes(look.hair) || look.hat?.kind === 'bonnet';
      return {
        ...lookSpec(c, look),
        mouth: 'open',
        outfit: {
          kind: woman ? 'dress' : 'tunic',
          body: c.cloth(1),
          trim: c.pick([CLOTH.cream, CLOTH.linen]),
          legs: c.pants,
          boots: c.boots,
          layers: [{ kind: 'apron', color: c.pick([CLOTH.cream, CLOTH.linen, CLOTH.sky, CLOTH.rose, CLOTH.moss, CLOTH.saffron], 2) }],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.blacksmith',
    name: 'Blacksmith',
    size: [38, 40],
    anchor: [0.5, 0.88],
    variants: BLACKSMITHS.length,
    order: 22,
    tags: ['blacksmith', 'smith', 'forge', 'hammer', 'anvil', 'craftsman', 'leather apron', 'strong'],
    person(c) {
      const look = BLACKSMITHS[c.v % BLACKSMITHS.length]!;
      return {
        ...lookSpec(c, look),
        girth: 1.25,
        outfit: {
          kind: 'tunic',
          body: c.pick(['#6b5a48', '#8a7a5a', '#5a5048', CLOTH.russet, '#7a6a58'], 1),
          trim: '#3b2f27',
          legs: c.pick(['#3f3a36', '#4d4036', '#35383d'], 2),
          boots: '#3b2a1e',
          sleeves: 'bare',
          layers: [{ kind: 'apron', color: c.pick([LEATHER, '#6b4a30', '#7a5a36'], 1) }, { kind: 'belt', color: '#2f2620' }],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.fisher',
    name: 'Fisher',
    size: [40, 40],
    anchor: [0.5, 0.84],
    variants: FISHERS.length,
    order: 23,
    tags: ['fisher', 'fisherman', 'fishing', 'rod', 'net', 'oilskin', 'harbor', 'harbour', 'coast'],
    person(c) {
      const look = FISHERS[c.v % FISHERS.length]!;
      const wear = c.pick(['#e4b93a', '#3f6f8f', '#8aa05a', '#e4b93a', '#b9622c'], 1);
      const woman = look.hair === 'braid' || look.hair === 'bun' || look.hat?.kind === 'scarf';
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: look.hat.kind === 'oilskin' ? c.pick(['#e4b93a', '#d9a23a', '#7aa0b8'], 2) : undefined },
        outfit: { kind: woman ? 'dress' : 'tunic', body: wear, trim: darken(wear, 0.28), legs: c.pick(['#4a4f58', '#55483c', '#3f4a5e'], 1), boots: '#2f2a26', layers: [{ kind: 'belt', color: '#4a3524' }] },
      };
    },
  }),
  personSymbol({
    id: 'person.sailor',
    name: 'Sailor',
    size: [34, 38],
    anchor: [0.5, 0.88],
    variants: SAILORS.length,
    order: 24,
    tags: ['sailor', 'seaman', 'mariner', 'deckhand', 'pirate', 'striped', 'bandana', 'rope', 'harbor', 'harbour', 'ship'],
    person(c) {
      const look = SAILORS[c.v % SAILORS.length]!;
      const stripes = c.pick(SAILOR_STRIPES);
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: look.hat.kind === 'cap' || look.hat.kind === 'beret' ? CLOTH.navy : c.pick(SAILOR_BANDANAS, 1), accent: CLOTH.cream },
        outfit: {
          kind: 'tunic',
          body: c.pick([CLOTH.cream, CLOTH.linen, '#efe6d0']),
          trim: stripes,
          legs: c.pick(['#e2d8bd', '#4a5a78', '#d6ccb0', '#5b5a60'], 1),
          boots: c.pick(['#3b2a1e', '#2f2620', '#8a5a3a'], 2),
          sleeves: c.v % 3 === 0 ? 'short' : 'long',
          layers: [{ kind: 'stripes', color: stripes }, { kind: 'belt', color: '#5a3a25' }],
        },
      };
    },
  }),
];
