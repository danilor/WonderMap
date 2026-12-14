import { defineSymbol } from '../../kit/define';
import type { DrawContext } from '../../kit/types';
import {
  APPLE, APPLE_VARIANTS, BIRCH, BIRCH_VARIANTS, CHERRY, CHERRY_VARIANTS, LINDEN, LINDEN_VARIANTS, OAK, OAK_VARIANTS, POPLAR, POPLAR_VARIANTS, WILLOW_VARIANTS,
} from '../../parts/town-garden-broadleaf';
import { drawSpecies, type Species, type Variant } from '../../parts/town-garden-species';
import { PINE_VARIANTS, drawPineTree } from '../../parts/town-garden-pine';
import { FIR_VARIANTS, drawFirTree } from '../../parts/town-garden-fir';
import { CYPRESS_VARIANTS, drawCypress } from '../../parts/town-garden-cypress';
import { drawWillowTree } from '../../parts/town-garden-willow';

interface Tree {
  id: string;
  name: string;
  size: [number, number];
  order: number;
  tags: string[];
  variants: number;
  draw: (d: DrawContext) => void;
}

const tree = (t: Tree) =>
  defineSymbol({
    id: `town.tree.${t.id}`,
    name: t.name,
    category: 'gardens',
    size: t.size,
    anchor: [0.5, 0.94],
    order: t.order,
    tags: ['tree', 'town', ...t.tags],
    placement: 'land',
    variants: t.variants,
    draw: t.draw,
  });

interface Broadleaf extends Omit<Tree, 'variants' | 'draw'> {
  species: Species;
  list: readonly Variant[];
}

const broadleaf = ({ species, list, ...t }: Broadleaf) =>
  tree({ ...t, variants: list.length, draw: ({ ctx, w, h, rand, variant }) => drawSpecies(ctx, rand, species, list[variant]!, w, h) });

export default [
  broadleaf({ id: 'oak', name: 'Oak', size: [108, 130], order: 10, tags: ['oak', 'shade', 'park'], species: OAK, list: OAK_VARIANTS }),
  broadleaf({ id: 'linden', name: 'Linden', size: [96, 134], order: 20, tags: ['linden', 'avenue', 'street'], species: LINDEN, list: LINDEN_VARIANTS }),
  tree({
    id: 'willow',
    name: 'Willow',
    size: [112, 132],
    order: 30,
    tags: ['willow', 'weeping', 'pond'],
    variants: WILLOW_VARIANTS.length,
    draw: ({ ctx, w, h, rand, variant }) => drawWillowTree(ctx, rand, WILLOW_VARIANTS[variant]!, w, h),
  }),
  broadleaf({ id: 'poplar', name: 'Poplar', size: [50, 150], order: 40, tags: ['poplar', 'tall', 'avenue'], species: POPLAR, list: POPLAR_VARIANTS }),
  tree({
    id: 'cypress',
    name: 'Cypress',
    size: [44, 140],
    order: 50,
    tags: ['cypress', 'dark', 'narrow', 'evergreen', 'cemetery'],
    variants: CYPRESS_VARIANTS.length,
    draw: ({ ctx, w, h, rand, variant }) => drawCypress(ctx, rand, CYPRESS_VARIANTS[variant]!, w, h),
  }),
  broadleaf({ id: 'apple', name: 'Apple tree', size: [100, 112], order: 60, tags: ['apple', 'orchard', 'fruit', 'blossom'], species: APPLE, list: APPLE_VARIANTS }),
  broadleaf({ id: 'cherry', name: 'Cherry tree', size: [100, 120], order: 70, tags: ['cherry', 'orchard', 'blossom', 'fruit'], species: CHERRY, list: CHERRY_VARIANTS }),
  broadleaf({ id: 'birch', name: 'Birch', size: [70, 134], order: 80, tags: ['birch', 'white', 'light'], species: BIRCH, list: BIRCH_VARIANTS }),
  tree({
    id: 'pine',
    name: 'Pine',
    size: [80, 140],
    order: 100,
    tags: ['pine', 'conifer', 'evergreen'],
    variants: PINE_VARIANTS.length,
    draw: ({ ctx, w, h, rand, variant }) => drawPineTree(ctx, rand, PINE_VARIANTS[variant]!, w, h),
  }),
  tree({
    id: 'fir.snowy',
    name: 'Snowy fir',
    size: [76, 136],
    order: 110,
    tags: ['fir', 'snow', 'winter', 'conifer', 'evergreen', 'cold'],
    variants: FIR_VARIANTS.length,
    draw: ({ ctx, w, h, rand, variant }) => drawFirTree(ctx, rand, FIR_VARIANTS[variant]!, w, h),
  }),
];

