import { darken, rgba } from '../kit/colors';
import { dot, line, shape, taper } from '../kit/draw';
import type { Ctx2D } from '../kit/types';
import { drawSack } from './nature-camp';
import { INK } from './settle-geom';
import { cyc, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { ball, basketOf, crateOf, fruitItem, pileOf } from './town-market-items';
import type { FruitKind, Item } from './town-market-items';

/* ------------------------------------------------------------------------------------ */
/* Vegetables                                                                           */
/* ------------------------------------------------------------------------------------ */

export type VegKind = 'cabbage' | 'pumpkin' | 'onion' | 'redonion' | 'potato' | 'tomato' | 'beet';

const VEG_ALL: readonly VegKind[] = ['cabbage', 'pumpkin', 'onion', 'tomato', 'potato', 'redonion', 'beet'];

const VEG_COLOR: Record<VegKind, string> = {
  cabbage: '#8dbb55',
  pumpkin: '#e07a26',
  onion: '#d9ad55',
  redonion: '#9a4a86',
  potato: '#b8975c',
  tomato: '#d03a2c',
  beet: '#8a2f52',
};

/** One vegetable centred on `(x, y)`. */
export function drawVeg(ctx: Ctx2D, kind: VegKind, x: number, y: number, r: number): void {
  const c = VEG_COLOR[kind];
  if (kind === 'cabbage') {
    ball(ctx, x, y, r * 1.15, c);
    line(ctx, [[x - r * 0.75, y + r * 0.05], [x - r * 0.1, y + r * 0.6], [x + r * 0.8, y + r * 0.1]], rgba('#2f5a22', 0.7), 0.55, { smooth: true });
    line(ctx, [[x - r * 0.1, y - r * 0.95], [x + r * 0.1, y - r * 0.2], [x - r * 0.25, y + r * 0.4]], rgba('#e2f0b0', 0.65), 0.5, { smooth: true });
  } else if (kind === 'pumpkin') {
    ball(ctx, x, y, r * 1.25, c, r * 0.95);
    for (const f of [-0.5, 0.5]) line(ctx, [[x + f * r, y - r * 0.9], [x + f * r * 1.3, y], [x + f * r, y + r * 0.9]], rgba('#7a3a10', 0.5), 0.5, { smooth: true });
    shape(ctx, [[x - r * 0.2, y - r * 0.85], [x - r * 0.05, y - r * 1.5], [x + r * 0.35, y - r * 1.4], [x + r * 0.25, y - r * 0.85]], { fill: '#6b8a3a', stroke: INK, width: 0.5 });
  } else if (kind === 'onion' || kind === 'redonion') {
    ball(ctx, x, y + r * 0.12, r, c);
    shape(ctx, [[x - r * 0.3, y - r * 0.7], [x + r * 0.05, y - r * 1.55], [x + r * 0.3, y - r * 0.7]], { fill: darken(c, 0.22), stroke: INK, width: 0.5 });
    line(ctx, [[x - r * 0.25, y - r * 0.5], [x - r * 0.45, y + r * 0.7]], rgba('#fff4d2', 0.45), 0.5, { smooth: true });
  } else if (kind === 'potato') {
    ball(ctx, x, y, r * 1.12, c, r * 0.8);
    dot(ctx, x - r * 0.3, y, r * 0.12, rgba('#4a3318', 0.8));
    dot(ctx, x + r * 0.4, y + r * 0.2, r * 0.1, rgba('#4a3318', 0.8));
  } else if (kind === 'tomato') {
    ball(ctx, x, y, r, c, r * 0.9);
    shape(ctx, [[x - r * 0.55, y - r * 0.75], [x, y - r * 0.55], [x + r * 0.55, y - r * 0.8], [x + r * 0.1, y - r * 1.05]], { fill: '#4f8a2f', stroke: INK, width: 0.4 });
  } else {
    ball(ctx, x, y + r * 0.1, r, c);
    line(ctx, [[x, y - r * 0.8], [x + r * 0.1, y - r * 1.6]], '#b23a4a', 0.8);
    line(ctx, [[x, y - r * 0.8], [x - r * 0.5, y - r * 1.4]], '#4f8a2f', 0.7);
  }
}

export const vegItem =
  (kind: VegKind): Item =>
  (ctx, x, y, r) =>
    drawVeg(ctx, kind, x, y, r);

/** A bunch of carrots whose tips meet at `(x, y)`. */
export function carrots(ctx: Ctx2D, x: number, y: number, len: number, n = 4): void {
  const heads = Array.from({ length: n }, (_, i): [number, number] => {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    return [x + t * len * 0.75, y - len * (0.96 - Math.abs(t) * 0.25)];
  });
  for (const [hx, hy] of heads) {
    line(ctx, [[hx, hy], [hx - (hx - x) * 0.1, hy - 3.4]], INK, 2.2);
    for (const d of [-1.6, 0, 1.6]) line(ctx, [[hx, hy], [hx + d, hy - 3.4]], '#5aa13c', 0.9);
  }
  for (const [hx, hy] of heads) {
    taper(ctx, [[hx, hy], [x, y]], 4.2, 1.2, INK);
    taper(ctx, [[hx, hy + 0.3], [x, y - 0.3]], 3, 0.3, '#ea8a2c');
    line(ctx, [[hx - 0.5, hy + 1], [(hx + x) / 2 - 0.4, (hy + y) / 2]], rgba('#fff0b8', 0.55), 0.5);
  }
  line(ctx, [[x - len * 0.25, y - len * 0.5], [x + len * 0.25, y - len * 0.5]], '#7a5a32', 1);
}

/** A braid of onions or garlic hanging from `(x, y)`. */
export function braid(ctx: Ctx2D, x: number, y: number, n: number, color: string): void {
  line(ctx, [[x, y], [x, y + 3 + n * 3.3]], INK, 1.8);
  line(ctx, [[x, y], [x, y + 3 + n * 3.3]], '#a8814a', 0.8);
  for (let i = 0; i < n; i++) {
    const cx = x + (i % 2 ? 1.7 : -1.7);
    ball(ctx, cx, y + 4.6 + i * 3.3, 2.3, color, 2.1, 0.6);
    line(ctx, [[cx, y + 2.6 + i * 3.3], [x, y + 1.6 + i * 3.3]], '#a8814a', 0.7);
  }
}

/** A hanging bunch of grapes; `(x, y)` is the attachment point. */
export function grapes(ctx: Ctx2D, x: number, y: number, color: string): void {
  line(ctx, [[x, y], [x, y + 3.5]], INK, 1.6);
  line(ctx, [[x, y], [x, y + 3.5]], '#8a6a3a', 0.7);
  for (let row = 0; row < 4; row++) {
    const n = 4 - row;
    for (let i = 0; i < n; i++) ball(ctx, x + (i - (n - 1) / 2) * 3.1, y + 5.6 + row * 2.7, 1.75, color, 1.75, 0.6);
  }
}

/* ------------------------------------------------------------------------------------ */
/* The stalls                                                                           */
/* ------------------------------------------------------------------------------------ */

const FRUIT_SETS: readonly (readonly FruitKind[])[] = [
  ['apple', 'green', 'pear'],
  ['orange', 'lemon', 'peach'],
  ['plum', 'apple', 'pear'],
  ['green', 'orange', 'apple'],
  ['peach', 'plum', 'lemon'],
  ['pear', 'apple', 'orange'],
  ['lemon', 'green', 'plum'],
  ['apple', 'peach', 'orange'],
];

export const fruitStall: StallTrade = {
  shift: 0,
  fill(k) {
    const { ctx, variant } = k;
    const set = cyc(FRUIT_SETS, variant);
    const item = (i: number) => fruitItem(cyc(set, i));
    const layout = variant % 4;

    if (layout === 0) {
      SLOTS.forEach((v, i) => k.top(MID, v, basketOf(k, item(i), i % 2 ? 9.5 : 11, i % 2 ? 5.5 : 6.5, 2 + (i % 2))));
    } else if (layout === 1) {
      [3.5, 16.5, 29.5].forEach((v, i) => k.top(1, v, crateOf(k, item(i), 7, 11, 3.6)));
    } else if (layout === 2) {
      SLOTS.forEach((v, i) => k.top(MID, v, i % 3 === 0 ? basketOf(k, item(i), 10, 6) : pileOf(k, item(i), 3, 2)));
    } else {
      [4, 15, 26].forEach((v, i) => k.top(1.2, v, crateOf(k, item(i), 6.5, 10, 3, 1)));
      k.top(MID, 35, basketOf(k, item(1), 8.5, 5.5));
    }

    k.back(STALL.B - 3, 3.5, crateOf(k, item(1), 8, 9, 7, 3));
    k.back(STALL.B - 3, STALL.A - 4.5, crateOf(k, item(2), 8, 9, 8, 3));
    if (variant % 2 === 0) k.front(-6, 31, basketOf(k, item(0), 13, 8, 3));
    else k.front(-7, 5, crateOf(k, item(2), 8, 11, 6));

    k.hang(1.4, 3.5, STALL.HF - 3, (x, y) => grapes(ctx, x, y, variant % 2 ? '#6d3a7c' : '#8fb34a'));
    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, (x, y) => grapes(ctx, x, y, variant % 2 ? '#8fb34a' : '#6d3a7c'));
  },
};

