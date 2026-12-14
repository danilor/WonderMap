import { defineSymbol } from '../../kit/define';
import type { Rng } from '../../kit/types';
import { POSES } from '../../parts/town-people';
import { drawCrowd, folk, soldier } from '../../parts/town-people-crowd';
import type { Folk, Mood, Placed } from '../../parts/town-people-crowd';
import { HOUSES } from '../../parts/town-people-heraldry';
import type { House } from '../../parts/town-people-heraldry';
import type { PersonSpec, Pose } from '../../parts/town-people-types';

const TAU = Math.PI * 2;
const cycle = <T>(list: readonly T[], i: number): T => list[i % list.length] as T;
const turned = (view: PersonSpec['view'], spec: PersonSpec): PersonSpec => ({ ...spec, view });

/** A few villagers in a loose ring, the nearest turning their back as they talk among themselves. */
interface Huddle {
  kinds: readonly Folk[];
  mood: Mood;
}

const HUDDLES: readonly Huddle[] = [
  { kinds: ['man', 'woman', 'child', 'man'], mood: 'talk' },
  { kinds: ['woman', 'elder', 'woman', 'child', 'man'], mood: 'talk' },
  { kinds: ['farmer', 'man', 'farmer', 'woman'], mood: 'stand' },
  { kinds: ['man', 'woman', 'child', 'woman', 'elder', 'man'], mood: 'talk' },
  { kinds: ['child', 'woman', 'child', 'man'], mood: 'cheer' },
  { kinds: ['noble', 'man', 'woman', 'elder', 'noble'], mood: 'stand' },
  { kinds: ['woman', 'woman', 'child', 'woman', 'elder'], mood: 'talk' },
  { kinds: ['monk', 'elder', 'woman', 'child', 'man'], mood: 'stand' },
  { kinds: ['farmer', 'woman', 'child', 'elder', 'farmer', 'woman'], mood: 'talk' },
  { kinds: ['man', 'man', 'child', 'woman', 'child'], mood: 'cheer' },
];

function huddle(rand: Rng, h: Huddle): Placed[] {
  const n = h.kinds.length;
  const phase = rand.range(0, TAU);
  const ring = h.kinds.map((kind, i) => {
    const a = phase + (i / n) * TAU + rand.range(-0.22, 0.22);
    const reach = rand.range(0.88, 1.08) * (kind === 'child' ? 0.85 : 1);
    return { kind, a, x: 32 + 19 * reach * Math.cos(a), y: 32.5 + 5.6 * reach * Math.sin(a) };
  });
  const nearest = ring.reduce((m, p) => (p.y > m.y ? p : m), ring[0]!);
  return ring.map((p) => {
    const across = Math.cos(p.a);
    const back = p === nearest && Math.sin(p.a) > 0.62;
    const side = !back && Math.abs(across) > 0.62;
    const spec = turned(back ? 'back' : side ? 'side' : 'front', folk(rand, p.kind, h.mood));
    return { x: p.x, y: p.y, spec, flip: side && across > 0 };
  });
}

type Mix = ReadonlyArray<readonly [Folk, number]>;

/** A packed crowd: who is in it, how they behave, how closely they stand, and whether they all watch the same thing. */
interface Throng {
  mix: Mix;
  mood: Mood;
  gap: number;
  audience?: boolean;
}

const TOWN: Mix = [['man', 3], ['woman', 3], ['child', 1], ['elder', 1.2], ['farmer', 1], ['noble', 0.4]];
const FEAST: Mix = [['man', 3], ['woman', 3], ['child', 3], ['noble', 1]];
const HARVEST: Mix = [['farmer', 4], ['woman', 3], ['man', 2], ['child', 1], ['elder', 1]];
const PILGRIMS: Mix = [['monk', 4], ['elder', 2], ['woman', 2], ['man', 2], ['child', 1]];
const COURT: Mix = [['noble', 4], ['woman', 1], ['man', 2], ['elder', 1]];
const FAMILIES: Mix = [['man', 3], ['woman', 3], ['elder', 2], ['child', 2]];

const THRONGS: readonly Throng[] = [
  { mix: TOWN, mood: 'talk', gap: 21 },
  { mix: FEAST, mood: 'cheer', gap: 22 },
  { mix: HARVEST, mood: 'stand', gap: 22 },
  { mix: PILGRIMS, mood: 'pray', gap: 22 },
  { mix: TOWN, mood: 'stand', gap: 21, audience: true },
  { mix: TOWN, mood: 'talk', gap: 19 },
  { mix: FAMILIES, mood: 'talk', gap: 25 },
  { mix: COURT, mood: 'stand', gap: 23 },
  { mix: FEAST, mood: 'cheer', gap: 21, audience: true },
  { mix: FAMILIES, mood: 'cheer', gap: 20 },
];

const ROWS = [30, 41, 52, 63];

function weighted(rand: Rng, mix: Mix): Folk {
  let t = rand.next() * mix.reduce((sum, [, w]) => sum + w, 0);
  for (const [kind, w] of mix) {
    t -= w;
    if (t <= 0) return kind;
  }
  return mix[0]?.[0] ?? 'man';
}

