import { rgba } from '../kit/colors';
import { ellipse, linearGradient, shades } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Stage } from './settle-geom';

/** Moss greens shared by the ruin parts. */
export const MOSS = { dark: '#4f6e2e', base: '#6b8a3b', light: '#8fae52' } as const;

const COLUMN_RADIUS = 2.6;
const COLUMN_STONE = '#d9d0bd';
const PLINTH_HEIGHT = 2.2;
const SHAFT_FLATTEN = 0.46;
/** `addColumn` lowers a broken shaft by up to this share of its height per unit of `broken`, and jags the top by a few pixels. */
const BREAK_SHARE = 0.3;
const BREAK_JAG = 1.2;
const BREAK_JAG_SCALE = 4;
const GRIME = '#3a2f1a';
const GRIME_ALPHA = 0.22;
const GRIME_HEIGHT = 6;
const JOINT_ALPHA = 0.4;
const JOINT_WIDTH = 0.6;
const JOINT_WOBBLE = 1.1;
const CRACK_ALPHA = 0.55;
const CRACK_WIDTH = 0.6;
const CRACK_STEPS = 4;
const CRACK_SWAY = 0.8;
const CLUMP_COUNT = 5;
const CLUMP_ALPHA = 0.62;
const CLUMP_LIGHT_ALPHA = 0.45;
const FRINGE_STEP = 2.2;
const FRINGE_ALPHA = 0.55;
const FRINGE_LAYERS: readonly (readonly [string, number, number])[] = [[MOSS.base, 1, FRINGE_ALPHA], [MOSS.light, 0.5, 0.4]];

/** Ragged patches of moss growing up from the foot of a vertical face; call inside `inFace`. */
export function mossFringe(ctx: Ctx2D, len: number, maxHeight: number, rand: Rng): void {
  const phase = rand.range(0, TAU);
  const wave = rand.range(0.25, 0.45);
  ctx.save();
  for (const [color, scale, alpha] of FRINGE_LAYERS) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x < len + FRINGE_STEP; x += FRINGE_STEP) {
      const patch = Math.max(0, Math.sin(x * wave + phase) * 0.7 + 0.3);
      ctx.lineTo(Math.min(x, len), maxHeight * scale * patch * rand.range(0.5, 1));
    }
    ctx.lineTo(len, 0);
    ctx.closePath();
    ctx.fillStyle = rgba(color, alpha);
    ctx.fill();
  }
  ctx.restore();
}

export interface ColumnWearOpts {
  h: number;
  r?: number;
  stone?: string;
  /** The `broken` value given to `addColumn`: the wear stays below the lowest possible break. */
  broken?: number;
  /** Height of the moss at the foot as a share of the shaft; 0 leaves the stone clean. */
  moss?: number;
  /** Seams between the stacked drums of the shaft. */
  joints?: number;
  cracks?: number;
}

/** Weathering painted over a column made by `addColumn` (call it right after): drum seams, a grimy foot, moss and cracks. */
export function addColumnWear(st: Stage, u: number, v: number, o: ColumnWearOpts): void {
  const { ctx, iso, scene, rand } = st;
  const r = o.r ?? COLUMN_RADIUS;
  const br = o.broken ?? 0;
  const tones = shades(o.stone ?? COLUMN_STONE);
  const [x, y] = iso(u, v);
  const foot = y - PLINTH_HEIGHT;
  const reach = o.h * (1 - BREAK_SHARE * br) - (br ? BREAK_JAG + BREAK_JAG_SCALE * br + 1 : 0.5);
  if (reach < 1) return;
  const seed = rand.fork(rand.int(0, 1e9));
  const jointCount = o.joints ?? 0;
  const joints = Array.from({ length: jointCount }, (_, i) => (reach * (i + 1)) / (jointCount + 1) + seed.range(-JOINT_WOBBLE, JOINT_WOBBLE)).filter((z) => z > 1 && z < reach);
  const mossHeight = (o.moss ?? 0) * reach;
  // Lumps rather than a band, so the moss does not read as a liquid level; fewer on the lit (left) side.
  const clumps = Array.from({ length: mossHeight > 0 ? CLUMP_COUNT : 0 }, (_, i) => {
    const dx = seed.range(-1, 1);
    const lit = dx < 0 ? 0.65 : 1;
    const ry = Math.max(0.9, mossHeight * seed.range(0.12, 0.3) * lit);
    const front = r * SHAFT_FLATTEN * Math.sqrt(1 - dx * dx);
    return { x: x + dx * r, y: foot + front - ry * seed.range(0.2, 1.4) - (i % 3) * mossHeight * 0.18, rx: r * seed.range(0.25, 0.5), ry };
  });
  const cracks = Array.from({ length: o.cracks ?? 0 }, () => {
    const cx = x + r * seed.range(-0.7, 0.5);
    const top = foot - reach * seed.range(0.3, 0.95);
    const length = reach * seed.range(0.2, 0.45);
    return Array.from({ length: CRACK_STEPS + 1 }, (_, i): Vec2 => [cx + (i ? seed.range(-CRACK_SWAY, CRACK_SWAY) : 0), top + (length * i) / CRACK_STEPS]);
  });
  scene.add(u + v, () => {
    ctx.save();
    const shaft = new Path2D();
    shaft.moveTo(x - r, foot - reach);
    shaft.lineTo(x + r, foot - reach);
    shaft.lineTo(x + r, foot);
    shaft.ellipse(x, foot, r, r * SHAFT_FLATTEN, 0, 0, Math.PI, false);
    shaft.closePath();
    ctx.clip(shaft);
    ctx.fillStyle = linearGradient(ctx, 0, foot + r * SHAFT_FLATTEN, 0, foot - GRIME_HEIGHT, [rgba(GRIME, GRIME_ALPHA), rgba(GRIME, 0)]);
    ctx.fillRect(x - r, foot - GRIME_HEIGHT, r * 2, GRIME_HEIGHT + r);
    ctx.lineCap = 'round';
    for (const z of joints) {
      ctx.beginPath();
      ctx.ellipse(x, foot - z, r, r * SHAFT_FLATTEN, 0, 0, Math.PI, false);
      ctx.strokeStyle = rgba(tones.deep, JOINT_ALPHA);
      ctx.lineWidth = JOINT_WIDTH;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, foot - z - 0.8, r, r * SHAFT_FLATTEN, 0, 0.15, Math.PI - 0.15, false);
      ctx.strokeStyle = rgba(tones.highlight, JOINT_ALPHA);
      ctx.stroke();
    }
    for (const c of cracks) {
      ctx.beginPath();
      c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.strokeStyle = rgba(INK, CRACK_ALPHA);
      ctx.lineWidth = CRACK_WIDTH;
      ctx.stroke();
    }
    for (const c of clumps) ellipse(ctx, c.x, c.y, c.rx, c.ry, { fill: rgba(MOSS.base, CLUMP_ALPHA) });
    for (const c of clumps) ellipse(ctx, c.x - c.rx * 0.25, c.y - c.ry * 0.3, c.rx * 0.6, c.ry * 0.55, { fill: rgba(MOSS.light, CLUMP_LIGHT_ALPHA) });
    ctx.restore();
  });
}
