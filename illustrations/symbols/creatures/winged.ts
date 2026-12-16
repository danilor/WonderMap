import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { drawGriffin } from '../../parts/creature-wing-griffin';
import type { GriffinLook, GriffinPose } from '../../parts/creature-wing-griffin';
import { drawGroundDragon } from '../../parts/creature-wing-dragon';
import type { GroundDragon } from '../../parts/creature-wing-dragon';
import { DRAGON_SKINS } from '../../parts/dragon-skin';
import type { DragonSkin } from '../../parts/dragon-skin';
import { drawPhoenix, fan } from '../../parts/creature-wing-phoenix';
import type { PhoenixLook, PhoenixPose } from '../../parts/creature-wing-phoenix';

const DRAGON_SIZE: Vec2 = [188, 146];
const DRAGON_ANCHOR: Vec2 = [0.5, 0.95];
/** The ember skin lightened so the shapes of the limbs still read. */
const ANCIENT: DragonSkin = { ...DRAGON_SKINS.ember, body: '#4c4766', bone: '#382f46' };

const DRAGONS: readonly GroundDragon[] = [
  // Green wyvern perched on a boulder, its bat wings half open.
  {
    skin: DRAGON_SKINS.green,
    spine: [[-86, 14], [-72, 2], [-58, -12], [-46, -26], [-32, -38], [-14, -46], [4, -52], [18, -64], [26, -80], [38, -94]],
    torso: [0.42, 0.7],
    girth: 30,
    tail: 'barb',
    spikes: 0.8,
    legs: [
      { kind: 'hind', root: [-32, -34], foot: [-30, -4], far: true },
      { kind: 'hind', root: [-32, -34], foot: [-12, -4] },
    ],
    wings: [
      { shoulder: [24, -60], wrist: [26, -102], tips: [[2, -116], [-16, -102], [-20, -80]], hip: [-4, -58], far: true },
      { shoulder: [18, -58], wrist: [4, -100], tips: [[-24, -108], [-44, -92], [-48, -70]], hip: [-20, -54] },
    ],
    head: { size: 0.9, open: 0.15, horns: 'crest' },
    headTilt: 0.5,
    perch: 24,
  },
  // Red dragon prowling low with its wings half raised.
  {
    skin: DRAGON_SKINS.red,
    spine: [[-90, -52], [-76, -28], [-56, -18], [-34, -32], [-14, -50], [10, -54], [32, -52], [48, -62], [58, -80], [70, -96]],
    torso: [0.42, 0.72],
    girth: 36,
    tail: 'arrow',
    spikes: 1,
    legs: [
      { kind: 'hind', root: [-22, -40], foot: [-36, -4], far: true },
      { kind: 'fore', root: [36, -38], foot: [26, -4], far: true },
      { kind: 'hind', root: [-24, -40], foot: [-4, -4] },
      { kind: 'fore', root: [34, -38], foot: [50, -4] },
    ],
    wings: [
      { shoulder: [30, -64], wrist: [28, -116], tips: [[-6, -132], [-28, -118], [-34, -96], [-22, -74]], hip: [-8, -62], far: true },
      { shoulder: [22, -64], wrist: [8, -116], tips: [[-36, -124], [-58, -104], [-64, -82], [-50, -64]], hip: [-24, -60] },
    ],
    head: { size: 0.95, open: 0.25, horns: 'swept' },
    headTilt: 0.9,
  },
  // Frost dragon rearing on its hind legs to roar.
  {
    skin: DRAGON_SKINS.frost,
    spine: [[-82, -6], [-64, -3], [-48, -8], [-38, -22], [-30, -40], [-22, -60], [-12, -80], [0, -96], [12, -108], [26, -114], [38, -116]],
    torso: [0.4, 0.74],
    girth: 38,
    tail: 'icicles',
    spikes: 1,
    legs: [
      { kind: 'hind', root: [-28, -44], foot: [-22, -4], far: true },
      { kind: 'fore', root: [2, -84], foot: [30, -102], toes: -0.5, bend: 1, bulk: 1.1, far: true },
      { kind: 'hind', root: [-30, -44], foot: [-4, -4] },
      { kind: 'fore', root: [0, -88], foot: [38, -84], toes: -0.7, bend: 1, bulk: 1.1 },
    ],
    wings: [
      { shoulder: [0, -94], wrist: [-14, -130], tips: [[-54, -136], [-74, -118], [-74, -96], [-56, -78]], hip: [-26, -72], far: true },
      { shoulder: [-4, -92], wrist: [-34, -128], tips: [[-78, -126], [-90, -104], [-86, -82], [-66, -66]], hip: [-34, -66] },
    ],
    head: { size: 0.95, open: 0.6, horns: 'spikes' },
    headTilt: -0.15,
  },
  // Ancient dark dragon sitting upright with its wings folded and its tail wound round its feet.
  {
    skin: ANCIENT,
    spine: [[62, -16], [44, -8], [22, -3], [-4, -3], [-30, -4], [-54, -8], [-66, -22], [-58, -40], [-40, -56], [-22, -72], [-8, -88], [8, -100], [22, -106], [36, -110]],
    torso: [0.6, 0.84],
    girth: 38,
    tail: 'barb',
    spikes: 1.1,
    legs: [
      { kind: 'hind', root: [-28, -32], foot: [26, -4], far: true },
      { kind: 'fore', root: [8, -70], foot: [40, -4], far: true },
      { kind: 'hind', root: [-30, -32], foot: [12, -4] },
      { kind: 'fore', root: [4, -72], foot: [22, -4] },
    ],
    wings: [
      { shoulder: [-8, -90], wrist: [2, -122], tips: [[-56, -98], [-58, -84], [-50, -72]], hip: [-44, -64], far: true, folded: true },
      { shoulder: [-12, -90], wrist: [-4, -122], tips: [[-60, -96], [-62, -82], [-54, -70]], hip: [-48, -62], folded: true },
    ],
    head: { size: 1, open: 0.1, horns: 'ram' },
    headTilt: 0.2,
  },
  // Gold dragon flaring its wings wide in a threat display.
  {
    skin: DRAGON_SKINS.gold,
    spine: [[-92, -34], [-78, -20], [-60, -24], [-42, -42], [-24, -56], [0, -60], [24, -58], [42, -60], [56, -66], [68, -72]],
    torso: [0.4, 0.7],
    girth: 38,
    tail: 'leaf',
    spikes: 1.2,
    legs: [
      { kind: 'hind', root: [-30, -46], foot: [-40, -4], far: true },
      { kind: 'fore', root: [30, -44], foot: [22, -4], far: true },
      { kind: 'hind', root: [-30, -46], foot: [-12, -4] },
      { kind: 'fore', root: [28, -44], foot: [48, -4] },
    ],
    wings: [
      { shoulder: [24, -70], wrist: [38, -116], tips: [[70, -130], [88, -108], [84, -88], [66, -72]], hip: [40, -66], far: true },
      { shoulder: [14, -70], wrist: [-8, -122], tips: [[-52, -132], [-76, -110], [-80, -86], [-62, -66]], hip: [-30, -62] },
    ],
    head: { size: 1, open: 0.7, horns: 'swept' },
    headTilt: 0.5,
  },
];

