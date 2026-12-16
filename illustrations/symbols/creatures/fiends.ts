import { defineSymbol } from '../../kit/define';
import { drawGiant, GIANT_SIZE } from '../../parts/creature-fiend-giant';
import { drawTreant, TREANT_SIZE } from '../../parts/creature-fiend-treant';
import { drawTroll, TROLL_SIZE } from '../../parts/creature-fiend-troll';

export default [
  defineSymbol({
    id: 'creature.giant',
    name: 'Giant',
    category: 'creatures',
    size: [...GIANT_SIZE],
    anchor: [0.5, 0.95],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 30,
    tags: ['giant', 'ogre', 'monster', 'cyclops'],
    draw({ ctx, rand, variant }) {
      drawGiant(ctx, rand, variant);
    },
  }),
  defineSymbol({
    id: 'creature.troll',
    name: 'Troll',
    category: 'creatures',
    size: [...TROLL_SIZE],
    anchor: [0.5, 0.95],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 31,
    tags: ['troll', 'ogre', 'monster', 'club'],
    draw({ ctx, rand, variant }) {
      drawTroll(ctx, rand, variant);
    },
  }),
  defineSymbol({
    id: 'creature.treant',
    name: 'Treant',
    category: 'creatures',
    size: [...TREANT_SIZE],
    anchor: [0.5, 0.94],
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: 4,
    order: 32,
    tags: ['treant', 'ent', 'tree', 'forest', 'guardian'],
    draw({ ctx, rand, variant }) {
      drawTreant(ctx, rand, variant);
    },
  }),
];
