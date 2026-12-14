import { darken, mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import type { Iso } from './settle-geom';
import { cyc, isoBox, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { basketOf, crateTone, drawCrate, drawTub } from './town-market-items';
import type { Gfx, Item } from './town-market-items';

export interface FishPal {
  back: string;
  belly: string;
}

export const FISH: readonly FishPal[] = [
  { back: '#46667f', belly: '#dbe6ea' },
  { back: '#d6705a', belly: '#f6cdb0' },
  { back: '#6f7d4c', belly: '#ece4b8' },
  { back: '#8a6f4a', belly: '#e4d3a8' },
  { back: '#3b5d86', belly: '#c6d6e4' },
];

type Map2 = (along: number, across: number) => Vec2;

/** A fish of length `len`; `to` maps (towards the head, towards the belly) to the canvas. */
export function drawFish(ctx: Ctx2D, to: Map2, len: number, pal: FishPal): void {
  const pt = (a: number, b: number): Vec2 => to(a * len, b * len);
  const [bx, by] = pt(0, -0.2);
  const [sx, sy] = pt(0, 0.2);
  const fin = darken(pal.back, 0.14);
  shape(ctx, [pt(-0.3, 0), pt(-0.55, -0.21), pt(-0.46, 0), pt(-0.55, 0.21)], { fill: fin, stroke: INK, width: 0.7 });
  shape(ctx, [pt(0.14, -0.17), pt(0.02, -0.33), pt(-0.17, -0.15)], { fill: fin, stroke: INK, width: 0.6 });
  shape(ctx, [pt(0.5, 0), pt(0.38, -0.12), pt(0.15, -0.2), pt(-0.12, -0.17), pt(-0.34, -0.06), pt(-0.34, 0.06), pt(-0.12, 0.16), pt(0.15, 0.18), pt(0.38, 0.1)], {
    fill: linearGradient(ctx, bx, by, sx, sy, [pal.back, mix(pal.back, pal.belly, 0.5), pal.belly]),
    stroke: INK,
    width: 0.8,
    smooth: true,
  });
  line(ctx, [pt(0.27, -0.1), pt(0.29, 0.1)], rgba(INK, 0.65), 0.55);
  line(ctx, [pt(0.2, 0.03), pt(-0.25, 0.01)], rgba('#ffffff', 0.4), Math.max(0.4, len * 0.04));
  const [ex, ey] = pt(0.36, -0.04);
  dot(ctx, ex, ey, 0.65, '#fdfbf2');
  dot(ctx, ex + 0.1, ey, 0.32, INK);
}

/** A fish lying on a surface; `(u, v, z)` is its middle in the mapping `q`, `ang` turns it on the surface. */
function fishLying(ctx: Ctx2D, q: Iso, u: number, v: number, z: number, len: number, ang: number, pal: FishPal): void {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  drawFish(ctx, (a, b) => q(u + a * c - b * s, v + a * s + b * c, z), len, pal);
}

/** A fish hanging head down from `(x, y)`. */
function fishHanging(ctx: Ctx2D, x: number, y: number, len: number, pal: FishPal): void {
  drawFish(ctx, (a, b) => [x + b, y + len * 0.5 + a], len, pal);
}

/** A string of dried fish hanging from `(x, y)`. */
function fishString(ctx: Ctx2D, x: number, y: number, n: number, pal: FishPal): void {
  line(ctx, [[x, y], [x, y + 2.5 + n * 5.4]], INK, 1.6);
  line(ctx, [[x, y], [x, y + 2.5 + n * 5.4]], '#a8814a', 0.7);
  for (let i = 0; i < n; i++) fishHanging(ctx, x + (i % 2 ? 1.2 : -1.2), y + 2.5 + i * 5.4, 9, pal);
}

function crab(ctx: Ctx2D, x: number, y: number, r: number): void {
  const legs = rgba(INK, 0.9);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) line(ctx, [[x + s * r * 0.7, y + r * (0.05 + i * 0.22)], [x + s * r * 1.6, y + r * (0.3 + i * 0.4)]], legs, 0.7);
    ellipse(ctx, x + s * r * 1.15, y - r * 0.55, r * 0.5, r * 0.4, { fill: '#e0553a', stroke: INK, width: 0.6, rotation: s * 0.5 });
  }
  ellipse(ctx, x, y, r, r * 0.72, { fill: linearGradient(ctx, x - r, y - r, x + r, y + r, ['#f07a58', '#d4503a', '#a3342a']), stroke: INK, width: 0.7 });
  dot(ctx, x - r * 0.3, y - r * 0.6, 0.45, '#fdfbf2');
  dot(ctx, x + r * 0.3, y - r * 0.6, 0.45, '#fdfbf2');
}

const fishItem =
  (pal: FishPal): Item =>
  (ctx, x, y, r) => {
    const tilt = Math.sin(x * 12.9 + y * 7.1) * 0.35;
    drawFish(ctx, (a, b) => [x + a * Math.cos(tilt) - b * Math.sin(tilt), y + a * Math.sin(tilt) + b * Math.cos(tilt)], r * 3.6, pal);
  };

