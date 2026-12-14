import { darken, lighten, rgba } from '../kit/colors';
import { clipped, ellipse, linearGradient, shape, softBlob, taper } from '../kit/draw';
import { clamp, lerp } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import type { Stone } from './nature-stone';

const INK_W = 1.2;
/** How far the foot bows towards the viewer. */
const FOOT_BOW = 2.4;
/** 1 keeps the flanks straight; higher values flare them out at the foot. */
const FLARE = 1.6;
/** How far a stratum may jut out or wear back from the flank of a wide blade. */
const MAX_LEDGE = 1.5;
/** How much narrower the top is than the foot, per side, as a fraction of the width. */
const TOP_INSET = 0.18;
/** Where the ridge between the two facets runs, as a fraction of the width from the left. */
const RIDGE_AT = 0.64;
const SUNLIT = '#fff0cd';
const SHADE = '#30160a';

export interface FinOptions {
  cx: number;
  /** Ground contact, at the middle of the foot. */
  baseY: number;
  /** Width at the foot. */
  w: number;
  /** Height of the highest point above the ground. */
  h: number;
  stone: Stone;
  /** Sideways offset of the top as a fraction of the width. */
  lean?: number;
  /** Narrowing of the top, per side, as a fraction of the width (default 0.18). */
  inset?: number;
  rand: Rng;
}

/**
 * A blade of rock: terraced flanks, a ragged crest under a flat lid, and two facets that meet along a ridge,
 * the sunlit one on the left. The strata run across both facets.
 */
