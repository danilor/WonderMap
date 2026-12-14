import { POSES } from '../../parts/town-people';
import { lookSpec, personSymbol } from '../../parts/town-people-cast';
import type { Look } from '../../parts/town-people-cast';
import { darken } from '../../parts/town-people-ink';
import { CLOTH, GOLD } from '../../parts/town-people-palette';
import type { Layer } from '../../parts/town-people-types';

const FLUTING = { ...POSES.stand, handR: [-1.2, 1.4] as const, elbowR: 2.0 };

const MINSTRELS: readonly Look[] = [
  { pose: 'play', hair: 'short', beard: 'stubble', hat: { kind: 'feathered' }, items: [{ kind: 'lute', tilt: -0.95 }] },
  { pose: FLUTING, hair: 'curly', hat: { kind: 'beret' }, items: [{ kind: 'flute', tilt: -0.64 }] },
  { pose: 'play', hair: 'long', hat: { kind: 'feathered' }, items: [{ kind: 'lute', tilt: -0.95 }] },
  { pose: 'cheer', hair: 'ponytail', hat: { kind: 'feathered' }, items: [{ kind: 'ball', hand: 'L' }, { kind: 'ball', hand: 'R', color: CLOTH.saffron }] },
  { pose: 'walk', hair: 'braid', hat: { kind: 'cap' }, items: [{ kind: 'lute', tilt: -0.5 }], side: true },
  { pose: FLUTING, hair: 'short', beard: 'goatee', hat: { kind: 'feathered' }, items: [{ kind: 'flute', tilt: -0.64 }] },
  { pose: 'hold', hair: 'bob', hat: { kind: 'beret' }, items: [{ kind: 'scroll' }] },
  { pose: 'play', hair: 'bald', beard: 'long', hat: { kind: 'cap' }, items: [{ kind: 'lute', tilt: -0.95 }] },
  { pose: 'wave', hair: 'curly', beard: 'moustache', hat: { kind: 'feathered' }, items: [{ kind: 'lute', hand: 'L', tilt: -0.5 }] },
  { pose: 'talk', hair: 'long', hat: { kind: 'beret' }, items: [{ kind: 'goblet' }] },
];

const THIEVES: readonly Look[] = [
  { pose: 'crouch', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'dagger', tilt: 0.5 }], side: true },
  { pose: 'walk', hair: 'long', hat: { kind: 'hood' }, items: [{ kind: 'dagger', tilt: 0.3 }, { kind: 'purse', hand: 'L' }], side: true },
  { pose: 'stand', hair: 'curly', hat: { kind: 'hood' }, items: [{ kind: 'sheath', hand: 'belt' }, { kind: 'coin' }] },
  { pose: 'hold', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'purse' }] },
  { pose: 'run', hair: 'ponytail', hat: { kind: 'hood' }, items: [{ kind: 'dagger' }, { kind: 'sack', hand: 'L' }], side: true },
  { pose: 'crouch', hair: 'bob', hat: { kind: 'hood' }, items: [{ kind: 'lantern', hand: 'L' }] },
  { pose: 'hips', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'dagger', hand: 'L', tilt: -0.3 }] },
  { pose: 'talk', hair: 'braid', hat: { kind: 'hood' }, items: [{ kind: 'coin' }] },
  { pose: 'lift', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'sack' }], side: true },
  { pose: 'point', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'dagger', hand: 'L', tilt: -0.5 }] },
];

const MAGES: readonly Look[] = [
  { pose: 'stand', hair: 'long', beard: 'long', hat: { kind: 'pointed' }, items: [{ kind: 'orb' }] },
  { pose: 'point', hair: 'short', hat: { kind: 'pointed' }, items: [{ kind: 'orb', hand: 'L' }] },
  { pose: 'wave', hair: 'long', hat: { kind: 'hood' }, items: [{ kind: 'orb', hand: 'L' }, { kind: 'spark' }] },
  { pose: 'hold', hair: 'braid', hat: { kind: 'pointed' }, items: [{ kind: 'book' }] },
  { pose: 'stand', hair: 'bald', beard: 'long', hat: { kind: 'hood' }, items: [{ kind: 'orb' }] },
  { pose: 'talk', hair: 'curly', beard: 'goatee', hat: { kind: 'pointed' }, items: [{ kind: 'orb', hand: 'L' }, { kind: 'spark' }] },
  { pose: 'walk', hair: 'bob', hat: { kind: 'pointed' }, items: [{ kind: 'orb' }], side: true },
  { pose: 'hold', hair: 'short', beard: 'moustache', hat: { kind: 'pointed' }, items: [{ kind: 'scroll' }] },
  { pose: 'wave', hair: 'ponytail', hat: { kind: 'pointed' }, items: [{ kind: 'orb', hand: 'L' }, { kind: 'spark' }] },
  { pose: 'stand', hair: 'bun', hat: { kind: 'pointed' }, items: [{ kind: 'orb' }] },
];

