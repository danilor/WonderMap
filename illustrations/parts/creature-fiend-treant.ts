import { ellipse, groundShadow, line, radialGradient, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { barkMarks, drawAcorn, drawCrown, drawLeaf, drawLeafTuft, drawShelf, drawSnowCap, drawTwig, drawTwigHand, drawVine } from './creature-fiend-bark';
import type { CrownLobe } from './creature-fiend-bark';
import { INK, paintPoly, paintUnion, tubeOutline } from './creature-fiend-paint';
import type { UnionPart } from './creature-fiend-paint';
import { mossMarks } from './creature-fiend-rock';
import { drawTreeFace } from './creature-fiend-treeface';
import type { TreeFace } from './creature-fiend-treeface';
import { drawCrow, drawSongbird } from './land-birds';
import { drawPine, FOLIAGE } from './tree';

/** The treant: a walking tree seen from the front, with a bark face, branch arms, root legs and a crown of leaves. */

export const TREANT_SIZE = [124, 160] as const;

const CENTER = 62;
const GROUND = 150;
const CROWN_Y = 32;
const EYE_Y = 75;
const MOSS = '#6f9d42';
const FALL = ['#c9772b', '#b4492e', '#c8a636'];
const ARM_WIDTHS = [20, 15, 11];

/** A lobe of the crown as `[dx, dy, radius]` from the crown centre. */
type LobeSpec = readonly [number, number, number];

const ROUND_CROWN: readonly LobeSpec[] = [[0, 0, 23], [-27, 7, 17], [27, 7, 17], [-14, -13, 15.5], [16, -14, 15.5], [-41, 17, 12], [41, 17, 12], [0, 17, 14]];
const WIDE_CROWN: readonly LobeSpec[] = [[0, 2, 25], [-31, 9, 18], [31, 9, 18], [-16, -10, 17], [18, -11, 16.5], [-47, 20, 11], [47, 20, 11], [0, 18, 14], [-27, 22, 10], [27, 22, 10]];

type Extra = 'acorns' | 'songbird' | 'vines' | 'shelves' | 'falling' | 'snow' | 'crow';

type Crown = { kind: 'round'; lobes: readonly LobeSpec[]; leaves: readonly string[] } | { kind: 'pine'; leaf: string };

/** Joints of the limbs from the trunk outward: shoulder, elbow, wrist and hip, knee, ankle. Left and right are the viewer's. */
interface TreantPose {
  armL: readonly Vec2[];
  armR: readonly Vec2[];
  legL: readonly Vec2[];
  legR: readonly Vec2[];
}

/** A twig that sprouts at `[x, y]` and grows along `angle`. */
type Twig = readonly [x: number, y: number, angle: number];

interface TreantLook {
  bark: string;
  /** Colour of moss that grows over the bark. */
  moss?: string;
  face: TreeFace;
  crown: Crown;
  /** Joints and widths of the trunk. */
  trunk: { joints: readonly Vec2[]; widths: readonly number[] };
  legWidths: readonly number[];
  pose: TreantPose;
  twigs: readonly Twig[];
  /** Colours of the leaves on the twigs and fingertips. */
  sprouts?: readonly string[];
  /** Centre of a hollow in the belly. */
  hollow?: Vec2;
  extras: readonly Extra[];
}

const TRUNK = { joints: [[CENTER, 44], [CENTER, 75], [CENTER, 98], [CENTER, 104]], widths: [32, 56, 50, 40] } as const;
const LEG_WIDTHS = [25, 18, 23];

const LOOKS: readonly TreantLook[] = [
  {
    bark: '#7a5233',
    face: { bark: '#7a5233', eye: '#f0c24a', frown: 0.3, smile: 0.9, gape: 3 },
    crown: { kind: 'round', lobes: ROUND_CROWN, leaves: [FOLIAGE.green, '#5f8f35'] },
    trunk: TRUNK,
    legWidths: LEG_WIDTHS,
    pose: {
      armL: [[34, 91], [19, 105], [13, 126]],
      armR: [[90, 91], [107, 87], [112, 66]],
      legL: [[51, 106], [44, 121], [39, 133.5]],
      legR: [[73, 106], [80, 120], [86, 131]],
    },
    twigs: [[18, 106, -2.5], [106, 80, -1.1]],
    sprouts: [FOLIAGE.green, '#8fb84a'],
    extras: ['acorns', 'songbird'],
  },
  {
    bark: '#6a5a40',
    moss: MOSS,
    face: { bark: '#6a5a40', eye: '#7ff0d8', frown: 0.6, smile: -0.5, gape: 2 },
    crown: { kind: 'round', lobes: WIDE_CROWN, leaves: [FOLIAGE.dark, FOLIAGE.olive] },
    trunk: { joints: [[CENTER, 44], [CENTER, 75], [CENTER, 100], [CENTER, 110]], widths: [38, 64, 60, 46] },
    legWidths: [28, 22, 26],
    pose: {
      armL: [[31, 93], [16, 109], [19, 128]],
      armR: [[93, 93], [108, 109], [105, 128]],
      legL: [[47, 110], [38, 124], [35, 133.5]],
      legR: [[77, 110], [86, 124], [89, 133.5]],
    },
    twigs: [],
    hollow: [76, 121],
    extras: ['vines', 'shelves'],
  },
  {
    bark: '#8a5a3a',
    face: { bark: '#8a5a3a', eye: '#ffd24a', frown: -0.3, smile: 1.2, gape: 4 },
    crown: { kind: 'round', lobes: ROUND_CROWN, leaves: ['#cf7a2c', '#b9482e', '#dc9a36', '#cf7a2c'] },
    trunk: TRUNK,
    legWidths: LEG_WIDTHS,
    pose: {
      armL: [[34, 91], [19, 89], [13, 66]],
      armR: [[90, 91], [105, 89], [111, 66]],
      legL: [[51, 106], [44, 121], [37, 133.5]],
      legR: [[73, 106], [80, 121], [87, 133.5]],
    },
    twigs: [[24, 92, -2.9], [100, 92, -0.2]],
    sprouts: FALL,
    extras: ['falling'],
  },
  {
    bark: '#6b625a',
    face: { bark: '#6b625a', eye: '#9fe0ff', frown: 0.5, smile: -0.2, gape: 3, beard: '#d4ebf7' },
    crown: { kind: 'pine', leaf: '#4d7a64' },
    trunk: TRUNK,
    legWidths: LEG_WIDTHS,
    pose: {
      armL: [[34, 91], [20, 105], [19, 126]],
      armR: [[90, 91], [106, 94], [108, 74]],
      legL: [[51, 106], [43, 121], [38, 133.5]],
      legR: [[73, 106], [81, 120], [87, 132]],
    },
    twigs: [],
    extras: ['snow', 'crow'],
  },
];

/** A tube of bark whose grain runs along its length; the moss of the look crowds its upper side. */
function barkPart(ctx: Ctx2D, rand: Rng, joints: readonly Vec2[], widths: readonly number[], look: TreantLook, relief = 0.55): UnionPart {
  const [a, z] = [joints[0]!, joints[joints.length - 1]!];
  const angle = Math.atan2(z[1] - a[1], z[0] - a[0]);
  const marks = (b: Parameters<typeof barkMarks>[2]): void => {
    barkMarks(ctx, rand, b, look.bark, angle);
    if (look.moss) mossMarks(ctx, rand, b, look.moss);
  };
  return { poly: tubeOutline(joints, widths), base: look.bark, style: { relief, marks } };
}

/** The roots that grip the ground under `ankle`: two that splay out and a stubby one in front. */
function toes(ankle: Vec2, bark: string): UnionPart[] {
  const [x, y] = ankle;
  const root = (joints: readonly Vec2[], widths: readonly number[]): UnionPart => ({ poly: tubeOutline(joints, widths), base: bark, style: { relief: 0.6 } });
  return [
    root([[x - 5, y + 6], [x - 13, y + 11], [x - 22, y + 14]], [12, 7, 1.6]),
    root([[x + 5, y + 6], [x + 13, y + 11], [x + 22, y + 14]], [12, 7, 1.6]),
    root([[x, y + 7], [x, y + 11], [x + 0.5, y + 14]], [14, 10, 5]),
  ];
}

function drawArm(ctx: Ctx2D, rand: Rng, joints: readonly Vec2[], look: TreantLook): void {
  const [elbow, wrist] = [joints[1]!, joints[2]!];
  const dir = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]);
  drawTwigHand(ctx, rand, wrist, dir, look.bark);
  const arm = barkPart(ctx, rand, joints, ARM_WIDTHS, look);
  paintPoly(ctx, arm.poly, arm.base, arm.style);
  if (look.sprouts) drawLeafTuft(ctx, rand, wrist[0] + Math.cos(dir) * 14, wrist[1] + Math.sin(dir) * 14, 5, 8, look.sprouts, dir - 1.1, dir + 1.1);
}

