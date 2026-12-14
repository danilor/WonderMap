import { lighten, rgba } from '../kit/colors';
import { dot, ellipse, line } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { drawSack } from './nature-camp';
import { INK } from './settle-geom';
import type { Iso } from './settle-geom';
import { cyc, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { ball, basketOf, board, crateOf, drawTub, pileOf, wickerTone } from './town-market-items';
import type { Gfx, Item } from './town-market-items';

const TAU = Math.PI * 2;
export const CRUST = ['#c98a45', '#b9773a', '#d6a05a', '#a8683a'] as const;

/** A round loaf; `r` is its half width. */
function loaf(ctx: Ctx2D, x: number, y: number, r: number, crust: string): void {
  ball(ctx, x, y, r, crust, r * 0.74);
  const slash = rgba(lighten(crust, 0.6), 0.85);
  for (const s of [-0.5, 0, 0.5]) line(ctx, [[x + s * r - r * 0.18, y - r * 0.42], [x + s * r + r * 0.18, y + r * 0.1]], slash, Math.max(0.45, r * 0.16));
}

function roll(ctx: Ctx2D, x: number, y: number, r: number, crust: string): void {
  ball(ctx, x, y, r, crust, r * 0.78);
  line(ctx, [[x - r * 0.5, y - r * 0.05], [x, y + r * 0.22], [x + r * 0.5, y - r * 0.05]], rgba('#3a2412', 0.5), 0.5, { smooth: true });
}

/** A long loaf standing from its foot `(x, y)`, `len` tall and leaning by `lean`. */
function baguette(ctx: Ctx2D, x: number, y: number, len: number, lean: number, crust: string): void {
  const top: Vec2 = [x + lean, y - len];
  line(ctx, [[x, y], top], INK, 3.3);
  line(ctx, [[x, y], top], crust, 2.2);
  line(ctx, [[x - 0.55, y - 1], [top[0] - 0.55, top[1] + 1]], rgba(lighten(crust, 0.55), 0.8), 0.6);
  for (const t of [0.28, 0.52, 0.76]) {
    const cx = x + lean * t;
    const cy = y - len * t;
    line(ctx, [[cx - 0.75, cy + 0.6], [cx + 0.75, cy - 0.6]], rgba(lighten(crust, 0.65), 0.9), 0.5);
  }
}

/** A pie in a tin; `r` is the half width of the crust. */
function pie(ctx: Ctx2D, x: number, y: number, r: number, filling: string, crust: string): void {
  ball(ctx, x, y + r * 0.12, r * 1.06, '#8f969b', r * 0.6);
  ellipse(ctx, x, y - r * 0.08, r, r * 0.58, { fill: crust, stroke: INK, width: 0.8 });
  ellipse(ctx, x, y - r * 0.12, r * 0.74, r * 0.42, { fill: filling, stroke: rgba(INK, 0.6), width: 0.5 });
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.12, r * 0.74, r * 0.42, 0, 0, TAU);
  ctx.clip();
  for (let i = -3; i <= 3; i++) {
    const cx = x + i * r * 0.3;
    line(ctx, [[cx - r * 0.5, y - r * 0.6], [cx + r * 0.5, y + r * 0.4]], crust, r * 0.13);
    line(ctx, [[cx + r * 0.5, y - r * 0.6], [cx - r * 0.5, y + r * 0.4]], crust, r * 0.13);
  }
  ctx.restore();
}

const BELLY: readonly Vec2[] = [[-0.8, -0.35], [-0.95, 0.15], [-0.6, 0.78], [0, 0.95], [0.6, 0.78], [0.95, 0.15], [0.8, -0.35]];
const ARM: readonly Vec2[] = [[-0.8, -0.35], [-0.55, -0.72], [-0.15, -0.55], [0.15, -0.1], [0.45, 0.35], [0.62, 0.62]];

/** The pretzel icon: a belly loop and two crossing arms; `s` is its half width. */
function pretzel(ctx: Ctx2D, x: number, y: number, s: number): void {
  const at = (pts: readonly Vec2[], m = 1, dx = 0, dy = 0): Vec2[] => pts.map(([a, b]): Vec2 => [x + m * a * s + dx, y + b * s + dy]);
  const paths = [at(BELLY), at(ARM), at(ARM, -1)];
  const w = Math.max(1.4, s * 0.46);
  for (const p of paths) line(ctx, p, INK, w + 1.5, { smooth: true });
  for (const p of paths) line(ctx, p, '#b4733a', w, { smooth: true });
  const crossing = at(ARM, -1).slice(1, 5);
  line(ctx, crossing, INK, w + 1.5, { smooth: true });
  line(ctx, crossing, '#b4733a', w, { smooth: true });
  for (const p of [...paths.slice(0, 2), crossing]) line(ctx, p.map(([px, py]): Vec2 => [px - w * 0.16, py - w * 0.2]), rgba('#f0c27e', 0.85), w * 0.32, { smooth: true });
  for (const [a, b] of [[-0.92, 0.2], [0.92, 0.2], [0, 0.95], [-0.5, 0.7], [0.5, 0.7], [-0.62, -0.58], [0.62, -0.58]] as const) dot(ctx, x + a * s, y + b * s - w * 0.15, 0.4, '#fffbea');
}

