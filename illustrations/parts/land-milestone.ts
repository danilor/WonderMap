import { rgba } from '../kit/colors';
import { clipped, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK_W } from './land-post';
import { INK, pebble, sprinkle } from './nature-common';

const CAIRN_STONES = ['#a9a190', '#8f8878', '#bcb4a1', '#9c9484'] as const;

export interface MilestoneStyle {
  /** Centre of the foot. */
  x: number;
  foot: number;
  w: number;
  h: number;
  stone: string;
}

/** A pointed stone pillar with an arrow cut into its face and a few lines of worn script. */
export function drawMilestone(ctx: Ctx2D, rand: Rng, o: MilestoneStyle): void {
  const tones = shades(o.stone);
  const { x, foot, w, h } = o;
  const j = (): number => rand.range(-0.5, 0.5);
  const body: Vec2[] = [
    [x - w * 0.54, foot],
    [x - w * 0.48 + j(), foot - h * 0.5],
    [x - w * 0.42 + j(), foot - h * 0.8],
    [x + w * 0.02, foot - h],
    [x + w * 0.4 + j(), foot - h * 0.77],
    [x + w * 0.47 + j(), foot - h * 0.48],
    [x + w * 0.54, foot],
  ];
  softBlob(ctx, x + w * 0.3, foot + 0.6, w * 0.95, 2.8, '#1d160c', 0.4);
  shape(ctx, body, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, body, { fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [[0, tones.highlight], [0.3, tones.light], [0.62, tones.base], [1, tones.shade]]) });
  clipped(ctx, body, () => {
    shape(ctx, [body[3]!, body[4]!, body[5]!, body[6]!, [x + w * 0.2, foot], [x + w * 0.12, foot - h * 0.55]], { fill: rgba(tones.deep, 0.3) });
    sprinkle(ctx, rand, x, foot - h * 0.45, w * 0.4, h * 0.42, 18, rgba(tones.deep, 0.5), 0.5);
    sprinkle(ctx, rand, x - w * 0.15, foot - h * 0.5, w * 0.3, h * 0.4, 8, rgba(tones.highlight, 0.7), 0.45);
  });
  line(ctx, [[x - w * 0.4, foot - h * 0.76], [x - w * 0.46, foot - h * 0.48]], rgba(tones.highlight, 0.7), 0.9);
  line(ctx, [[x + w * 0.05, foot - h * 0.97], [x + w * 0.1, foot - h * 0.86], [x + w * 0.04, foot - h * 0.78]], rgba(tones.deep, 0.6), 0.7);

  const ax = x - w * 0.03;
  const base = foot - h * 0.36;
  const head = h * 0.2;
  const arrow: Vec2[] = [[ax - 1.3, base], [ax - 1.3, base - head], [ax - 3.7, base - head], [ax, base - h * 0.32], [ax + 3.7, base - head], [ax + 1.3, base - head], [ax + 1.3, base]];
  shape(ctx, arrow.map(([px, py]): Vec2 => [px + 0.7, py + 0.8]), { fill: rgba(tones.highlight, 0.7) });
  shape(ctx, arrow, { fill: rgba(tones.deep, 0.8) });
  ctx.save();
  ctx.strokeStyle = rgba(tones.deep, 0.65);
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [dy, half] of [[h * 0.24, 4.2], [h * 0.16, 2.8]] as const) {
    ctx.moveTo(ax - half, foot - dy);
    ctx.lineTo(ax + half, foot - dy + rand.range(-0.3, 0.3));
  }
  ctx.stroke();
  ctx.restore();
}

export interface CairnStyle {
  /** Centre of the foot. */
  x: number;
  foot: number;
  w: number;
}

/** Rows of stacked stones, each row nestled between the stones below, topped by a flat stone that points the way. */
export function drawCairn(ctx: Ctx2D, rand: Rng, o: CairnStyle): void {
  const rows: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
    [[-0.24, 0.3], [0.2, 0.26]],
    [[-0.12, 0.21], [0.13, 0.19]],
    [[0.02, 0.19]],
    [[-0.03, 0.13]],
  ];
  softBlob(ctx, o.x + o.w * 0.2, o.foot + 1, o.w * 0.85, 3, '#1d160c', 0.4);
  let top = o.foot;
  rows.forEach((row, ri) => {
    let rowTop = top;
    row.forEach(([dx, rr], i) => {
      const r = rr * o.w;
      const y = ri === 0 ? o.foot - r * 0.5 : top + r * 0.5;
      pebble(ctx, rand, o.x + dx * o.w + rand.range(-0.4, 0.4), y, r, CAIRN_STONES[(ri + i) % CAIRN_STONES.length]!, INK);
      rowTop = Math.min(rowTop, y - r * 0.9);
    });
    top = rowTop;
  });
  const tones = shades(CAIRN_STONES[2]);
  const px = o.x + 0.5;
  const py = top + 0.6;
  const slab: Vec2[] = [[px - 6.5, py + 0.4], [px - 5, py - 1.6], [px + 3.5, py - 2.2], [px + 8.2, py - 0.3], [px + 3.4, py + 1.5], [px - 5.6, py + 2]];
  shape(ctx, slab, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, slab, { fill: linearGradient(ctx, px - 6, py - 2, px + 6, py + 2, [tones.highlight, tones.base, tones.shade]) });
  line(ctx, [[px - 4.6, py - 1], [px + 2.8, py - 1.5]], rgba(tones.highlight, 0.8), 0.7);
}
