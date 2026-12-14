import { lookSpec, personSymbol } from '../../parts/town-people-cast';
import type { Look } from '../../parts/town-people-cast';
import { darken } from '../../parts/town-people-ink';
import { CLOTH, GOLD } from '../../parts/town-people-palette';
import type { Layer, PropSpec } from '../../parts/town-people-types';

const SHEATH: PropSpec = { kind: 'sheath', hand: 'belt' };

const NOBLES: readonly Look[] = [
  { pose: 'stand', hair: 'short', beard: 'goatee', hat: { kind: 'feathered' }, items: [SHEATH] },
  { pose: 'talk', hair: 'long', beard: 'moustache', hat: { kind: 'beret' }, items: [{ kind: 'goblet' }, SHEATH] },
  { pose: 'offer', hair: 'curly', hat: { kind: 'feathered' }, items: [{ kind: 'scroll' }] },
  { pose: 'hips', hair: 'short', beard: 'short', hat: { kind: 'crown' }, items: [SHEATH] },
  { pose: 'hold', hair: 'ponytail', hat: { kind: 'beret' }, items: [{ kind: 'book' }] },
  { pose: 'wave', hair: 'bob', hat: { kind: 'cap' }, items: [{ kind: 'goblet', hand: 'L' }] },
  { pose: 'point', hair: 'bald', beard: 'long', hat: { kind: 'cap' }, items: [{ kind: 'scroll', hand: 'L' }] },
  { pose: 'walk', hair: 'long', beard: 'stubble', hat: { kind: 'feathered' }, items: [SHEATH], side: true },
  { pose: 'stand', hair: 'short', hat: { kind: 'beret' }, items: [{ kind: 'flowers' }] },
  { pose: 'hold', hair: 'curly', beard: 'goatee', hat: { kind: 'crown' }, items: [{ kind: 'goblet' }] },
];

const NOBLEWOMEN: readonly Look[] = [
  { pose: 'stand', hair: 'long', hat: { kind: 'hennin' }, items: [{ kind: 'fan' }] },
  { pose: 'talk', hair: 'bun', hat: { kind: 'crown' }, items: [{ kind: 'goblet' }] },
  { pose: 'hold', hair: 'braid', hat: { kind: 'hennin' }, items: [{ kind: 'book' }] },
  { pose: 'offer', hair: 'long', hat: { kind: 'headband' }, items: [{ kind: 'flowers' }] },
  { pose: 'wave', hair: 'ponytail', hat: { kind: 'hennin' }, items: [{ kind: 'fan', hand: 'L' }] },
  { pose: 'stand', hair: 'curly', hat: { kind: 'crown' } },
  { pose: 'walk', hair: 'braid', hat: { kind: 'hennin' }, items: [{ kind: 'fan' }], side: true },
  { pose: 'hold', hair: 'bob', hat: { kind: 'headband' }, items: [{ kind: 'scroll' }] },
  { pose: 'talk', hair: 'bun', hat: { kind: 'hennin' }, items: [{ kind: 'goblet' }] },
  { pose: 'point', hair: 'long', hat: { kind: 'crown' } },
];

const RICH = [CLOTH.burgundy, CLOTH.plum, CLOTH.navy, CLOTH.forest, CLOTH.teal, CLOTH.madder, CLOTH.woad, CLOTH.saffron, '#4a2f6a', '#2f5a52'];
const GOWNS = [CLOTH.rose, CLOTH.lavender, CLOTH.woad, CLOTH.burgundy, CLOTH.teal, CLOTH.plum, CLOTH.sky, CLOTH.madder, CLOTH.forest, CLOTH.saffron];
const HOSE = ['#efe6d0', '#2f2d36', '#7a2f3a', '#c9b99a', '#3a4a6a'];

export default [
  personSymbol({
    id: 'person.noble',
    name: 'Noble',
    size: [36, 40],
    anchor: [0.5, 0.9],
    variants: NOBLES.length,
    order: 34,
    tags: ['noble', 'lord', 'nobleman', 'gentleman', 'aristocrat', 'king', 'doublet', 'cape', 'feather', 'court', 'rich'],
    person(c) {
      const look = NOBLES[c.v % NOBLES.length]!;
      const body = c.pick(RICH);
      const layers: Layer[] = [{ kind: 'belt', color: '#2f2418' }];
      if (c.v % 2 === 0) layers.push({ kind: 'cape', color: c.pick(RICH, 5), lining: c.pick([CLOTH.cream, GOLD, CLOTH.madder], 1) });
      if (c.v % 3 === 0) layers.push({ kind: 'mantle', color: darken(body, 0.15), fur: CLOTH.cream });
      const crown = look.hat?.kind === 'crown';
      return {
        ...lookSpec(c, look),
        girth: 1.04,
        hat: look.hat && { ...look.hat, color: crown ? GOLD : c.pick(RICH, 3), accent: crown ? CLOTH.madder : c.pick([CLOTH.cream, CLOTH.madder, CLOTH.saffron], 2) },
        outfit: { kind: 'doublet', body, trim: c.pick([GOLD, CLOTH.cream], 1), legs: c.pick(HOSE, 2), boots: '#3b2a1e', layers },
      };
    },
  }),
  personSymbol({
    id: 'person.noblewoman',
    name: 'Noblewoman',
    size: [34, 42],
    anchor: [0.5, 0.9],
    variants: NOBLEWOMEN.length,
    order: 35,
    tags: ['noblewoman', 'lady', 'queen', 'princess', 'duchess', 'gown', 'hennin', 'crown', 'court', 'rich', 'dress'],
    person(c) {
      const look = NOBLEWOMEN[c.v % NOBLEWOMEN.length]!;
      const gown = c.pick(GOWNS);
      const layers: Layer[] = [{ kind: 'belt', color: GOLD }];
      if (c.v % 3 === 0) layers.push({ kind: 'collar', color: CLOTH.cream });
      if (c.v % 3 === 1) layers.push({ kind: 'mantle', color: darken(gown, 0.15), fur: CLOTH.cream });
      if (c.v % 4 === 2) layers.push({ kind: 'cape', color: darken(gown, 0.12), lining: CLOTH.cream });
      const crown = look.hat?.kind === 'crown';
      const band = look.hat?.kind === 'headband';
      return {
        ...lookSpec(c, look),
        hat: look.hat && { ...look.hat, color: crown ? GOLD : band ? GOLD : c.pick(GOWNS, 4), accent: crown ? CLOTH.madder : CLOTH.cream },
        outfit: { kind: 'dress', body: gown, trim: c.pick([GOLD, CLOTH.cream], 1), boots: '#4a3322', layers },
      };
    },
  }),
];
