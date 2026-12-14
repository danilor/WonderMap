import { mix, rgba } from '../kit/colors';
import { linearGradient, radialGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';

export interface BrokenCrownOptions {
  cx: number;
  /** Where the tower stands on the ground (the middle of its foot). */
  cy: number;
  r: number;
  /** Height of the tower body. */
  h: number;
  /** How far the tallest stump of wall stands above the broken rim. */
  rise: number;
  stone: string;
}

/** Heights of the stumps along the standing wall, left to right, as fractions of `rise`. */
const STUMPS = [0.6, 1, 0.74, 0.48, 0.28, 0.1] as const;
/** The standing wall reaches from the left edge of the tower to here, in radii from the axis. */
const STANDING_END = 0.14;
/** The stumps sink this deep into the tower body so that no seam shows. */
const SINK = 8;
const COURSE = 4.4;
const JOINT = 6.4;
const FOOT_SQUASH = 0.36;
const CUT_FACE = 2.4;
const RIM_INK = 1.2;

/** The gradient of the body that `addTower` paints, so that the stumps look like part of it. */
function towerGradient(ctx: Ctx2D, cx: number, r: number, stone: string): CanvasGradient {
  const t = shades(stone);
  return linearGradient(ctx, cx - r, 0, cx + r, 0, [[0, t.highlight], [0.26, t.light], [0.6, t.base], [0.86, t.shade], [1, t.deep]]);
}

/** Stair-stepped stumps of the wall that still stands high on one side of a broken round tower. Paint it right after the tower. */
export function drawBrokenCrown(ctx: Ctx2D, rand: Rng, o: BrokenCrownOptions): void {
  const { cx, cy, r } = o;
  const top = cy - o.h;
  const tones = shades(o.stone);
  const left = cx - r;
  const right = cx + r * STANDING_END;
  const step = (right - left) / STUMPS.length;
  const edge: Vec2[] = [[left, top + SINK]];
  STUMPS.forEach((f, i) => {
    const y = top - o.rise * f * rand.range(0.9, 1.08);
    edge.push([left + i * step + (i === 0 ? 0 : rand.range(-1, 1)), y]);
    edge.push([left + (i + 1) * step + rand.range(-1.4, 0.4), y + rand.range(-1.2, 1.2)]);
  });
  edge.push([right, top + SINK]);

  ctx.save();
  ctx.beginPath();
  edge.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = towerGradient(ctx, cx, r, o.stone);
  ctx.fill();
  ctx.clip();

  const ry = r * FOOT_SQUASH;
  const joints = Math.max(4, Math.round((Math.PI * r) / JOINT));
  ctx.strokeStyle = rgba(tones.deep, 0.34);
  ctx.lineWidth = 0.55;
  for (let k = 1; cy - k * COURSE > top - o.rise - COURSE; k++) {
    const z = cy - k * COURSE;
    ctx.beginPath();
    ctx.ellipse(cx, z, r, ry, 0, 0, Math.PI, false);
    for (let j = 0; j < joints; j++) {
      const th = ((j + 0.5 + (k % 2) * 0.5) / joints) * Math.PI;
      const x = cx + Math.cos(th) * r;
      const y = z + Math.sin(th) * ry;
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - COURSE);
    }
    ctx.stroke();
  }
  ctx.fillStyle = rgba(tones.deep, 0.5);
  ctx.fillRect(right - CUT_FACE, top - o.rise - 2, CUT_FACE, o.rise + SINK + 2);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = RIM_INK;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  edge.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.stroke();
  ctx.restore();
}

export interface BreachOptions {
  x: number;
  /** The sill: the bottom of the opening. */
  y: number;
  w: number;
  h: number;
  stone: string;
  /** Light of the fire (or the hoard) inside. */
  glow: string;
}

/** Outline of the hole in units of the opening: [across, up]. It is wide at the bottom and ragged above. */
const HOLE: readonly Vec2[] = [[-0.5, 0], [-0.56, -0.36], [-0.3, -0.62], [-0.38, -0.82], [-0.04, -1], [0.26, -0.8], [0.2, -0.58], [0.52, -0.3], [0.5, 0]];
const HOLE_JITTER = 0.05;
const RIM = 1.24;
const DARK = '#140d08';
const CHIPS: readonly (readonly [across: number, down: number, size: number])[] = [[-0.62, 0.22, 2.4], [0.42, 0.3, 2], [0.7, 0.1, 1.5]];

/** A ragged hole in a tower wall, with the broken stone around its edge, a glow inside and a few chips fallen below. */
export function drawBreach(ctx: Ctx2D, rand: Rng, o: BreachOptions): void {
  const tones = shades(o.stone);
  const hole = HOLE.map(([u, v]): Vec2 => [o.x + (u + rand.range(-HOLE_JITTER, HOLE_JITTER)) * o.w, o.y + (v + rand.range(-HOLE_JITTER, HOLE_JITTER)) * o.h]);
  const heart: Vec2 = [o.x, o.y - o.h * 0.45];
  const rim = hole.map((p): Vec2 => [heart[0] + (p[0] - heart[0]) * RIM, heart[1] + (p[1] - heart[1]) * RIM]);

  softBlob(ctx, o.x, o.y + o.h * 0.25, o.w * 0.8, o.h * 0.3, o.glow, 0.32);
  shape(ctx, rim, { fill: mix(tones.light, tones.base, 0.4), stroke: INK, width: RIM_INK });
  shape(ctx, hole, { fill: radialGradient(ctx, o.x, o.y, 0, o.h * 1.15, [[0, o.glow], [0.42, mix(o.glow, DARK, 0.55)], [1, DARK]]), stroke: INK, width: RIM_INK });
  shape(ctx, [[o.x - o.w * 0.44, o.y + 0.7], [o.x + o.w * 0.44, o.y + 0.7]], { stroke: tones.highlight, width: 1, closed: false });
  for (const [across, down, size] of CHIPS) {
    const cx = o.x + across * o.w;
    const cy = o.y + down * o.h;
    const chip: Vec2[] = [[cx - size, cy], [cx - size * 0.2, cy - size * 0.8], [cx + size, cy - size * 0.2], [cx + size * 0.5, cy + size * 0.7]];
    shape(ctx, chip, { fill: tones.light, stroke: INK, width: 0.8 });
  }
}
