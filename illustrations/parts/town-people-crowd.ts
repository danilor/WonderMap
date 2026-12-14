import type { Ctx2D, Rng } from '../kit/types';
import { drawPerson, personShadow } from './town-people';
import { hoseOf, MAIL } from './town-people-heraldry';
import type { House } from './town-people-heraldry';
import { darken } from './town-people-ink';
import { BOOTS, CLOTH, CLOTH_LIST, DRAB, GOLD, PANTS, greyed, randomSkin } from './town-people-palette';
import type { BeardStyle, HairStyle, HatKind, HatSpec, Layer, PersonSpec, Pose, PoseName, PropSpec } from './town-people-types';

export type Folk = 'man' | 'woman' | 'child' | 'elder' | 'farmer' | 'noble' | 'monk';
export type Mood = 'talk' | 'cheer' | 'stand' | 'pray';

/** A figure of a crowd: the feet at `(x, y)`, turned to the left when `flip` is set. */
export interface Placed {
  x: number;
  y: number;
  spec: PersonSpec;
  flip?: boolean;
}

const MOODS: Record<Mood, readonly PoseName[]> = {
  talk: ['talk', 'stand', 'talk', 'hold', 'point', 'hips', 'stand'],
  cheer: ['cheer', 'cheer', 'wave', 'wave', 'stand', 'cheer'],
  stand: ['stand', 'stand', 'hold', 'talk', 'stand', 'hips'],
  pray: ['pray', 'pray', 'hold', 'stand'],
};

const MAN_HAIR: readonly HairStyle[] = ['short', 'short', 'curly', 'long', 'ponytail', 'bald'];
const WOMAN_HAIR: readonly HairStyle[] = ['bun', 'braid', 'bob', 'long', 'ponytail', 'bun'];
const KID_HAIR: readonly HairStyle[] = ['short', 'pigtails', 'bob', 'curly', 'braid', 'short'];
const BEARDS: ReadonlyArray<BeardStyle | undefined> = [undefined, undefined, 'stubble', 'short', 'moustache', 'goatee', 'long'];
const MEN_HATS: readonly HatKind[] = ['cap', 'beret', 'straw', 'hood', 'headband', 'cap'];
const WOMEN_HATS: readonly HatKind[] = ['scarf', 'bonnet', 'scarf', 'headband'];
const HABITS = ['#7b5636', '#8a8780', '#2f2c30', '#6a4f38'];
const RICH = [CLOTH.burgundy, CLOTH.plum, CLOTH.navy, CLOTH.forest, CLOTH.teal, CLOTH.madder, CLOTH.woad, CLOTH.saffron];

/** Paints a crowd: every shadow first, then the figures from the back row to the front. */
export function drawCrowd(ctx: Ctx2D, rand: Rng, people: readonly Placed[]): void {
  const order = [...people].sort((a, b) => a.y - b.y);
  for (const p of order) personShadow(ctx, p.x, p.y, p.spec.size ?? 1);
  for (const p of order) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.flip) ctx.scale(-1, 1);
    drawPerson(ctx, rand, { ...p.spec, shadow: false });
    ctx.restore();
  }
}

function hatOf(rand: Rng, kind: HatKind, tint: string): HatSpec {
  if (kind === 'straw') return { kind };
  if (kind === 'hood') return { kind, color: rand.pick(DRAB) };
  return { kind, color: tint, accent: rand.pick([CLOTH.cream, CLOTH.madder, GOLD]) };
}

function carried(rand: Rng, odds: number, pool: readonly PropSpec[]): PropSpec[] | undefined {
  return rand.chance(odds) ? [rand.pick(pool)] : undefined;
}

