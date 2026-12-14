import { POSES } from '../../parts/town-people';
import { lookSpec, personSymbol } from '../../parts/town-people-cast';
import type { Look } from '../../parts/town-people-cast';
import { darken } from '../../parts/town-people-ink';
import { CLOTH, STRAW } from '../../parts/town-people-palette';
import type { Layer } from '../../parts/town-people-types';

const ROPE: Layer = { kind: 'rope', color: '#c9a56a' };
const STRAPS: Layer = { kind: 'belt', color: '#6a4a2c' };

const FARMERS: readonly Look[] = [
  { pose: 'stand', hair: 'short', beard: 'stubble', hat: { kind: 'straw' }, items: [{ kind: 'pitchfork', tilt: 0.1 }], layers: [ROPE] },
  { pose: 'walk', hair: 'curly', hat: { kind: 'straw' }, items: [{ kind: 'scythe', tilt: 0.3 }], side: true },
  { pose: 'lift', hair: 'short', beard: 'short', hat: { kind: 'straw' }, items: [{ kind: 'sack', tilt: -0.2 }], side: true },
  { pose: 'stand', hair: 'long', beard: 'moustache', hat: { kind: 'cap' }, items: [{ kind: 'rake', tilt: 0.12 }], layers: [STRAPS] },
  { pose: 'walk', hair: 'short', hat: { kind: 'straw' }, items: [{ kind: 'bucket' }], layers: [ROPE], side: true },
  { pose: 'talk', hair: 'bald', beard: 'goatee', hat: { kind: 'straw' }, items: [{ kind: 'crook', hand: 'L' }] },
  { pose: 'hold', hair: 'curly', hat: { kind: 'beret' }, items: [{ kind: 'fruit' }] },
  { pose: 'point', hair: 'short', beard: 'stubble', hat: { kind: 'straw' }, items: [{ kind: 'rake', hand: 'L', tilt: -0.1 }] },
  { pose: 'hips', hair: 'bald', beard: 'long', hat: { kind: 'straw' } },
  { pose: 'wave', hair: 'ponytail', hat: { kind: 'straw' }, items: [{ kind: 'pitchfork', hand: 'L', tilt: -0.1 }], layers: [STRAPS] },
];

const FARMER_WOMEN: readonly Look[] = [
  { pose: 'stand', hair: 'bun', hat: { kind: 'bonnet' }, items: [{ kind: 'bucket' }] },
  { pose: 'hold', hair: 'braid', hat: { kind: 'scarf' }, items: [{ kind: 'sheaf', tilt: 0.25 }] },
  { pose: 'yoke', hair: 'bun', hat: { kind: 'scarf' }, items: [{ kind: 'yoke', hand: 'back' }] },
  { pose: 'walk', hair: 'long', hat: { kind: 'bonnet' }, items: [{ kind: 'basket', accent: CLOTH.cream }], side: true },
  { pose: 'stand', hair: 'ponytail', hat: { kind: 'scarf' }, items: [{ kind: 'rake', tilt: 0.12 }] },
  { pose: 'wave', hair: 'bob', hat: { kind: 'bonnet' } },
  { pose: 'hold', hair: 'long', hat: { kind: 'straw' }, items: [{ kind: 'fruit' }] },
  { pose: 'hips', hair: 'bun', hat: { kind: 'straw' } },
  { pose: 'walk', hair: 'braid', hat: { kind: 'bonnet' }, items: [{ kind: 'sheaf', tilt: 0.35 }], side: true },
  { pose: 'talk', hair: 'bob', hat: { kind: 'scarf' }, items: [{ kind: 'bucket', hand: 'L' }] },
];

const BEGGAR_OFFER = { ...POSES.stand, handR: [3.6, 3.8] as const, elbowR: 1.2 };

const BEGGARS: readonly Look[] = [
  { pose: 'sit', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'bowl' }] },
  { pose: 'sit', hair: 'bald', beard: 'long', items: [{ kind: 'bowl' }] },
  { pose: 'sit', hair: 'bun', hat: { kind: 'scarf' }, items: [{ kind: 'bowl' }] },
  { pose: BEGGAR_OFFER, hair: 'short', beard: 'stubble', hat: { kind: 'cap' }, items: [{ kind: 'crutch', hand: 'L' }, { kind: 'bowl' }] },
  { pose: 'sit', hair: 'curly', beard: 'short', items: [{ kind: 'bowl', hand: 'L' }], side: true },
  { pose: 'crouch', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'bowl' }], side: true },
  { pose: 'sit', hair: 'long', beard: 'moustache', hat: { kind: 'straw' }, items: [{ kind: 'bowl' }] },
  { pose: BEGGAR_OFFER, hair: 'bun', hat: { kind: 'hood' }, items: [{ kind: 'staff', hand: 'L' }, { kind: 'bowl' }] },
  { pose: 'sit', hair: 'ponytail', hat: { kind: 'bandana' }, items: [{ kind: 'bowl' }] },
  { pose: 'sit', hair: 'short', beard: 'goatee', hat: { kind: 'beret' }, items: [{ kind: 'bowl' }] },
];

