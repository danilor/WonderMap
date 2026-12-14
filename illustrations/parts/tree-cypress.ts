import { rgba } from '../kit/colors';
import { clipped, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { lerp } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Stage } from './settle-geom';
import { BARK } from './tree';

const DEFAULT_WIDTH = 9;
const DEFAULT_HEIGHT = 32;
const DEFAULT_LEAF = '#35523f';
/** Half width of the crown, as a fraction of its widest point, at evenly spaced heights from the base to the tip. */
const PROFILE: readonly number[] = [0.5, 0.84, 1, 0.97, 0.83, 0.62, 0.4, 0.2, 0];
const WOBBLE = 0.09;
const TRUNK_SHARE = 0.08;
const FLICKS = 9;
const OUTLINE = 2;

const halfWidthAt = (t: number): number => {
  const k = t * (PROFILE.length - 1);
  const i = Math.min(PROFILE.length - 2, Math.floor(k));
  return lerp(PROFILE[i]!, PROFILE[i + 1]!, k - i);
};

export interface CypressOpts {
  w?: number;
  h?: number;
  leaf?: string;
}

/** A tall, narrow, dark cypress (or yew) with a flame-shaped crown, lit from the left. */
export function addCypress(st: Stage, u: number, v: number, o: CypressOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const [x, y] = iso(u, v);
  const w = o.w ?? DEFAULT_WIDTH;
  const h = o.h ?? DEFAULT_HEIGHT;
  const tones = shades(o.leaf ?? DEFAULT_LEAF);
  const trunk = h * TRUNK_SHARE;
  const crown = h - trunk * 0.6;
  const baseY = y - trunk * 0.6;
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  PROFILE.forEach((p, i) => {
    const t = i / (PROFILE.length - 1);
    const half = (w / 2) * p;
    left.push([x - half * (1 + rand.range(-WOBBLE, WOBBLE)), baseY - crown * t]);
    right.push([x + half * (1 + rand.range(-WOBBLE, WOBBLE)), baseY - crown * t]);
  });
  const outline: Vec2[] = [...left, ...right.slice(0, -1).reverse()];
  const flicks = Array.from({ length: FLICKS }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const t = rand.range(0.06, 0.82);
    return { x: x + side * rand.range(0.15, 0.8) * (w / 2) * halfWidthAt(t), y: baseY - crown * t, side, len: rand.range(0.06, 0.12) * h };
  });
  scene.add(u + v, () => {
    softBlob(ctx, x + w * 0.45, y, w * 0.85, w * 0.28, '#1d160c', 0.34);
    shape(ctx, [[x - 0.9, y - trunk], [x + 0.9, y - trunk], [x + 1.3, y], [x - 1.3, y]], { fill: BARK.dark, stroke: INK, width: 0.8 });
    shape(ctx, outline, { fill: INK, stroke: INK, width: OUTLINE, smooth: true });
    shape(ctx, outline, { fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [tones.light, tones.base, tones.shade, tones.deep]), smooth: true });
    clipped(
      ctx,
      outline,
      () => {
        for (const f of flicks) line(ctx, [[f.x, f.y], [f.x + f.side * 0.5, f.y - f.len * 0.55], [f.x + f.side * 0.2, f.y - f.len]], f.side < 0 ? rgba(tones.highlight, 0.55) : rgba(tones.deep, 0.6), 0.8, { smooth: true });
      },
      true,
    );
  });
}
