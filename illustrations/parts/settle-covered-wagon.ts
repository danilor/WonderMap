import { mix, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { drawPrism } from './settle-castle';
import { INK, WOOD, inFace, rightFace, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

/** A hooped canvas wagon, standing unhitched. Positions are grid coordinates like the other `settle-*` parts. */

const TIRE = '#4a3524';
const SPOKE = '#6b4a2b';
const WHEEL_WOOD = '#c49a62';
const FLOOR = '#4a3a2b';
const DARK = '#1b130c';
const INSIDE = '#3a2b1d';
const WHEEL_RADIUS = 5;
const WHEEL_SPOKES = 8;
/** How far the wheels stand outside the bed. */
const WHEEL_GAP = 0.7;
const BED_LIFT = 5.2;
const BED_HEIGHT = 3;
const HOOD_RISE = 7.5;
const HOOD_OVERHANG = 1.6;
const HOOD_STRIPS = 8;
const HOOD_RIBS = 5;
const RIM_SCALE = 0.84;
const WALL_SCALE = 0.82;
// The lit inner wall seen through the mouth sits a little behind it.
const WALL_SHIFT: Vec2 = [0.9, -0.4];
const PUCKERS = 9;
const TONGUE_LENGTH = 11;
const YOKE_HALF = 2.6;

export interface WagonOpts {
  /** Length along u and width along v. */
  len?: number;
  width?: number;
  /** Length of the drawbar in front of the mouth. */
  tongue?: number;
  canvas?: string;
  wood?: string;
}

/** A canvas-hooded wagon with four spoked wheels, an open front under the hood and a drawbar pointing towards -u. */
export function addCoveredWagon(st: Stage, u: number, v: number, o: WagonOpts = {}): void {
  const { ctx, iso, scene } = st;
  const len = o.len ?? 24;
  const W = o.width ?? 11;
  const tongue = o.tongue ?? TONGUE_LENGTH;
  const wood = o.wood ?? '#8a5a3a';
  const cloth = shades(o.canvas ?? '#e6dcc0');
  const P = (s: number, t: number, z = 0): Vec2 => iso(u + s, v + t, z);
  const top = BED_LIFT + BED_HEIGHT;
  const rx = W / 2;
  // The hood faces away from the viewer past this angle of its arch.
  const phiMax = Math.PI - Math.atan2(HOOD_RISE, rx);
  const sA = -HOOD_OVERHANG;
  const sB = len + HOOD_OVERHANG;
  const arch = (s: number, phi: number, k = 1): Vec2 => P(s, rx - k * rx * Math.cos(phi), top + k * HOOD_RISE * Math.sin(phi));
  const wheel = (s: number, t: number): void => {
    inFace(ctx, rightFace(iso, u + s, v + t, 0), () => {
      const R = WHEEL_RADIUS;
      ctx.beginPath();
      ctx.arc(0, R, R, 0, TAU);
      ctx.fillStyle = TIRE;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, R, R * 0.8, 0, TAU);
      ctx.fillStyle = WHEEL_WOOD;
      ctx.fill();
      ctx.strokeStyle = SPOKE;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i < WHEEL_SPOKES; i++) {
        const a = (i / WHEEL_SPOKES) * TAU;
        ctx.moveTo(0, R);
        ctx.lineTo(Math.cos(a) * R * 0.8, R + Math.sin(a) * R * 0.8);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, R, R, 0, TAU);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, R, R * 0.2, 0, TAU);
      ctx.fillStyle = SPOKE;
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.stroke();
    });
  };
  const axles = [len * 0.22, len * 0.78];
  scene.shadow(shadowOf([P(-1, 0), P(len + 1, 0), P(len + 1, W), P(-1, W)], top, 0.5));
  scene.add(u + v + (len + W) / 2, () => {
    for (const s of axles) wheel(s, W + WHEEL_GAP);
    drawPrism(ctx, iso, { poly: [[u, v], [u + len, v], [u + len, v + W], [u, v + W]], z0: BED_LIFT, h: BED_HEIGHT, stone: wood, top: FLOOR, lineWidth: 0.9 });
    const seam = BED_LIFT + BED_HEIGHT / 2;
    line(ctx, [P(0, 0, seam), P(len, 0, seam)], rgba(INK, 0.45), 0.6);
    line(ctx, [P(0, 0, seam), P(0, W, seam)], rgba(INK, 0.45), 0.6);
    for (let i = 0; i < HOOD_STRIPS; i++) {
      const p0 = (i / HOOD_STRIPS) * phiMax;
      const p1 = ((i + 1) / HOOD_STRIPS) * phiMax;
      const f = (i + 0.5) / HOOD_STRIPS;
      const fill = f < 0.5 ? mix(cloth.shade, cloth.base, f * 2) : mix(cloth.base, cloth.highlight, (f - 0.5) * 2);
      shape(ctx, [arch(sA, p0), arch(sB, p0), arch(sB, p1), arch(sA, p1)], { fill, stroke: fill, width: 0.5 });
    }
    const ribAngles = Array.from({ length: HOOD_STRIPS * 2 + 1 }, (_, i) => (i / (HOOD_STRIPS * 2)) * phiMax);
    for (let i = 0; i < HOOD_RIBS; i++) {
      const s = sA + ((sB - sA) * (i + 0.5)) / HOOD_RIBS;
      line(ctx, ribAngles.map((a) => arch(s, a)), rgba(cloth.deep, 0.55), 0.7);
    }
    line(ctx, [arch(sA, 0), arch(sB, 0), ...ribAngles.map((a) => arch(sB, a)).reverse(), arch(sA, phiMax)], INK, 1);
    // The open front: a puckered rim around a dark mouth.
    const rim = Array.from({ length: 17 }, (_, i) => (i / 16) * Math.PI);
    shape(ctx, rim.map((a) => arch(sA, a)), { fill: cloth.light, stroke: INK, width: 1 });
    const mouth = rim.map((a) => arch(sA, a, RIM_SCALE));
    shape(ctx, mouth, { fill: DARK, stroke: INK, width: 0.8 });
    const [, mouthTop] = arch(sA, Math.PI / 2, RIM_SCALE);
    const wall = rim.map((a): Vec2 => {
      const [x, y] = arch(sA, a, RIM_SCALE * WALL_SCALE);
      return [x + WALL_SHIFT[0], y + WALL_SHIFT[1]];
    });
    shape(ctx, wall, { fill: linearGradient(ctx, 0, mouthTop, 0, arch(sA, 0)[1], [[0, DARK], [1, INSIDE]]) });
    for (let i = 0; i <= PUCKERS; i++) {
      const a = (i / PUCKERS) * Math.PI;
      line(ctx, [arch(sA, a, RIM_SCALE), arch(sA, a, 1)], rgba(cloth.deep, 0.65), 0.5);
    }
    for (const s of axles) wheel(s, -WHEEL_GAP);
    const tip = P(-tongue, rx, 1.2);
    const drawbar = [P(0, rx, BED_LIFT + 0.8), tip];
    line(ctx, drawbar, INK, 3.2);
    line(ctx, drawbar, WOOD.base, 1.9);
    line(ctx, drawbar, rgba(WOOD.light, 0.6), 0.6);
    const yoke = [P(-tongue, rx - YOKE_HALF, 1.2), P(-tongue, rx + YOKE_HALF, 1.2)];
    line(ctx, yoke, INK, 2.6);
    line(ctx, yoke, WOOD.dark, 1.4);
    ellipse(ctx, tip[0], tip[1], 0.9, 0.5, { fill: WOOD.light });
  });
}