function throng(rand: Rng, t: Throng): Placed[] {
  const out: Placed[] = [];
  const watching = rand.chance(0.5);
  ROWS.forEach((row, r) => {
    const y = row + rand.range(-0.8, 0.8);
    const k = (y - 47) / 21;
    const half = 54 * Math.sqrt(Math.max(0, 1 - k * k));
    const n = Math.max(2, Math.round((2 * half) / t.gap));
    const step = (2 * half) / n;
    for (let i = 0; i < n; i++) {
      const x = 65 + (i - (n - 1) / 2) * step + (r % 2 ? 1 : -1) * step * 0.16 + rand.range(-2.2, 2.2);
      const look = rand.next();
      const spec = folk(rand, weighted(rand, t.mix), t.mood);
      const view = t.audience || look < 0.2 ? 'side' : look > 0.95 && r > 0 ? 'back' : 'front';
      out.push({
        x,
        y: y + rand.range(-1.6, 1.6),
        spec: { ...turned(view, spec), size: (spec.size ?? 1) * rand.range(0.96, 1.05) },
        flip: view === 'side' && (t.audience ? watching : rand.chance(0.5)),
      });
    }
  });
  return out;
}

type Formation = 'ranks' | 'march' | 'block';
const FORMATIONS: readonly Formation[] = ['ranks', 'march', 'block'];

const MARCH_A: Pose = { ...POSES.guard, footL: [-0.6, 0.8], footR: [0.9, -1.6], lean: 0.4 };
const MARCH_B: Pose = { ...POSES.guard, footL: [0.9, -1.6], footR: [-0.6, 0.8], lean: 0.4 };

function squad(rand: Rng, house: House, formation: Formation, left: boolean): Placed[] {
  const out: Placed[] = [];
  const add = (x: number, y: number, pose: Pose | 'guard' | 'stand', side = false): void => {
    const spec = soldier(rand, house, pose, side ? 'side' : 'front');
    out.push({ x: x + rand.range(-0.9, 0.9), y: y + rand.range(-0.7, 0.7), spec, flip: side && left });
  };
  const drill = (): 'guard' | 'stand' => (rand.chance(0.2) ? 'stand' : 'guard');
  if (formation === 'ranks') {
    for (let i = 0; i < 5; i++) add(17 + 19 * i, 39, drill());
    for (let i = 0; i < 4; i++) add(26.5 + 19 * i, 53, drill());
  } else if (formation === 'march') {
    for (let i = 0; i < 5; i++) {
      add(13 + 19 * i, 40, i % 2 ? MARCH_B : MARCH_A, true);
      add(22 + 19 * i, 53, i % 2 ? MARCH_A : MARCH_B, true);
    }
  } else {
    for (let i = 0; i < 3; i++) add(34 + 21 * i, 36, drill());
    for (let i = 0; i < 4; i++) add(23.5 + 21 * i, 46, drill());
    for (let i = 0; i < 3; i++) add(34 + 21 * i, 55, drill());
  }
  return out;
}

export default [
  defineSymbol({
    id: 'crowd.small',
    name: 'Small crowd',
    category: 'people',
    size: [64, 44],
    anchor: [0.5, 0.86],
    variants: HUDDLES.length,
    layer: 'object',
    order: 40,
    tags: ['crowd', 'group', 'people', 'villagers', 'townsfolk', 'gathering', 'huddle', 'npc'],
    placement: 'land',
    draw({ ctx, rand, variant }) {
      drawCrowd(ctx, rand, huddle(rand, cycle(HUDDLES, variant)));
    },
  }),
  defineSymbol({
    id: 'crowd.large',
    name: 'Large crowd',
    category: 'people',
    size: [130, 70],
    anchor: [0.5, 0.9],
    variants: THRONGS.length,
    layer: 'object',
    order: 41,
    tags: ['crowd', 'group', 'people', 'market', 'festival', 'throng', 'gathering', 'audience', 'npc'],
    placement: 'land',
    draw({ ctx, rand, variant }) {
      drawCrowd(ctx, rand, throng(rand, cycle(THRONGS, variant)));
    },
  }),
  defineSymbol({
    id: 'crowd.soldiers',
    name: 'Soldier squad',
    category: 'people',
    size: [110, 60],
    anchor: [0.5, 0.9],
    variants: HOUSES.slice(0, 4).length * FORMATIONS.length,
    layer: 'object',
    order: 42,
    tags: ['crowd', 'group', 'people', 'soldiers', 'squad', 'army', 'military', 'formation', 'guards', 'red', 'blue', 'green', 'black', 'npc'],
    placement: 'land',
    draw({ ctx, rand, variant }) {
      const house = cycle(HOUSES.slice(0, 4), variant);
      drawCrowd(ctx, rand, squad(rand, house, cycle(FORMATIONS, Math.floor(variant / 4)), variant % 2 === 1));
    },
  }),
];
