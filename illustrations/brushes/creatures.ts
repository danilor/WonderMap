import { defineBrush } from '../kit/define';

/** Scatter brushes for the beasts and monsters of the wild. */
export default [
  defineBrush({
    id: 'creatures.beasts',
    name: 'Wild beasts',
    category: 'creatures',
    blurb: 'Wolf packs, bears and woolly mammoths',
    items: [
      { symbol: 'creature.wolves', weight: 4 },
      { symbol: 'creature.bear', weight: 3 },
      { symbol: 'creature.mammoth', weight: 1.5 },
    ],
    spacing: 150,
    scale: [0.8, 1.1],
    jitter: 0.7,
    order: 10,
  }),
  defineBrush({
    id: 'creatures.monsters',
    name: 'Monsters',
    category: 'creatures',
    blurb: 'Trolls, giants, treants, giant spiders and the odd hydra',
    items: [
      { symbol: 'creature.troll', weight: 3 },
      { symbol: 'creature.giant', weight: 2 },
      { symbol: 'creature.treant', weight: 2 },
      { symbol: 'creature.spider', weight: 2 },
      { symbol: 'creature.hydra', weight: 1 },
    ],
    spacing: 170,
    scale: [0.8, 1.1],
    jitter: 0.7,
    order: 20,
  }),
  defineBrush({
    id: 'creatures.legends',
    name: 'Legendary creatures',
    category: 'creatures',
    blurb: 'Dragons, griffins, phoenixes and unicorns',
    items: [
      { symbol: 'creature.dragon', weight: 2 },
      { symbol: 'creature.griffin', weight: 2 },
      { symbol: 'creature.phoenix', weight: 1 },
      { symbol: 'creature.unicorn', weight: 1.5 },
    ],
    spacing: 190,
    scale: [0.8, 1.1],
    jitter: 0.7,
    order: 30,
  }),
];
