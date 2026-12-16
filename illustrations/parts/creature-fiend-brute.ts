import { mix, rgba } from '../kit/colors';
import { ellipse, line, shades } from '../kit/draw';
import { lerp } from '../kit/math';
import type { Bounds } from '../kit/math';
import { catmullRom } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawHead } from './creature-fiend-face';
import type { HeadLook } from './creature-fiend-face';
import { bump, fringe, INK, joint, LINE, oval, paintPoly, scratches, speckle, tube } from './creature-fiend-paint';

/** The shared body rig of the giants and trolls: a barrel torso, tube limbs, bare feet, a head and a ragged outfit. */

/** Proportions of a brute, in px. */
export interface Build {
  thigh: number;
  shin: number;
  upper: number;
  fore: number;
  /** Full widths along a leg (hip to ankle) and an arm (shoulder to wrist). */
  legW: readonly number[];
  armW: readonly number[];
  /** Full widths along the spine: neck, chest, belly, pelvis. */
  torsoW: readonly number[];
  /** Length of a foot, radius of a fist, radius of the head. */
  foot: number;
  fist: number;
  head: number;
}

/** Where the parts of a brute stand, in px. Far limbs are the ones behind the body. */
export interface Pose {
  hip: Vec2;
  chest: Vec2;
  head: Vec2;
  /** How far the belly bulges forward. */
  belly: number;
  ankleFar: Vec2;
  ankleNear: Vec2;
  wristFar: Vec2;
  wristNear: Vec2;
  /** Sides the knees and elbows poke to: -1 puts a knee forward on a leg that hangs down, 1 puts an elbow back on an arm that hangs down. */
  bendLegs: 1 | -1;
  bendFar: 1 | -1;
  bendNear: 1 | -1;
  /** Near and far shoulder joints, for bodies whose chest does not face the viewer. By default they sit on both sides of the chest. */
  shoulders?: readonly [Vec2, Vec2];
}

/** Clothes of a brute. */
export interface Outfit {
  cloth: string;
  belt: string;
  /** The kilt is a shaggy pelt instead of stitched hide. */
  fur?: boolean;
  /** A fur mantle around the shoulders. */
  mantle?: string;
  /** Cloth wraps around the shins. */
  wraps?: string;
  /** A leather strap slung across the chest. */
  strap?: string;
}

export interface Rig {
  build: Build;
  pose: Pose;
  head: HeadLook;
  outfit: Outfit;
  /** Skin colour of the body, the head has its own. */
  skin: string;
  /** Texture painted over the skin of the body: rock facets, bark. */
  marks?: (b: Bounds) => void;
}

/** Props are painted at the right depth: behind the body, in a hand (under the fist), over the body below the head, or on top. */
export interface Props {
  behind?: () => void;
  farHand?: () => void;
  nearHand?: () => void;
  body?: () => void;
  front?: () => void;
}

/** What the limbs of a brute are made of. */
interface LimbStyle {
  skin: string;
  marks?: (b: Bounds) => void;
  wraps?: string;
}

/** Height of a foot above the ground, below the ankle. */
const FOOT_H = 8;
const FAR_SHADE = 0.3;

function drawFoot(ctx: Ctx2D, ankle: Vec2, len: number, skin: string): void {
  const [ax, ay] = ankle;
  const gy = ay + FOOT_H;
  const nail = rgba(mix(skin, '#f4ead0', 0.6), 0.9);
  const foot: Vec2[] = [
    [ax - len * 0.28, ay - 4], [ax - len * 0.36, gy - 3], [ax - len * 0.22, gy + 0.2], [ax + len * 0.4, gy + 0.4], [ax + len * 0.66, gy - 0.4],
    [ax + len * 0.78, gy - 2.4], [ax + len * 0.7, gy - 3.8], [ax + len * 0.76, gy - 5.4], [ax + len * 0.66, gy - 6.8], [ax + len * 0.66, gy - 8.4],
    [ax + len * 0.4, ay + 0.5], [ax + len * 0.14, ay - 4],
  ];
  paintPoly(ctx, foot, skin, { line: LINE * 0.9 });
  for (const [dx, dy] of [[0.7, -2.6], [0.69, -5.4], [0.6, -8]] as const) ellipse(ctx, ax + len * dx, gy + dy, 1.1, 0.8, { fill: nail });
}

function drawFist(ctx: Ctx2D, at: Vec2, r: number, skin: string): void {
  const [x, y] = at;
  paintPoly(ctx, oval(x, y, r * 1.1, r, 12), skin, { line: LINE * 0.9, relief: 0.8 });
  for (let i = 0; i < 3; i++) {
    const kx = x + r * (0.2 + i * 0.3);
    line(ctx, [[kx, y - r * 0.55], [kx + r * 0.1, y + r * 0.7]], rgba(INK, 0.7), 0.9);
  }
  ellipse(ctx, x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.2, { fill: rgba(shades(skin).highlight, 0.55) });
}