export const vegetableStall: StallTrade = {
  shift: 2,
  fill(k) {
    const { ctx, variant } = k;
    const kind = (i: number): VegKind => cyc(VEG_ALL, variant * 2 + i * 3);
    const item = (i: number) => vegItem(kind(i));
    const carrotSprite: Sprite = (x, y) => carrots(ctx, x, y, 9);
    const layout = variant % 4;

    if (layout === 0) {
      SLOTS.forEach((v, i) => k.top(MID, v, i === 1 ? carrotSprite : basketOf(k, item(i), 10.5, 6, 2 + (i % 2))));
    } else if (layout === 1) {
      [3.5, 16.5, 29.5].forEach((v, i) => k.top(1, v, crateOf(k, item(i), 7, 11, 3.6, 2, 2.1)));
    } else if (layout === 2) {
      SLOTS.forEach((v, i) => k.top(MID, v, i % 2 ? pileOf(k, item(i), 3, 2) : pileOf(k, vegItem(i ? 'pumpkin' : 'cabbage'), 2, 3)));
    } else {
      SLOTS.forEach((v, i) => k.top(MID, v, i % 2 ? basketOf(k, item(i), 10, 6) : carrotSprite));
    }

    k.back(STALL.B - 3, 3.5, (x, y) => drawSack(ctx, x, y, 12, '#c8b07a'));
    k.back(STALL.B - 3, STALL.A - 4.5, (x, y) => drawSack(ctx, x, y, 14, '#b9a06a'));
    if (variant % 2 === 0) k.front(-6, 30, pileOf(k, vegItem('pumpkin'), 2, 3.3));
    else k.front(-7, 5, crateOf(k, item(3), 8, 11, 6, 2, 2.2));

    k.hang(1.4, 3.5, STALL.HF - 3, (x, y) => braid(ctx, x, y, 4 + (variant % 2), variant % 3 ? '#d9ad55' : '#efe6cf'));
    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, (x, y) => braid(ctx, x, y, 5, variant % 3 === 1 ? '#efe6cf' : '#9a4a86'));
  },
};
