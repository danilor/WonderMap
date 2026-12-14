import { defineSymbol } from '../../kit/define';
import type { SymbolDef } from '../../kit/types';
import { ROOF } from '../../parts/building';
import { STONES, type Stone } from '../../parts/town-fortify';
import type { BoxTop } from '../../parts/town-fortify-box';
import { CLOTH } from '../../parts/town-fortify-detail';
import { gatehouse, type Flank } from '../../parts/town-fortify-gatehouse';
import type { Mark } from '../../parts/town-fortify-towers';

interface HouseSpec {
  stone: Stone;
  block: { h: number; top: BoxTop; marks: Mark[] };
  flank: Flank;
  weather?: number;
}

const GATE_Y = 150;

const SOUTH: readonly HouseSpec[] = [
  {
    stone: STONES.grey,
    block: {
      h: 78,
      top: { kind: 'battlements', pole: CLOTH.red, poleLen: 22 },
      marks: [
        { kind: 'door', w: 30, h: 38, ring: 4, open: true, portcullis: 'up' },
        { kind: 'shield', z: 50, color: CLOTH.red, emblem: 'chevron', w: 14, h: 17 },
        { kind: 'banner', x: -24, z: 77, color: CLOTH.red, w: 9, h: 24 },
        { kind: 'banner', x: 24, z: 77, color: CLOTH.red, w: 9, h: 24 },
        { kind: 'torch', x: -23, z: 17 },
        { kind: 'torch', x: 23, z: 17 },
      ],
    },
    flank: {
      kind: 'round',
      r: 20,
      h: 92,
      top: { kind: 'cone', color: ROOF.slate, pattern: 'slate', height: 34, pennant: CLOTH.red, pennantLen: 16 },
      marks: [
        { kind: 'loop', theta: 0.3, z: 46 },
        { kind: 'loop', theta: -0.55, z: 62 },
        { kind: 'window', theta: 0.2, z: 70 },
      ],
    },
  },
  {
    stone: STONES.warm,
    block: {
      h: 76,
      top: { kind: 'battlements' },
      marks: [
        { kind: 'door', w: 30, h: 38, ring: 4, arch: 'pointed', gone: true, portcullis: 'down' },
        { kind: 'shield', z: 52, color: CLOTH.blue, emblem: 'cross', w: 14, h: 17 },
        { kind: 'loop', x: -24, z: 50, cross: true },
        { kind: 'loop', x: 24, z: 50, cross: true },
      ],
    },
    flank: {
      kind: 'round',
      r: 20,
      h: 94,
      top: { kind: 'cone', color: ROOF.red, pattern: 'tile', height: 34, pennant: CLOTH.gold, pennantLen: 16 },
      marks: [
        { kind: 'window', theta: 0, z: 48 },
        { kind: 'loop', theta: 0.6, z: 66 },
        { kind: 'loop', theta: -0.5, z: 30 },
      ],
    },
  },
  {
    stone: STONES.pale,
    block: {
      h: 74,
      top: { kind: 'battlements' },
      marks: [
        { kind: 'door', w: 30, h: 38, ring: 4, portcullis: 'up' },
        { kind: 'banner', x: -24, z: 73, color: CLOTH.blue, emblem: 'chevron', w: 10, h: 26 },
        { kind: 'banner', x: 24, z: 73, color: CLOTH.blue, emblem: 'chevron', w: 10, h: 26 },
        { kind: 'window', z: 54 },
      ],
    },
    flank: {
      kind: 'square',
      w: 38,
      d: 34,
      h: 90,
      top: { kind: 'hip', color: ROOF.teal, height: 32, pattern: 'tile', ridge: 8, pennant: CLOTH.green, pennantLen: 16 },
      marks: [
        { kind: 'loop', x: -6, z: 50 },
        { kind: 'loop', x: 7, z: 66 },
        { kind: 'window', x: -7, z: 22 },
      ],
    },
  },
  {
    stone: STONES.dark,
    block: {
      h: 80,
      top: { kind: 'battlements', brazier: true },
      marks: [
        { kind: 'moss', x: -14, w: 26, h: 20, count: 8 },
        { kind: 'ivy', x: 22, w: 22, h: 50, vines: 4 },
        { kind: 'door', w: 30, h: 38, ring: 4 },
        { kind: 'torch', x: -23, z: 17 },
        { kind: 'crack', x: 4, z: 78, len: 22 },
      ],
    },
    flank: {
      kind: 'round',
      r: 21,
      h: 96,
      top: { kind: 'ring', pole: CLOTH.purple, poleLen: 24 },
      marks: [
        { kind: 'loop', theta: 0.2, z: 50 },
        { kind: 'moss', theta: -0.5, w: 26, h: 22, count: 7 },
        { kind: 'loop', theta: -0.5, z: 70 },
      ],
    },
    weather: 0.7,
  },
  {
    stone: STONES.cool,
    block: {
      h: 78,
      top: { kind: 'battlements', turret: { color: ROOF.blue, pattern: 'slate' } },
      marks: [
        { kind: 'door', w: 30, h: 38, ring: 4, open: true, portcullis: 'down' },
        { kind: 'shield', z: 50, color: CLOTH.gold, trim: '#7a2a24', emblem: 'disc', w: 14, h: 17 },
        { kind: 'banner', x: -25, z: 77, color: CLOTH.green, emblem: 'stripe', w: 9, h: 22 },
        { kind: 'banner', x: 25, z: 77, color: CLOTH.green, emblem: 'stripe', w: 9, h: 22 },
      ],
    },
    flank: {
      kind: 'round',
      r: 19,
      h: 90,
      top: { kind: 'cone', color: ROOF.teal, pattern: 'tile', height: 36, ball: '#d7b24a', pennant: CLOTH.blue, pennantLen: 16 },
      marks: [
        { kind: 'loop', theta: 0.35, z: 44 },
        { kind: 'window', theta: -0.4, z: 62 },
        { kind: 'ivy', theta: 0.4, w: 18, h: 40, vines: 3 },
      ],
    },
  },
];

const gatehouseSouth = defineSymbol({
  id: 'wall.gatehouse',
  name: 'Gatehouse',
  category: 'walls',
  size: [170, 170],
  anchor: [0.5, GATE_Y / 170],
  variants: 5,
  order: 300,
  tags: ['gate', 'gatehouse', 'entrance', 'wall', 'town', 'castle', 'portcullis', 'fortification'],
  placement: 'land',
  draw({ ctx, rand, variant }) {
    const s = SOUTH[variant % SOUTH.length]!;
    gatehouse(ctx, {
      x: 85,
      y: GATE_Y,
      width: 170,
      stone: s.stone,
      rand,
      span: 51,
      block: { w: 72, d: 44, ...s.block },
      flank: s.flank,
      weather: s.weather,
    });
  },
});

export default [gatehouseSouth] satisfies SymbolDef[];
