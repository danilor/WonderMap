import { lighten, rgba } from '../kit/colors';
import { clipped, dot, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds, DEG } from '../kit/math';
import { catmullRom } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { placer } from './place';
import type { Place } from './place';
import { foamBlob, foamStrip, ripple, waterShadow } from './sea-fx';
import type { Pen } from './ship-parts';

/** Crabs wading in the sea, seen from the front: the shell and the legs are dimmed where the water covers them. */

export interface CrabSkin {
  shell: string;
  claw: string;
  leg: string;
  spot: string;
}

/** An arm and its claw, in the crab's own units: where it bends, the middle of the hand, and the way the fingers point (0 is right, -90 up). */
export interface Arm {
  elbow: Vec2;
  hand: Vec2;
  dir: number;
  size: number;
  /** How far the moving finger swings open, in degrees. */
  open: number;
  color?: string;
}

export interface LegSet {
  count: number;
  /** How far out the feet reach, how high the knees rise above where a leg leaves the shell, and how deep the feet stand. */
  reach: number;
  lift: number;
  ground: number;
  width: number;
  /** How much the feet spread out, from 0 (together) to 1 (from under the shell to the full reach). */
  fan?: number;
}

export interface CrabLook {
  /** The middle of the shell, and the water line. */
  x: number;
  y: number;
  wl: number;
  sc: number;
  skin: CrabSkin;
  /** Half the width and height of the shell. */
  rx: number;
  ry: number;
  legs: LegSet;
  /** The left and the right arm. */
  arms: [Arm, Arm];
  eyes: { spread: number; stalk: number };
  spines?: number;
  spots?: Vec2[];
  /** Anything that grows on the shell, drawn after it. */
  onShell?: (P: Place) => void;
}

const DIM = rgba('#0a3552', 0.38);
const ROUND = { cap: 'round', join: 'round' } as const;

const SHELL: Vec2[] = [[-26, 1.5], [-24.5, -6.5], [-16, -12.5], [0, -14.5], [16, -12.5], [24.5, -6.5], [26, 1.5], [22, 8.5], [11, 12.5], [0, 13.5], [-11, 12.5], [-22, 8.5]];

/** The hand with its fixed finger, then the moving finger that swings about the joint beside it; both point right. */
const HAND: Vec2[] = [[-10, -2.5], [-8, -6.4], [-3, -8.6], [3, -9.2], [10, -10], [17, -8.8], [23, -5.2], [27, -1.2], [21.5, -3.2], [15, -4.4], [9, -4], [5.6, -2.2], [5, 2.5], [4.2, 6.2], [-1, 8], [-6.6, 7.4], [-9.8, 3.6]];
const FINGER: Vec2[] = [[3.4, 8.4], [10, 9.2], [17, 7.4], [22.5, 3.6], [24.8, 0.4], [19.8, 2.6], [14, 3.8], [9, 4], [5, 2.8]];
const JOINT: Vec2 = [4.2, 4.6];

function shell(o: CrabLook): Vec2[] {
  return catmullRom(SHELL.map(([x, y]): Vec2 => [(x * o.rx) / 26, (y * o.ry) / 13.5]), 5, true);
}

type Leg = [Vec2, Vec2, Vec2];

/** The legs of the right-hand side, from where each leaves the shell, over its knee, to the foot: nested arches, the outermost the highest. */
function legsOf(o: CrabLook): Leg[] {
  const { count, reach, lift, ground, fan = 0.38 } = o.legs;
  const span = reach - o.rx;
  const out: Leg[] = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const y = (4 - 9 * t) * (o.ry / 13.5);
    out.push([
      [o.rx * (0.98 - 0.12 * t), y],
      [o.rx + span * (0.3 + 0.34 * t), y - lift * (0.55 + 0.6 * t)],
      [o.rx + span * (1 - fan + fan * t), ground - 4 * t],
    ]);
  }
  return out;
}

/** A jointed limb: an ink line with the colour on top, or just a dim stroke under the water. */
export function limb(pen: Pen, dim: boolean, pts: readonly Vec2[], widths: readonly number[], color: string): void {
  const { ctx, ink, u } = pen;
  if (dim) {
    line(ctx, pts, DIM, widths[0]!, ROUND);
    return;
  }
  const segs = pts.slice(1).map((p, i): [Vec2, Vec2, number] => [pts[i]!, p, widths[i] ?? widths[widths.length - 1]!]);
  for (const [a, b, w] of segs) line(ctx, [a, b], ink, w + 2.2 * u, ROUND);
  for (const [a, b, w] of segs) line(ctx, [a, b], color, w, ROUND);
  for (const [a, b, w] of segs) line(ctx, [[a[0] - w * 0.16, a[1] - w * 0.2], [b[0] - w * 0.16, b[1] - w * 0.2]], rgba(lighten(color, 0.45), 0.7), Math.max(0.7, w * 0.26), ROUND);
}

