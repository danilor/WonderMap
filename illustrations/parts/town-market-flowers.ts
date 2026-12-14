import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { cyc, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { ball, crateOf, drawTub } from './town-market-items';
import type { Item } from './town-market-items';
import { GLAZES, ware } from './town-market-wares';

export type Bloom = 'daisy' | 'tulip' | 'rose' | 'sunflower' | 'lavender' | 'poppy' | 'bell';

const LEAF = '#4d8a3a';

/** One flower head centred on `(x, y)`, `r` is the radius of the head. */
export function bloom(ctx: Ctx2D, kind: Bloom, x: number, y: number, r: number, color: string): void {
  const t = shades(color);
  if (kind === 'daisy' || kind === 'sunflower') {
    const n = kind === 'daisy' ? 8 : 11;
    const petal = kind === 'daisy' ? '#f7f2e4' : '#f2c233';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      ellipse(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.26, { fill: petal, stroke: rgba(INK, 0.55), width: 0.3, rotation: a });
    }
    ball(ctx, x, y, r * (kind === 'daisy' ? 0.38 : 0.52), kind === 'daisy' ? '#e8b82a' : '#5a3a1c', undefined, 0.4);
  } else if (kind === 'tulip') {
    const pts: Vec2[] = [
      [x - r * 0.95, y - r * 0.9], [x - r * 0.5, y - r * 0.2], [x, y - r * 1.25], [x + r * 0.5, y - r * 0.2], [x + r * 0.95, y - r * 0.9],
      [x + r * 0.75, y + r * 0.45], [x, y + r * 0.95], [x - r * 0.75, y + r * 0.45],
    ];
    shape(ctx, pts, { fill: linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.55 });
    line(ctx, [[x - r * 0.25, y - r * 0.5], [x - r * 0.1, y + r * 0.7]], rgba(t.deep, 0.5), 0.4);
  } else if (kind === 'rose') {
    ball(ctx, x, y, r, color, r * 0.92, 0.55);
    line(ctx, [[x - r * 0.5, y - r * 0.1], [x, y - r * 0.55], [x + r * 0.5, y], [x + r * 0.1, y + r * 0.45], [x - r * 0.2, y + r * 0.05]], rgba(t.deep, 0.75), 0.4, { smooth: true });
  } else if (kind === 'poppy') {
    ball(ctx, x, y, r, color, r * 0.9, 0.55);
    dot(ctx, x, y, r * 0.3, '#2a2015');
    for (let i = 0; i < 4; i++) dot(ctx, x + Math.cos((i / 4) * TAU) * r * 0.5, y + Math.sin((i / 4) * TAU) * r * 0.42, r * 0.07, '#2a2015');
  } else if (kind === 'bell') {
    for (const [dx, dy] of [[-0.6, 0.35], [0.6, 0.3], [0, -0.45]] as const) ball(ctx, x + dx * r, y + dy * r, r * 0.55, color, r * 0.5, 0.45);
  } else {
    for (let i = 0; i < 6; i++) ellipse(ctx, x + (i % 2 ? 0.4 : -0.4), y + r * 0.8 - i * r * 0.55, r * 0.5, r * 0.34, { fill: i % 2 ? t.light : color, stroke: rgba(INK, 0.7), width: 0.35 });
  }
}

/** A flower head as an `Item` for heaps in crates and baskets. */
export const bloomItem =
  (kind: Bloom, color: string): Item =>
  (ctx, x, y, r) =>
    bloom(ctx, kind, x, y, r * 1.1, color);

export interface Bunch {
  kind: Bloom;
  colors: readonly string[];
  /** Number of stems, height of the tallest, half width at the top, head radius. */
  n: number;
  h: number;
  spread: number;
  r: number;
}

/** Stems fanned out from `(x, y)`, topped with flower heads; the flowers are painted high to low. */
export function bunch(ctx: Ctx2D, rand: Rng, x: number, y: number, b: Bunch): void {
  const tips = Array.from({ length: b.n }, (_, i): Vec2 => {
    const t = b.n === 1 ? 0 : i / (b.n - 1) - 0.5;
    return [x + t * b.spread * 2 + rand.range(-0.6, 0.6), y - b.h * (1 - Math.abs(t) * 0.3) + rand.range(-0.8, 0.8)];
  });
  tips.forEach(([tx, ty], i) => {
    line(ctx, [[x + (tx - x) * 0.25, y + 1], [tx, ty]], '#3a6a2c', 0.9);
    if (i % 2 === 0) ellipse(ctx, x + (tx - x) * 0.45, y - (y - ty) * 0.4, 0.9, 2.4, { fill: LEAF, stroke: INK, width: 0.35, rotation: (tx - x) * 0.04 + (i % 4 ? 0.9 : -0.9) });
  });
  [...tips]
    .map((tip, i) => ({ tip, i }))
    .sort((p, q) => p.tip[1] - q.tip[1])
    .forEach(({ tip, i }) => bloom(ctx, b.kind, tip[0], tip[1], b.r, cyc(b.colors, i)));
}

