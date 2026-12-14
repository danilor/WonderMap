import { lookSpec, personSymbol } from '../../parts/town-people-cast';
import type { Look } from '../../parts/town-people-cast';
import { HOUSES, MAIL, heraldic, hoseOf, tabardOf } from '../../parts/town-people-heraldry';
import { darken } from '../../parts/town-people-ink';
import { CLOTH, GOLD } from '../../parts/town-people-palette';
import type { Layer, PropSpec } from '../../parts/town-people-types';

const SPEAR: PropSpec = { kind: 'spear' };
const ROUND: PropSpec = { kind: 'shield', hand: 'L' };
const KITE: PropSpec = { kind: 'kite', hand: 'L' };
const SWORD: PropSpec = { kind: 'sword' };
const BOW: PropSpec = { kind: 'bow' };
const DRAWN: PropSpec = { kind: 'bow', drawn: true };
const QUIVER: PropSpec = { kind: 'quiver', hand: 'back' };
const SHEATH: PropSpec = { kind: 'sheath', hand: 'belt' };
const BELT: Layer = { kind: 'belt', color: '#3a2a1e' };

const GUARDS: readonly Look[] = [
  { pose: 'guard', hair: 'short', beard: 'stubble', hat: { kind: 'kettle' }, items: [SPEAR, ROUND] },
  { pose: 'stand', hair: 'short', hat: { kind: 'helm' }, items: [SPEAR] },
  { pose: 'walk', hair: 'curly', hat: { kind: 'kettle' }, items: [SPEAR, ROUND], side: true },
  { pose: 'salute', hair: 'short', beard: 'moustache', hat: { kind: 'helm' }, items: [{ kind: 'spear', hand: 'L' }] },
  { pose: 'talk', hair: 'long', hat: { kind: 'kettle' }, items: [{ kind: 'spear', hand: 'L' }] },
  { pose: 'guard', hair: 'bald', beard: 'short', hat: { kind: 'helm' }, items: [SWORD, ROUND] },
  { pose: 'point', hair: 'ponytail', hat: { kind: 'kettle' }, items: [{ kind: 'spear', hand: 'L' }] },
  { pose: 'stand', hair: 'short', beard: 'long', hat: { kind: 'helm' }, items: [SPEAR, ROUND] },
  { pose: 'walk', hair: 'braid', hat: { kind: 'kettle' }, items: [SPEAR], side: true },
  { pose: 'hips', hair: 'short', beard: 'goatee', hat: { kind: 'helm' }, items: [SHEATH] },
];

const CAPTAINS: readonly Look[] = [
  { pose: 'point', hair: 'short', beard: 'moustache', hat: { kind: 'plumed' }, items: [SWORD] },
  { pose: 'hips', hair: 'curly', beard: 'goatee', hat: { kind: 'plumed' }, items: [SHEATH] },
  { pose: 'wave', hair: 'long', hat: { kind: 'plumed' }, items: [{ kind: 'sword', tilt: 0.25 }] },
  { pose: 'guard', hair: 'short', beard: 'short', hat: { kind: 'plumed' }, items: [SWORD, ROUND] },
  { pose: 'stand', hair: 'bald', beard: 'long', hat: { kind: 'helm' }, items: [SHEATH, { kind: 'scroll' }] },
  { pose: 'talk', hair: 'ponytail', hat: { kind: 'plumed' }, items: [SHEATH] },
  { pose: 'walk', hair: 'braid', hat: { kind: 'plumed' }, items: [{ kind: 'sword', tilt: 0.35 }], side: true },
  { pose: 'salute', hair: 'short', beard: 'stubble', hat: { kind: 'plumed' }, items: [SHEATH] },
  { pose: 'cheer', hair: 'curly', hat: { kind: 'plumed' }, items: [SWORD] },
  { pose: 'swing', hair: 'short', beard: 'moustache', hat: { kind: 'plumed' }, items: [{ kind: 'sword', tilt: 0.5 }] },
];

