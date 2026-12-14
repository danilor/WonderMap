import { cyc, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { BOOK_H, bat, bookColors, bookStack, candle, cauldron, drawFlask, LIQUIDS, mortar, orb, skull } from './town-market-glass';
import type { Flask } from './town-market-glass';
import { herbs } from './town-market-herbs';
import { crateTone, drawCrate } from './town-market-items';

const WAX = ['#efe6c8', '#d9503f', '#e8d9a8', '#b8d0e0'] as const;
const LEAVES = ['#6f9a3c', '#8aa84a', '#5d8a4a'] as const;
const STONES = ['#a8a49a', '#8f9096', '#b5aa94'] as const;

export const potionStall: StallTrade = {
  shift: 10,
  fill(k) {
    const { ctx, rand, variant } = k;
    const layout = variant % 4;
    const flip = variant >= 4;
    const liq = (i: number) => cyc(LIQUIDS, variant * 3 + i * 2);
    const slot = (i: number) => cyc(SLOTS, flip ? 3 - i : i);
    const flask =
      (kind: Flask, h: number, i: number, glow = false): Sprite =>
      (x, y) =>
        drawFlask(ctx, x, y, { kind, h, liquid: liq(i), glow, cap: (i + variant) % 3 === 2 ? 'wax' : 'cork' });
    const wax = (i: number) => cyc(WAX, variant + i);
    const books =
      (n: number, r: number): Sprite =>
      (x, y) => {
        bookStack(ctx, x, y, bookColors(variant, n));
        skull(ctx, x, y - n * BOOK_H, r);
      };
    const crateOfFlasks: Sprite = (x, y) =>
      drawCrate(ctx, x, y, {
        a: 7,
        b: 13,
        h: 5,
        color: crateTone(variant),
        contents: (_cx, _cy, p) => {
          const spots: [number, number][] = [[5, 10.5], [5, 6.5], [5, 2.5], [2, 9], [2, 5]];
          spots
            .sort((a, b) => b[0] + b[1] - (a[0] + a[1]))
            .forEach(([u, v], i) => {
              const [px, py] = p(u, v, 1);
              drawFlask(ctx, px, py, { kind: i % 2 ? 'vial' : 'bottle', h: 9 + (i % 3), liquid: liq(i + 1), cap: 'cork' });
            });
        },
      });

    if (layout === 0) {
      k.top(MID, slot(0), flask('conical', 12, 0, true));
      k.top(MID, slot(1), books(2, 4));
      k.top(MID, slot(2), flask('round', 11, 1, true));
      k.top(MID, slot(3), (x, y) => mortar(ctx, x, y, 10, cyc(STONES, variant)));
      k.front(-6, flip ? 9 : 28, (x, y) => cauldron(ctx, rand, x, y, 15, liq(2)));
      k.front(-6.5, flip ? 28 : 8, flask('bottle', 11, 4));
    } else if (layout === 1) {
      k.top(MID, slot(0), (x, y) => candle(ctx, x, y, 9, 4.2, wax(0)));
      [[11.2, 11], [14.4, 13], [17.6, 10]].forEach(([v, h], i) => k.top(MID + (i % 2 ? 0.8 : -0.4), flip ? STALL.A - (v ?? 0) : v ?? 0, flask('vial', h ?? 10, i + 1)));
      k.top(MID, slot(2), (x, y) => orb(ctx, x, y, 5, liq(3)));
      k.top(MID, slot(3), flask('bottle', 14, 3, true));
      k.front(-6, flip ? 8 : 29, (x, y) => cauldron(ctx, rand, x, y, 12, liq(5)));
      k.front(-7, flip ? 28 : 9, crateOfFlasks);
    } else if (layout === 2) {
      k.top(MID, slot(0), (x, y) => candle(ctx, x, y, 7, 4, wax(1)));
      k.top(MID, slot(1), books(1, 4.4));
      k.top(MID, slot(2), (x, y) => candle(ctx, x, y, 10, 4.4, wax(0)));
      k.top(MID, slot(3), flask('round', 14, 0, true));
      k.front(-8, flip ? 7 : 25, crateOfFlasks);
      k.front(-6, flip ? 30 : 8, flask('carboy', 14, 6));
    } else {
      const kinds: Flask[] = ['vial', 'bottle', 'round', 'conical', 'bottle'];
      [4.5, 12, 19.5, 27, 34.5].forEach((v, i) => k.top(MID, v, flask(cyc(kinds, i + variant), 10 + (i % 3) * 1.5, i, i === 2)));
      k.front(-6, flip ? 9 : 28, (x, y) => cauldron(ctx, rand, x, y, 14, liq(2)));
      k.front(-7.5, flip ? 28 : 9, crateOfFlasks);
    }

    k.back(STALL.B - 3, 3.5, flask('carboy', 24, 5, true));
    k.back(STALL.B - 3, STALL.A - 4.5, flask(layout % 2 ? 'bottle' : 'carboy', layout % 2 ? 23 : 22, 6, layout % 2 === 0));

    const sprig =
      (len: number, i: number): Sprite =>
      (x, y) =>
        herbs(ctx, x, y, len, cyc(LEAVES, variant + i));
    const left = sprig(9, 0);
    const right: Sprite = variant % 3 === 1 ? (x, y) => bat(ctx, x, y) : sprig(7, 1);
    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, flip ? right : left);
    k.hang(1.4, 3.5, STALL.HF - 3, flip ? left : right);
  },
};