function paintLegs(pen: Pen, o: CrabLook, P: Place, dim: boolean): void {
  const w = o.legs.width * o.sc;
  for (const side of [-1, 1]) {
    for (const leg of legsOf(o).reverse()) limb(pen, dim, leg.map(([x, y]): Vec2 => P([x * side, y])), [w, w * 0.78], o.skin.leg);
  }
}

function paintShell(pen: Pen, o: CrabLook, P: Place): void {
  const { ctx, ink, u } = pen;
  const outline = shell(o).map(P);
  const T = shades(o.skin.shell);
  const b = bounds(outline);
  shape(ctx, outline, { fill: linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [T.highlight, T.light, T.base, T.shade]), stroke: ink, width: 2.1 * u, join: 'round' });
  const k = o.rx / 26;
  const m = o.ry / 13.5;
  const at = (x: number, y: number): Vec2 => P([x * k, y * m]);
  clipped(ctx, outline, () => {
    // The grooves across the back, the lighter rim at the top and the darker underside.
    line(ctx, [at(-17, -6.5), at(-9, -3.8), at(0, -5), at(9, -3.8), at(17, -6.5)], rgba(T.deep, 0.5), 1.2 * u, { smooth: true });
    line(ctx, [at(-9, -3.8), at(-11, 3.4), at(-7, 8)], rgba(T.deep, 0.4), 1.1 * u, { smooth: true });
    line(ctx, [at(9, -3.8), at(11, 3.4), at(7, 8)], rgba(T.deep, 0.4), 1.1 * u, { smooth: true });
    line(ctx, [at(-23, -4), at(-16, -10.6), at(-4, -12.6)], rgba(T.highlight, 0.7), 2 * u, { smooth: true });
    shape(ctx, [at(-30, 7), at(-12, 11.4), at(0, 12), at(12, 11.4), at(30, 7), at(30, 20), at(-30, 20)], { fill: rgba(T.deep, 0.32), smooth: true });
    for (const [sx, sy] of o.spots ?? []) {
      const [px, py] = at(sx, sy);
      dot(ctx, px, py, 1.5 * o.sc, rgba(o.skin.spot, 0.85));
    }
  });
}

function paintSpines(pen: Pen, o: CrabLook, P: Place): void {
  const { ctx, ink, u } = pen;
  const count = o.spines ?? 0;
  const top = shell(o).filter(([, y]) => y < o.ry * 0.05);
  const T = shades(o.skin.shell);
  for (let i = 0; i < count; i++) {
    const [px, py] = top[Math.round(((i + 0.5) * (top.length - 1)) / count)]!;
    const n = Math.hypot(px / o.rx, py / o.ry) || 1;
    const nx = px / o.rx / n;
    const ny = py / o.ry / n;
    const half = 1.5;
    shape(ctx, [P([px - ny * half, py + nx * half]), P([px + nx * 4.4, py + ny * 4.4]), P([px + ny * half, py - nx * half])], { fill: T.light, stroke: ink, width: 1.1 * u, join: 'round' });
  }
}

function paintEyes(pen: Pen, o: CrabLook, P: Place): void {
  const { ctx, ink } = pen;
  const w = 2.3 * o.sc;
  for (const side of [-1, 1]) {
    const root = P([side * o.eyes.spread, -o.ry + 1.5]);
    const tip = P([side * (o.eyes.spread + 1.4), -o.ry - o.eyes.stalk]);
    limb(pen, false, [root, tip], [w], o.skin.shell);
    dot(ctx, tip[0], tip[1], 2.9 * o.sc, ink);
    dot(ctx, tip[0], tip[1], 2.3 * o.sc, '#17120d');
    dot(ctx, tip[0] - 0.7 * o.sc, tip[1] - 0.8 * o.sc, 0.8 * o.sc, '#ffffff');
  }
}

/** An arm with its claw: points are on the canvas, `k` sizes the hand, and the fixed finger is on the outside of the `side` it belongs to. */
export interface ClawSpec {
  shoulder: Vec2;
  elbow: Vec2;
  hand: Vec2;
  dir: number;
  k: number;
  open: number;
  color: string;
  side: -1 | 1;
}

