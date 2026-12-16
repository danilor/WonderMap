import { groundShadow } from '../kit/draw';
import type { Bounds } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawBrute } from './creature-fiend-brute';
import type { Build, Outfit, Pose, Props } from './creature-fiend-brute';
import { drawHead } from './creature-fiend-face';
import type { HeadLook } from './creature-fiend-face';
import { drawBone, drawClub, drawSack } from './creature-fiend-props';
import { drawSlab, mossMarks, rockMarks } from './creature-fiend-rock';

/** The troll: a hunched, long-armed brute with a huge head. Variants change skin, posture and what it carries. */

export const TROLL_SIZE = [110, 116] as const;

const BUILD: Build = {
  thigh: 22,
  shin: 22,
  upper: 31,
  fore: 31,
  legW: [27, 24, 19, 19, 14],
  armW: [22, 20, 15, 16, 12],
  torsoW: [26, 52, 50, 42],
  foot: 26,
  fist: 10.5,
  head: 17,
};

const MOSS = '#6f9d42';
const BONE = '#efe5c8';

type Gear = 'club' | 'crags' | 'twin' | 'bone';

interface TrollLook {
  gear: Gear;
  skin: string;
  head: HeadLook;
  /** The second head of a two-headed troll: where it is relative to the first, its radius and its look. */
  twin?: { at: Vec2; r: number; head: HeadLook };
  outfit: Outfit;
  pose: Pose;
  build?: Partial<Build>;
  /** The skin is rock: faceted and cracked. */
  rocky?: boolean;
  /** The hide is mottled with moss of this colour. */
  mossy?: string;
}

const LOOKS: readonly TrollLook[] = [
  {
    gear: 'club',
    skin: '#7ba05b',
    mossy: '#5b8a2f',
    head: { skin: '#7ba05b', hair: '#46592c', warts: 3, nose: 1.3, roar: true, iris: '#e6c23a' },
    outfit: { cloth: '#8a6a43', belt: '#4b3522' },
    pose: {
      hip: [40, 64],
      chest: [52, 44],
      head: [66, 37],
      belly: 5,
      shoulders: [[46, 40], [60, 41]],
      ankleFar: [62, 102],
      ankleNear: [30, 102],
      wristFar: [97, 72],
      wristNear: [20, 90],
      bendLegs: -1,
      bendFar: 1,
      bendNear: 1,
    },
  },
  {
    gear: 'crags',
    skin: '#8e8c86',
    rocky: true,
    head: { skin: '#8e8c86', hair: MOSS, warts: 0, nose: 1.2, iris: '#e08a3a' },
    outfit: { cloth: '#5f7f45', belt: '#4a4a45', fur: true },
    pose: {
      hip: [40, 66],
      chest: [52, 47],
      head: [67, 42],
      belly: 4,
      shoulders: [[46, 43], [60, 44]],
      ankleFar: [62, 102],
      ankleNear: [30, 102],
      wristFar: [95, 89],
      wristNear: [72, 92],
      bendLegs: -1,
      bendFar: 1,
      bendNear: 1,
    },
  },
  {
    gear: 'twin',
    skin: '#9b8aa8',
    head: { skin: '#9b8aa8', hair: '#4a3b5a', warts: 2, nose: 1.2, iris: '#c8e060' },
    twin: { at: [14, -17], r: 14, head: { skin: '#9b8aa8', warts: 1, nose: 1, tusks: 1, iris: '#8fd0e0', roar: true } },
    outfit: { cloth: '#6d7a8c', belt: '#3b2c20' },
    pose: {
      hip: [40, 64],
      chest: [52, 43],
      head: [64, 35],
      belly: 6,
      shoulders: [[46, 40], [60, 41]],
      ankleFar: [62, 102],
      ankleNear: [30, 102],
      wristFar: [82, 84],
      wristNear: [26, 86],
      bendLegs: -1,
      bendFar: 1,
      bendNear: 1,
    },
  },
  {
    gear: 'bone',
    skin: '#a97b5b',
    head: { skin: '#a97b5b', warts: 2, nose: 1.25, tusks: 2, iris: '#9ad06a' },
    outfit: { cloth: '#6a5a46', belt: '#3b2c20', fur: true },
    build: { upper: 27, fore: 27, torsoW: [26, 50, 46, 34] },
    pose: {
      hip: [46, 80],
      chest: [52, 56],
      head: [66, 42],
      belly: 6,
      shoulders: [[50, 52], [62, 53]],
      ankleFar: [80, 102],
      ankleNear: [58, 102],
      wristFar: [80, 76],
      wristNear: [74, 66],
      bendLegs: -1,
      bendFar: 1,
      bendNear: 1,
    },
  },
];

const GEAR: Record<Gear, (ctx: Ctx2D, rand: Rng, look: TrollLook) => Props> = {
  club: (ctx, rand, look) => ({
    farHand: () => drawClub(ctx, rand, look.pose.wristFar, -1.55, { wood: '#6b4a30', len: 56, head: 20, studs: true }),
  }),
  crags: (ctx, rand) => ({
    behind: () => {
      drawSlab(ctx, rand, 30, 42, 18, 16, { color: '#80827b', sides: 8, moss: MOSS });
      drawSlab(ctx, rand, 46, 28, 14, 12, { color: '#8a8c85', sides: 7, rot: 0.5 });
    },
    front: () => drawSlab(ctx, rand, 41, 38, 11, 9, { color: '#8d8f88', sides: 6, moss: MOSS }),
  }),
  twin: (ctx, rand, look) => ({
    body: () => {
      const { at, r, head } = look.twin!;
      drawHead(ctx, rand.fork('twin'), look.pose.head[0] + at[0], look.pose.head[1] + at[1], r, head);
    },
    nearHand: () => drawSack(ctx, rand, look.pose.wristNear, { cloth: '#b79c6a', rope: '#6b4a2a', w: 28, h: 26 }),
  }),
  bone: (ctx, rand, look) => ({
    behind: () => drawSlab(ctx, rand, 30, 98, 28, 15, { color: '#8a8f9a', sides: 9, moss: MOSS }),
    nearHand: () => drawBone(ctx, [look.pose.wristNear[0] - 7, look.pose.wristNear[1] + 13], [look.pose.wristNear[0] + 4, look.pose.wristNear[1] - 14], BONE),
  }),
};

/** Texture of the skin: rock facets, moss, or nothing. */
function skinMarks(ctx: Ctx2D, rand: Rng, look: TrollLook): ((b: Bounds) => void) | undefined {
  const moss = look.mossy;
  if (look.rocky) return (b) => rockMarks(ctx, rand, b, look.skin);
  return moss ? (b) => mossMarks(ctx, rand, b, moss) : undefined;
}

/** Draws the troll of the given look onto a canvas of the symbol's size. */
export function drawTroll(ctx: Ctx2D, rand: Rng, variant: number): void {
  const look = LOOKS[variant % LOOKS.length]!;
  const marks = skinMarks(ctx, rand.fork('skin'), look);
  groundShadow(ctx, 56, 109, 44, 5, 0.3);
  const rig = { build: { ...BUILD, ...look.build }, pose: look.pose, head: { ...look.head, marks }, outfit: look.outfit, skin: look.skin, marks };
  drawBrute(ctx, rand.fork('troll'), rig, GEAR[look.gear](ctx, rand.fork(look.gear), look));
}
