import { mix, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shape, softBlob } from '../kit/draw';
import { TAU, lerp } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { addCampfire } from './settle-camp';
import { INK, WOOD } from './settle-geom';
import type { Stage } from './settle-geom';
import { addSmoke } from './settle-ruin';

/** Cooking fires: a campfire under a tripod pot or a roasting spit, plus the pool of light it throws on the ground. Positions are grid coordinates like the other `settle-*` parts. */

const GLOW = '#ffb347';
// Ground decals sit at 1e6 and above; the glow is painted right after them and before every object.
const GLOW_DEPTH = 1e6 - 0.5;
const IRON = '#3b3631';
const STEW = '#6e3f22';
const MEAT = '#b4553a';
const POLE_HIGHLIGHT = '#d9b886';
const LEG_INK = 2.3;
const LEG_WOOD = 1.2;
const GLOW_RADIUS = 12;
const TRIPOD_HEIGHT = 15;
const TRIPOD_SPREAD = 4.6;
// Unit directions of the feet on the ground: one behind the fire, two in front so no leg stands in the flame.
const FEET: readonly Vec2[] = [[0.71, 0.71], [-0.97, 0.26], [0.26, -0.97]];
const LEG_OVERSHOOT = 1.5;
const CHAIN_DROP = 3.4;
const POT_RADIUS = 3;
const POT_HEIGHT = 4.2;
const SPIT_HEIGHT = 8.5;
const SPIT_SPAN = 6;
const ROAST_RX = 3.9;
const ROAST_RY = 2.4;
// The u axis runs up and to the right on screen, and so does a roast skewered along it.
const SPIT_ANGLE = -Math.atan2(0.5, 0.866);
const STEAM_PUFFS = 2;
const STEAM_SIZE = 1.9;
const PLUME_PUFFS = 11;
const PLUME_RISE = 26;
const PLUME_DRIFT = 7;
const PLUME_SWAY = 2.2;
const PLUME_RADII: readonly [number, number] = [1.6, 5.2];
const PLUME_ALPHA: readonly [number, number] = [0.8, 0.45];
const SMOKE_NEAR = '#5a534c';
const SMOKE_FAR = '#9d978d';
/** Where the camp fire's flame ends, per unit of size. */
const FLAME_TOP = 11;

export interface CookfireOpts {
  /** Scales the fire together with its rig, pot and smoke; 1 is the stock campfire. */
  size?: number;
  rig?: 'tripod' | 'spit' | 'none';
  /** Steam from the pot, or a long plume of woodsmoke. */
  smoke?: 'steam' | 'plume';
}

/** A pool of warm firelight on the ground around a fire; the flame itself is drawn by `addCampfire`. */
export function addFireGlow(st: Stage, u: number, v: number, r = 14): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  scene.add(GLOW_DEPTH, () => {
    softBlob(ctx, x, y, r * 1.7, r * 0.95, GLOW, 0.2);
    softBlob(ctx, x, y, r, r * 0.55, GLOW, 0.3);
  });
}

/** An iron pot seen from above-front: `(x, y)` is the middle of its rim. */
function drawPot(ctx: Ctx2D, x: number, y: number, k: number): void {
  const r = POT_RADIUS * k;
  const h = POT_HEIGHT * k;
  const ry = r * 0.36;
  const body: Vec2[] = [[x - r, y], [x - r * 1.1, y + h * 0.5], [x - r * 0.72, y + h * 0.95], [x, y + h + ry * 0.5], [x + r * 0.72, y + h * 0.95], [x + r * 1.1, y + h * 0.5], [x + r, y]];
  shape(ctx, body, { fill: linearGradient(ctx, x - r, 0, x + r, 0, [[0, '#6a645c'], [0.4, IRON], [1, '#24201c']]), stroke: INK, width: 0.8, smooth: true });
  line(ctx, [[x - r, y], [x, y - r * 0.9], [x + r, y]], INK, 0.7, { smooth: true });
  ellipse(ctx, x, y, r, ry, { fill: STEW, stroke: INK, width: 0.8 });
  ellipse(ctx, x - r * 0.3, y - ry * 0.1, r * 0.4, ry * 0.4, { fill: rgba('#e0a064', 0.7) });
}