/** Bands of cloth around the lower leg, from the ankle up the shin. */
function drawWraps(ctx: Ctx2D, knee: Vec2, ankle: Vec2, cloth: string): void {
  const dx = ankle[0] - knee[0];
  const dy = ankle[1] - knee[1];
  const len = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / len, dy / len];
  for (const t of [0.5, 0.66, 0.82]) {
    const cx = knee[0] + dx * t;
    const cy = knee[1] + dy * t;
    const band: Vec2[] = [[cx - uy * 14 - ux * 1.6, cy + ux * 14 - uy * 1.6], [cx + uy * 14 + ux * 1.6, cy - ux * 14 + uy * 1.6]];
    line(ctx, band, INK, 5);
    line(ctx, band, cloth, 3);
  }
}

function drawLeg(ctx: Ctx2D, b: Build, p: Pose, hip: Vec2, ankle: Vec2, s: LimbStyle): void {
  const knee = joint(hip, ankle, b.thigh, b.shin, p.bendLegs);
  const { wraps } = s;
  drawFoot(ctx, ankle, b.foot, s.skin);
  tube(ctx, [hip, knee, ankle], b.legW, s.skin, { marks: s.marks, detail: wraps ? () => drawWraps(ctx, knee, ankle, wraps) : undefined });
}

function drawArm(ctx: Ctx2D, b: Build, shoulder: Vec2, wrist: Vec2, bend: 1 | -1, s: LimbStyle, held?: () => void): void {
  const elbow = joint(shoulder, wrist, b.upper, b.fore, bend);
  tube(ctx, [shoulder, elbow, wrist], b.armW, s.skin, { marks: s.marks });
  held?.();
  drawFist(ctx, wrist, b.fist, s.skin);
}

function drawTorso(ctx: Ctx2D, rand: Rng, b: Build, p: Pose, skin: string, marks?: (b: Bounds) => void): void {
  const neck: Vec2 = [lerp(p.chest[0], p.head[0], 0.5), lerp(p.chest[1], p.head[1], 0.55)];
  const belly: Vec2 = [lerp(p.chest[0], p.hip[0], 0.55) + p.belly, lerp(p.chest[1], p.hip[1], 0.55)];
  const t = shades(skin);
  tube(ctx, [neck, p.chest, belly, p.hip], b.torsoW, skin, {
    relief: 0.8,
    marks: (box) => {
      speckle(ctx, rand, box, 22, rgba(t.deep, 0.5), [0.4, 0.9], 0.6);
      marks?.(box);
    },
    detail: () => {
      ellipse(ctx, belly[0] + 3, belly[1] - 3, b.torsoW[2]! * 0.3, b.torsoW[2]! * 0.34, { fill: rgba(t.highlight, 0.22) });
      line(ctx, [[belly[0] + 4, belly[1] + 6], [belly[0] + 7, belly[1] + 9]], rgba(INK, 0.55), 1);
    },
  });
}

function drawKilt(ctx: Ctx2D, rand: Rng, b: Build, p: Pose, o: Outfit): void {
  const [hx, hy] = p.hip;
  const w = b.torsoW[3]! * 0.52;
  const waist = hy - 9;
  const hem = hy + 15;
  const t = shades(o.cloth);
  const box = { minX: hx - w - 8, maxX: hx + w + 8, minY: waist, maxY: hem + 8, w: 2 * w + 16, h: hem + 8 - waist };
  paintPoly(ctx, [[hx - w, waist], [hx + w, waist], [hx + w + 2, hy + 2], ...fringe(rand, [hx + w + 5, hem - 3], [hx - w - 5, hem - 2], 6, 9, [0, 1]), [hx - w - 2, hy + 2]], o.cloth, {
    line: LINE * 0.95,
    relief: 0.7,
    sharp: true,
    detail: () => {
      if (o.fur) {
        scratches(ctx, rand, box, 22, 8, Math.PI / 2, rgba(t.deep, 0.55), 0.8);
        return;
      }
      for (let i = 1; i < 4; i++) {
        const x = hx - w + (i * 2 * w) / 4;
        line(ctx, [[x, waist + 6], [x + (i - 2) * 1.4, hem - 2]], rgba(t.deep, 0.45), 0.9);
      }
    },
  });
  tube(ctx, [[hx - w - 2, waist], [hx, waist + 2.5], [hx + w + 2, waist - 0.5]], [7, 7, 7], o.belt, { line: LINE * 0.8, relief: 0.5 });
  bump(ctx, hx + w * 0.35, waist + 2, 2.8, '#d8b24a');
}