const BUCKETS = ['#9aa0a6', '#9b6c3f', '#b86a3a', '#4a78a8', '#7d8a72'] as const;
const PAPERS = ['#d9b98a', '#f2c6d4', '#bcd6c4', '#f4ead0', '#c8d4ee'] as const;

/** A staved bucket of cut flowers; the flowers stand `b.h` above the rim. */
export function flowerBucket(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, tone: string, b: Bunch): void {
  drawTub(ctx, x, y, {
    w,
    h,
    taper: 0.8,
    color: tone,
    style: 'staves',
    inner: '#2c2218',
    hoop: darken(tone, 0.5),
    contents: (cx, cy) => bunch(ctx, rand, cx, cy, b),
  });
}

/** A round wreath of leaves and blossoms; `(x, y)` is where its hanger ends, the ring hangs below. */
export function wreath(ctx: Ctx2D, x: number, y: number, r: number, colors: readonly string[]): void {
  line(ctx, [[x, y], [x, y + 2.5]], INK, 1.2);
  const cy = y + 2.5 + r;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    ellipse(ctx, x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.95, 2.1, 1.2, { fill: i % 2 ? LEAF : darken(LEAF, 0.2), stroke: INK, width: 0.4, rotation: a + Math.PI / 2 });
  }
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.3) / 5) * TAU;
    bloom(ctx, i % 2 ? 'daisy' : 'rose', x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.95, 1.7, cyc(colors, i));
  }
}

/** A drooping garland of leaves and flowers between two screen points. */
export function swag(ctx: Ctx2D, a: Vec2, b: Vec2, colors: readonly string[]): void {
  const sag = 5;
  const at = (t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)];
  line(ctx, Array.from({ length: 9 }, (_, i) => at(i / 8)), '#3a6a2c', 2.4, { smooth: true });
  for (let i = 0; i < 14; i++) {
    const [px, py] = at((i + 0.5) / 14);
    ellipse(ctx, px, py + (i % 2 ? 1 : -1), 1.8, 1, { fill: i % 2 ? LEAF : darken(LEAF, 0.18), stroke: INK, width: 0.35, rotation: i * 0.9 });
  }
  for (let i = 0; i < 6; i++) {
    const [px, py] = at((i + 0.5) / 6);
    bloom(ctx, i % 3 === 1 ? 'daisy' : 'rose', px, py, 1.9, cyc(colors, i));
  }
}

/** Bushy plant in a pot: a mound of leaves with blossoms on top, `(x, y)` is the top of the pot. */
export function shrub(ctx: Ctx2D, rand: Rng, x: number, y: number, r: number, kind: Bloom, color: string): void {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    ellipse(ctx, x + Math.cos(a) * r * 0.62, y - r * 0.55 + Math.sin(a) * r * 0.42, r * 0.5, r * 0.32, { fill: i % 2 ? LEAF : darken(LEAF, 0.2), stroke: INK, width: 0.4, rotation: a });
  }
  ellipse(ctx, x, y - r * 0.6, r * 0.55, r * 0.4, { fill: darken(LEAF, 0.1), stroke: INK, width: 0.4 });
  for (let i = 0; i < 5; i++) {
    const a = rand.range(0, TAU);
    bloom(ctx, kind, x + Math.cos(a) * r * 0.55, y - r * 0.75 + Math.sin(a) * r * 0.3 - (i % 2) * r * 0.2, r * 0.3, lighten(color, i % 2 ? 0.1 : 0));
  }
}

/** A paper cone holding a small bouquet, standing with its tip on `(x, y)`. */
export function wrapped(ctx: Ctx2D, rand: Rng, x: number, y: number, h: number, paper: string, b: Bunch): void {
  bunch(ctx, rand, x, y - h * 0.62, { ...b, h: h * 0.55 });
  const t = shades(paper);
  shape(ctx, [[x, y], [x - h * 0.34, y - h * 0.72], [x + h * 0.36, y - h * 0.7]], {
    fill: linearGradient(ctx, x - h * 0.34, 0, x + h * 0.36, 0, [t.highlight, t.light, t.shade]),
    stroke: INK,
    width: 0.7,
    smooth: false,
  });
  line(ctx, [[x - h * 0.3, y - h * 0.6], [x, y - h * 0.32], [x + h * 0.3, y - h * 0.58]], rgba(t.deep, 0.5), 0.5);
  const ribbon = cyc(b.colors, 1);
  line(ctx, [[x - h * 0.2, y - h * 0.42], [x + h * 0.22, y - h * 0.42]], INK, 1.9);
  line(ctx, [[x - h * 0.2, y - h * 0.42], [x + h * 0.22, y - h * 0.42]], ribbon, 1);
  ellipse(ctx, x - h * 0.08, y - h * 0.44, 1.1, 0.8, { fill: ribbon, stroke: INK, width: 0.4 });
  ellipse(ctx, x + h * 0.08, y - h * 0.44, 1.1, 0.8, { fill: ribbon, stroke: INK, width: 0.4 });
}

