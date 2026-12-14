import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds, lerp } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import type { Iso } from './settle-geom';
import { cyc, isoBox, MID, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { drawChest, GOLD } from './town-market-chest';
import { ball, contact } from './town-market-items';
import type { Gfx } from './town-market-items';

export type Cut = 'round' | 'drop' | 'square' | 'pearl';

export const GEMS = ['#d6283f', '#2f64c8', '#2fae5f', '#8e46c8', '#f0b030', '#7fd8f0', '#e8789f'] as const;
const VELVETS = ['#8a1f3a', '#26356f', '#1f5a46', '#5a2f78', '#2a2a30', '#a8473a'] as const;
const CUTS: readonly Cut[] = ['round', 'square', 'drop', 'pearl', 'round', 'drop'];

/** A cut gem or pearl centred on `(x, y)`. */
export function gem(ctx: Ctx2D, x: number, y: number, r: number, color: string, cut: Cut = 'round'): void {
  if (cut === 'pearl') {
    ball(ctx, x, y, r * 0.9, '#f2ede0', r * 0.9, 0.5);
    return;
  }
  const t = shades(color);
  const pts: Vec2[] =
    cut === 'drop'
      ? [[x, y - r * 1.2], [x + r * 0.8, y + r * 0.1], [x + r * 0.5, y + r * 0.85], [x - r * 0.5, y + r * 0.85], [x - r * 0.8, y + r * 0.1]]
      : cut === 'square'
        ? [[x - r * 0.65, y - r * 0.9], [x + r * 0.65, y - r * 0.9], [x + r, y - r * 0.4], [x + r, y + r * 0.4], [x + r * 0.65, y + r * 0.9], [x - r * 0.65, y + r * 0.9], [x - r, y + r * 0.4], [x - r, y - r * 0.4]]
        : [[x - r, y - r * 0.2], [x - r * 0.55, y - r * 0.85], [x + r * 0.55, y - r * 0.85], [x + r, y - r * 0.2], [x, y + r * 0.95]];
  shape(ctx, pts, { fill: t.base, stroke: INK, width: 0.55, smooth: false });
  shape(ctx, [[x - r * 0.5, y - r * 0.7], [x, y - r * 0.05], [x - r * 0.85, y - r * 0.1]], { fill: rgba(t.highlight, 0.75) });
  shape(ctx, [[x + r * 0.1, y - r * 0.05], [x + r * 0.9, y - r * 0.1], [x, y + r * 0.8]], { fill: rgba(t.deep, 0.45) });
  dot(ctx, x - r * 0.35, y - r * 0.45, r * 0.18, rgba('#ffffff', 0.9));
}

/** A shallow tray with a velvet bed; `fill` lays out jewels in the tray's own grid at height `z`. */
function tray(g: Gfx, len: number, wid: number, velvet: string, fill: (q: Iso, z: number) => void): Sprite {
  const { ctx, variant } = g;
  return (x, y) => {
    const q = makeIso(x, y);
    const hw = wid / 2;
    const hl = len / 2;
    const z = 2.4;
    contact(ctx, x + 1, y, len * 0.4, 0.2);
    isoBox(ctx, q, { u0: -hw, v0: -hl, u1: hw, v1: hl, z0: 0, z1: z, color: cyc(['#7b5a3c', '#a58059', '#3a2a1c'], variant), ink: 0.8 });
    const bed = [q(-hw + 0.9, -hl + 0.9, z), q(hw - 0.9, -hl + 0.9, z), q(hw - 0.9, hl - 0.9, z), q(-hw + 0.9, hl - 0.9, z)];
    const bx = bounds(bed);
    shape(ctx, bed, { fill: linearGradient(ctx, bx.minX, 0, bx.maxX, 0, [lighten(velvet, 0.22), velvet, darken(velvet, 0.25)]), stroke: rgba(GOLD, 0.85), width: 0.6, smooth: false });
    fill(q, z);
  };
}

/** Jewels in a row along a tray, far to near. */
function row(ctx: Ctx2D, len: number, n: number, first: number, size: number): (q: Iso, z: number) => void {
  return (q, z) => {
    for (let i = n - 1; i >= 0; i--) {
      const v = lerp(-len / 2 + 2.4, len / 2 - 2.4, n === 1 ? 0.5 : i / (n - 1));
      const [px, py] = q(i % 2 ? 1 : -1, v, z);
      gem(ctx, px, py - size * 0.6, size, cyc(GEMS, first + i * 2), cyc(CUTS, first + i));
    }
  };
}

/** A velvet bust with a necklace; `(x, y)` is the middle of its foot. */
function neckStand(ctx: Ctx2D, x: number, y: number, h: number, velvet: string, stones: string): void {
  const t = shades(velvet);
  contact(ctx, x, y, 4.5);
  ellipse(ctx, x, y - 0.4, 3.6, 1.4, { fill: '#6b4a2c', stroke: INK, width: 0.7 });
  const body: Vec2[] = [[x - 4.8, y - 1], [x - 4.2, y - h * 0.45], [x - 2, y - h * 0.68], [x - 1.8, y - h], [x + 1.8, y - h], [x + 2, y - h * 0.68], [x + 4.2, y - h * 0.45], [x + 4.8, y - 1]];
  shape(ctx, body, { smooth: true, fill: linearGradient(ctx, x - 4.8, 0, x + 4.8, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.8 });
  const collar: Vec2[] = [[x - 3.5, y - h * 0.64], [x - 1.6, y - h * 0.4], [x + 1.6, y - h * 0.4], [x + 3.5, y - h * 0.64]];
  line(ctx, collar, INK, 1.7, { smooth: true });
  line(ctx, collar, GOLD, 0.9, { smooth: true });
  gem(ctx, x, y - h * 0.34, 1.7, stones, 'drop');
  const pearls: Vec2[] = [[x - 2.4, y - h * 0.84], [x - 1.2, y - h * 0.78], [x, y - h * 0.76], [x + 1.2, y - h * 0.78], [x + 2.4, y - h * 0.84]];
  pearls.forEach(([px, py]) => gem(ctx, px, py, 0.9, '#fff', 'pearl'));
}

function ring(ctx: Ctx2D, x: number, y: number, stone: string): void {
  ellipse(ctx, x, y, 1.5, 1.7, { stroke: INK, width: 1.9 });
  ellipse(ctx, x, y, 1.5, 1.7, { stroke: GOLD, width: 1 });
  gem(ctx, x, y - 2, 1.1, stone);
}

/** A velvet pillow carrying rings. */
function cushion(ctx: Ctx2D, x: number, y: number, w: number, velvet: string, stones: readonly string[]): void {
  const t = shades(velvet);
  contact(ctx, x, y, w * 0.5, 0.25);
  ellipse(ctx, x, y - w * 0.14, w / 2, w * 0.22, { fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.8 });
  ellipse(ctx, x, y - w * 0.17, w / 2 - 0.9, w * 0.16, { stroke: rgba(GOLD, 0.85), width: 0.5 });
  [-1, 0, 1].forEach((d, i) => ring(ctx, x + d * w * 0.24, y - w * 0.2 + Math.abs(d) * 0.6, cyc(stones, i)));
}

function crown(ctx: Ctx2D, x: number, y: number, w: number): void {
  const h = w * 0.64;
  const t = shades(GOLD);
  const pts: Vec2[] = [
    [x - w / 2, y], [x - w / 2, y - h * 0.5], [x - w * 0.3, y - h * 0.22], [x - w * 0.16, y - h], [x, y - h * 0.38],
    [x + w * 0.16, y - h], [x + w * 0.3, y - h * 0.22], [x + w / 2, y - h * 0.5], [x + w / 2, y],
  ];
  shape(ctx, pts, { fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 0.7, smooth: false });
  for (const dx of [-0.16, 0.16]) dot(ctx, x + dx * w, y - h * 1.02, 0.9, '#d6283f');
  [-0.3, 0, 0.3].forEach((dx, i) => dot(ctx, x + dx * w, y - h * 0.18, 0.8, i === 1 ? '#2f64c8' : '#d6283f'));
}

function goblet(ctx: Ctx2D, x: number, y: number, h: number): void {
  const t = shades(GOLD);
  contact(ctx, x, y, 3.4, 0.25);
  const body: Vec2[] = [[x - h * 0.34, y - h], [x + h * 0.34, y - h], [x + h * 0.3, y - h * 0.62], [x + h * 0.08, y - h * 0.5], [x + h * 0.08, y - h * 0.16], [x + h * 0.32, y - h * 0.06], [x + h * 0.32, y], [x - h * 0.32, y], [x - h * 0.32, y - h * 0.06], [x - h * 0.08, y - h * 0.16], [x - h * 0.08, y - h * 0.5], [x - h * 0.3, y - h * 0.62]];
  shape(ctx, body, { fill: linearGradient(ctx, x - h * 0.34, 0, x + h * 0.34, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 0.8, smooth: false });
  gem(ctx, x, y - h * 0.8, h * 0.1, '#d6283f');
  ellipse(ctx, x, y - h, h * 0.34, h * 0.1, { fill: t.deep, stroke: INK, width: 0.6 });
}

/** A marble column that lifts a showpiece above the counter. */
function pedestal(ctx: Ctx2D, x: number, y: number, h: number, top: Sprite): void {
  const q = makeIso(x, y);
  contact(ctx, x, y, 6);
  isoBox(ctx, q, { u0: -3, v0: -3, u1: 3, v1: 3, z0: 0, z1: h, color: '#ddd6c6', ink: 0.9 });
  isoBox(ctx, q, { u0: -3.8, v0: -3.8, u1: 3.8, v1: 3.8, z0: h, z1: h + 1.6, color: '#cfc7b3', ink: 0.9 });
  const [tx, ty] = q(0, 0, h + 1.6);
  top(tx, ty);
}

/** A necklace hanging from a hook at `(x, y)` with a pendant at its lowest point. */
function hungNecklace(ctx: Ctx2D, x: number, y: number, len: number, stone: string, pearls: boolean): void {
  for (const side of [-1, 1]) {
    const pts = Array.from({ length: 9 }, (_, i): Vec2 => {
      const t = i / 8;
      return [(1 - t) * (1 - t) * x + 2 * (1 - t) * t * (x + side * 4.4) + t * t * (x + side * 0.3), (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + len * 0.35) + t * t * (y + len)];
    });
    if (pearls) pts.forEach(([px, py], i) => i % 2 === 0 && gem(ctx, px, py, 0.95, '#fff', 'pearl'));
    else {
      line(ctx, pts, INK, 1.7, { smooth: true });
      line(ctx, pts, GOLD, 0.9, { smooth: true });
    }
  }
  gem(ctx, x, y + len + 1.6, 1.9, stone, 'drop');
}

/** A golden chain drooping between two screen points, with a gem at the lowest point. */
function chainSwag(ctx: Ctx2D, a: Vec2, b: Vec2, stone: string): void {
  const at = (t: number): Vec2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + 7 * 4 * t * (1 - t)];
  const pts = Array.from({ length: 11 }, (_, i) => at(i / 10));
  line(ctx, pts, INK, 1.9, { smooth: true });
  line(ctx, pts, GOLD, 1.1, { smooth: true });
  line(ctx, pts, rgba(darken(GOLD, 0.45), 0.7), 1.1, { smooth: true, dash: [0.7, 1.1] });
  const [px, py] = at(0.5);
  gem(ctx, px, py + 2.4, 2, stone, 'drop');
}

export const jewelryStall: StallTrade = {
  shift: 11,
  fill(k) {
    const { ctx, rand, variant } = k;
    const velvet = (i: number) => cyc(VELVETS, variant + i);
    const stone = (i: number) => cyc(GEMS, variant + i * 3);
    const layout = variant % 4;
    const trayAt = (v: number, len: number, i: number, n: number, size = 1.9) => k.top(MID, v, tray(k, len, 6.4, velvet(i), row(ctx, len, n, variant + i, size)));
    const stand = (v: number, i: number) => k.top(MID, v, (x, y) => neckStand(ctx, x, y, 13, velvet(i), stone(i)));
    const pillow = (v: number, i: number) => k.top(MID, v, (x, y) => cushion(ctx, x, y, 10, velvet(i), [stone(i), stone(i + 1), stone(i + 2)]));

    if (layout === 0) {
      trayAt(8, 13, 0, 4);
      stand(19, 1);
      trayAt(30, 13, 2, 4);
    } else if (layout === 1) {
      pillow(5.5, 0);
      trayAt(17, 12, 1, 3, 2.1);
      k.top(MID, 28, (x, y) => crown(ctx, x, y, 10));
      pillow(36, 2);
    } else if (layout === 2) {
      stand(6, 0);
      trayAt(18, 14, 1, 4);
      stand(30, 2);
    } else {
      trayAt(19, 30, 0, 7, 1.8);
      pillow(36.5, 2);
    }

    const pedestalTop = (i: number): Sprite => (x, y) => (i % 2 ? goblet(ctx, x, y - 0.6, 9) : crown(ctx, x, y - 0.6, 10));
    k.back(STALL.B - 3, 3.5, (x, y) => pedestal(ctx, x, y, 8, pedestalTop(variant)));
    k.back(STALL.B - 3, STALL.A - 4.5, (x, y) => pedestal(ctx, x, y, 8, pedestalTop(variant + 1)));
    const left = variant % 2;
    k.front(-8.5, left ? 22 : 5, (x, y) => drawChest(ctx, rand, x, y, { a: 8, b: 13, h: 6.5, wood: cyc(['#6b4a2c', '#4f3a28', '#7a5030'], variant), iron: '#5a5a62', gold: true }));

    const hz = STALL.HF - 3;
    if (layout === 3) {
      const right = k.at(1.4, 3.5, hz);
      k.hang(1.4, STALL.A - 3.5, hz, (x, y) => chainSwag(ctx, [x, y], right, stone(1)));
    } else {
      k.hang(1.4, 3.5, hz, (x, y) => hungNecklace(ctx, x, y, 9, stone(0), false));
      k.hang(1.4, STALL.A - 3.5, hz, (x, y) => hungNecklace(ctx, x, y, 8, stone(2), true));
    }
  },
};
