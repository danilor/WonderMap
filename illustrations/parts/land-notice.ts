import { mix, rgba } from '../kit/colors';
import { dot, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK_W } from './land-post';
import { INK } from './nature-common';

const PAPER = '#efe2bb';
const WAX = '#b3362d';

export interface NoticeStyle {
  /** Centre of the board. */
  x: number;
  y: number;
  w: number;
  h: number;
  wood: string;
  tilt?: number;
}

/** A scrap of paper with a dog-eared corner and a few scribbled lines, held by a pin. */
function drawPaper(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, rot: number, seal: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const sheet: Vec2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - 1.5], [w / 2 - 1.7, h / 2], [-w / 2, h / 2]];
  shape(ctx, sheet.map(([px, py]): Vec2 => [px + 0.7, py + 0.9]), { fill: rgba('#1d160c', 0.35) });
  shape(ctx, sheet, { fill: linearGradient(ctx, -w / 2, -h / 2, w / 2, h / 2, [mix(PAPER, '#ffffff', 0.4), PAPER, mix(PAPER, '#8b6f45', 0.3)]), stroke: INK, width: 0.7 });
  shape(ctx, [[w / 2, h / 2 - 1.5], [w / 2 - 1.7, h / 2], [w / 2 - 1.7, h / 2 - 1.5]], { fill: mix(PAPER, '#8b6f45', 0.45) });
  ctx.save();
  ctx.strokeStyle = rgba(INK, 0.6);
  ctx.lineWidth = 0.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const lines = seal ? 2 : 3;
  for (let i = 0; i < lines; i++) {
    const ly = -h * 0.24 + i * h * 0.2;
    ctx.moveTo(-w * 0.36, ly);
    ctx.lineTo(w * 0.36 * rand.range(0.45, 1), ly + rand.range(-0.2, 0.2));
  }
  ctx.stroke();
  ctx.restore();
  if (seal) dot(ctx, w * 0.12, h * 0.26, 1.5, WAX);
  dot(ctx, 0, -h / 2 + 1.1, 0.75, INK);
  dot(ctx, -0.2, -h / 2 + 0.9, 0.3, '#d9d2c0');
  ctx.restore();
}

/** A small plank board with a framed face and a few papers pinned to it. */
export function drawNoticeBoard(ctx: Ctx2D, rand: Rng, o: NoticeStyle): void {
  const tones = shades(o.wood);
  const hw = o.w / 2;
  const hh = o.h / 2;
  const inset = 1.7;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.tilt ?? 0);
  softBlob(ctx, 1.6, hh + 1.2, hw * 1.1, 2.6, '#1d160c', 0.35);
  const frame: Vec2[] = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  shape(ctx, frame, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, frame, { fill: linearGradient(ctx, -hw, -hh, hw, hh, [tones.light, tones.base, tones.shade]) });
  const panel: Vec2[] = [[-hw + inset, -hh + inset], [hw - inset, -hh + inset], [hw - inset, hh - inset], [-hw + inset, hh - inset]];
  shape(ctx, panel, { fill: linearGradient(ctx, -hw, -hh, hw, hh, [tones.highlight, tones.light, tones.base]), stroke: rgba(tones.deep, 0.7), width: 0.7 });
  for (const f of [-0.34, 0.34]) line(ctx, [[hw * f, -hh + inset], [hw * f, hh - inset]], rgba(tones.deep, 0.4), 0.6);
  drawPaper(ctx, rand, -hw * 0.3, -hh * 0.34, o.w * 0.42, o.h * 0.38, -0.06, false);
  drawPaper(ctx, rand, hw * 0.34, -hh * 0.26, o.w * 0.34, o.h * 0.32, 0.09, false);
  drawPaper(ctx, rand, -hw * 0.04, hh * 0.36, o.w * 0.52, o.h * 0.34, 0.03, true);
  for (const [nx, ny] of [[-hw + 0.9, -hh + 0.9], [hw - 0.9, -hh + 0.9], [-hw + 0.9, hh - 0.9], [hw - 0.9, hh - 0.9]] as const) {
    dot(ctx, nx, ny, 0.62, INK);
  }
  ctx.restore();
}