function tripod(st: Stage, u: number, v: number, k: number, steam: boolean): void {
  const { ctx, iso, scene } = st;
  const R = TRIPOD_SPREAD * k;
  const height = TRIPOD_HEIGHT * k;
  const apex = iso(u, v, height);
  const [back, ...front] = FEET.map(([du, dv]): Vec2 => iso(u + du * R, v + dv * R));
  const leg = (foot: Vec2): void => {
    const over = (LEG_OVERSHOOT * k) / height;
    const top: Vec2 = [apex[0] + (apex[0] - foot[0]) * over, apex[1] + (apex[1] - foot[1]) * over];
    line(ctx, [foot, top], INK, LEG_INK);
    line(ctx, [foot, top], WOOD.base, LEG_WOOD);
    line(ctx, [[foot[0] - 0.3, foot[1] - 1], [top[0] - 0.3, top[1]]], rgba(POLE_HIGHLIGHT, 0.55), 0.4);
  };
  scene.add(u + v + R, () => leg(back!));
  scene.add(u + v - 0.8, () => {
    for (const foot of front) leg(foot);
    const potY = apex[1] + CHAIN_DROP * k;
    line(ctx, [apex, [apex[0], potY - POT_RADIUS * k * 0.9]], INK, 0.8, { dash: [0.9, 0.7] });
    drawPot(ctx, apex[0], potY, k);
  });
  if (steam) addSmoke(st, u, v, (TRIPOD_HEIGHT - CHAIN_DROP) * k, STEAM_PUFFS, STEAM_SIZE * k);
}

function spit(st: Stage, u: number, v: number, k: number): void {
  const { ctx, iso, scene } = st;
  const S = SPIT_SPAN * k;
  const height = SPIT_HEIGHT * k;
  const post = (side: 1 | -1): void => {
    const foot = iso(u + S * side, v);
    const top = iso(u + S * side, v, height);
    for (const [col, w] of [[INK, LEG_INK], [WOOD.base, LEG_WOOD]] as const) {
      line(ctx, [foot, top], col, w);
      line(ctx, [[top[0] - 1.6 * k, top[1] - 2 * k], top, [top[0] + 1.6 * k, top[1] - 2 * k]], col, w * 0.85);
    }
  };
  scene.add(u + v + S + 0.1, () => post(1));
  scene.add(u + v - S, () => post(-1));
  scene.add(u + v - 0.8, () => {
    const a = iso(u - S, v, height);
    const b = iso(u + S, v, height);
    line(ctx, [a, b], INK, 1.9);
    line(ctx, [a, b], mix(WOOD.base, POLE_HIGHLIGHT, 0.35), 0.9);
    const [x, y] = iso(u, v, height);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(SPIT_ANGLE);
    ellipse(ctx, 0, 0, ROAST_RX * k, ROAST_RY * k, { fill: linearGradient(ctx, 0, -ROAST_RY * k, 0, ROAST_RY * k, [[0, '#d98a62'], [0.55, MEAT], [1, '#7c3320']]), stroke: INK, width: 0.8 });
    line(ctx, [[-2.4 * k, -0.7 * k], [1.6 * k, -1.2 * k]], rgba('#f2b88e', 0.8), 0.7);
    ctx.restore();
  });
}

/** A tall, slowly widening column of woodsmoke; painted over everything, like all smoke. */
function plume(st: Stage, u: number, v: number, z: number, k: number): void {
  const { ctx, iso, scene, rand } = st;
  const [x, y] = iso(u, v, z);
  const seed = rand.fork(rand.int(0, 1e9));
  const phase = seed.range(0, TAU);
  scene.add(-1e6 + u + v, () => {
    for (let i = 0; i < PLUME_PUFFS; i++) {
      const t = i / (PLUME_PUFFS - 1);
      const r = lerp(PLUME_RADII[0], PLUME_RADII[1], t) * k;
      const px = x + (t * PLUME_DRIFT + Math.sin(phase + t * 4.2) * PLUME_SWAY * t) * k + seed.range(-0.5, 0.5);
      const py = y - t * PLUME_RISE * k;
      const tone = mix(SMOKE_NEAR, SMOKE_FAR, t);
      const alpha = lerp(PLUME_ALPHA[0], PLUME_ALPHA[1], t);
      softBlob(ctx, px, py, r * 1.3, r * 1.15, tone, alpha * 0.7);
      softBlob(ctx, px, py, r * 0.8, r * 0.72, tone, alpha);
    }
  });
}

/** A campfire with a ground glow and, optionally, a pot on a tripod or a roast on a spit above it. */
export function addCookfire(st: Stage, u: number, v: number, o: CookfireOpts = {}): void {
  const size = o.size ?? 1;
  const rig = o.rig ?? 'none';
  addFireGlow(st, u, v, GLOW_RADIUS * size);
  addCampfire(st, u, v, size);
  if (rig === 'tripod') tripod(st, u, v, size, o.smoke === 'steam');
  if (rig === 'spit') spit(st, u, v, size);
  if (o.smoke === 'plume') plume(st, u, v, (rig === 'tripod' ? TRIPOD_HEIGHT : FLAME_TOP) * size + 1, size);
}
