import { darken, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, taper } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawSack } from './nature-camp';
import { INK, makeIso } from './settle-geom';
import { cyc, isoBox, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { basketOf, contact, drawTub, withinRim } from './town-market-items';
import type { Item } from './town-market-items';
import { braid } from './town-market-produce';
import { GLAZES, wareSprite } from './town-market-wares';

/** A heap of powder standing on `y`, `rx` wide and `h` high. */
export function mound(ctx: Ctx2D, rand: Rng, x: number, y: number, rx: number, h: number, color: string): void {
  const t = shades(color);
  const peak = x + rand.range(-0.4, 0.4);
  const pts: Vec2[] = [
    [x - rx, y + 0.5], [x - rx * 0.62, y - h * 0.42], [peak - rx * 0.12, y - h * 0.9], [peak + rx * 0.04, y - h],
    [x + rx * 0.5, y - h * 0.45], [x + rx, y + 0.5],
  ];
  shape(ctx, pts, { smooth: true, fill: linearGradient(ctx, x - rx, 0, x + rx, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.7 });
  for (let i = 0; i < 7; i++) {
    const py = y - h * rand.range(0.08, 0.8);
    const span = rx * (1 - (y - py) / h) * 0.85;
    dot(ctx, x + rand.range(-span, span), py, 0.35, rgba(i % 2 ? t.deep : t.highlight, 0.65));
  }
}

const BRASS = '#cfa43e';

export function spiceBowl(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, powder: string, tone: string): void {
  drawTub(ctx, x, y, {
    w,
    h: w * 0.42,
    taper: 0.55,
    color: tone,
    style: 'plain',
    inner: darken(tone, 0.45),
    contents: (cx, cy) => mound(ctx, rand, cx, cy + 0.8, w * 0.43, w * 0.42, powder),
  });
}

/** A burlap sack with its mouth rolled down and a heap of powder showing. */
export function openSack(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, burlap: string, powder: string): void {
  const t = shades(burlap);
  const rx = w / 2;
  const top = y - h;
  const rim = rx * 0.8;
  const ry = rim * 0.4;
  contact(ctx, x, y, rx * 1.05);
  const body: Vec2[] = [
    [x - rim, top], [x - rx * 0.98, y - h * 0.62], [x - rx * 1.1, y - h * 0.3], [x - rx * 0.82, y + 0.2], [x - rx * 0.28, y + 0.9],
    [x + rx * 0.28, y + 0.9], [x + rx * 0.82, y + 0.2], [x + rx * 1.1, y - h * 0.3], [x + rx * 0.98, y - h * 0.62], [x + rim, top],
  ];
  shape(ctx, body, { smooth: true, fill: linearGradient(ctx, x - rx, 0, x + rx, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.9 });
  line(ctx, [[x - rx * 0.5, y - h * 0.5], [x - rx * 0.3, y - h * 0.18]], rgba(t.deep, 0.35), 0.5);
  line(ctx, [[x + rx * 0.3, y - h * 0.55], [x + rx * 0.55, y - h * 0.2], [x + rx * 0.35, y - h * 0.05]], rgba(t.deep, 0.35), 0.5, { smooth: true });
  line(ctx, [[x - rx * 0.78, y - h * 0.36], [x - rx * 0.62, y - h * 0.1]], rgba(t.highlight, 0.5), 0.6);
  ellipse(ctx, x, top, rim, ry, { fill: darken(burlap, 0.5), stroke: INK, width: 0.8 });
  withinRim(ctx, x, top, rim, ry, () => mound(ctx, rand, x, top + ry * 0.45, rim * 0.84, Math.min(h * 0.55, rx * 0.9), powder));
  // the rolled-down cuff
  const cuff = (dy: number): Vec2[] => Array.from({ length: 9 }, (_, i): Vec2 => [x + Math.cos((i / 8) * Math.PI) * rim * (1 + dy * 0.04), top + dy + Math.sin((i / 8) * Math.PI) * ry]);
  shape(ctx, [...cuff(0), ...cuff(3.2).reverse()], { fill: linearGradient(ctx, x - rim, 0, x + rim, 0, [t.highlight, t.light, t.base]), stroke: INK, width: 0.8, smooth: false });
}

/** A brass balance with a little powder in the right pan. */
export function scales(ctx: Ctx2D, rand: Rng, x: number, y: number, powder: string): void {
  contact(ctx, x, y, 4, 0.25);
  ellipse(ctx, x, y - 0.6, 3.2, 1.3, { fill: BRASS, stroke: INK, width: 0.7 });
  line(ctx, [[x, y - 0.6], [x, y - 11]], INK, 2);
  line(ctx, [[x, y - 0.6], [x, y - 11]], BRASS, 1);
  const ends: Vec2[] = [[x - 7, y - 11.6], [x + 7, y - 10.2]];
  line(ctx, ends, INK, 1.8);
  line(ctx, ends, BRASS, 0.9);
  dot(ctx, x, y - 11, 1, BRASS);
  ends.forEach(([ex, ey], i) => {
    const py = ey + (i ? 6 : 5);
    for (const s of [-2.6, 2.6]) line(ctx, [[ex, ey], [ex + s, py]], INK, 0.6);
    if (i) mound(ctx, rand, ex, py, 2.4, 2.4, powder);
    ellipse(ctx, ex, py + 0.4, 3.2, 1.1, { fill: BRASS, stroke: INK, width: 0.6 });
  });
}

/** A string of dried chillies hanging from `(x, y)`. */
export function chilies(ctx: Ctx2D, x: number, y: number, n: number, color = '#c0271b'): void {
  const len = 2 + n * 2.7;
  line(ctx, [[x, y], [x, y + len]], INK, 1.8);
  line(ctx, [[x, y], [x, y + len]], '#a8814a', 0.8);
  for (let i = 0; i < n; i++) {
    const cy = y + 1.6 + i * 2.7;
    for (const s of [-1, 1]) {
      taper(ctx, [[x, cy], [x + s * 1.7, cy + 3.2], [x + s * 0.9, cy + 6]], 3.2, 0.2, INK);
      taper(ctx, [[x, cy + 0.2], [x + s * 1.6, cy + 3.2], [x + s * 0.8, cy + 5.5]], 2.2, 0.1, color);
    }
    dot(ctx, x, cy, 0.9, '#4f8a2f');
  }
}

/** A bunch of herbs tied upside down at `(x, y)`. */
export function herbs(ctx: Ctx2D, x: number, y: number, len: number, color: string): void {
  line(ctx, [[x, y], [x, y + 2.4]], INK, 1.6);
  for (let i = -2; i <= 2; i++) {
    const tx = x + i * len * 0.19;
    const ty = y + 2.4 + len * (1 - Math.abs(i) * 0.1);
    const ang = Math.atan2(ty - y - 2.4, tx - x);
    line(ctx, [[x, y + 2.4], [tx, ty]], '#6d5a2c', 0.8);
    for (const f of [0.55, 0.8, 1]) {
      const lx = x + (tx - x) * f;
      const ly = y + 2.4 + (ty - y - 2.4) * f;
      ellipse(ctx, lx + (i ? Math.sign(i) * 0.9 : 0.6), ly, 1.1, 2.3 - f * 0.5, { fill: i % 2 ? color : darken(color, 0.2), stroke: INK, width: 0.4, rotation: ang - Math.PI / 2 });
    }
  }
  line(ctx, [[x - 1.5, y + 3], [x + 1.5, y + 3]], '#c8a050', 1.4);
}

/** A short red pod, for baskets and crates of dried chillies. */
export const chiliItem: Item = (ctx, x, y, r) => {
  taper(ctx, [[x - r * 1.2, y + r * 0.3], [x, y - r * 0.2], [x + r * 1.1, y + r * 0.5]], r * 1.9, r * 0.2, INK);
  taper(ctx, [[x - r * 1.1, y + r * 0.3], [x, y - r * 0.15], [x + r * 1, y + r * 0.45]], r * 1.3, r * 0.1, '#c0271b');
  dot(ctx, x - r * 1.2, y + r * 0.3, r * 0.4, '#4f8a2f');
};

const BURLAP = ['#c8b07a', '#b9a06a', '#d2bb86', '#a8935e'] as const;
const BOWLS = ['#c0963c', '#b86a3a', '#a98150', '#9a9ea6', '#c9693a'] as const;
const TRIO = ['#c2361c', '#e5a823', '#7b9a38'] as const;
const EXTRA = ['#dd7222', '#8d5129', '#9a3552', '#ece4d2', '#3d332a'] as const;

export const spiceStall: StallTrade = {
  shift: 8,
  fill(k) {
    const { ctx, rand, variant } = k;
    const powder = (i: number) => (i % 4 === 3 ? cyc(EXTRA, variant) : cyc(TRIO, variant + i));
    const burlap = cyc(BURLAP, variant);
    const bowl =
      (w: number, i: number, lift = 0): Sprite =>
      (x, y) => spiceBowl(ctx, rand, x, y - lift, w, powder(i), cyc(BOWLS, variant + i));
    const sack =
      (w: number, h: number, i: number): Sprite =>
      (x, y) => openSack(ctx, rand, x, y, w, h, burlap, powder(i));
    const riser: Sprite = (x, y) => {
      isoBox(ctx, makeIso(x, y), { u0: -4, v0: -5, u1: 4, v1: 5, z0: 0, z1: 4, color: '#a98150', ink: 0.8 });
    };
    const layout = variant % 4;

    if (layout === 0) {
      SLOTS.forEach((v, i) => k.top(MID, v, i === 2 ? (x, y) => scales(ctx, rand, x, y, powder(2)) : bowl(i % 2 ? 10 : 11.5, i)));
    } else if (layout === 1) {
      [5, 17, 29].forEach((v, i) => k.top(MID, v, sack(12.5, 9.5, i)));
      k.top(MID, 36.5, bowl(8, 3));
    } else if (layout === 2) {
      SLOTS.forEach((v, i) => {
        if (i % 2 === 0) k.top(MID, v, (x, y) => (riser(x, y), bowl(10, i, 4)(x, y)));
        else k.top(MID, v, bowl(10.5, i));
      });
    } else {
      const jar = (i: number) => wareSprite(ctx, i % 2 ? 'jug' : 'vase', 11, cyc(GLAZES, variant + i));
      SLOTS.forEach((v, i) => k.top(MID, v, i % 2 ? jar(i) : bowl(10.5, i)));
    }

    k.back(STALL.B - 3, 3.5, (x, y) => drawSack(ctx, x, y, 14, burlap));
    k.back(STALL.B - 3, STALL.A - 4.5, (x, y) => drawSack(ctx, x, y, 12, cyc(BURLAP, variant + 1)));
    const left = variant % 2;
    k.front(-7, left ? 31 : 6, sack(13.5, 11, 1));
    k.front(-6, left ? 7 : 30, basketOf(k, chiliItem, 12, 6.5, 2, 2.2));

    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, (x, y) => (variant % 3 === 0 ? braid(ctx, x, y, 4, '#efe6cf') : chilies(ctx, x, y, 4)));
    k.hang(1.4, 3.5, STALL.HF - 3, (x, y) => (variant % 2 ? chilies(ctx, x, y, 3) : herbs(ctx, x, y, 10, cyc(['#6f9a3c', '#8aa84a', '#5d8a4a'], variant))));
  },
};