export function claw(pen: Pen, c: ClawSpec): void {
  const { ctx, ink, u } = pen;
  const T = shades(c.color);
  const [hx, hy] = c.hand;
  const C = placer(hx, hy, c.k, c.side > 0 ? -c.k : c.k, c.dir);
  const swing = c.open * DEG;
  const finger = FINGER.map(([x, y]): Vec2 => {
    const dx = x - JOINT[0];
    const dy = y - JOINT[1];
    return [JOINT[0] + dx * Math.cos(swing) - dy * Math.sin(swing), JOINT[1] + dx * Math.sin(swing) + dy * Math.cos(swing)];
  }).map(C);
  const hand = HAND.map(C);
  const b = bounds([...finger, ...hand]);
  const paint = () => linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [T.highlight, T.light, T.base, T.shade]);
  // Small claws get thinner outlines so they do not clog.
  const lw = u * Math.min(1, 0.4 + 0.65 * c.k);
  const arm = Math.max(0.6, Math.min(1.1, c.k));
  limb(pen, false, [c.shoulder, c.elbow, c.hand], [5.4 * arm, 4.6 * arm], c.color);
  shape(ctx, finger, { fill: paint(), stroke: ink, width: 1.8 * lw, join: 'round' });
  shape(ctx, hand, { fill: paint(), stroke: ink, width: 1.9 * lw, join: 'round' });
  line(ctx, [C([-5, -6.4]), C([4, -8]), C([14, -8])], rgba(T.highlight, 0.75), 1.5 * lw, { smooth: true, cap: 'round' });
}

function paintClaw(pen: Pen, o: CrabLook, arm: Arm, side: -1 | 1, P: Place): void {
  claw(pen, { shoulder: P([side * o.rx * 0.84, -6]), elbow: P(arm.elbow), hand: P(arm.hand), dir: arm.dir, k: arm.size * o.sc, open: arm.open, color: arm.color ?? o.skin.claw, side });
}

/** Foam where a body and its legs break the surface: `outline` is the body and `legs` the knee-to-foot segments, all on the canvas. */
export function surf(pen: Pen, wl: number, outline: readonly Vec2[], legs: ReadonlyArray<readonly [Vec2, Vec2]>, sc: number): void {
  const { ctx, rand } = pen;
  const hits: number[] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    if ((a[1] - wl) * (b[1] - wl) < 0) hits.push(a[0] + ((b[0] - a[0]) * (wl - a[1])) / (b[1] - a[1]));
  });
  if (hits.length >= 2) {
    const [a, b] = [Math.min(...hits), Math.max(...hits)];
    ripple(ctx, (a + b) / 2, wl + 3, (b - a) * 0.72, 4.5, { alpha: 0.45, rings: 2 });
    foamStrip(ctx, rand, a - 1, b + 1, wl - 0.8, { depth: 2.2, alpha: 0.95, scallop: 5.2 });
  }
  for (const [knee, foot] of legs) {
    if (knee[1] >= wl || foot[1] <= wl) continue;
    const x = knee[0] + ((foot[0] - knee[0]) * (wl - knee[1])) / (foot[1] - knee[1]);
    ripple(ctx, x, wl + 1.8, 6 * sc + 1, 2, { alpha: 0.42, rings: 2 });
    foamBlob(ctx, rand, x, wl + 0.4, 3.6 * sc + 1, 1.5, { alpha: 0.85, edge: false });
  }
}

/** A crab standing in the water, claws up, with its legs spread out under the surface. */
export function drawCrab(pen: Pen, w: number, h: number, o: CrabLook): void {
  const { ctx } = pen;
  const P = placer(o.x, o.y, o.sc);
  waterShadow(ctx, o.x, o.wl + 14, o.legs.reach * o.sc * 0.9, 6, 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, o.wl, w, h - o.wl);
  ctx.clip();
  paintLegs(pen, o, P, true);
  shape(ctx, shell(o).map(P), { fill: DIM, stroke: rgba(pen.ink, 0.26), width: 1.6, join: 'round' });
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, o.wl);
  ctx.clip();
  paintLegs(pen, o, P, false);
  paintShell(pen, o, P);
  paintSpines(pen, o, P);
  paintEyes(pen, o, P);
  o.onShell?.(P);
  paintClaw(pen, o, o.arms[0], -1, P);
  paintClaw(pen, o, o.arms[1], 1, P);
  ctx.restore();

  surf(
    pen,
    o.wl,
    shell(o).map(P),
    [-1, 1].flatMap((side) => legsOf(o).map(([, knee, foot]): [Vec2, Vec2] => [P([knee[0] * side, knee[1]]), P([foot[0] * side, foot[1]])])),
    o.sc,
  );
}

/** The arm on the other side of the crab. */
export function mirrored(a: Arm): Arm {
  return { ...a, elbow: [-a.elbow[0], a.elbow[1]], hand: [-a.hand[0], a.hand[1]], dir: 180 - a.dir };
}