const GRIFFIN_SIZE: Vec2 = [148, 126];
const GRIFFIN_ANCHOR: Vec2 = [0.5, 0.9];

const GOLDEN: GriffinLook = {
  fur: '#d4a24e',
  belly: '#ecd495',
  feather: '#b9792f',
  head: '#f4ead0',
  tuft: '#8a4f1e',
  beak: '#f2b93a',
  eye: '#ffd84a',
  talon: '#e9b93c',
  claw: '#4a3a2a',
  wing: { flight: ['#d9a95a', '#b27a35', '#5a3a1c'], covert: '#e2b565', lead: '#cf9a47', point: 0.35 },
};

const SILVER: GriffinLook = {
  fur: '#e3dfd6',
  belly: '#f6f2e8',
  feather: '#c3cadb',
  head: '#fbfbf7',
  tuft: '#8591b3',
  beak: '#ecc45a',
  eye: '#9fe0ff',
  talon: '#ecd27e',
  claw: '#5a5a68',
  wing: { flight: ['#f2f4fa', '#bcc5db', '#6f7ca0'], covert: '#e1e6f1', lead: '#cdd5e6', point: 0.35 },
};

const SHADOW: GriffinLook = {
  fur: '#6a5240',
  belly: '#8a6c52',
  feather: '#463648',
  head: '#52423c',
  tuft: '#8a5a48',
  beak: '#d2a94a',
  eye: '#ff9a30',
  talon: '#c29a40',
  claw: '#2a2015',
  wing: { flight: ['#7a6078', '#4a3a55', '#221a2c'], covert: '#5e4a62', lead: '#46364a', point: 0.35 },
};