function drawMantle(ctx: Ctx2D, rand: Rng, b: Build, p: Pose, fur: string): void {
  const [cx, cy] = p.chest;
  const w = b.torsoW[1]! * 0.62;
  const top = cy - 19;
  const shoulders = catmullRom([[cx - w, top + 15], [cx - w * 0.62, top + 3], [cx, top - 3], [cx + w * 0.62, top + 1], [cx + w, top + 13]], 4);
  const box = { minX: cx - w, maxX: cx + w, minY: top - 4, maxY: top + 34, w: 2 * w, h: 38 };
  const t = shades(fur);
  const rim = [...fringe(rand, [cx + w, top + 13], [cx + 1, top + 27], 3, 9, [0, 1]), ...fringe(rand, [cx + 1, top + 27], [cx - w, top + 15], 3, 9, [0, 1]).slice(1)];
  paintPoly(ctx, [...shoulders, ...rim.slice(1)], fur, {
    line: LINE * 0.95,
    sharp: true,
    detail: () => scratches(ctx, rand, box, 16, 6, Math.PI / 2, rgba(t.deep, 0.55), 0.8),
  });
}

function drawStrap(ctx: Ctx2D, b: Build, p: Pose, color: string): void {
  const [cx, cy] = p.chest;
  const reach = b.torsoW[1]!;
  const from: Vec2 = [cx - reach * 0.36, cy - reach * 0.3];
  const to: Vec2 = [p.hip[0] + b.torsoW[3]! * 0.34, p.hip[1] - 9];
  const mid: Vec2 = [lerp(from[0], to[0], 0.5) + p.belly + 1, lerp(from[1], to[1], 0.5)];
  tube(ctx, [from, mid, to], [6.5, 6.5, 6.5], color, { line: LINE * 0.8, relief: 0.5 });
  bump(ctx, mid[0], mid[1], 2.4, '#d8b24a');
}

/** A tuft of fur on the near shoulder, over the top of the arm. */
function drawPad(ctx: Ctx2D, rand: Rng, shoulder: Vec2, r: number, fur: string): void {
  const [x, y] = shoulder;
  const t = shades(fur);
  const box = { minX: x - r, maxX: x + r, minY: y - r, maxY: y + r * 0.8, w: 2 * r, h: 1.8 * r };
  paintPoly(ctx, [[x - r, y + 2], [x - r * 0.7, y - r * 0.8], [x, y - r], [x + r * 0.8, y - r * 0.5], ...fringe(rand, [x + r, y + 2], [x - r, y + 3], 4, 8, [0, 1])], fur, {
    line: LINE * 0.9,
    sharp: true,
    detail: () => scratches(ctx, rand, box, 8, 5, Math.PI / 2, rgba(t.deep, 0.55), 0.8),
  });
}

/** Draws a whole brute, far side first, calling the prop hooks at the right depth. */
export function drawBrute(ctx: Ctx2D, rand: Rng, rig: Rig, props: Props = {}): void {
  const { build: b, pose: p, outfit: o, skin } = rig;
  const near: LimbStyle = { skin, marks: rig.marks, wraps: o.wraps };
  const far: LimbStyle = { ...near, skin: mix(skin, shades(skin).deep, FAR_SHADE) };
  const spread = b.torsoW[3]! * 0.26;
  const reach = b.torsoW[1]!;
  const [shoulderNear, shoulderFar] = p.shoulders ?? [
    [p.chest[0] - reach * 0.4, p.chest[1] - reach * 0.17],
    [p.chest[0] + reach * 0.36, p.chest[1] - reach * 0.17],
  ];

  props.behind?.();
  drawLeg(ctx, b, p, [p.hip[0] + spread, p.hip[1] - 2], p.ankleFar, far);
  drawArm(ctx, b, shoulderFar, p.wristFar, p.bendFar, far, props.farHand);
  drawTorso(ctx, rand, b, p, skin, rig.marks);
  drawLeg(ctx, b, p, [p.hip[0] - spread, p.hip[1] - 2], p.ankleNear, near);
  drawKilt(ctx, rand, b, p, o);
  if (o.strap) drawStrap(ctx, b, p, o.strap);
  if (o.mantle) drawMantle(ctx, rand, b, p, o.mantle);
  props.body?.();
  drawHead(ctx, rand, p.head[0], p.head[1], b.head, rig.head);
  drawArm(ctx, b, shoulderNear, p.wristNear, p.bendNear, near, props.nearHand);
  if (o.mantle) drawPad(ctx, rand, shoulderNear, b.torsoW[1]! * 0.24, o.mantle);
  props.front?.();
}