const PRIESTS: readonly Look[] = [
  { pose: 'hold', hair: 'short', beard: 'stubble', items: [{ kind: 'book' }] },
  { pose: 'wave', hair: 'bald', beard: 'short', items: [{ kind: 'book', hand: 'L' }] },
  { pose: 'pray', hair: 'short', hat: { kind: 'cap' } },
  { pose: 'walk', hair: 'curly', items: [{ kind: 'book' }], side: true },
  { pose: 'stand', hair: 'short', beard: 'long', hat: { kind: 'mitre' }, items: [{ kind: 'crook' }] },
  { pose: 'hold', hair: 'long', items: [{ kind: 'censer' }] },
  { pose: 'talk', hair: 'ponytail', items: [{ kind: 'scroll' }] },
  { pose: 'hold', hair: 'braid', hat: { kind: 'headband' }, items: [{ kind: 'book' }] },
  { pose: 'pray', hair: 'bun', hat: { kind: 'headband' } },
  { pose: 'wave', hair: 'curly', beard: 'goatee', hat: { kind: 'cap' }, items: [{ kind: 'censer', hand: 'L' }] },
];

const MONKS: readonly Look[] = [
  { pose: 'pray', hair: 'tonsure', beard: 'short' },
  { pose: 'walk', hair: 'tonsure', items: [{ kind: 'staff' }], side: true },
  { pose: 'hold', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'book' }] },
  { pose: 'pray', hair: 'bob', hat: { kind: 'scarf' } },
  { pose: 'walk', hair: 'short', hat: { kind: 'hood' }, items: [{ kind: 'lantern', hand: 'L' }], side: true },
  { pose: 'stand', hair: 'tonsure', beard: 'long', items: [{ kind: 'bowl' }] },
  { pose: 'hold', hair: 'tonsure', items: [{ kind: 'scroll' }] },
  { pose: 'pray', hair: 'short', beard: 'long', hat: { kind: 'hood' } },
  { pose: 'talk', hair: 'tonsure', beard: 'stubble', items: [{ kind: 'staff', hand: 'L' }] },
  { pose: 'walk', hair: 'bob', hat: { kind: 'scarf' }, items: [{ kind: 'book' }], side: true },
];

const CLOAKS = ['#33323a', '#3a2c40', '#26382f', '#3d2e24', '#232b44', '#4a2430'];
const ARCANE = [CLOTH.plum, CLOTH.navy, CLOTH.teal, CLOTH.forest, CLOTH.burgundy, '#4a3a8a'];
const GLOWS = ['#8fe3ff', '#c4a0ff', '#9dff9a', '#ffb36b', '#ff96d6'];
const HABITS = ['#7b5636', '#8a8780', '#2f2c30', '#e6dcc0', '#6a4f38', '#5d5a56'];
const STOLES = [GOLD, CLOTH.plum, CLOTH.forest, CLOTH.madder, CLOTH.woad];

