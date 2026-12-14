import { hashString } from '../kit/rng';
import { mix } from '../kit/colors';
import type { Rng } from '../kit/types';

/** Skin tones from very fair to deep brown: `Cast` walks through them so a set of variants spans the whole range. */
export const SKIN: readonly string[] = ['#f3d3ba', '#ecc19c', '#e2ad82', '#d29b6b', '#c08a5b', '#a9744a', '#8d5b38', '#734330', '#553323'];

export const HAIR = {
  black: '#2b231f',
  darkBrown: '#43301f',
  brown: '#5f4128',
  chestnut: '#7b4a2b',
  auburn: '#8e4528',
  ginger: '#b9622c',
  blond: '#d9b866',
  flax: '#e9d596',
  grey: '#a9a7a2',
  white: '#ece9e2',
} as const;

/** Natural hair colours that go with each of the nine skin tones. */
const HAIR_BY_SKIN: readonly (readonly string[])[] = [
  [HAIR.blond, HAIR.ginger, HAIR.flax, HAIR.auburn, HAIR.chestnut, HAIR.brown],
  [HAIR.chestnut, HAIR.blond, HAIR.brown, HAIR.auburn, HAIR.darkBrown, HAIR.ginger],
  [HAIR.brown, HAIR.darkBrown, HAIR.chestnut, HAIR.black, HAIR.auburn],
  [HAIR.darkBrown, HAIR.black, HAIR.brown, HAIR.chestnut],
  [HAIR.black, HAIR.darkBrown, HAIR.brown],
  [HAIR.black, HAIR.darkBrown, HAIR.brown],
  [HAIR.black, HAIR.darkBrown],
  [HAIR.black, HAIR.black, HAIR.darkBrown],
  [HAIR.black, HAIR.black, HAIR.darkBrown],
];

/** Bright, earthy cloth colours that stay readable on grass, sand and cobbles. */
export const CLOTH = {
  ochre: '#d9a53b',
  madder: '#b9412f',
  woad: '#3f68ab',
  moss: '#6f9240',
  russet: '#a9602f',
  linen: '#e7dab9',
  plum: '#7c4079',
  teal: '#2f8678',
  rose: '#d6788c',
  sky: '#70a9d8',
  olive: '#8b8c3b',
  brown: '#7b5636',
  grey: '#8e8e89',
  cream: '#f1e7c9',
  forest: '#38703f',
  navy: '#2e4679',
  burgundy: '#7e2b3b',
  lavender: '#9e87c6',
  orange: '#da7a30',
  saffron: '#eab53b',
} as const;

export const CLOTH_LIST: readonly string[] = Object.values(CLOTH);

/** Plain working colours (undyed wool, leather, dull dyes) for the poor. */
export const DRAB: readonly string[] = [CLOTH.brown, CLOTH.grey, CLOTH.linen, CLOTH.olive, CLOTH.russet, '#8a7a5a', '#9a8f78', CLOTH.moss];

export const PANTS: readonly string[] = ['#6b4c33', '#55483c', '#7b6a4f', '#4d5a3c', '#5b4a63', '#3f4a5e', '#7a5a3a', '#605d58'];
export const BOOTS: readonly string[] = ['#4a3322', '#3b2a1e', '#5a4029', '#2f2620'];

export const STEEL = '#aeb7c1';
export const GOLD = '#e0b440';
export const LEATHER = '#8a5a35';
export const WOOD = '#9a6a3d';
export const STRAW = '#d9bb68';

/** Everything a role needs to pick distinct, matching looks for variant `v` of an id. */
export interface Cast {
  v: number;
  rand: Rng;
  skin: string;
  skinIdx: number;
  /** Natural hair colour for this skin tone. */
  hair: string;
  /** Cycles through `list` so that neighbouring variants differ; `salt` decorrelates two cycles of equal length. */
  pick<T>(list: readonly T[], salt?: number): T;
  /** A bright cloth colour; different `salt`s give different colours for the same variant. */
  cloth(salt?: number): string;
  drab(salt?: number): string;
  pants: string;
  boots: string;
}

export function castFor(id: string, v: number, rand: Rng): Cast {
  const h = hashString(id);
  const skinIdx = (v * 4 + (h % 9)) % 9;
  const choices = HAIR_BY_SKIN[skinIdx]!;
  const pick = <T,>(list: readonly T[], salt = 0): T => list[(v + salt + (h >>> 4)) % list.length]!;
  return {
    v,
    rand,
    skin: SKIN[skinIdx]!,
    skinIdx,
    hair: choices[(v * 3 + (h >>> 8)) % choices.length]!,
    pick,
    cloth: (salt = 0) => CLOTH_LIST[(v * 7 + salt * 5 + (h >>> 2)) % CLOTH_LIST.length]!,
    drab: (salt = 0) => DRAB[(v * 3 + salt * 5 + (h >>> 6)) % DRAB.length]!,
    pants: pick(PANTS, 3),
    boots: pick(BOOTS, 1),
  };
}

/** A skin tone chosen at random, for crowds. */
export function randomSkin(rand: Rng): { skin: string; hair: string } {
  const idx = rand.int(0, SKIN.length - 1);
  const choices = HAIR_BY_SKIN[idx]!;
  return { skin: SKIN[idx]!, hair: choices[rand.int(0, choices.length - 1)]! };
}

export function greyed(hair: string, amount = 0.6): string {
  return mix(hair, HAIR.grey, amount);
}