const STORM: GriffinLook = {
  fur: '#8296ab',
  belly: '#d7dfe4',
  feather: '#5b708f',
  head: '#e9eef1',
  tuft: '#3a4e6e',
  beak: '#e8bb4c',
  eye: '#ffe05a',
  talon: '#dab653',
  claw: '#35384a',
  wing: { flight: ['#8aa0c2', '#546c96', '#27344f'], covert: '#7389ac', lead: '#5b708f', point: 0.35 },
};

const GRIFFINS: readonly GriffinPose[] = [
  // Golden griffin standing proud with its wings folded and one talon raised.
  {
    look: GOLDEN,
    spine: [[-52, -48], [-36, -52], [-16, -52], [2, -52], [16, -58], [26, -70], [32, -84]],
    neck: 0.6,
    girth: 29,
    legs: [
      { kind: 'hind', root: [-42, -46], foot: [-52, -6], far: true },
      { kind: 'fore', root: [16, -46], foot: [24, -6], far: true },
      { kind: 'hind', root: [-42, -46], foot: [-28, -6] },
      { kind: 'fore', root: [14, -46], foot: [44, -32], toes: 0.9, bend: -1 },
    ],
    wings: [{ wing: { shoulder: [-14, -66], wrist: [14, -86], outer: [2.95, 74], mid: [2.7, 62], inner: [2.05, 28], bow: 0.1 } }],
    tail: [[-52, -48], [-62, -46], [-68, -54], [-66, -68], [-58, -78]],
    head: { size: 1.12, open: 0, crest: 'swept' },
    headTilt: 1.25,
  },
  // Silver griffin rearing on its hind legs with both wings thrown back.
  {
    look: SILVER,
    spine: [[-46, -34], [-32, -42], [-16, -52], [-2, -62], [10, -72], [20, -82], [28, -90]],
    neck: 0.6,
    girth: 29,
    legs: [
      { kind: 'hind', root: [-44, -36], foot: [-56, -6], far: true },
      { kind: 'fore', root: [14, -64], foot: [46, -74], toes: -0.2, bend: -1, far: true },
      { kind: 'hind', root: [-42, -36], foot: [-30, -6] },
      { kind: 'fore', root: [10, -62], foot: [48, -54], toes: 0.3, bend: -1 },
    ],
    wings: [
      { wing: { shoulder: [-8, -66], wrist: [-8, -86], outer: [3.85, 44], mid: [3.4, 50], inner: [2.95, 32], bow: 0.08 }, far: true },
      { wing: { shoulder: [-4, -62], wrist: [2, -84], outer: [3.7, 52], mid: [3.2, 54], inner: [2.75, 34], bow: 0.08 } },
    ],
    tail: [[-46, -34], [-58, -30], [-68, -38], [-70, -52], [-64, -62]],
    head: { size: 1.1, open: 0.32, crest: 'swept' },
    headTilt: 0.8,
  },
  // Dark griffin crouched low to pounce, beak open and wings half raised.
  {
    look: SHADOW,
    spine: [[-50, -46], [-36, -42], [-20, -36], [-4, -32], [12, -32], [26, -38], [38, -46]],
    neck: 0.62,
    girth: 28,
    legs: [
      { kind: 'hind', root: [-44, -40], foot: [-50, -6], far: true },
      { kind: 'fore', root: [14, -30], foot: [44, -8], toes: 0.3, bend: -1, far: true },
      { kind: 'hind', root: [-42, -40], foot: [-26, -6] },
      { kind: 'fore', root: [12, -30], foot: [52, -14], toes: 0.4, bend: -1 },
    ],
    wings: [
      { wing: { shoulder: [-14, -48], wrist: [-24, -70], outer: [3.75, 44], mid: [3.4, 46], inner: [3.0, 30], bow: 0.08 }, far: true },
      { wing: { shoulder: [-6, -46], wrist: [-14, -68], outer: [3.55, 48], mid: [3.2, 52], inner: [2.85, 34], bow: 0.08 } },
    ],
    tail: [[-50, -46], [-62, -54], [-70, -70], [-68, -88], [-58, -98]],
    head: { size: 1.1, open: 0.34, crest: 'tufts' },
    headTilt: 0.45,
  },
  // Storm-blue griffin striding forward with its wings half spread and its head lowered.
  {
    look: STORM,
    spine: [[-52, -50], [-36, -54], [-16, -54], [2, -54], [18, -58], [32, -62], [42, -64]],
    neck: 0.62,
    girth: 29,
    legs: [
      { kind: 'hind', root: [-42, -48], foot: [-58, -8], far: true },
      { kind: 'fore', root: [16, -46], foot: [20, -6], far: true },
      { kind: 'hind', root: [-40, -48], foot: [-24, -6] },
      { kind: 'fore', root: [14, -46], foot: [48, -10], toes: 0.5, bend: -1 },
    ],
    wings: [
      { wing: { shoulder: [-14, -68], wrist: [-24, -86], outer: [3.8, 46], mid: [3.4, 50], inner: [2.95, 32], bow: 0.08 }, far: true },
      { wing: { shoulder: [-6, -66], wrist: [-14, -84], outer: [3.65, 50], mid: [3.25, 54], inner: [2.8, 36], bow: 0.08 } },
    ],
    tail: [[-52, -50], [-64, -46], [-72, -52], [-72, -64], [-66, -72]],
    head: { size: 1.1, open: 0, crest: 'swept' },
    headTilt: 0.6,
  },
];

