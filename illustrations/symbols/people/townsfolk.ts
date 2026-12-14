import { lookSpec, personSymbol } from '../../parts/town-people-cast';
import type { Look } from '../../parts/town-people-cast';
import { CLOTH, greyed } from '../../parts/town-people-palette';
import type { Layer } from '../../parts/town-people-types';

const BELT: Layer = { kind: 'belt', color: '#5a3a25' };

const VILLAGERS: readonly Look[] = [
  { pose: 'walk', hair: 'short', layers: [BELT], side: true },
  { pose: 'talk', hair: 'curly', beard: 'stubble' },
  { pose: 'stand', hair: 'long', beard: 'short', items: [{ kind: 'mug', hand: 'R' }] },
  { pose: 'carry', hair: 'short', hat: { kind: 'cap' }, items: [{ kind: 'loaf', hand: 'R' }] },
  { pose: 'wave', hair: 'ponytail', layers: [BELT] },
  { pose: 'hips', hair: 'bald', beard: 'long' },
  { pose: 'walk', hair: 'short', hat: { kind: 'beret' }, items: [{ kind: 'flowers', hand: 'R' }], side: true },
  { pose: 'talk', hair: 'curly', beard: 'moustache', layers: [BELT] },
  { pose: 'stand', hair: 'short', hat: { kind: 'hood' } },
  { pose: 'walk', hair: 'long', beard: 'goatee', items: [{ kind: 'basket', hand: 'R' }], side: true },
];

const WOMEN: readonly Look[] = [
  { pose: 'stand', hair: 'long', hat: { kind: 'scarf' }, items: [{ kind: 'basket', hand: 'R' }] },
  { pose: 'hips', hair: 'braid' },
  { pose: 'talk', hair: 'bun', layers: [{ kind: 'apron', color: CLOTH.cream }] },
  { pose: 'walk', hair: 'bob', hat: { kind: 'bonnet' }, side: true },
  { pose: 'wave', hair: 'ponytail' },
  { pose: 'carry', hair: 'long', items: [{ kind: 'flowers', hand: 'R' }] },
  { pose: 'stand', hair: 'bun', hat: { kind: 'scarf' }, layers: [{ kind: 'apron', color: CLOTH.linen }] },
  { pose: 'walk', hair: 'braid', items: [{ kind: 'basket', hand: 'R' }], side: true },
  { pose: 'talk', hair: 'bob', hat: { kind: 'bonnet' }, layers: [{ kind: 'collar', color: CLOTH.cream }] },
  { pose: 'stand', hair: 'long', hat: { kind: 'hood' } },
];

const CHILDREN: readonly Look[] = [
  { pose: 'run', hair: 'short', items: [{ kind: 'hoop', hand: 'R' }], side: true },
  { pose: 'cheer', hair: 'pigtails', items: [{ kind: 'ball', hand: 'R' }] },
  { pose: 'run', hair: 'curly', items: [{ kind: 'pinwheel', hand: 'R' }], side: true },
  { pose: 'wave', hair: 'bob' },
  { pose: 'stand', hair: 'ponytail', items: [{ kind: 'flowers', hand: 'R' }] },
  { pose: 'carry', hair: 'short', hat: { kind: 'cap' }, items: [{ kind: 'ball', hand: 'R' }] },
  { pose: 'run', hair: 'braid', side: true },
  { pose: 'stand', hair: 'bald', items: [{ kind: 'loaf', hand: 'R' }] },
  { pose: 'hips', hair: 'curly' },
  { pose: 'cheer', hair: 'short' },
];

