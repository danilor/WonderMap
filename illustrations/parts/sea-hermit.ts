import { lighten, rgba } from '../kit/colors';
import { clipped, dot, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds, DEG } from '../kit/math';
import { ellipsePoints } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { placer } from './place';
import type { Place } from './place';
import { claw, limb, surf } from './sea-crab';
import { waterShadow } from './sea-fx';
import type { Pen } from './ship-parts';

/** A hermit crab wading in the sea, seen from the side and facing right: the body peeks out of a spiral shell and one claw is raised. */

export interface HermitSkin {
  body: string;
  claw: string;
  leg: string;
  shell: string;
  band: string;
}

export interface HermitLook {
  /** The middle of the shell. */
  x: number;
  y: number;
  wl: number;
  sc: number;
  skin: HermitSkin;
}

const DIM = rgba('#0a3552', 0.38);

function oval(cx: number, cy: number, rx: number, ry: number, rot: number): Vec2[] {
  const c = Math.cos(rot * DEG);
  const s = Math.sin(rot * DEG);
  return ellipsePoints(cx, cy, rx, ry, 36).map(([x, y]): Vec2 => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

/** The whorls of the shell, the smallest (the tip) first; the shell lies with its tip up and back and its opening to the front. */
const WHORLS: Vec2[][] = [oval(-20, -26, 6.2, 5.4, 40), oval(-15, -14, 11, 9.6, 30), oval(0, 3, 22, 18.5, 20)];
const BODY_WHORL = WHORLS[2]!;
const LIP = oval(17.5, 8, 6.4, 11.4, 20);
const MOUTH = oval(18.2, 8.3, 4.8, 9.6, 20);
const CRAB = oval(23.5, 8.5, 6.6, 8.8, 14);

type Leg = [Vec2, Vec2, Vec2];
const LEGS: Leg[] = [
  [[17, 11], [21, 15], [19, 31]],
  [[21, 12], [29, 14], [31, 32]],
  [[25, 11], [37, 13], [46, 30]],
];

/** A spiral line that winds in towards the middle of the body whorl. */
function spiral(): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const a = (-0.1 + 2.5 * t) * Math.PI;
    const r = 19 * (1 - t) ** 0.85 + 1.5;
    out.push([-2 + r * Math.cos(a) * 1.15, 3 + r * Math.sin(a)]);
  }
  return out;
}

function gradient(pen: Pen, pts: readonly Vec2[], color: string): CanvasGradient {
  const T = shades(color);
  const b = bounds(pts);
  return linearGradient(pen.ctx, b.minX, b.minY, b.maxX, b.maxY, [T.highlight, T.light, T.base, T.shade]);
}

function paintLegs(pen: Pen, o: HermitLook, P: Place, dim: boolean): void {
  const w = 3.2 * o.sc;
  for (const leg of LEGS) limb(pen, dim, leg.map(P), [w, w * 0.78], o.skin.leg);
}

function paintShell(pen: Pen, o: HermitLook, P: Place): void {
  const { ctx, ink, u } = pen;
  const T = shades(o.skin.shell);
  for (const whorl of WHORLS) {
    const pts = whorl.map(P);
    shape(ctx, pts, { fill: gradient(pen, pts, o.skin.shell), stroke: ink, width: 2 * u, join: 'round' });
  }
  clipped(ctx, BODY_WHORL.map(P), () => {
    line(ctx, spiral().map(P), rgba(o.skin.band, 0.9), 2.4 * o.sc * u, { smooth: true, cap: 'round' });
    line(ctx, [P([-17, -8]), P([-10, -14]), P([2, -15.5])], rgba(T.highlight, 0.8), 2.2 * o.sc * u, { smooth: true, cap: 'round' });
  });
  for (const [whorl, band] of [[WHORLS[1]!, [[-10, -22.5], [-12.6, -13.5], [-20, -5.5]]], [WHORLS[0]!, [[-16.5, -30.5], [-18, -26], [-22.5, -21.5]]]] as Array<[Vec2[], Vec2[]]>) {
    clipped(ctx, whorl.map(P), () => line(ctx, band.map(P), rgba(o.skin.band, 0.85), 2 * o.sc * u, { smooth: true, cap: 'round' }));
  }
  const mouth = MOUTH.map(P);
  shape(ctx, LIP.map(P), { fill: lighten(o.skin.shell, 0.18), stroke: ink, width: 2 * u, join: 'round' });
  shape(ctx, mouth, { fill: '#2d1a10', stroke: ink, width: 1.2 * u, join: 'round' });
}

function paintCrab(pen: Pen, o: HermitLook, P: Place): void {
  const { ctx, ink, u } = pen;
  const body = CRAB.map(P);
  shape(ctx, body, { fill: gradient(pen, body, o.skin.body), stroke: ink, width: 2 * u, join: 'round' });
  for (const [root, tip] of [[[24, 1.6], [24.2, -6.6]], [[28.6, 2.6], [30.2, -5.4]]] as Array<[Vec2, Vec2]>) {
    const [rx, ry] = P(root);
    const [tx, ty] = P(tip);
    limb(pen, false, [[rx, ry], [tx, ty]], [2.3 * o.sc], o.skin.body);
    dot(ctx, tx, ty, 2.9 * o.sc, ink);
    dot(ctx, tx, ty, 2.3 * o.sc, '#17120d');
    dot(ctx, tx - 0.7 * o.sc, ty - 0.8 * o.sc, 0.8 * o.sc, '#ffffff');
  }
  claw(pen, { shoulder: P([27, 14]), elbow: P([33, 19]), hand: P([40.5, 17.5]), dir: -22, k: 0.4 * o.sc, open: 12, color: o.skin.claw, side: 1 });
  claw(pen, { shoulder: P([28, 7.5]), elbow: P([36, 7]), hand: P([43, -3.5]), dir: -58, k: 0.76 * o.sc, open: 26, color: o.skin.claw, side: 1 });
}

/** A hermit crab standing in the shallows with its legs under the water. */
export function drawHermit(pen: Pen, w: number, h: number, o: HermitLook): void {
  const { ctx } = pen;
  const P = placer(o.x, o.y, o.sc);
  waterShadow(ctx, o.x + 12 * o.sc, o.wl + 12, 36 * o.sc, 5.5, 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, o.wl, w, h - o.wl);
  ctx.clip();
  paintLegs(pen, o, P, true);
  shape(ctx, BODY_WHORL.map(P), { fill: DIM, stroke: rgba(pen.ink, 0.26), width: 1.6, join: 'round' });
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, o.wl);
  ctx.clip();
  paintLegs(pen, o, P, false);
  paintShell(pen, o, P);
  paintCrab(pen, o, P);
  ctx.restore();

  surf(
    pen,
    o.wl,
    BODY_WHORL.map(P),
    LEGS.map(([, knee, foot]): [Vec2, Vec2] => [P(knee), P(foot)]),
    o.sc,
  );
}