export function drawFin(ctx: Ctx2D, o: FinOptions): void {
  const { rand, cx, baseY, w, h, stone } = o;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const sy = baseY - h;
  const lean = (o.lean ?? 0) * w;
  const inset = o.inset ?? TOP_INSET;
  const tl = x0 + w * inset + lean;
  const tr = x1 - w * inset + lean;
  const span = tr - tl;

  // The crest steps down in a notch before it reaches the ridge, and ends lower on the shaded side.
  // Drops scale with the width of the top so that a narrow blade is not split in two.
  const drop = (a: number, b: number): number => sy + span * rand.range(a, b);
  const crest: Vec2[] = [
    [tl, drop(0, 0.1)],
    [lerp(tl, tr, 0.3), drop(0.03, 0.15)],
    [lerp(tl, tr, 0.5), drop(0.15, 0.3)],
    [lerp(tl, tr, RIDGE_AT), drop(0.05, 0.2)],
    [tr, drop(0.25, 0.45)],
  ];
  const lid = clamp(w * 0.07, 1.8, 3.2);
  const back: Vec2[] = crest.map(([x, y]): Vec2 => [x + lid * 0.7, y - lid]);

  const steps = clamp(Math.round(h / 12), 3, 7);
  const ledge = clamp(w * 0.05, 0.6, MAX_LEDGE);
  // Every stratum juts out or wears back a little, which terraces the flank.
  const flank = (footX: number, end: Vec2): Vec2[] => {
    const pts: Vec2[] = [];
    for (let i = 1; i < steps; i++) {
      const f = (i + rand.range(-0.25, 0.25)) / steps;
      const x = end[0] + (footX - end[0]) * Math.pow(1 - f, FLARE);
      const y = lerp(baseY, end[1], f);
      pts.push([x + rand.range(-ledge, ledge), y + 1], [x + rand.range(-ledge, ledge), y - 1]);
    }
    return pts;
  };
  const left = flank(x0, crest[0]!);
  const right = flank(x1, crest[4]!).reverse();

  const kx = lerp(x0, x1, RIDGE_AT) + rand.range(-0.06, 0.06) * w;
  const foot: Vec2[] = [[x0, baseY], [lerp(x0, kx, 0.5), baseY + FOOT_BOW * 0.8], [kx, baseY + FOOT_BOW], [lerp(kx, x1, 0.5), baseY + FOOT_BOW * 0.8], [x1, baseY]];
  const peak = crest[3]!;
  const ridge: Vec2[] = [0.35, 0.7].map((f): Vec2 => [lerp(peak[0], kx, f) + rand.range(-1.2, 1.2), lerp(peak[1], baseY, f)]);
  const spine: Vec2[] = [peak, ...ridge, foot[2]!];

  const outline: Vec2[] = [foot[0]!, ...left, ...back, ...right, foot[4]!, foot[3]!, foot[2]!, foot[1]!];
  const lit: Vec2[] = [foot[0]!, ...left, ...crest.slice(0, 4), ...ridge, foot[2]!, foot[1]!];
  const dim: Vec2[] = [peak, crest[4]!, ...right, foot[4]!, foot[3]!, foot[2]!, ...ridge.slice().reverse()];

  const n = clamp(Math.round(h / 10), 4, 9);
  const dip = rand.range(-0.07, 0.07);
  const edge = (k: number, x: number): number => baseY - (h * k) / n + dip * (x - cx) + Math.sin(x * 0.4 + k * 1.9) * 0.8;
  const xs: number[] = [];
  for (let x = x0 - 6; x <= x1 + 6; x += 4) xs.push(x);
  const strata = (): void => {
    for (let k = 0; k < n; k++) {
      const color = stone.bands[k % stone.bands.length]!;
      const upper = xs.map((x): Vec2 => [x, k === n - 1 ? sy - 40 : edge(k + 1, x)]);
      const lower = xs.map((x): Vec2 => [x, k === 0 ? baseY + 40 : edge(k, x)]).reverse();
      shape(ctx, [...upper, ...lower], { fill: color });
      if (k < n - 1) shape(ctx, upper, { stroke: rgba(darken(color, 0.55), 0.4), width: 0.8, closed: false });
    }
  };
  const flutes = (xa: number, xb: number, count: number): void => {
    const dark = darken(stone.bands[0]!, 0.5);
    for (let i = 0; i < count; i++) {
      const x = rand.range(xa, xb);
      const y0 = sy + h * rand.range(0.1, 0.3);
      const y1 = y0 + h * rand.range(0.25, 0.5);
      taper(ctx, [[x, y0], [x + rand.range(-1, 1), (y0 + y1) / 2], [x + rand.range(-1.2, 1.2), y1]], 0.4, rand.range(1.1, 1.9), rgba(dark, 0.42));
    }
  };

  const rx = w * 0.72;
  const ry = 2.5 + w * 0.07;
  softBlob(ctx, cx + w * 0.3, baseY + FOOT_BOW, rx * 1.2, ry * 1.1, '#1d160c', 0.32);
  ellipse(ctx, cx, baseY + 1, rx, ry, {
    fill: linearGradient(ctx, cx - rx, 0, cx + rx, 0, [lighten(stone.skirt, 0.18), stone.skirt, darken(stone.skirt, 0.22)]),
    stroke: INK,
    width: INK_W,
  });

  shape(ctx, outline, { fill: INK, stroke: INK, width: INK_W * 2, join: 'round' });

  const xl = Math.min(peak[0], kx);
  const xr = Math.max(peak[0], kx);
  clipped(ctx, lit, () => {
    strata();
    ctx.fillStyle = linearGradient(ctx, x0, 0, xr, 0, [[0, rgba(SUNLIT, 0.34)], [1, rgba(SUNLIT, 0)]]);
    ctx.fillRect(x0 - 2, sy - 4, xr - x0 + 4, h + 10);
    flutes(x0 + w * 0.1, xr, Math.round(w / 9));
    shape(ctx, [foot[0]!, ...left, crest[0]!].map(([x, y]): Vec2 => [x + 1.3, y]), { stroke: rgba(SUNLIT, 0.5), width: 1, closed: false });
  });
  clipped(ctx, dim, () => {
    strata();
    ctx.fillStyle = linearGradient(ctx, xl, 0, x1, 0, [[0, rgba(SHADE, 0.3)], [1, rgba(SHADE, 0.52)]]);
    ctx.fillRect(xl - 2, sy - 4, x1 - xl + 4, h + 10);
    flutes(xl, x1 - w * 0.1, Math.round(w / 9));
  });
  shape(ctx, spine, { stroke: rgba(INK, 0.35), width: 0.9, closed: false, smooth: true });
  shape(ctx, spine.map(([x, y]): Vec2 => [x - 1, y]), { stroke: rgba(SUNLIT, 0.3), width: 0.8, closed: false, smooth: true });

  shape(ctx, [...crest, ...back.slice().reverse()], {
    fill: linearGradient(ctx, tl, 0, tr, 0, [lighten(stone.top, 0.2), stone.top, darken(stone.top, 0.15)]),
    stroke: rgba(INK, 0.55),
    width: 0.8,
    join: 'round',
  });
}
