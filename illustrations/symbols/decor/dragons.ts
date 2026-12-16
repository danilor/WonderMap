import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { DRAGON_SKINS } from '../../parts/dragon-skin';
import { drawSkyDragon } from '../../parts/sky-dragon';
import type { SkyDragon } from '../../parts/sky-dragon';

const SIZE: Vec2 = [192, 152];
/** Shoulders sit forward of the middle so the long tail still fits inside the box. */
const SHOULDERS: Vec2 = [122, 76];

const DRAGONS: readonly SkyDragon[] = [
  // Red dragon gliding with its wings level and an S-curved tail ending in a spade.
  {
    skin: DRAGON_SKINS.red,
    spine: [[-104, 7], [-86, -3], [-68, -8], [-52, -4], [-34, 2], [-16, 3], [0, 0], [14, -3], [30, -4]],
    bulk: 1,
    upper: { span: 68, sweep: 0, reach: 1, fingers: 4, scallop: 0.3 },
    lower: { span: 68, sweep: 0, reach: 1, fingers: 4, scallop: 0.3 },
    foreLegs: true,
    hindLeg: 4.4,
    tail: 'arrow',
    head: { horns: 'swept' },
  },
  // Green wyvern: lean bat wings, no forelegs, barbed tail.
  {
    skin: DRAGON_SKINS.green,
    spine: [[-102, -6], [-84, 2], [-66, 10], [-50, 10], [-34, 6], [-16, 3], [0, 0], [14, -2], [28, -2]],
    bulk: 0.9,
    upper: { span: 66, sweep: -0.28, reach: 0.95, fingers: 3, scallop: 0.34 },
    lower: { span: 66, sweep: -0.28, reach: 0.95, fingers: 3, scallop: 0.34 },
    foreLegs: false,
    hindLeg: 5,
    tail: 'barb',
    head: { horns: 'crest' },
  },
  // Frost dragon with wings raised mid-flap and translucent membranes.
  {
    skin: DRAGON_SKINS.frost,
    spine: [[-100, -4], [-82, 4], [-64, 8], [-48, 6], [-32, 2], [-16, 0], [0, 0], [14, 0], [30, 2]],
    bulk: 1,
    upper: { span: 68, sweep: 0.5, reach: 0.66, fingers: 4, scallop: 0.32 },
    lower: { span: 68, sweep: 0.5, reach: 0.66, fingers: 4, scallop: 0.32 },
    foreLegs: true,
    hindLeg: 4.4,
    tail: 'icicles',
    head: { horns: 'spikes', maw: DRAGON_SKINS.frost.glow },
    glow: false,
  },
  // Ember dragon banking into a turn: tail swung round, head turned to the lower side, glowing wing veins.
  {
    skin: DRAGON_SKINS.ember,
    spine: [[-90, 46], [-80, 32], [-64, 19], [-48, 10], [-30, 4], [-14, 0], [0, 0], [12, 4], [24, 10]],
    bulk: 1,
    upper: { span: 62, sweep: 0.25, reach: 0.62, fingers: 4, scallop: 0.3 },
    lower: { span: 66, sweep: -0.1, reach: 1, fingers: 4, scallop: 0.3 },
    foreLegs: true,
    hindLeg: 4.4,
    tail: 'barb',
    head: { horns: 'ram', maw: DRAGON_SKINS.ember.glow, glow: true },
    glow: true,
  },
  // Stocky gold dragon stooping with its wings swept far back.
  {
    skin: DRAGON_SKINS.gold,
    spine: [[-96, 0], [-80, 0], [-62, 0], [-46, 0], [-28, 0], [-12, 0], [0, 0], [14, 0], [28, 0]],
    bulk: 1.2,
    upper: { span: 64, sweep: -0.95, reach: 0.85, fingers: 4, scallop: 0.28 },
    lower: { span: 64, sweep: -0.95, reach: 0.85, fingers: 4, scallop: 0.28 },
    foreLegs: true,
    hindLeg: 5,
    tail: 'leaf',
    head: { horns: 'short' },
  },
];

/** Faces +x (the head points right) at rotation 0, like the ships and the birds. */
export default defineSymbol({
  id: 'decor.dragon',
  name: 'Flying Dragon',
  category: 'decor',
  size: SIZE,
  anchor: [0.5, 0.5],
  layer: 'air',
  placement: 'any',
  rotatable: true,
  variants: DRAGONS.length,
  tags: ['dragon', 'wyvern', 'drake', 'flying', 'beast', 'monster', 'sky', 'air', 'fantasy'],
  order: 22,
  draw: ({ ctx, variant }) => drawSkyDragon(ctx, SHOULDERS, DRAGONS[variant % DRAGONS.length]!),
});