/** A random townsperson of the given kind, for crowds. */
export function folk(rand: Rng, kind: Folk, mood: Mood): PersonSpec {
  const { skin, hair } = randomSkin(rand);
  const tint = (): string => (rand.chance(0.3) ? rand.pick(DRAB) : rand.pick(CLOTH_LIST));
  const pose = kind === 'monk' ? rand.pick(MOODS.pray) : rand.pick(MOODS[mood]);
  const female = kind === 'woman' || (kind !== 'man' && kind !== 'monk' && rand.chance(0.5));
  const trim = rand.pick([CLOTH.cream, CLOTH.linen, CLOTH.brown, GOLD]);
  const outfit = (body: string, long: boolean): PersonSpec['outfit'] => ({
    kind: long ? 'dress' : 'tunic',
    body,
    trim,
    legs: rand.pick(PANTS),
    boots: rand.pick(BOOTS),
  });
  if (kind === 'monk') {
    const habit = rand.pick(HABITS);
    return {
      skin,
      hair,
      hairStyle: rand.chance(0.5) ? 'tonsure' : 'short',
      beard: rand.pick(BEARDS),
      hat: rand.chance(0.35) ? { kind: 'hood', color: habit } : undefined,
      pose,
      view: 'front',
      outfit: { kind: 'robe', body: habit, trim: darken(habit, 0.22), boots: '#4a3322', layers: [{ kind: 'rope', color: '#d9c79a' }] },
    };
  }
  if (kind === 'noble') {
    const body = rand.pick(RICH);
    const layers: Layer[] = [{ kind: 'belt', color: GOLD }];
    if (rand.chance(0.4)) layers.push({ kind: 'mantle', color: darken(body, 0.15), fur: CLOTH.cream });
    return {
      skin,
      hair,
      hairStyle: female ? rand.pick(WOMAN_HAIR) : rand.pick(MAN_HAIR),
      beard: female ? undefined : rand.pick(BEARDS),
      hat: female ? { kind: rand.pick(['hennin', 'crown', 'headband'] as const), color: rand.pick([CLOTH.rose, CLOTH.lavender, GOLD]), accent: CLOTH.cream } : { kind: rand.pick(['feathered', 'beret', 'cap'] as const), color: rand.pick(RICH), accent: CLOTH.madder },
      pose,
      view: 'front',
      items: carried(rand, 0.3, [{ kind: 'goblet' }, { kind: 'fan' }]),
      outfit: { kind: female ? 'dress' : 'doublet', body, trim: GOLD, legs: rand.pick(['#efe6d0', '#2f2d36', '#7a2f3a']), boots: '#3b2a1e', layers },
    };
  }
  if (kind === 'child') {
    return {
      skin,
      hair,
      hairStyle: rand.pick(KID_HAIR),
      hat: rand.chance(0.15) ? hatOf(rand, 'cap', tint()) : undefined,
      pose: rand.chance(0.6) ? rand.pick(['cheer', 'wave', 'stand', 'hips'] as const) : pose,
      view: 'front',
      size: 0.72,
      headSize: 1.22,
      blush: true,
      items: carried(rand, 0.3, [{ kind: 'ball' }, { kind: 'pinwheel' }, { kind: 'flowers' }, { kind: 'loaf' }]),
      outfit: outfit(tint(), female),
    };
  }
  if (kind === 'elder') {
    const white = rand.chance(0.6) ? '#e9e7e1' : greyed(hair, 0.5);
    return {
      skin,
      hair: white,
      beardColor: white,
      hairStyle: female ? 'bun' : rand.pick(['bald', 'short'] as const),
      beard: female ? undefined : rand.pick(['short', 'long', 'moustache', undefined] as const),
      hat: rand.chance(0.4) ? hatOf(rand, female ? 'scarf' : 'cap', rand.pick(DRAB)) : undefined,
      pose: rand.pick(['stand', 'stand', 'talk'] as const),
      view: 'front',
      stoop: 0.6,
      items: carried(rand, 0.5, [{ kind: 'staff' }, { kind: 'crutch' }]),
      outfit: outfit(rand.pick(DRAB), female),
    };
  }
  const layers: Layer[] = [];
  if (female && rand.chance(0.3)) layers.push({ kind: 'apron', color: rand.pick([CLOTH.cream, CLOTH.linen]) });
  if (!female && rand.chance(0.35)) layers.push({ kind: 'belt', color: '#5a3a25' });
  const hatKind = kind === 'farmer' ? (female ? 'bonnet' : 'straw') : female ? rand.pick(WOMEN_HATS) : rand.pick(MEN_HATS);
  const wears = kind === 'farmer' || rand.chance(female ? 0.5 : 0.45);
  const pool: readonly PropSpec[] = kind === 'farmer' ? [{ kind: 'sheaf' }, { kind: 'basket' }, { kind: 'sack', hand: 'R' }] : female ? [{ kind: 'basket' }, { kind: 'flowers' }, { kind: 'bucket' }] : [{ kind: 'mug' }, { kind: 'loaf' }, { kind: 'basket' }];
  const things = carried(rand, kind === 'farmer' ? 0.4 : 0.15, pool);
  return {
    skin,
    hair,
    hairStyle: female ? rand.pick(WOMAN_HAIR) : rand.pick(MAN_HAIR),
    beard: female ? undefined : rand.pick(BEARDS),
    hat: wears ? hatOf(rand, hatKind, tint()) : undefined,
    pose: things && (pose === 'cheer' || pose === 'wave' || pose === 'point') ? 'stand' : pose,
    view: 'front',
    items: things,
    outfit: { ...outfit(tint(), female), layers },
  };
}

/** A soldier in a company's colours: spear, round shield and helm. */
export function soldier(rand: Rng, house: House, pose: PoseName | Pose, view: 'front' | 'side' = 'front'): PersonSpec {
  const { skin, hair } = randomSkin(rand);
  const mailed = rand.chance(0.7);
  return {
    skin,
    hair,
    hairStyle: rand.pick(['short', 'short', 'curly', 'bald'] as const),
    beard: rand.pick(BEARDS.slice(0, 5)),
    hat: { kind: rand.chance(0.5) ? 'kettle' : 'helm', color: rand.pick(['#aeb7c1', '#8f98a3', '#9da6b0']) },
    pose,
    view,
    items: [
      { kind: 'spear', accent: house.color },
      { kind: 'shield', hand: 'L', color: house.color, accent: house.emblem },
    ],
    outfit: {
      kind: mailed ? 'armor' : 'tunic',
      body: mailed ? rand.pick(MAIL) : rand.pick(['#7d5d3d', '#6a5a48', '#8a6a44']),
      legs: hoseOf(house),
      boots: '#3b2a1e',
      layers: [{ kind: 'tabard', color: house.color, emblem: house.emblem, mark: house.mark }, { kind: 'belt', color: '#3a2a1e' }],
    },
  };
}
