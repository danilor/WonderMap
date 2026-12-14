import { softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { darken, disc, fold, inkEllipse, inkLine, inkPoly, lighten, litBall, sideFill, thin } from './town-people-ink';
import { CLOTH, STEEL, WOOD } from './town-people-palette';
import type { Gfx, PropKind, PropSpec, Rig } from './town-people-types';

export type PropFn = (g: Gfx, p: PropSpec, rig: Rig) => void;

export const col = (p: PropSpec, d: string): string => p.color ?? d;
export const acc = (p: PropSpec, d: string): string => p.accent ?? d;

/** A straight wooden shaft through the grip, `top` and `bottom` being relative to the hand. */
export function shaft(g: Gfx, top: number, bottom: number, color: string, w = 2.1): void {
  inkLine(g, [[0, top], [0, bottom]], w, color, { edge: g.lw * 0.7, shade: false });
}

export function steelLine(g: Gfx, pts: readonly Vec2[], w = 1.5): void {
  inkLine(g, pts, w, STEEL, { edge: g.lw * 0.55, shade: false });
}

/** A hanging pail, origin at the top centre of its rim. */
export function pail(g: Gfx, w: number, h: number, wood: string, water?: string): void {
  const { ctx } = g;
  inkPoly(g, [[-w, 0], [w, 0], [w * 0.8, h], [-w * 0.8, h]], sideFill(ctx, wood, -w, w), 0.5);
  thin(g, [[-w * 0.92, h * 0.3], [w * 0.92, h * 0.3]], '#6b6f75', 0.5, 0.9);
  thin(g, [[-w * 0.84, h * 0.72], [w * 0.84, h * 0.72]], '#6b6f75', 0.5, 0.9);
  inkEllipse(g, 0, 0, w, 0.85, water ?? darken(wood, 0.45), 0, g.lw * 0.8);
}

function staff(g: Gfx, p: PropSpec): void {
  const wood = col(p, WOOD);
  shaft(g, -12.5, 11.5, wood);
  litBall(g, 0, -12.8, 1.5, 1.5, lighten(wood, 0.1));
}

function crook(g: Gfx, p: PropSpec): void {
  const wood = col(p, WOOD);
  inkLine(g, [[0, 11.5], [0, -11], [0.4, -13.8], [2.8, -15.4], [5.0, -14], [4.8, -11.6]], 2.1, wood, { edge: g.lw * 0.7, shade: false });
}

function orb(g: Gfx, p: PropSpec): void {
  const wood = col(p, '#6b4a30');
  const glow = acc(p, '#8fe3ff');
  shaft(g, -11, 11.5, wood, 2.3);
  softBlob(g.ctx, 0, -14.4, 7.5, 7.5, glow, 0.55);
  for (const s of [-1, 1]) inkLine(g, [[s * 0.9, -10.6], [s * 2.5, -12.6], [s * 2.4, -15.2]], 1.5, wood, { edge: g.lw * 0.55, shade: false });
  litBall(g, 0, -14.4, 2.1, 2.1, glow);
  disc(g, -0.7, -15.1, 0.55, 'rgba(255,255,255,0.9)');
}

function spear(g: Gfx, p: PropSpec): void {
  shaft(g, -14, 13.5, col(p, WOOD), 2.0);
  inkPoly(g, [[0, -21.8], [2.0, -16.4], [0, -14.2], [-2.0, -16.4]], sideFill(g.ctx, STEEL, -2, 2), 0.5);
  thin(g, [[0, -20], [0, -15.6]], '#ffffff', 0.35, 0.7);
  if (p.accent) {
    inkPoly(g, [[0.5, -13.4], [5.2, -12.6], [4.0, -10.9], [5.4, -8.8], [0.5, -9.8]], p.accent, 0.4, g.lw * 0.7);
  }
}

function pitchfork(g: Gfx, p: PropSpec): void {
  shaft(g, -8.5, 12, col(p, WOOD));
  steelLine(g, [[-2.4, -9.4], [2.4, -9.4]], 1.8);
  for (const x of [-2.4, 0, 2.4]) steelLine(g, [[x, -9.2], [x, -14.6]], 1.4);
}

function rake(g: Gfx, p: PropSpec): void {
  shaft(g, -13.5, 9, col(p, WOOD));
  inkLine(g, [[-3.8, 9.8], [3.8, 9.8]], 2.0, '#8a6a44', { edge: g.lw * 0.7, shade: false });
  for (const x of [-3.2, -1.1, 1.1, 3.2]) steelLine(g, [[x, 10.2], [x, 12.8]], 1.2);
}

function scythe(g: Gfx, p: PropSpec): void {
  shaft(g, -16, 12.5, col(p, WOOD), 1.9);
  inkLine(g, [[-0.4, -8.5], [-2.6, -8.1]], 1.6, '#6b4a2a', { edge: g.lw * 0.5, shade: false });
  inkPoly(g, [[0, -15.2], [-3.6, -17.2], [-7.6, -16.2], [-10.2, -12.6], [-8.4, -13.2], [-6.0, -14.8], [-3.0, -15.0], [0, -13.6]], sideFill(g.ctx, STEEL, -10, 0), 0.4, g.lw * 0.9);
}

function pickaxe(g: Gfx, p: PropSpec): void {
  shaft(g, -5.5, 9, col(p, WOOD), 2.1);
  inkPoly(g, [[-7.0, -3.2], [-3.8, -6.6], [0, -7.4], [3.8, -6.6], [7.0, -3.2], [3.8, -5.0], [0, -5.4], [-3.8, -5.0]], sideFill(g.ctx, STEEL, -7, 7), 0.5);
  thin(g, [[-3, -6.4], [2.6, -6.5]], '#ffffff', 0.35, 0.7);
}

function hammer(g: Gfx, p: PropSpec): void {
  shaft(g, -5, 6.2, col(p, WOOD), 2.1);
  inkPoly(g, [[-3.5, -8], [3.5, -8], [3.5, -3.6], [-3.5, -3.6]], sideFill(g.ctx, col(p, '#8f98a3'), -3.5, 3.5), 0.5);
  thin(g, [[-3.0, -7.3], [2.8, -7.3]], '#ffffff', 0.4, 0.6);
}

function tongs(g: Gfx): void {
  inkLine(g, [[-1.0, 7.5], [0, 0], [0.9, -5.6]], 1.6, '#6e747c', { edge: g.lw * 0.6, shade: false });
  inkLine(g, [[1.0, 7.5], [0, 0], [-0.9, -5.6]], 1.6, '#6e747c', { edge: g.lw * 0.6, shade: false });
  softBlob(g.ctx, 0, -7.2, 4.8, 4.8, '#ff8a2a', 0.65);
  inkPoly(g, [[-1.6, -6.0], [1.6, -6.0], [1.6, -9.0], [-1.6, -9.0]], '#ff9d3c', 0.3, g.lw * 0.7);
  thin(g, [[-0.8, -8.5], [0.8, -8.5]], '#fff1b0', 0.5, 0.9);
}

function plank(g: Gfx, p: PropSpec): void {
  const wood = col(p, '#c79a60');
  inkPoly(g, [[-11, -1.6], [15, -1.6], [15, 1.6], [-11, 1.6]], linearGradientY(g.ctx, wood, -1.6, 1.6), 0.4);
  thin(g, [[-9, -0.3], [5, -0.3]], darken(wood, 0.3), 0.3, 0.6);
  thin(g, [[-2, 0.7], [13, 0.7]], darken(wood, 0.3), 0.3, 0.5);
  disc(g, 13.2, 0, 0.35, '#4a3a2a');
  disc(g, -9.2, 0, 0.35, '#4a3a2a');
}

function linearGradientY(ctx: Ctx2D, color: string, y0: number, y1: number): CanvasGradient {
  const gr = ctx.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, lighten(color, 0.28));
  gr.addColorStop(1, darken(color, 0.12));
  return gr;
}