type Plan = readonly (readonly [Bloom, readonly string[]])[];

const PLANS: readonly Plan[] = [
  [['tulip', ['#d6342f', '#f0c030', '#e86a9a']], ['daisy', ['#f7f2e4']], ['rose', ['#d83a52', '#f08aa0']], ['sunflower', ['#f2c233']]],
  [['lavender', ['#8a6ac0']], ['poppy', ['#d6342f']], ['tulip', ['#f08aa0', '#fff0d0']], ['bell', ['#4a78c0']]],
  [['rose', ['#f4e6d0', '#e86a9a']], ['tulip', ['#8a4ab0', '#d6342f']], ['daisy', ['#f7f2e4']], ['lavender', ['#a07ad0']]],
  [['sunflower', ['#f2c233']], ['rose', ['#d6342f']], ['bell', ['#6a8ad8']], ['tulip', ['#f0c030', '#e8892a']]],
];

export const flowerStall: StallTrade = {
  shift: 9,
  fill(k) {
    const { ctx, rand, variant } = k;
    const layout = variant % 4;
    const plan = (i: number) => cyc(cyc(PLANS, variant), i);
    const spec = (i: number, h: number): Bunch => {
      const [kind, colors] = plan(i);
      return { kind, colors, n: kind === 'lavender' ? 4 : 5, h, spread: kind === 'sunflower' ? 2.2 : 2.8, r: kind === 'sunflower' ? 2.9 : kind === 'lavender' ? 1.5 : 2.2 };
    };
    const tone = (i: number) => cyc(BUCKETS, variant * 2 + i);
    const bucket =
      (i: number, w: number, h: number, bh: number): Sprite =>
      (x, y) => flowerBucket(ctx, rand, x, y, w, h, tone(i), spec(i, bh));

    if (layout === 0) {
      SLOTS.forEach((v, i) => k.top(MID, v, bucket(i, 10, 6, 8 + (i % 2) * 1.5)));
    } else if (layout === 1) {
      [3.5, 16.5, 29.5].forEach((v, i) => {
        const [kind, colors] = plan(i);
        k.top(1, v, crateOf(k, bloomItem(kind, cyc(colors, i)), 6.5, 11, 3.4, 2, 2.1));
      });
      k.top(MID, 36, bucket(3, 8.5, 5, 7));
    } else if (layout === 2) {
      SLOTS.forEach((v, i) => {
        const [kind, colors] = plan(i);
        k.top(MID, v, (x, y) => {
          ware(ctx, 'pot', x, y, 7, cyc(GLAZES, variant + i * 2));
          shrub(ctx, rand, x, y - 6.4, 5.2 + (i % 2) * 0.8, kind, cyc(colors, 0));
        });
      });
    } else {
      [4, 15, 26].forEach((v, i) => {
        k.top(MID, v, (x, y) => wrapped(ctx, rand, x, y, 11, cyc(PAPERS, variant + i), spec(i, 7)));
      });
      k.top(MID, 35, bucket(2, 9, 5.5, 7));
    }

    k.back(STALL.B - 3, 3.5, bucket(1, 11, 13, 9));
    k.back(STALL.B - 3, STALL.A - 4.5, bucket(3, 11, 13, 9));
    const left = variant % 2;
    k.front(-6.5, left ? 30 : 6, bucket(0, 13, 9, 15));
    k.front(-6, left ? 8 : 31, bucket(2, 10, 6.5, 9));

    const hangZ = STALL.HF - 3;
    if (layout % 2) {
      const right = k.at(1.4, 3.5, hangZ);
      const colors = [...plan(0)[1], ...plan(1)[1], ...plan(2)[1]];
      k.hang(1.4, STALL.A - 3.5, hangZ, (x, y) => swag(ctx, [x, y], right, colors));
    } else {
      k.hang(1.4, 3.5, hangZ, (x, y) => wreath(ctx, x, y, 5, plan(0)[1]));
      k.hang(1.4, STALL.A - 3.5, hangZ, (x, y) => wreath(ctx, x, y, 4.2, plan(2)[1]));
    }
  },
};