const crabItem: Item = (ctx, x, y, r) => crab(ctx, x, y, r * 0.95);

/** A shallow crate of crushed ice with fish laid on it. */
function iceTray(g: Gfx, b: number, pals: readonly FishPal[]): Sprite {
  const { ctx, rand, variant } = g;
  const a = 7;
  const h = 2.8;
  return (x, y) =>
    drawCrate(ctx, x, y, {
      a,
      b,
      h,
      color: crateTone(variant + 1),
      contents: (_cx, _cy, q) => {
        const z = h - 1.1;
        shape(ctx, [q(0.5, 0.5, z), q(a - 0.5, 0.5, z), q(a - 0.5, b - 0.5, z), q(0.5, b - 0.5, z)], {
          fill: linearGradient(ctx, q(0, b)[0], 0, q(a, 0)[0], 0, ['#eaf6fb', '#cfe6f1', '#a9c8dc']),
        });
        for (let i = 0; i < 7; i++) {
          const u = rand.range(1, a - 2.2);
          const v = rand.range(1, b - 2.2);
          isoBox(ctx, q, { u0: u, v0: v, u1: u + 1.5, v1: v + 1.5, z0: z, z1: z + 1.2, color: '#d6ecf6', ink: 0.4 });
        }
        pals.forEach((pal, i) => {
          const t = (i + 0.5) / pals.length;
          fishLying(ctx, q, a / 2 + rand.range(-0.8, 0.8), b * t, z + 1.4, 11, rand.range(-0.35, 0.35) + (i % 2 ? 0.1 : -0.1), pal);
        });
      },
    });
}

/** A bucket with fish tails sticking out. */
function fishBucket(g: Gfx, pals: readonly FishPal[], metal: boolean): Sprite {
  const { ctx } = g;
  return (x, y) =>
    drawTub(ctx, x, y, {
      w: 10,
      h: 9,
      color: metal ? '#8d97a0' : crateTone(g.variant + 2),
      style: 'staves',
      hoop: metal ? '#5d656d' : '#4f4a44',
      contents: (cx, cy) =>
        pals.forEach((pal, i) => drawFish(ctx, (a, b) => [cx + (i - 1) * 2.6 + b * 0.8, cy + 1.6 + a * 0.85], 11, pal)),
    });
}

/** A slab of grey stone with a big fish on it. */
function slab(g: Gfx, pal: FishPal): Sprite {
  const { ctx } = g;
  return (x, y) => {
    const q = makeIso(x, y);
    isoBox(ctx, q, { u0: 0, v0: 0, u1: 7.5, v1: 15, z0: 0, z1: 2, color: '#9a9aa0' });
    fishLying(ctx, q, 3.7, 7.5, 2.2, 14, -0.15, pal);
  };
}

export const fishStall: StallTrade = {
  shift: 5,
  fill(k) {
    const { ctx, variant } = k;
    const pal = (i: number) => cyc(FISH, variant + i * 2);
    const layout = variant % 4;

    if (layout === 0) {
      [1.5, 20.5].forEach((v, i) => k.top(0.8, v, iceTray(k, 17, [pal(i), pal(i + 1), pal(i + 2)])));
    } else if (layout === 1) {
      [5.5, 14.5, 23.5, 32.5].forEach((v, i) =>
        k.top(STALL.CD / 2, v, i % 2 ? basketOf(k, crabItem, 10, 6, 2, 2.2) : basketOf(k, fishItem(pal(i)), 10.5, 6, 2, 2.4)),
      );
    } else if (layout === 2) {
      [2, 21].forEach((v, i) => k.top(0.8, v, slab(k, pal(i))));
      k.top(STALL.CD / 2, 18.7, basketOf(k, crabItem, 7, 5, 2, 2));
    } else {
      [1, 14, 27].forEach((v, i) => k.top(0.8, v, iceTray(k, 12, [pal(i), pal(i + 3)])));
    }

    k.back(STALL.B - 3.5, 3.5, fishBucket(k, [pal(0), pal(1), pal(2)], variant % 2 === 0));
    k.back(STALL.B - 3.5, STALL.A - 4.5, fishBucket(k, [pal(3), pal(4), pal(1)], variant % 2 === 1));
    k.front(-6.5, variant % 2 ? 5 : 31, fishBucket(k, [pal(2), pal(0), pal(3)], variant % 3 === 0));
    k.front(-5, variant % 2 ? 31 : 6, basketOf(k, crabItem, 12, 7, 2, 2.4));

    k.hang(1.4, 3.8, STALL.HF - 3, (x, y) => fishString(ctx, x, y, 3, pal(1)));
    k.hang(1.4, STALL.A - 3.8, STALL.HF - 3, (x, y) => fishString(ctx, x, y, 4, pal(3)));
  },
};