/** A bundle of wheat hanging head down from `(x, y)`. */
function sheaf(ctx: Ctx2D, x: number, y: number): void {
  line(ctx, [[x, y], [x, y + 3]], INK, 1.2);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const f = (i - (n - 1) / 2) / ((n - 1) / 2);
    const x1 = x + f * 4.4;
    const y1 = y + 12.5 - Math.abs(f) * 1.6;
    line(ctx, [[x + f * 0.6, y + 3], [x1, y1]], '#b99a4a', 0.8);
    ellipse(ctx, x1 + f * 0.5, y1 + 1.5, 0.95, 2.2, { fill: '#e0b858', stroke: INK, width: 0.45, rotation: -f * 0.35 });
  }
  line(ctx, [[x - 1.6, y + 5.4], [x + 1.6, y + 5.4]], '#a8432f', 1.4);
}

/** A pretzel sign on two chains. */
function pretzelSign(ctx: Ctx2D, x: number, y: number): void {
  line(ctx, [[x - 3.4, y + 5.5], [x, y], [x + 3.4, y + 5.5]], rgba(INK, 0.8), 0.7);
  pretzel(ctx, x, y + 11.5, 5.2);
}

const loafItem = (crust: string): Item => (ctx, x, y, r) => loaf(ctx, x, y, r * 1.1, crust);
const rollItem = (crust: string): Item => (ctx, x, y, r) => roll(ctx, x, y, r, crust);
const pretzelItem: Item = (ctx, x, y, r) => pretzel(ctx, x, y, r * 1.55);

function baguetteBasket(g: Gfx, w: number, h: number, n: number): Sprite {
  const { ctx, rand, variant } = g;
  return (x, y) =>
    drawTub(ctx, x, y, {
      w,
      h,
      color: wickerTone(variant + Math.round(w)),
      style: 'wicker',
      contents: (cx, cy) => {
        for (let i = 0; i < n; i++) {
          const f = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2);
          baguette(ctx, cx + f * w * 0.3, cy + 1.5 - Math.abs(f) * 0.8, rand.range(10, 13) + h * 0.6, f * 3.2 + rand.range(-0.6, 0.6), cyc(CRUST, i + g.variant));
        }
      },
    });
}

/** Long loaves lying side by side along the board, with one on top. */
function longLoaves(ctx: Ctx2D, q: Iso, z: number, len: number, tones: readonly string[]): void {
  const lie = (u: number, zz: number, c: string) => {
    const [x, y] = q(u, 0, zz + 1.5);
    ball(ctx, x, y, len / 2, c, 1.7, 0.8, Math.PI / 6);
    for (const t of [-0.55, -0.2, 0.15, 0.5]) {
      const [sx, sy] = q(u, t * len * 0.8, zz + 2.7);
      line(ctx, [[sx - 0.7, sy + 0.5], [sx + 0.7, sy - 0.5]], rgba(lighten(c, 0.6), 0.85), 0.5);
    }
  };
  lie(-1.6, z, cyc(tones, 0));
  lie(1.6, z, cyc(tones, 1));
  lie(0, z + 2.3, cyc(tones, 2));
}

const SACK_WHITE = ['#e4dac2', '#d9cdb0', '#eadfc8'] as const;
const FILLINGS = ['#d9a24a', '#a8323a', '#e0b45c', '#7a3f63'] as const;

export const breadStall: StallTrade = {
  shift: 1,
  fill(k) {
    const { ctx, variant } = k;
    const crust = (i: number) => cyc(CRUST, variant + i);
    const layout = variant % 4;

    if (layout === 0) {
      SLOTS.forEach((v, i) => k.top(MID, v, i % 2 ? basketOf(k, loafItem(crust(i)), 10, 6, 2, 2.5) : baguetteBasket(k, 9, 5.5, 4 + (i % 3 === 0 ? 1 : 0))));
    } else if (layout === 1) {
      [8, 29].forEach((v, i) => k.top(MID, v, board(k, 15, (q, z) => longLoaves(ctx, q, z, 11, [crust(i), crust(i + 1), crust(i + 2)]))));
      k.top(MID, 18.5, basketOf(k, rollItem(crust(2)), 8.5, 5, 2, 1.9));
    } else if (layout === 2) {
      [3.5, 16.5, 29.5].forEach((v, i) => k.top(1.2, v, crateOf(k, i === 1 ? pretzelItem : rollItem(crust(i)), 6.5, 10, 3.2, 2, i === 1 ? 2.4 : 2.1)));
    } else {
      [5.5, 32.5].forEach((v, i) => k.top(MID, v, pileOf(k, loafItem(crust(i)), 3, 2.5)));
      k.top(MID, 14.5, (x, y) => pie(ctx, x, y - 2, 6, cyc(FILLINGS, variant), crust(1)));
      k.top(MID, 23.5, basketOf(k, rollItem(crust(3)), 9, 5.5, 2, 2));
    }

    k.back(STALL.B - 3, 3.5, (x, y) => {
      drawSack(ctx, x - 2.5, y + 1.5, 11, cyc(SACK_WHITE, variant));
      drawSack(ctx, x + 3, y - 1, 13, cyc(SACK_WHITE, variant + 1));
    });
    k.back(STALL.B - 3, STALL.A - 4.5, baguetteBasket(k, 12, 8, 6));
    if (variant % 2 === 0) k.front(-6, 31, baguetteBasket(k, 13, 8, 6));
    else k.front(-7, 5, basketOf(k, loafItem(crust(2)), 12, 7, 3, 2.7));

    const sheafSprite: Sprite = (x, y) => sheaf(ctx, x, y);
    const pretzelSprite: Sprite = (x, y) => pretzelSign(ctx, x, y);
    k.hang(1.4, 3.5, STALL.HF - 3, variant % 2 ? pretzelSprite : sheafSprite);
    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, variant % 2 ? sheafSprite : pretzelSprite);
  },
};