const WORKERS: readonly Look[] = [
  { pose: 'swing', hair: 'short', beard: 'stubble', hat: { kind: 'headband' }, items: [{ kind: 'pickaxe', tilt: 0.5 }] },
  { pose: 'lift', hair: 'curly', hat: { kind: 'headband' }, items: [{ kind: 'sack', tilt: -0.2 }], side: true },
  { pose: 'lift', hair: 'short', beard: 'short', hat: { kind: 'cap' }, items: [{ kind: 'plank', tilt: -0.15 }], side: true },
  { pose: 'stand', hair: 'bald', beard: 'long', items: [{ kind: 'pickaxe', tilt: 0.1 }] },
  { pose: 'swing', hair: 'ponytail', hat: { kind: 'bandana' }, items: [{ kind: 'hammer', tilt: 0.5 }] },
  { pose: 'hold', hair: 'short', hat: { kind: 'headband' }, items: [{ kind: 'sack' }] },
  { pose: 'walk', hair: 'curly', beard: 'moustache', items: [{ kind: 'bucket' }], side: true },
  { pose: 'stand', hair: 'short', hat: { kind: 'cap' }, items: [{ kind: 'hammer', tilt: 0.25 }] },
  { pose: 'lift', hair: 'long', hat: { kind: 'headband' }, items: [{ kind: 'plank', tilt: -0.2 }], side: true },
  { pose: 'hips', hair: 'bald', beard: 'goatee', items: [{ kind: 'pickaxe', hand: 'L', tilt: -0.1 }] },
];

export default [
  personSymbol({
    id: 'person.farmer',
    name: 'Farmer',
    size: [34, 40],
    anchor: [0.5, 0.86],
    variants: FARMERS.length,
    order: 14,
    tags: ['farmer', 'peasant', 'man', 'straw hat', 'pitchfork', 'scythe', 'harvest', 'field'],
    person(c) {
      const look = FARMERS[c.v % FARMERS.length]!;
      const hat = look.hat && { ...look.hat, accent: look.hat.kind === 'straw' ? c.pick([CLOTH.madder, CLOTH.woad, CLOTH.moss, CLOTH.brown], 1) : undefined };
      return {
        ...lookSpec(c, look),
        hat,
        outfit: { kind: 'tunic', body: c.pick([CLOTH.linen, CLOTH.ochre, CLOTH.moss, CLOTH.russet, CLOTH.woad, CLOTH.olive, CLOTH.cream]), trim: c.drab(2), legs: c.pants, boots: c.boots, sleeves: c.v % 3 === 1 ? 'short' : 'long', layers: look.layers },
      };
    },
  }),
  personSymbol({
    id: 'person.farmer.woman',
    name: 'Farmer (Woman)',
    size: [34, 40],
    anchor: [0.5, 0.86],
    variants: FARMER_WOMEN.length,
    order: 15,
    tags: ['farmer', 'woman', 'peasant', 'bonnet', 'bucket', 'sheaf', 'harvest', 'field', 'milkmaid'],
    person(c) {
      const look = FARMER_WOMEN[c.v % FARMER_WOMEN.length]!;
      const hat = look.hat && { ...look.hat, color: look.hat.kind === 'straw' ? STRAW : c.pick([CLOTH.cream, CLOTH.linen, CLOTH.rose, CLOTH.sky, CLOTH.madder, CLOTH.saffron], 2) };
      return {
        ...lookSpec(c, look),
        hat,
        outfit: {
          kind: 'dress',
          body: c.pick([CLOTH.moss, CLOTH.woad, CLOTH.rose, CLOTH.russet, CLOTH.ochre, CLOTH.teal, CLOTH.lavender, CLOTH.burgundy]),
          trim: c.pick([CLOTH.cream, CLOTH.linen]),
          boots: c.boots,
          sleeves: c.v % 3 === 0 ? 'short' : 'long',
          layers: [{ kind: 'apron', color: c.pick([CLOTH.cream, CLOTH.linen, CLOTH.sky], 1) }],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.beggar',
    name: 'Beggar',
    size: [32, 30],
    anchor: [0.5, 0.9],
    variants: BEGGARS.length,
    order: 16,
    tags: ['beggar', 'poor', 'ragged', 'bowl', 'sitting', 'homeless', 'pauper'],
    person(c) {
      const look = BEGGARS[c.v % BEGGARS.length]!;
      const woman = look.hair === 'bun';
      const rags = c.drab(1);
      return {
        ...lookSpec(c, look),
        stoop: look.pose === BEGGAR_OFFER ? 0.55 : 0,
        outfit: {
          kind: woman ? 'dress' : 'tunic',
          body: rags,
          trim: darken(rags, 0.25),
          legs: darken(c.pants, 0.1),
          boots: darken(c.skin, 0.18),
          sleeves: 'long',
          layers: [{ kind: 'patches', color: c.pick([CLOTH.madder, CLOTH.woad, CLOTH.ochre, CLOTH.moss, CLOTH.plum], 2) }, ROPE],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.worker',
    name: 'Worker',
    size: [42, 40],
    anchor: [0.5, 0.9],
    variants: WORKERS.length,
    order: 17,
    tags: ['worker', 'labourer', 'laborer', 'builder', 'miner', 'pickaxe', 'hammer', 'plank', 'sack', 'porter'],
    person(c) {
      const look = WORKERS[c.v % WORKERS.length]!;
      return {
        ...lookSpec(c, look),
        girth: 1.1,
        outfit: { kind: 'tunic', body: c.pick([CLOTH.linen, CLOTH.brown, CLOTH.olive, CLOTH.grey, CLOTH.russet, CLOTH.moss], 1), trim: c.drab(3), legs: c.pants, boots: c.boots, sleeves: c.v % 2 ? 'bare' : 'short', layers: look.layers ?? [STRAPS] },
      };
    },
  }),
];