const PHOENIX_SIZE: Vec2 = [152, 136];
/** The body sits a little ahead of the middle so that the long tail stays inside the box. */
const PHOENIX_SHIFT = 6;

const FIRE: PhoenixLook = {
  body: ['#ffd96a', '#f58a22', '#c8381a'],
  core: '#fff2b0',
  ink: '#5a1a0c',
  beak: '#ffcf3d',
  eye: '#3a0e08',
  glow: '#ffa63a',
  wing: { flight: ['#a8231a', '#e8541c', '#ff9a2a', '#ffd95a'], covert: '#f07a24', lead: '#d9451c', point: 0.75 },
  flame: { streamer: ['#ffe58a', '#ffb02e', '#ff6a1a', '#d92b1a'], core: '#fff4b8', edge: '#8a2410' },
};

const CRIMSON: PhoenixLook = {
  body: ['#ff9a6a', '#e8381e', '#9c1a2a'],
  core: '#ffe2a0',
  ink: '#4a1018',
  beak: '#ffc23d',
  eye: '#2a0a0a',
  glow: '#ff5a3a',
  wing: { flight: ['#7a1226', '#d02a22', '#ff7a2a', '#ffc94a'], covert: '#e8421e', lead: '#b02420', point: 0.75 },
  flame: { streamer: ['#ffe0a0', '#ff8a3a', '#e8381e', '#8a1a3a'], core: '#ffeab0', edge: '#6a1424' },
};

const FROST: PhoenixLook = {
  body: ['#f0fbff', '#9fd8f6', '#4f93d6'],
  core: '#ffffff',
  ink: '#1c3566',
  beak: '#f6e6a8',
  eye: '#0c2250',
  glow: '#8fdcff',
  wing: { flight: ['#2a5aa8', '#4a9ee0', '#a8e4ff', '#ffffff'], covert: '#7ac4f0', lead: '#3a74c0', point: 0.75 },
  flame: { streamer: ['#ffffff', '#bdeeff', '#6cc4f2', '#3a78d0'], core: '#ffffff', edge: '#1f4a86' },
  star: true,
};

const SUN: PhoenixLook = {
  body: ['#fff3b8', '#f5c43a', '#c98a1a'],
  core: '#ffffff',
  ink: '#5a3a0c',
  beak: '#f0782a',
  eye: '#5a1a0a',
  glow: '#ffe27a',
  wing: { flight: ['#b8741a', '#f0b030', '#ffe070', '#fffbe0'], covert: '#f6c444', lead: '#d08a20', point: 0.75 },
  flame: { streamer: ['#fffbe0', '#ffe27a', '#ffb92e', '#d98410'], core: '#ffffff', edge: '#8a5210' },
};