/** A doorway of a hollow in the trunk with a pair of eyes that peer out of the dark. */
function drawHollow(ctx: Ctx2D, [x, y]: Vec2): void {
  const [w, h] = [16, 23];
  const pts: Vec2[] = [[x - w / 2, y + h / 2], [x - w / 2, y - h * 0.05], [x - w * 0.3, y - h / 2], [x + w * 0.3, y - h / 2], [x + w / 2, y - h * 0.05], [x + w / 2, y + h / 2]];
  shape(ctx, pts, { fill: '#1a1109', stroke: INK, width: 1.8, smooth: true });
  line(ctx, [[x + w * 0.5, y + h * 0.4], [x + w * 0.55, y], [x + w * 0.3, y - h * 0.45]], 'rgba(240,210,160,0.45)', 1.2, { smooth: true });
  for (const s of [-1, 1] as const) {
    const [ex, ey] = [x + s * 3, y + h * 0.15];
    ellipse(ctx, ex, ey, 5.5, 5.5, { fill: radialGradient(ctx, ex, ey, 0.5, 5.5, [[0, 'rgba(255,226,122,0.6)'], [1, 'rgba(255,226,122,0)']]) });
    ellipse(ctx, ex, ey, 2, 2.3, { fill: '#ffe27a' });
    ellipse(ctx, ex, ey + 0.3, 0.8, 1.3, { fill: INK });
  }
}