function sack(g: Gfx, p: PropSpec): void {
  const cloth = col(p, '#c9a874');
  inkPoly(g, [[-3.2, 0.6], [-4.4, 3.4], [-4.2, 6.2], [-2.0, 8.0], [2.2, 8.0], [4.2, 6.2], [4.4, 3.4], [3.2, 0.6], [1.2, -0.6], [-1.2, -0.6]], sideFill(g.ctx, cloth, -4.4, 4.4), 2.2);
  thin(g, [[-1.8, 0.2], [1.8, 0.2]], darken(cloth, 0.55), 0.7, 0.95);
  fold(g, [[1.4, 2.6], [2.2, 6.6]], cloth, 0.45);
  fold(g, [[-2.2, 3.0], [-2.6, 5.8]], cloth, 0.3);
  if (p.accent) inkPoly(g, [[-1.0, 3.6], [1.0, 3.6], [1.0, 5.6], [-1.0, 5.6]], p.accent, 0.2, g.lw * 0.5);
}

function basket(g: Gfx, p: PropSpec): void {
  const wicker = col(p, '#c4924f');
  const goods = acc(p, CLOTH.madder);
  inkLine(g, [[-3.9, 1.8], [-3.2, -1.6], [0, -2.9], [3.2, -1.6], [3.9, 1.8]], 1.6, '#8a5f33', { edge: g.lw * 0.6, shade: false });
  for (const [x, y, r] of [[-2.3, 1.5, 1.5], [0.4, 0.9, 1.6], [2.5, 1.6, 1.4], [-0.4, 2.0, 1.4]] as const) litBall(g, x, y, r, r, goods);
  inkPoly(g, [[-4.4, 1.8], [4.4, 1.8], [3.4, 6.2], [-3.4, 6.2]], sideFill(g.ctx, wicker, -4.4, 4.4), 0.9);
  thin(g, [[-3.9, 3.4], [3.9, 3.4]], darken(wicker, 0.4), 0.35, 0.7);
  thin(g, [[-3.6, 4.8], [3.6, 4.8]], darken(wicker, 0.4), 0.35, 0.7);
  for (const x of [-2.4, 0, 2.4]) thin(g, [[x, 2.2], [x * 0.8, 6.0]], darken(wicker, 0.35), 0.3, 0.55);
}

