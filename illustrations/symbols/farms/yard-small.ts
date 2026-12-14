import { defineSymbol } from '../../kit/define';
import type { SymbolDef } from '../../kit/types';
import { drawApiary } from '../../parts/town-farm-apiary';
import type { ApiarySpec } from '../../parts/town-farm-apiary';
import { drawScarecrow } from '../../parts/town-farm-scarecrow';
import type { ScarecrowSpec } from '../../parts/town-farm-scarecrow';
import { drawTrough } from '../../parts/town-farm-trough';
import type { TroughSpec } from '../../parts/town-farm-trough';

const APIARIES: ApiarySpec[] = [
  { kind: 'skeps', wood: '#8a6a45', tint: ['#d8b866', '#c9a050', '#e3c97e'], lid: '#a8553a', blooms: ['#e86a8a', '#f0d34a', '#ffffff'], patch: '#7ca24a' },
  { kind: 'boxes', wood: '#8a6a45', tint: ['#f1ece0', '#9fc4d8', '#f0d98a'], lid: '#8a8f93', blooms: ['#f0d34a', '#e07a5a', '#ffffff'], patch: '#8aa84f' },
  { kind: 'boles', wood: '#a39b8c', tint: ['#d8b866'], lid: '#a8553a', blooms: ['#b07ac2', '#ffffff', '#f0d34a'], patch: '#74994a' },
  { kind: 'logs', wood: '#7b5a3a', tint: ['#7b5a3a'], lid: '#c4a45c', blooms: ['#e86a8a', '#f0d34a', '#ffffff'], patch: '#7ca24a' },
  { kind: 'meadow', wood: '#7a5a37', tint: ['#e8d9a0', '#c9594a', '#6d8aa0', '#f1ece0', '#7a9a5a'], lid: '#7c5a3c', blooms: ['#e86a8a', '#b07ac2', '#f0d34a'], patch: '#8aa84f' },
];

const beehives = defineSymbol({
  id: 'farm.beehives',
  category: 'farms',
  name: 'Beehives',
  tags: ['farm', 'bees', 'beehive', 'honey', 'apiary', 'skep', 'flowers'],
  order: 110,
  size: [72, 52],
  anchor: [0.5, 0.85],
  variants: APIARIES.length,
  placement: 'land',
  draw: ({ ctx, w, h, rand, variant }) => drawApiary(ctx, w, h, rand, APIARIES[variant]!),
});

const SCARECROWS: ScarecrowSpec[] = [
  { coat: '#4f6f94', patches: ['#c9594a', '#d8b866', '#6f8f45'], head: 'sack', hat: 'straw', hatColor: '#d8b866', dress: false, rattles: false, crows: [[12.5, 30.6, false, -1], [-13, 46, true, 1]] },
  { coat: '#7a5a3a', patches: ['#6f8f45', '#c9594a'], head: 'pumpkin', hat: 'floppy', hatColor: '#5b4a6a', dress: false, rattles: false, crows: [[-12.5, 30.2, false, 1], [12, 44, true, -1]] },
  { coat: '#3f4a56', patches: ['#d8b866', '#9a6a8a'], head: 'sack', hat: 'top', hatColor: '#2f2b33', dress: false, rattles: false, crows: [[12.5, 30.6, false, -1], [-13, 0, false, 1]] },
  { coat: '#9a4a5a', patches: ['#e7dcc0', '#6f8f45'], head: 'sack', hat: 'bonnet', hatColor: '#e9e0c8', dress: true, rattles: false, crows: [[-12.5, 30.2, false, 1], [12, 0, false, -1]] },
  { coat: '#6f7a55', patches: ['#d8b866', '#5b7a9a', '#c9594a'], head: 'bucket', hat: 'none', hatColor: '#9aa0a4', dress: false, rattles: true, crows: [[12.5, 30.6, false, -1], [-12, 0, false, 1], [-13, 42, true, 1]] },
];

const scarecrow = defineSymbol({
  id: 'farm.scarecrow',
  category: 'farms',
  name: 'Scarecrow',
  tags: ['farm', 'scarecrow', 'crows', 'field', 'straw'],
  order: 120,
  size: [42, 64],
  anchor: [0.5, 0.9],
  variants: SCARECROWS.length,
  placement: 'land',
  draw: ({ ctx, w, h, rand, variant }) => drawScarecrow(ctx, w, h, rand, SCARECROWS[variant]!),
});

const TROUGH_BASE = { legs: 0, pump: null, post: false, bucket: false } as const;

const TROUGHS: TroughSpec[] = [
  { ...TROUGH_BASE, a: 28, b: 10, h: 7.5, kind: 'planks', color: '#8a6a45', fill: 'water', pump: '#4f5a63', bucket: true },
  { ...TROUGH_BASE, a: 32, b: 11, h: 8.5, kind: 'stone', color: '#a39b8c', fill: 'water', post: true },
  { ...TROUGH_BASE, a: 28, b: 10, h: 7, legs: 6, kind: 'planks', color: '#7a5a37', fill: 'hay' },
  { ...TROUGH_BASE, a: 26, b: 11, h: 8.5, kind: 'stone', color: '#9a9283', fill: 'water', pump: '#4a6f4f', bucket: true },
  { ...TROUGH_BASE, a: 30, b: 10, h: 8, kind: 'planks', color: '#6b4a2b', fill: 'both', post: true },
];

const trough = defineSymbol({
  id: 'farm.trough',
  category: 'farms',
  name: 'Water Trough',
  tags: ['farm', 'trough', 'water', 'pump', 'animals', 'well', 'feed'],
  order: 130,
  size: [56, 38],
  anchor: [0.5, 0.8],
  variants: TROUGHS.length,
  placement: 'land',
  draw: ({ ctx, w, h, rand, variant }) => drawTrough(ctx, w, h, rand, TROUGHS[variant]!),
});

export default [beehives, scarecrow, trough] as SymbolDef[];
