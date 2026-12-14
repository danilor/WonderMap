import { darken } from './town-people-ink';
import { CLOTH, GOLD } from './town-people-palette';
import type { Layer, PropSpec } from './town-people-types';

type Mark = Extract<Layer, { kind: 'tabard' }>['mark'];

/** The colours a company of soldiers wears: tabard, device and the shield that goes with them. */
export interface House {
  name: string;
  color: string;
  emblem: string;
  mark: Mark;
}

export const HOUSES: readonly House[] = [
  { name: 'red', color: CLOTH.madder, emblem: CLOTH.cream, mark: 'bar' },
  { name: 'blue', color: CLOTH.woad, emblem: CLOTH.cream, mark: 'chevron' },
  { name: 'green', color: CLOTH.forest, emblem: GOLD, mark: 'disc' },
  { name: 'black', color: '#34323c', emblem: CLOTH.saffron, mark: 'cross' },
  { name: 'gold', color: CLOTH.saffron, emblem: CLOTH.madder, mark: 'diamond' },
  { name: 'plum', color: CLOTH.plum, emblem: CLOTH.cream, mark: 'cross' },
  { name: 'white', color: CLOTH.cream, emblem: CLOTH.madder, mark: 'cross' },
  { name: 'teal', color: CLOTH.teal, emblem: CLOTH.cream, mark: 'bar' },
  { name: 'orange', color: CLOTH.orange, emblem: '#34323c', mark: 'chevron' },
  { name: 'wine', color: CLOTH.burgundy, emblem: GOLD, mark: 'diamond' },
];

export const tabardOf = (h: House): Layer => ({ kind: 'tabard', color: h.color, emblem: h.emblem, mark: h.mark });

/** Paints a company's colours on what its soldiers hold: the pennon, the shield's face and its rim. */
export function heraldic(items: readonly PropSpec[] | undefined, h: House): PropSpec[] | undefined {
  return items?.map((p) => {
    if (p.kind === 'spear') return { ...p, accent: h.color };
    if (p.kind === 'shield') return { ...p, color: h.color, accent: h.emblem };
    if (p.kind === 'kite') return { ...p, color: h.color, accent: h.emblem };
    return p;
  });
}

export const MAIL = ['#9aa3ad', '#8a929c', '#a39a86', '#7f8791'];
export const hoseOf = (h: House): string => darken(h.color, 0.45);
