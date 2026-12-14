import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng, SymbolDef } from '../../kit/types';
import { ROOF } from '../../parts/building';
import { STONES } from '../../parts/town-fortify';
import { CLOTH } from '../../parts/town-fortify-detail';
import { woodGate, type WoodGateOptions } from '../../parts/town-fortify-gate';
import { woodTower, type WoodTowerOptions } from '../../parts/town-fortify-timber';
import { WOODS } from '../../parts/town-fortify-wood';

type Painter = { ctx: Ctx2D; rand: Rng; variant: number };

const TOWER_BASE = 116;

type TowerSpec = Omit<WoodTowerOptions, 'x' | 'y' | 'rand'>;

const TOWERS: readonly TowerSpec[] = [
  { wood: WOODS.oak, body: 'palisade', roof: { color: ROOF.brown, ball: '#e0b64a', pennant: CLOTH.red }, ladder: 'left', bell: true },
  { wood: WOODS.grey, body: 'cabin', roof: { color: ROOF.slate, pattern: 'slate', ridge: 16 }, ladder: 'right', banner: CLOTH.blue },
  {
    wood: WOODS.oak,
    body: 'palisade',
    roof: { color: ROOF.thatch, pattern: 'plain', ridge: 8, pennant: CLOTH.gold },
    torch: true,
    plinth: {
      stone: STONES.grey,
      marks: [
        { kind: 'door', w: 10, h: 16, x: 7 },
        { kind: 'loop', z: 22, x: -9 },
        { kind: 'moss', w: 16, h: 12, count: 4, x: -10 },
      ],
    },
  },
  { wood: WOODS.dark, body: 'cabin', roof: { color: ROOF.thatch, pattern: 'plain', ridge: 18 }, ladder: 'left', torch: true, ivy: true },
  { wood: WOODS.pale, body: 'rails', roof: { color: ROOF.teal, ball: '#e0b64a', pennant: CLOTH.red }, ladder: 'right', banner: CLOTH.red, bell: true },
];

function drawTower({ ctx, rand, variant }: Painter): void {
  const spec = TOWERS[variant % TOWERS.length]!;
  woodTower(ctx, { x: 35, y: TOWER_BASE, rand, ...spec });
}

const tower = defineSymbol({
  id: 'wall.tower.wood',
  name: 'Wooden Watchtower',
  category: 'walls',
  size: [70, 124],
  anchor: [0.5, TOWER_BASE / 124],
  variants: TOWERS.length,
  order: 230,
  tags: ['tower', 'watchtower', 'wood', 'wooden', 'palisade', 'timber', 'wall', 'town', 'lookout'],
  placement: 'land',
  draw: drawTower,
});

const GATE_BASE = 74;

type GateSpec = Omit<WoodGateOptions, 'x' | 'y' | 'rand'>;

const GATES: readonly GateSpec[] = [
  { wood: WOODS.oak, leaves: 'closed', roof: { color: ROOF.brown }, brace: true, torch: true },
  { wood: WOODS.grey, leaves: 'closed', roof: { color: ROOF.slate, pattern: 'slate' }, lantern: true },
  { wood: WOODS.oak, leaves: 'open', roof: { color: ROOF.red, pattern: 'tile' }, lantern: true, banner: CLOTH.red },
  { wood: WOODS.dark, leaves: 'ajar', roof: { color: ROOF.thatch, pattern: 'plain', ridge: 28 }, ivy: true, banner: CLOTH.green },
  { wood: WOODS.pale, leaves: 'closed', roof: { color: ROOF.teal }, brace: true, banner: CLOTH.blue, torch: true },
];

function drawGate({ ctx, rand, variant }: Painter): void {
  const spec = GATES[variant % GATES.length]!;
  woodGate(ctx, { x: 45, y: GATE_BASE, rand, ...spec });
}

const gate = defineSymbol({
  id: 'wall.gate.wood',
  name: 'Wooden Gate',
  category: 'walls',
  size: [90, 80],
  anchor: [0.5, GATE_BASE / 80],
  variants: GATES.length,
  order: 320,
  tags: ['gate', 'wood', 'wooden', 'palisade', 'timber', 'door', 'wall', 'town', 'entrance'],
  placement: 'land',
  draw: drawGate,
});

export default [tower, gate] satisfies SymbolDef[];