const KNIGHTS: readonly Look[] = [
  { pose: 'guard', hair: 'short', hat: { kind: 'greathelm' }, items: [SWORD, KITE] },
  { pose: 'stand', hair: 'short', beard: 'short', hat: { kind: 'plumed' }, items: [SWORD, KITE] },
  { pose: 'swing', hair: 'curly', hat: { kind: 'greathelm' }, items: [{ kind: 'sword', tilt: 0.4 }, KITE] },
  { pose: 'walk', hair: 'long', hat: { kind: 'helm' }, items: [{ kind: 'sword', tilt: 0.3 }, KITE], side: true },
  { pose: 'salute', hair: 'bald', beard: 'long', hat: { kind: 'helm' }, items: [KITE] },
  { pose: 'wave', hair: 'ponytail', hat: { kind: 'plumed' }, items: [{ kind: 'sword', tilt: 0.2 }] },
  { pose: 'hold', hair: 'short', hat: { kind: 'greathelm' }, items: [SWORD] },
  { pose: 'guard', hair: 'braid', hat: { kind: 'plumed' }, items: [SWORD, KITE] },
  { pose: 'point', hair: 'short', beard: 'moustache', hat: { kind: 'helm' }, items: [{ kind: 'sword', tilt: 1.2 }, KITE] },
  { pose: 'cheer', hair: 'curly', hat: { kind: 'greathelm' }, items: [SWORD] },
];

const ARCHERS: readonly Look[] = [
  { pose: 'aim', hair: 'short', beard: 'stubble', hat: { kind: 'hood' }, items: [DRAWN, QUIVER], side: true },
  { pose: 'stand', hair: 'ponytail', hat: { kind: 'feathered' }, items: [BOW, QUIVER] },
  { pose: 'aim', hair: 'braid', hat: { kind: 'hood' }, items: [DRAWN, QUIVER], side: true },
  { pose: 'walk', hair: 'curly', hat: { kind: 'cap' }, items: [BOW, QUIVER], side: true },
  { pose: 'crouch', hair: 'short', beard: 'short', hat: { kind: 'hood' }, items: [BOW, QUIVER], side: true },
  { pose: 'point', hair: 'long', hat: { kind: 'bandana' }, items: [{ kind: 'bow', hand: 'L' }, QUIVER] },
  { pose: 'aim', hair: 'bun', hat: { kind: 'feathered' }, items: [DRAWN, QUIVER], side: true },
  { pose: 'talk', hair: 'short', beard: 'goatee', hat: { kind: 'hood' }, items: [{ kind: 'bow', hand: 'L' }, QUIVER] },
  { pose: 'run', hair: 'bob', hat: { kind: 'cap' }, items: [BOW, QUIVER], side: true },
  { pose: 'hold', hair: 'short', beard: 'long', hat: { kind: 'hood' }, items: [BOW, QUIVER] },
];

const IRON = ['#aeb7c1', '#8f98a3', '#b9a27a', '#9da6b0'];
const PLATE = ['#c2cad4', '#e0e5ea', '#a7b0bb', '#cfb86e', '#868e99', '#3e424b', '#b8c1cb', '#d4dae0', '#9aa4b0', '#caa86a'];
const PLUMES = [CLOTH.madder, CLOTH.cream, CLOTH.woad, CLOTH.saffron, CLOTH.forest, CLOTH.plum];
const LEATHERS = ['#7d5d3d', '#6a5a48', '#8a6a44'];
const HUNTER = [CLOTH.forest, CLOTH.olive, CLOTH.moss, CLOTH.brown, '#4f6a3a', CLOTH.teal, '#6a5a3a', '#55633f'];