const PHOENIXES: readonly PhoenixPose[] = [
  // Classic firebird gliding with its wings spread and five plumes streaming behind.
  {
    look: FIRE,
    upper: { wrist: [14, 33], outer: [0.28, 30], mid: [0.88, 38], inner: [1.38, 28], bow: 0.08 },
    tail: fan([[-0.36, 44, 11, 3.5], [-0.18, 54, 12.5, -4], [0, 60, 13.5, 4.5], [0.18, 54, 12.5, -4], [0.36, 44, 11, 3.5]]),
    glow: 66,
    embers: 7,
  },
  // Crimson bird with its wings thrown forward and up, a swaying fan of flame behind it and embers drifting off.
  {
    look: CRIMSON,
    upper: { wrist: [30, 24], outer: [-0.55, 28], mid: [0.1, 36], inner: [0.85, 30], bow: 0.12 },
    tail: fan([[-0.5, 40, 10, 5], [-0.25, 52, 11.5, -5], [0, 62, 13, 6], [0.25, 52, 11.5, -5], [0.5, 40, 10, 5]], 0.1),
    turn: -0.2,
    glow: 70,
    embers: 12,
  },
  // Ice-blue bird stooping with its wings swept back like blades and three long glittering ribbons.
  {
    look: FROST,
    upper: { wrist: [-2, 24], outer: [1, 34], mid: [1.35, 46], inner: [1.5, 34], bow: 0.04 },
    tail: fan([[-0.22, 58, 9, 7], [0.04, 66, 10.5, -7], [0.28, 56, 9, 7]]),
    glow: 64,
    embers: 9,
  },
  // Golden sun bird banking into a turn, one wing foreshortened and a lush seven-plume tail curling away.
  {
    look: SUN,
    upper: { wrist: [18, 38], outer: [0.15, 32], mid: [0.7, 42], inner: [1.3, 32], bow: 0.08 },
    lower: { wrist: [6, 14], outer: [0.7, 24], mid: [1.15, 26], inner: [1.5, 22], bow: 0.08 },
    tail: fan([[-0.5, 34, 9, 3], [-0.34, 46, 10, -4], [-0.16, 62, 11.5, 4.5], [0.02, 54, 12, -4.5], [0.2, 64, 11.5, 4.5], [0.38, 46, 10, -4], [0.54, 34, 9, 3]], 0.3),
    turn: 0.3,
    glow: 70,
    embers: 8,
  },
];

export default [
  defineSymbol({
    id: 'creature.dragon',
    name: 'Dragon',
    category: 'creatures',
    size: DRAGON_SIZE,
    anchor: DRAGON_ANCHOR,
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: DRAGONS.length,
    order: 20,
    tags: ['dragon', 'wyvern', 'drake', 'beast', 'monster', 'winged', 'fantasy'],
    draw({ ctx, w, h, variant }) {
      ctx.save();
      ctx.translate(w * DRAGON_ANCHOR[0], h * DRAGON_ANCHOR[1]);
      drawGroundDragon(ctx, DRAGONS[variant % DRAGONS.length]!);
      ctx.restore();
    },
  }),
  defineSymbol({
    id: 'creature.griffin',
    name: 'Griffin',
    category: 'creatures',
    size: GRIFFIN_SIZE,
    anchor: GRIFFIN_ANCHOR,
    layer: 'object',
    placement: 'land',
    rotatable: false,
    variants: GRIFFINS.length,
    order: 21,
    tags: ['griffin', 'gryphon', 'winged', 'beast', 'eagle', 'lion', 'fantasy'],
    draw({ ctx, w, h, rand, variant }) {
      ctx.save();
      ctx.translate(w * GRIFFIN_ANCHOR[0], h * GRIFFIN_ANCHOR[1]);
      drawGriffin(ctx, GRIFFINS[variant % GRIFFINS.length]!, rand);
      ctx.restore();
    },
  }),
  defineSymbol({
    id: 'creature.phoenix',
    name: 'Phoenix',
    category: 'creatures',
    size: PHOENIX_SIZE,
    anchor: [0.5, 0.5],
    layer: 'air',
    placement: 'any',
    rotatable: true,
    variants: PHOENIXES.length,
    order: 22,
    tags: ['phoenix', 'firebird', 'fire', 'bird', 'flying', 'winged', 'sky', 'air', 'fantasy'],
    draw({ ctx, w, h, rand, variant }) {
      ctx.save();
      ctx.translate(w / 2 + PHOENIX_SHIFT, h / 2);
      drawPhoenix(ctx, PHOENIXES[variant % PHOENIXES.length]!, rand);
      ctx.restore();
    },
  }),
];