const EXTRAS: Record<Extra, (ctx: Ctx2D, rand: Rng) => void> = {
  acorns: (ctx) => {
    for (const [x, y] of [[21, 60], [103, 59], [90, 56]] as const) drawAcorn(ctx, x, y, 1.15);
  },
  songbird: (ctx) => drawSongbird(ctx, { x: 95, y: 22, s: 1.1, body: '#c9503a', belly: '#f0d8a8', wing: '#8a3a2a' }),
  vines: (ctx, rand) => {
    for (const [x, y] of [[11, 58], [19, 62], [27, 64], [97, 64], [105, 62], [113, 58]] as const) drawVine(ctx, rand, x, y, rand.range(18, 30), '#7aa04a');
  },
  shelves: (ctx) => {
    for (const [x, y, w, c] of [[33, 113, 12, '#e0a35a'], [92, 106, 10, '#c98544'], [26, 98, 8, '#e8c07a']] as const) drawShelf(ctx, x, y, w, c);
  },
  falling: (ctx, rand) => {
    for (const [i, [x, y]] of ([[12, 70], [110, 70], [20, 104], [104, 112], [28, 92]] as const).entries()) drawLeaf(ctx, x, y, rand.range(-3, 3), 7.5, FALL[i % FALL.length]!);
  },
  snow: (ctx) => {
    for (const [x, y, w, h] of [[28, 88, 20, 8], [96, 88, 20, 8], [38, 147, 14, 5], [88, 146, 14, 5]] as const) drawSnowCap(ctx, x, y, w, h);
  },
  crow: (ctx) => drawCrow(ctx, { x: 106, y: 86, s: 1.1 }),
};

/** Draws the treant of the given look onto a canvas of the symbol's size. */
export function drawTreant(ctx: Ctx2D, rand: Rng, variant: number): void {
  const look = LOOKS[variant % LOOKS.length]!;
  const { pose, bark, crown } = look;
  groundShadow(ctx, CENTER, GROUND + 1, 50, 5.5, 0.3);
  paintUnion(ctx, [
    ...toes(pose.legL[2]!, bark),
    ...toes(pose.legR[2]!, bark),
    barkPart(ctx, rand, pose.legL, look.legWidths, look),
    barkPart(ctx, rand, pose.legR, look.legWidths, look),
    barkPart(ctx, rand, look.trunk.joints, look.trunk.widths, look),
  ]);
  if (look.hollow) drawHollow(ctx, look.hollow);
  if (crown.kind === 'pine') {
    drawPine(ctx, { cx: CENTER, baseY: 73, w: 78, h: 67, leaf: crown.leaf, ink: INK, rand, shadow: false, tiers: 5, snow: true });
  } else {
    const lobes = crown.lobes.map(([dx, dy, r], i): CrownLobe => ({ x: CENTER + dx + rand.range(-1.5, 1.5), y: CROWN_Y + dy + rand.range(-1.5, 1.5), r, leaf: crown.leaves[i % crown.leaves.length]! }));
    drawCrown(ctx, rand.fork('crown'), lobes);
  }
  for (const [x, y, angle] of look.twigs) drawTwig(ctx, rand, [x, y], angle, 14, bark, look.sprouts ?? [FOLIAGE.green]);
  drawArm(ctx, rand, pose.armL, look);
  drawArm(ctx, rand, pose.armR, look);
  drawTreeFace(ctx, rand.fork('face'), CENTER, EYE_Y, look.face);
  for (const extra of look.extras) EXTRAS[extra](ctx, rand.fork(extra));
}
