import { defineSymbol } from '../../kit/define';
import { groundShadow } from '../../kit/draw';
import { STONES } from '../../parts/town-props';
import { figure } from '../../parts/town-props-figures';
import type { FigureKind } from '../../parts/town-props-figures';
import { equestrian } from '../../parts/town-props-horse';
import type { HorsePose, RiderKind } from '../../parts/town-props-horse';
import { pedestal } from '../../parts/town-props-stone';
import type { EmblemKind } from '../../parts/town-props-stone';

interface StatueSpec {
  kind: FigureKind;
  stone: string;
  cast: string;
  emblem: EmblemKind;
  ped: number;
  fig: number;
  moss: number;
  patina?: number;
}

const STATUES: readonly StatueSpec[] = [
  { kind: 'scholar', stone: STONES.gray, cast: '#b3a995', emblem: 'book', ped: 24, fig: 42, moss: 0.1 },
  { kind: 'queen', stone: STONES.warm, cast: '#d4cdbc', emblem: 'laurel', ped: 26, fig: 41, moss: 0 },
  { kind: 'monk', stone: STONES.cold, cast: '#98a0a6', emblem: 'cross', ped: 23, fig: 42, moss: 0.4 },
  { kind: 'soldier', stone: STONES.dark, cast: '#a39680', emblem: 'sword', ped: 26, fig: 35, moss: 0.2 },
  { kind: 'angel', stone: STONES.pale, cast: '#ddd7ca', emblem: 'star', ped: 28, fig: 40, moss: 0 },
  { kind: 'king', stone: STONES.slate, cast: '#93703f', emblem: 'crown', ped: 26, fig: 39, moss: 0, patina: 0.8 },
  { kind: 'hero', stone: STONES.gray, cast: '#868a8d', emblem: 'shield', ped: 25, fig: 36, moss: 0.7 },
];

interface HeroSpec {
  /** Horse pose, or `foot` for a hero standing on the plinth. */
  mode: HorsePose | 'foot';
  rider: RiderKind;
  foot?: FigureKind;
  stone: string;
  cast: string;
  cloth: string;
  emblem: EmblemKind;
  ped: number;
  steps: number;
  s: number;
  moss: number;
  patina?: number;
}

const HEROES: readonly HeroSpec[] = [
  { mode: 'walk', rider: 'knight', stone: STONES.gray, cast: '#9a7f4c', cloth: '#7d6a41', emblem: 'sword', ped: 31, steps: 2, s: 22, moss: 0.1, patina: 0.7 },
  { mode: 'rear', rider: 'knight', stone: STONES.slate, cast: '#ddd8cb', cloth: '#bfb9a9', emblem: 'laurel', ped: 31, steps: 2, s: 20, moss: 0 },
  { mode: 'walk', rider: 'banner', stone: STONES.warm, cast: '#c9a04a', cloth: '#a8372c', emblem: 'crown', ped: 31, steps: 2, s: 21, moss: 0 },
  { mode: 'walk', rider: 'commander', stone: STONES.cold, cast: '#6f6c5d', cloth: '#58564a', emblem: 'shield', ped: 31, steps: 2, s: 22, moss: 0.35, patina: 0.2 },
  { mode: 'foot', rider: 'none', foot: 'hero', stone: STONES.gray, cast: '#8e7549', cloth: '#7d6a41', emblem: 'sword', ped: 30, steps: 2, s: 40, moss: 0.1, patina: 0.8 },
  { mode: 'foot', rider: 'none', foot: 'hero', stone: STONES.pale, cast: '#d7d1c3', cloth: '#bfb9a9', emblem: 'star', ped: 30, steps: 2, s: 40, moss: 0.65 },
  { mode: 'walk', rider: 'knight', stone: STONES.dark, cast: '#a39d8d', cloth: '#8d8878', emblem: 'cross', ped: 31, steps: 2, s: 22, moss: 0.75 },
];

export default [
  defineSymbol({
    id: 'prop.statue.hero',
    name: 'Hero Statue',
    category: 'props',
    size: [70, 120],
    anchor: [0.5, 96 / 120],
    variants: HEROES.length,
    layer: 'object',
    order: 21,
    tags: ['statue', 'monument', 'hero', 'knight', 'horse', 'plinth', 'square'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => {
      const s = HEROES[variant % HEROES.length]!;
      const cx = 35;
      const cy = 96;
      groundShadow(ctx, cx + 4, cy + 3, 31, 10, 0.3);
      const top = pedestal(ctx, { cx, cy, a: 14, b: 14, h: s.ped, color: s.stone, rand, emblem: s.emblem, steps: s.steps });
      if (s.mode === 'foot') {
        figure(ctx, { kind: s.foot ?? 'hero', x: top[0], y: top[1] + 1, h: s.s, color: s.cast, rand, moss: s.moss, patina: s.patina });
      } else {
        equestrian(ctx, { x: top[0] - 1, y: top[1] + 1, s: s.s, color: s.cast, cloth: s.cloth, rand, pose: s.mode, rider: s.rider, moss: s.moss, patina: s.patina });
      }
    },
  }),
  defineSymbol({
    id: 'prop.statue',
    name: 'Statue',
    category: 'props',
    size: [46, 90],
    anchor: [0.5, 80 / 90],
    variants: STATUES.length,
    layer: 'object',
    order: 20,
    tags: ['statue', 'monument', 'pedestal', 'square'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => {
      const s = STATUES[variant % STATUES.length]!;
      const cx = 23;
      const cy = 80;
      groundShadow(ctx, cx + 3, cy + 2, 20, 8, 0.3);
      const top = pedestal(ctx, { cx, cy, a: 8, b: 8, h: s.ped, color: s.stone, rand, emblem: s.emblem, steps: 1 });
      figure(ctx, { kind: s.kind, x: top[0], y: top[1] + 1, h: s.fig, color: s.cast, rand, moss: s.moss, patina: s.patina });
    },
  }),
];