function bucket(g: Gfx, p: PropSpec): void {
  const wood = col(p, '#a8743f');
  inkLine(g, [[-2.8, 1.2], [-2.0, -1.8], [2.0, -1.8], [2.8, 1.2]], 1.3, '#6b6f75', { edge: g.lw * 0.5, shade: false });
  g.ctx.save();
  g.ctx.translate(0, 1.2);
  pail(g, 3.0, 5.4, wood, acc(p, '#5aa8d8'));
  g.ctx.restore();
}

function yoke(g: Gfx, p: PropSpec, rig: Rig): void {
  const wood = col(p, WOOD);
  g.ctx.translate(-rig.half, 0);
  for (const s of [-1, 1]) {
    thin(g, [[s * 8.2, 0.4], [s * 8.2, 5.4]], '#5a4630', 0.5);
    g.ctx.save();
    g.ctx.translate(s * 8.2, 5.2);
    pail(g, 2.6, 4.2, '#a8743f', s < 0 ? acc(p, '#f1f1ea') : '#5aa8d8');
    g.ctx.restore();
  }
  inkLine(g, [[-9.4, 0.4], [9.4, 0.4]], 2.3, wood, { edge: g.lw * 0.7, shade: false });
}

function sheaf(g: Gfx, p: PropSpec): void {
  const straw = col(p, '#e0b848');
  const heads = acc(p, '#c9962e');
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.95;
    inkLine(g, [[x * 0.4, 3.2], [x, -3.5], [x * 1.45, -9.5]], 1.7, straw, { edge: g.lw * 0.45, shade: false });
    inkEllipse(g, x * 1.45, -10.2, 0.9, 1.9, heads, i * 0.12, g.lw * 0.6);
  }
  inkPoly(g, [[-3.0, 1.2], [3.0, 1.2], [3.0, 2.6], [-3.0, 2.6]], '#8a5f33', 0.4, g.lw * 0.7);
}

function bowl(g: Gfx, p: PropSpec): void {
  const wood = col(p, '#7a5230');
  inkEllipse(g, 0, 1.6, 3.5, 1.9, wood);
  inkEllipse(g, 0, 1.2, 2.7, 1.2, darken(wood, 0.3), 0, g.lw * 0.5);
  for (const [x, y] of [[-1.0, 1.1], [0.9, 1.3], [0.1, 0.8]] as const) disc(g, x, y, 0.55, '#f0c844');
}

function crutch(g: Gfx, p: PropSpec): void {
  const wood = col(p, '#a47a47');
  shaft(g, -6.5, 9.4, wood, 2.0);
  inkLine(g, [[-2.8, -6.6], [2.8, -6.6]], 2.1, wood, { edge: g.lw * 0.65, shade: false });
}

export const TOOL_PROPS: Partial<Record<PropKind, PropFn>> = {
  staff,
  crook,
  orb,
  spear,
  pitchfork,
  rake,
  scythe,
  pickaxe,
  hammer,
  tongs,
  plank,
  sack,
  basket,
  bucket,
  yoke,
  sheaf,
  bowl,
  crutch,
};