export default [
  personSymbol({
    id: 'person.minstrel',
    name: 'Minstrel',
    size: [38, 40],
    anchor: [0.5, 0.88],
    variants: MINSTRELS.length,
    order: 25,
    tags: ['minstrel', 'bard', 'musician', 'lute', 'flute', 'jester', 'juggler', 'entertainer', 'festival', 'colourful'],
    person(c) {
      const look = MINSTRELS[c.v % MINSTRELS.length]!;
      const a = c.cloth(1);
      const b = c.cloth(4);
      const lead = look.hat?.kind === 'cap' ? CLOTH.brown : c.cloth(2);
      return {
        ...lookSpec(c, look),
        mouth: look.pose === 'play' || look.pose === 'talk' ? 'open' : undefined,
        hat: look.hat && { ...look.hat, color: lead, accent: c.pick([CLOTH.madder, CLOTH.cream, CLOTH.saffron, CLOTH.sky], 3) },
        outfit: {
          kind: c.v % 3 === 1 ? 'doublet' : 'tunic',
          body: a,
          trim: b,
          legs: b === a ? CLOTH.navy : b,
          boots: c.pick(['#4a3322', '#7a3a2a', '#3b2a1e'], 2),
          layers: [{ kind: 'split', color: b }, { kind: 'belt', color: '#5a3a25' }],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.thief',
    name: 'Thief',
    size: [36, 36],
    anchor: [0.5, 0.88],
    variants: THIEVES.length,
    order: 26,
    tags: ['thief', 'rogue', 'bandit', 'cutpurse', 'assassin', 'hooded', 'cloak', 'dagger', 'sneak', 'night'],
    person(c) {
      const look = THIEVES[c.v % THIEVES.length]!;
      const cloak = c.pick(CLOAKS);
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: cloak },
        mask: c.v % 3 === 1 ? undefined : c.pick(['#2a2427', '#5a2a2a', '#3a3340'], 1),
        outfit: {
          kind: 'tunic',
          body: darken(cloak, 0.1),
          trim: darken(cloak, 0.3),
          legs: '#2e2b30',
          boots: '#241d1a',
          layers: [{ kind: 'cape', color: cloak, lining: c.pick([CLOTH.burgundy, '#2d3a55', '#1f1d22'], 2) }, { kind: 'belt', color: '#3a2a22' }],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.mage',
    name: 'Mage',
    size: [38, 46],
    anchor: [0.5, 0.88],
    variants: MAGES.length,
    order: 27,
    tags: ['mage', 'wizard', 'sorcerer', 'witch', 'magic', 'spell', 'staff', 'robe', 'pointed hat', 'fantasy'],
    person(c) {
      const look = MAGES[c.v % MAGES.length]!;
      const gown = c.pick(ARCANE);
      const glow = c.pick(GLOWS, 2);
      const layers: Layer[] = [{ kind: 'belt', color: '#6a4a2a' }];
      if (c.v % 3 === 0) layers.push({ kind: 'collar', color: CLOTH.cream });
      if (c.v % 3 === 1) layers.push({ kind: 'mantle', color: darken(gown, 0.18) });
      return {
        ...lookSpec(c, look),
        hair: c.v % 4 === 0 ? '#e9e7e1' : c.hair,
        beardColor: c.v % 4 === 0 ? '#e9e7e1' : undefined,
        hat: look.hat && { ...look.hat, color: look.hat.kind === 'hood' ? darken(gown, 0.1) : gown, accent: GOLD },
        items: look.items?.map((p) => (p.kind === 'orb' || p.kind === 'spark' ? { ...p, accent: glow } : p)),
        outfit: { kind: 'robe', body: gown, trim: c.pick([GOLD, CLOTH.cream, CLOTH.saffron], 1), boots: '#3b2a1e', layers },
      };
    },
  }),
  personSymbol({
    id: 'person.priest',
    name: 'Priest',
    size: [34, 40],
    anchor: [0.5, 0.88],
    variants: PRIESTS.length,
    order: 28,
    tags: ['priest', 'cleric', 'bishop', 'priestess', 'preacher', 'clergy', 'church', 'temple', 'robe', 'stole', 'book'],
    person(c) {
      const look = PRIESTS[c.v % PRIESTS.length]!;
      const gown = c.pick([CLOTH.cream, '#d8d2c0', '#3a3640', CLOTH.linen, '#6d6a72'], 1);
      const stole = c.pick(STOLES);
      const mitre = look.hat?.kind === 'mitre';
      const hat = look.hat && (mitre ? { ...look.hat, color: CLOTH.cream, accent: GOLD } : { ...look.hat, color: look.hat.kind === 'headband' ? GOLD : stole });
      return {
        ...lookSpec(c, look),
        hat,
        outfit: {
          kind: 'robe',
          body: gown,
          trim: c.pick([GOLD, CLOTH.cream, stole], 2),
          boots: '#3b2a1e',
          layers: [{ kind: 'stole', color: stole }, { kind: 'rope', color: GOLD }],
        },
      };
    },
  }),
  personSymbol({
    id: 'person.monk',
    name: 'Monk',
    size: [34, 38],
    anchor: [0.5, 0.88],
    variants: MONKS.length,
    order: 29,
    tags: ['monk', 'friar', 'nun', 'abbot', 'habit', 'hooded', 'prayer', 'monastery', 'abbey', 'rope belt'],
    person(c) {
      const look = MONKS[c.v % MONKS.length]!;
      const habit = look.hat?.kind === 'scarf' ? c.pick(['#2f2c30', '#3a3640'], 1) : c.pick(HABITS);
      const hat = look.hat && { ...look.hat, color: look.hat.kind === 'scarf' ? '#f1ecdf' : habit };
      return {
        ...lookSpec(c, look),
        hat,
        outfit: {
          kind: 'robe',
          body: habit,
          trim: darken(habit, 0.22),
          boots: '#4a3322',
          layers: [{ kind: 'rope', color: c.pick(['#d9c79a', '#c9a56a'], 1) }],
        },
      };
    },
  }),
];