const ELDERS: readonly Look[] = [
  { pose: 'stand', hair: 'bald', beard: 'long', items: [{ kind: 'staff', hand: 'R' }] },
  { pose: 'stand', hair: 'bun', items: [{ kind: 'crutch', hand: 'R' }], layers: [{ kind: 'mantle', color: CLOTH.grey }] },
  { pose: 'walk', hair: 'short', beard: 'moustache', items: [{ kind: 'crutch', hand: 'R' }], side: true },
  { pose: 'stand', hair: 'bun', hat: { kind: 'scarf' }, items: [{ kind: 'basket', hand: 'R' }] },
  { pose: 'stand', hair: 'bald', beard: 'short', hat: { kind: 'cap' }, items: [{ kind: 'staff', hand: 'R' }] },
  { pose: 'hips', hair: 'short', beard: 'long' },
  { pose: 'stand', hair: 'bun', hat: { kind: 'bonnet' }, items: [{ kind: 'crutch', hand: 'R' }] },
  { pose: 'talk', hair: 'short', beard: 'goatee', hat: { kind: 'beret' } },
];

export default [
  personSymbol({
    id: 'person.villager',
    name: 'Villager',
    size: [30, 34],
    anchor: [0.5, 0.9],
    variants: VILLAGERS.length,
    order: 10,
    tags: ['villager', 'man', 'peasant', 'townsman', 'citizen', 'tunic'],
    person(c) {
      const look = VILLAGERS[c.v % VILLAGERS.length]!;
      return {
        ...lookSpec(c, look),
        outfit: { kind: 'tunic', body: c.cloth(), trim: c.pick([CLOTH.linen, CLOTH.cream, CLOTH.brown], 1), legs: c.pants, boots: c.boots, layers: look.layers },
      };
    },
  }),
  personSymbol({
    id: 'person.villager.woman',
    name: 'Villager (Woman)',
    size: [30, 34],
    anchor: [0.5, 0.9],
    variants: WOMEN.length,
    order: 11,
    tags: ['villager', 'woman', 'peasant', 'townswoman', 'citizen', 'dress', 'basket'],
    person(c) {
      const look = WOMEN[c.v % WOMEN.length]!;
      const headwear = look.hat?.kind === 'hood' ? c.drab() : c.pick([CLOTH.cream, CLOTH.rose, CLOTH.madder, CLOTH.sky, CLOTH.linen, CLOTH.saffron]);
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: headwear },
        outfit: { kind: 'dress', body: c.cloth(1), trim: c.pick([CLOTH.cream, CLOTH.linen, CLOTH.saffron], 2), boots: c.boots, layers: look.layers },
      };
    },
  }),
  personSymbol({
    id: 'person.child',
    name: 'Child',
    size: [34, 28],
    anchor: [0.5, 0.88],
    variants: CHILDREN.length,
    order: 12,
    tags: ['child', 'kid', 'boy', 'girl', 'play', 'toy', 'young'],
    person(c) {
      const look = CHILDREN[c.v % CHILDREN.length]!;
      const girl = ['pigtails', 'braid', 'bob', 'ponytail'].includes(look.hair);
      return {
        ...lookSpec(c, look),
        size: 0.72,
        headSize: 1.22,
        blush: true,
        outfit: { kind: girl ? 'dress' : 'tunic', body: c.cloth(2), trim: c.pick([CLOTH.cream, CLOTH.linen], 1), legs: c.pants, boots: c.boots },
      };
    },
  }),
  personSymbol({
    id: 'person.elder',
    name: 'Elder',
    size: [30, 34],
    anchor: [0.5, 0.9],
    variants: ELDERS.length,
    order: 13,
    tags: ['elder', 'old', 'grandfather', 'grandmother', 'wise', 'staff', 'beard'],
    person(c) {
      const look = ELDERS[c.v % ELDERS.length]!;
      const white = c.v % 3 === 2 ? greyed(c.hair, 0.5) : '#e9e7e1';
      return {
        ...lookSpec(c, look),
        hair: white,
        beardColor: white,
        stoop: 0.7,
        outfit: { kind: look.hair === 'bun' ? 'dress' : 'tunic', body: c.drab(), trim: c.pick([CLOTH.linen, CLOTH.cream], 1), legs: c.pants, boots: c.boots, layers: look.layers },
      };
    },
  }),
];
