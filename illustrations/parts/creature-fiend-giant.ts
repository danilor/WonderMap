import { groundShadow } from '../kit/draw';
import type { Bounds } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { drawBrute } from './creature-fiend-brute';
import type { Build, Outfit, Pose, Props } from './creature-fiend-brute';
import type { HeadLook } from './creature-fiend-face';
import { INK } from './creature-fiend-paint';
import { drawAxe, drawClub } from './creature-fiend-props';
import { drawSlab, rockMarks } from './creature-fiend-rock';
import { drawRoundTree, FOLIAGE } from './tree';

/** The giant: a tall, shaggy brute with a big prop. Variants change skin, pose, clothes and what it carries. */

export const GIANT_SIZE = [120, 160] as const;

const BUILD: Build = {
  thigh: 30,
  shin: 30,
  upper: 29,
  fore: 28,
  legW: [28, 25, 19, 19, 13],
  armW: [18, 17, 12, 13, 10],
  torsoW: [20, 50, 42, 38],
  foot: 30,
  fist: 8.5,
  head: 15.5,
};

const MOSS = '#6f9d42';

type Gear = 'club' | 'axe' | 'boulder' | 'rock';

interface GiantLook {
  gear: Gear;
  skin: string;
  head: HeadLook;
  outfit: Outfit;
  pose: Pose;
  build?: Partial<Build>;
  /** The skin is rock: faceted and cracked. */
  rocky?: boolean;
}

const LOOKS: readonly GiantLook[] = [
  {
    gear: 'club',
    skin: '#8d9c6a',
    head: { skin: '#8d9c6a', hair: '#6b4426', beard: { color: '#6b4426', length: 0.7 }, warts: 1 },
    outfit: { cloth: '#8a6a43', belt: '#4b3522', mantle: '#c2b08a', wraps: '#a98a5a' },
    pose: {
      hip: [58, 88],
      chest: [60, 60],
      head: [70, 28],
      belly: 3,
      ankleFar: [88, 142],
      ankleNear: [46, 144],
      wristFar: [98, 98],
      wristNear: [63, 70],
      bendLegs: -1,
      bendFar: -1,
      bendNear: 1,
    },
  },
  {
    gear: 'axe',
    skin: '#8db3d8',
    head: { skin: '#8db3d8', hair: '#e9f1f6', beard: { color: '#f4f8fa', length: 1.4 }, tusks: 0, iris: '#5fc4ee', crown: '#bfe6f6' },
    outfit: { cloth: '#c7d3de', belt: '#3f4f66', fur: true, mantle: '#eef2f6', wraps: '#8aa4bd' },
    pose: {
      hip: [52, 88],
      chest: [54, 60],
      head: [63, 28],
      belly: 3,
      ankleFar: [80, 142],
      ankleNear: [40, 144],
      wristFar: [97, 88],
      wristNear: [26, 90],
      bendLegs: -1,
      bendFar: -1,
      bendNear: 1,
    },
  },
  {
    gear: 'boulder',
    skin: '#c49a6c',
    head: { skin: '#c49a6c', hair: '#3b2a22', cyclops: true, roar: true, tusks: 0, nose: 1.2, warts: 2, iris: '#4f9a52' },
    outfit: { cloth: '#6d7a8c', belt: '#3b2c20', wraps: '#caa66c', strap: '#6b4a2a' },
    pose: {
      hip: [58, 88],
      chest: [59, 61],
      head: [70, 31],
      belly: 4,
      ankleFar: [86, 142],
      ankleNear: [44, 144],
      wristFar: [105, 38],
      wristNear: [31, 54],
      bendLegs: -1,
      bendFar: 1,
      bendNear: -1,
    },
  },
  {
    gear: 'rock',
    skin: '#9a9c94',
    rocky: true,
    head: { skin: '#9a9c94', hair: MOSS, beard: { color: '#c9d19a', length: 0.6 }, tusks: 0, nose: 1.15, iris: '#d9a73a' },
    outfit: { cloth: '#5f7f45', belt: '#4a4a45', fur: true },
    build: { legW: [31, 28, 21, 21, 15], armW: [21, 20, 14, 15, 12], torsoW: [24, 56, 50, 44], fist: 10.5, head: 16 },
    pose: {
      hip: [58, 90],
      chest: [62, 62],
      head: [75, 33],
      belly: 5,
      ankleFar: [88, 144],
      ankleNear: [42, 144],
      wristFar: [96, 108],
      wristNear: [46, 110],
      bendLegs: -1,
      bendFar: 1,
      bendNear: 1,
    },
  },
];

const GEAR: Record<Gear, (ctx: Ctx2D, rand: Rng, look: GiantLook) => Props> = {
  club: (ctx, rand, look) => ({
    nearHand: () => drawClub(ctx, rand, look.pose.wristNear, -2.25, { wood: '#8a6238', len: 72, head: 21, studs: true }),
  }),
  axe: (ctx, rand) => ({
    farHand: () => drawAxe(ctx, rand, [96, 150], -1.61, { haft: '#7a8ea3', blade: '#bfe3f5', len: 128 }),
  }),
  boulder: (ctx, rand) => ({
    behind: () => drawSlab(ctx, rand, 30, 32, 24, 21, { color: '#8e8c86', sides: 9, moss: MOSS }),
  }),
  rock: (ctx, rand) => ({
    behind: () => drawSlab(ctx, rand, 40, 52, 22, 20, { color: '#80827b', sides: 8, moss: MOSS }),
    body: () => {
      drawSlab(ctx, rand, 52, 78, 12, 9, { color: '#8d8f88', sides: 6, rot: 0.4 });
      drawSlab(ctx, rand, 72, 68, 10, 8, { color: '#8d8f88', sides: 6, rot: 1.1 });
    },
    front: () => {
      drawSlab(ctx, rand, 36, 52, 15, 12, { color: '#8d8f88', sides: 7, moss: MOSS });
      drawRoundTree(ctx, { cx: 34, baseY: 43, w: 20, h: 26, leaf: FOLIAGE.green, ink: INK, rand, shadow: false, trunkVisible: 0.3 });
      drawSlab(ctx, rand, 47, 122, 9, 8, { color: '#8d8f88', sides: 6, rot: 0.8 });
    },
  }),
};

/** Draws the giant of the given look onto a canvas of the symbol's size. */
export function drawGiant(ctx: Ctx2D, rand: Rng, variant: number): void {
  const look = LOOKS[variant % LOOKS.length]!;
  const marks = look.rocky ? (b: Bounds): void => rockMarks(ctx, rand.fork('facets'), b, look.skin) : undefined;
  groundShadow(ctx, 62, 151, 42, 5, 0.3);
  const rig = { build: { ...BUILD, ...look.build }, pose: look.pose, head: { ...look.head, marks }, outfit: look.outfit, skin: look.skin, marks };
  drawBrute(ctx, rand.fork('giant'), rig, GEAR[look.gear](ctx, rand.fork(look.gear), look));
}