export default [
  personSymbol({
    id: 'person.guard',
    name: 'Guard',
    size: [34, 48],
    anchor: [0.5, 0.9],
    variants: GUARDS.length,
    order: 30,
    tags: ['guard', 'soldier', 'watchman', 'spear', 'shield', 'helmet', 'tabard', 'gate', 'patrol', 'militia'],
    person(c) {
      const look = GUARDS[c.v % GUARDS.length]!;
      const house = HOUSES[c.v % HOUSES.length]!;
      const mailed = c.v % 3 !== 1;
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: c.pick(IRON, 1) },
        items: heraldic(look.items, house),
        outfit: {
          kind: mailed ? 'armor' : 'tunic',
          body: mailed ? c.pick(MAIL) : c.pick(LEATHERS),
          trim: darken(house.color, 0.2),
          legs: hoseOf(house),
          boots: '#3b2a1e',
          layers: [tabardOf(house), BELT],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.guard.captain',
    name: 'Guard captain',
    size: [38, 48],
    anchor: [0.5, 0.9],
    variants: CAPTAINS.length,
    order: 31,
    tags: ['captain', 'commander', 'officer', 'guard', 'soldier', 'plume', 'cape', 'sword', 'leader'],
    person(c) {
      const look = CAPTAINS[c.v % CAPTAINS.length]!;
      const house = HOUSES[(c.v * 3 + 1) % HOUSES.length]!;
      const layers: Layer[] = [{ kind: 'cape', color: house.color, lining: darken(house.color, 0.35) }, BELT];
      if (c.v % 2 === 0) layers.push(tabardOf(house));
      return {
        ...lookSpec(c, look),
        girth: 1.08,
        hat: look.hat && { ...look.hat, color: c.pick(PLATE, 2), accent: c.pick(PLUMES, 1) },
        items: heraldic(look.items, house),
        outfit: { kind: 'armor', body: c.pick(PLATE), trim: GOLD, legs: hoseOf(house), boots: '#2f2620', layers },
      };
    },
  }),
  personSymbol({
    id: 'person.knight',
    name: 'Knight',
    size: [38, 48],
    anchor: [0.5, 0.9],
    variants: KNIGHTS.length,
    order: 32,
    tags: ['knight', 'armor', 'armour', 'plate', 'sword', 'shield', 'cape', 'champion', 'paladin', 'heraldry'],
    person(c) {
      const look = KNIGHTS[c.v % KNIGHTS.length]!;
      const house = HOUSES[(c.v * 7 + 2) % HOUSES.length]!;
      const plate = c.pick(PLATE, 4);
      const layers: Layer[] = [{ kind: 'cape', color: house.color, lining: house.emblem }, BELT];
      if (c.v % 2 === 1) layers.push(tabardOf(house));
      return {
        ...lookSpec(c, look),
        girth: 1.12,
        hat: look.hat && { ...look.hat, color: plate, accent: c.pick(PLUMES, 3) },
        items: heraldic(look.items, house),
        outfit: { kind: 'armor', body: plate, trim: GOLD, legs: darken(plate, 0.18), boots: darken(plate, 0.3), layers },
      };
    },
  }),
  personSymbol({
    id: 'person.archer',
    name: 'Archer',
    size: [44, 40],
    anchor: [0.5, 0.88],
    variants: ARCHERS.length,
    order: 33,
    tags: ['archer', 'bowman', 'ranger', 'hunter', 'bow', 'arrow', 'quiver', 'hood', 'scout', 'woodland'],
    person(c) {
      const look = ARCHERS[c.v % ARCHERS.length]!;
      const body = c.pick(HUNTER);
      const layers: Layer[] = [{ kind: 'belt', color: '#4a3524' }];
      if (c.v % 3 !== 1) layers.push({ kind: 'mantle', color: darken(body, 0.22) });
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: look.hat.kind === 'cap' ? CLOTH.brown : darken(body, 0.12), accent: c.pick([CLOTH.cream, CLOTH.madder, CLOTH.saffron], 2) },
        outfit: { kind: 'tunic', body, trim: darken(body, 0.35), legs: c.pick(['#5a4630', '#4a4a3a', '#3f4a3a', '#6a5238'], 1), boots: '#3b2a1e', layers },
      };
    },
  }),
];
