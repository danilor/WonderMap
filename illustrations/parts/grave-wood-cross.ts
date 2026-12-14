import { rgba } from '../kit/colors';
import { line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { INK, WOOD } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_HEIGHT = 9;
const MIN_POST = 1.4;
const POST_RATIO = 0.16;
const ARM_SPAN = 0.62;
const ARM_RISE = 0.7;
const ARM_THICK = 0.85;
const OUTLINE = 1.7;
const EARTH = '#7a6a48';

export interface WoodCrossOpts {
  h?: number;
  /** Tilt of the whole cross in radians. */
  lean?: number;
  wood?: string;
}

/** Corners of a plank centred on `(cx, cy)`, tilted by `tilt` radians from the horizontal. */
function plank(cx: number, cy: number, len: number, thick: number, tilt: number): Vec2[] {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const at = (x: number, y: number): Vec2 => [cx + x * c - y * s, cy + x * s + y * c];
  return [at(-len / 2, -thick / 2), at(len / 2, -thick / 2), at(len / 2, thick / 2), at(-len / 2, thick / 2)];
}

/** A rough wooden grave cross: a leaning post and a slightly crooked crossbar. */
export function addWoodCross(st: Stage, u: number, v: number, o: WoodCrossOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const [x, y] = iso(u, v);
  const h = o.h ?? DEFAULT_HEIGHT;
  const lean = o.lean ?? 0;
  const tones = shades(o.wood ?? WOOD.base);
  const w = Math.max(MIN_POST, h * POST_RATIO);
  const armTilt = rand.range(-0.1, 0.1);
  const armY = -h * ARM_RISE;
  const post: Vec2[] = [[-w / 2, 0], [-w / 2, -h + w * 0.4], [-w * 0.1, -h], [w / 2, -h + w * 0.25], [w / 2, 0]];
  const arm = plank(rand.range(-0.2, 0.2), armY, h * ARM_SPAN, w * ARM_THICK, armTilt);
  scene.add(u + v, () => {
    ctx.save();
    softBlob(ctx, x + h * 0.22, y + 0.3, h * 0.7, h * 0.2, '#1d160c', 0.3);
    ctx.fillStyle = rgba(EARTH, 0.85);
    ctx.beginPath();
    ctx.ellipse(x - 0.2, y + 1.3, h * 0.42, h * 0.15, 0, 0, TAU);
    ctx.fill();
    ctx.translate(x, y);
    ctx.rotate(lean);
    for (const poly of [post, arm]) shape(ctx, poly, { fill: INK, stroke: INK, width: OUTLINE });
    shape(ctx, post, { fill: linearGradient(ctx, -w / 2, 0, w / 2, 0, [tones.light, tones.base, tones.shade]) });
    shape(ctx, arm, { fill: linearGradient(ctx, 0, armY - w / 2, 0, armY + w / 2, [tones.light, tones.base, tones.shade]) });
    line(ctx, [[-w * 0.12, -h * 0.06], [-w * 0.08, -h * 0.52]], rgba(tones.deep, 0.75), 0.5);
    line(ctx, [[arm[0]![0] + 0.6, armY - armTilt * h * 0.3], [arm[1]![0] - 0.6, armY + armTilt * h * 0.3]], rgba(tones.deep, 0.6), 0.45);
    ctx.restore();
  });
}
