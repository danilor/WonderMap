import { lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Iso } from './settle-geom';
import { cyc, MID, SLOTS, STALL } from './town-market';
import type { Sprite, StallTrade } from './town-market';
import { ball, board, contact, crateOf, crateTone, drawTub, pileOf } from './town-market-items';
import type { Item } from './town-market-items';

const MEATS = ['#c4453f', '#b33a3a', '#d4604f', '#a8323a'] as const;
const SAUSAGES = ['#b0503c', '#c45f45', '#9a4234', '#c97a55'] as const;
const HAMS = ['#c9705f', '#b9574a', '#d08670', '#a8503f'] as const;

function chunk(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  const t = shades(color);
  const pts = ([[-1, -0.3], [-0.5, -0.85], [0.6, -0.8], [1.1, -0.1], [0.75, 0.65], [-0.3, 0.8], [-0.95, 0.45]] as const).map(([a, b]): Vec2 => [x + a * r, y + b * r * 0.8]);
  shape(ctx, pts, { fill: linearGradient(ctx, x - r, y - r, x + r, y + r, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.7, smooth: true });
  line(ctx, pts.slice(3, 6), '#f3e3cc', Math.max(0.6, r * 0.26), { smooth: true });
  line(ctx, [[x - r * 0.5, y - r * 0.25], [x + r * 0.25, y - r * 0.42]], rgba('#f6d9cc', 0.7), 0.5);
}

/** A sausage ring; `r` is its outer half width. */
function coil(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  for (const k of [1, 0.56]) {
    ellipse(ctx, x, y, r * k, r * k * 0.6, { stroke: INK, width: 3.2 });
    ellipse(ctx, x, y, r * k, r * k * 0.6, { stroke: color, width: 2.1 });
    ellipse(ctx, x - r * k * 0.1, y - r * k * 0.04, r * k, r * k * 0.6, { stroke: rgba(lighten(color, 0.55), 0.55), width: 0.5 });
  }
  line(ctx, [[x + r * 0.8, y + r * 0.2], [x + r * 1.15, y + r * 0.45]], INK, 3);
  line(ctx, [[x + r * 0.8, y + r * 0.2], [x + r * 1.15, y + r * 0.45]], color, 1.9);
}

/** Linked sausages hanging in a curve between two points. */
function garland(ctx: Ctx2D, a: Vec2, b: Vec2, sag: number, color: string): void {
  const at = (t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)];
  const curve = Array.from({ length: 11 }, (_, i) => at(i / 10));
  line(ctx, curve, INK, 3.3, { smooth: true });
  line(ctx, curve, color, 2.3, { smooth: true });
  line(ctx, curve.map(([x, y]): Vec2 => [x - 0.3, y - 0.7]), rgba(lighten(color, 0.5), 0.6), 0.5, { smooth: true });
  for (let i = 1; i < 6; i++) {
    const [x, y] = at(i / 6);
    line(ctx, [[x - 0.2, y - 1.2], [x + 0.2, y + 1.2]], rgba(INK, 0.75), 0.6);
  }
}

/** A cured ham hanging from `(x, y)`. */
function ham(ctx: Ctx2D, x: number, y: number, color: string): void {
  const t = shades(color);
  line(ctx, [[x, y], [x, y + 2.4]], rgba(INK, 0.9), 0.8);
  const pts = ([[0, 0], [0.5, 0.15], [1.05, 0.45], [1.3, 0.78], [1.05, 1.1], [0.45, 1.3], [0, 1.32], [-0.45, 1.3], [-1.05, 1.1], [-1.3, 0.78], [-1.05, 0.45], [-0.5, 0.15]] as const).map(
    ([a, b]): Vec2 => [x + a * 3.1, y + 2 + b * 9.6],
  );
  shape(ctx, pts, { fill: linearGradient(ctx, x - 4, 0, x + 4, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.9, smooth: true });
  line(ctx, pts.slice(5, 8).concat([[x + 2.6, y + 12.8]]), '#8a4a35', 1, { smooth: true });
  line(ctx, [[x - 1.7, y + 5.5], [x - 2.1, y + 9]], rgba(lighten(color, 0.5), 0.7), 0.7);
  ellipse(ctx, x, y + 2.6, 1, 0.65, { fill: '#f4ead2', stroke: INK, width: 0.5 });
  line(ctx, [[x - 2.7, y + 7], [x + 2.7, y + 8.6]], rgba('#f0d9b0', 0.55), 0.5);
}

/** A plucked chicken hanging by its feet from `(x, y)`. */
function chickenHung(ctx: Ctx2D, x: number, y: number): void {
  const legs = rgba(INK, 0.85);
  line(ctx, [[x, y], [x - 1.3, y + 3.6]], legs, 0.8);
  line(ctx, [[x, y], [x + 1.3, y + 3.6]], legs, 0.8);
  line(ctx, [[x, y + 11.5], [x + 0.5, y + 14.5]], '#d9b878', 1.8);
  ball(ctx, x, y + 8, 3.3, '#ecd49c', 4.5, 0.8);
  ellipse(ctx, x + 2.4, y + 7.6, 1.1, 2.2, { fill: '#d9b878', stroke: INK, width: 0.5, rotation: 0.4 });
  dot(ctx, x + 0.5, y + 15.4, 1, '#d9b878');
  dot(ctx, x + 0.4, y + 14.8, 0.5, '#c93a2a');
}

/** A bar on two ropes hanging from `(x, y)`; the bar runs along the stall. */
function rail(ctx: Ctx2D, x: number, y: number, hung: readonly ((x: number, y: number) => void)[]): void {
  const a: Vec2 = [x + 3.8, y + 5.8];
  const b: Vec2 = [x - 3.8, y + 1.4];
  line(ctx, [a, [x, y], b], rgba(INK, 0.85), 0.6);
  line(ctx, [a, b], INK, 2.6);
  line(ctx, [a, b], '#a58059', 1.4);
  hung.forEach((fn, i) => {
    const t = hung.length === 1 ? 0.5 : 0.22 + (0.56 * i) / (hung.length - 1);
    fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.6);
  });
}

function chopBlock(ctx: Ctx2D, x: number, y: number): void {
  const r = 5.4;
  const h = 7;
  const t = shades('#a07a4c');
  contact(ctx, x, y, r * 1.1);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - r, y - h);
  ctx.lineTo(x + r, y - h);
  ctx.lineTo(x + r, y);
  ctx.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [t.light, t.base, t.shade, t.deep]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  for (const f of [-0.55, 0.05, 0.6]) line(ctx, [[x + f * r, y - h + 2], [x + f * r, y - 0.2]], rgba(t.deep, 0.55), 0.6);
  ellipse(ctx, x, y - h, r, r * 0.4, { fill: '#d7b27c', stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - h, r * 0.64, r * 0.26, { stroke: rgba('#8a6a3c', 0.7), width: 0.5 });
  ellipse(ctx, x, y - h, r * 0.3, r * 0.12, { stroke: rgba('#8a6a3c', 0.7), width: 0.5 });
  line(ctx, [[x + 1.4, y - h - 3.8], [x + 5.4, y - h - 8.2]], INK, 3);
  line(ctx, [[x + 1.4, y - h - 3.8], [x + 5.4, y - h - 8.2]], '#7b5a3c', 1.8);
  shape(ctx, [[x - 4.2, y - h - 0.2], [x + 1.8, y - h + 0.3], [x + 1.6, y - h - 5], [x - 3.8, y - h - 4.6]], {
    fill: linearGradient(ctx, x - 4, y - h - 5, x + 2, y - h, ['#eef2f3', '#aab3b8', '#7d878d']),
    stroke: INK,
    width: 0.8,
  });
  dot(ctx, x + 0.7, y - h - 3.6, 0.45, INK);
}

const chunkItem =
  (color: string): Item =>
  (ctx, x, y, r) =>
    chunk(ctx, x, y, r * 1.25, color);

function steaks(ctx: Ctx2D, q: Iso, z: number, colors: readonly string[]): void {
  [4.5, 0, -4.5].forEach((v, i) => {
    const [x, y] = q(i % 2 ? 0.9 : -0.9, v, z);
    chunk(ctx, x, y - 1.6, 3.4, cyc(colors, i));
  });
}

function wurst(ctx: Ctx2D, q: Iso, z: number, color: string): void {
  const [x, y] = q(0, 0, z);
  coil(ctx, x - 0.6, y - 1.4, 4.4, color);
}

function sausagesLying(ctx: Ctx2D, q: Iso, z: number, color: string): void {
  [-1.8, 0, 1.8].forEach((u, i) => {
    const a = q(u, -4.2, z + 1.1);
    const b = q(u, 4.2, z + 1.1);
    line(ctx, [a, b], INK, 3);
    line(ctx, [a, b], i % 2 ? lighten(color, 0.1) : color, 2);
    line(ctx, [[a[0] - 0.2, a[1] - 0.7], [b[0] - 0.2, b[1] - 0.7]], rgba(lighten(color, 0.5), 0.6), 0.5);
  });
}

function chickenLying(ctx: Ctx2D, q: Iso, z: number): void {
  const [x, y] = q(0, 0, z + 2.3);
  const [lx, ly] = q(0.4, -4.6, z + 1.6);
  ball(ctx, lx, ly, 1.5, '#d9b878', 1.2, 0.6);
  const [nx, ny] = q(-0.3, 4.6, z + 1.8);
  ball(ctx, nx, ny, 1.1, '#d9b878', 0.9, 0.6);
  ball(ctx, x, y, 4.9, '#ecd49c', 2.9, 0.8, Math.PI / 6);
  ellipse(ctx, x + 0.6, y - 0.4, 1.6, 0.9, { fill: '#d9b878', stroke: INK, width: 0.45, rotation: Math.PI / 6 });
}

export const meatStall: StallTrade = {
  shift: 3,
  fill(k) {
    const { ctx, variant } = k;
    const meat = (i: number) => cyc(MEATS, variant + i);
    const wurstColor = (i: number) => cyc(SAUSAGES, variant + i);
    const layout = variant % 4;
    const block: Sprite = (x, y) => chopBlock(ctx, x, y);

    if (layout === 0) {
      [6.5, 19, 31.5].forEach((v, i) =>
        k.top(MID, v, board(k, 11, (q, z) => (i === 1 ? wurst(ctx, q, z, wurstColor(0)) : steaks(ctx, q, z, [meat(i), meat(i + 1), meat(i + 2)])))),
      );
    } else if (layout === 1) {
      [3.5, 16.5, 29.5].forEach((v, i) => k.top(1.2, v, crateOf(k, chunkItem(meat(i)), 6.5, 10, 3.2, 2, 2)));
    } else if (layout === 2) {
      k.top(MID, SLOTS[0] ?? 5.5, pileOf(k, chunkItem(meat(0)), 2, 2.4));
      k.top(MID, SLOTS[1] ?? 14.5, board(k, 9, (q, z) => chickenLying(ctx, q, z)));
      k.top(MID, SLOTS[2] ?? 23.5, board(k, 9, (q, z) => sausagesLying(ctx, q, z, wurstColor(1))));
      k.top(MID, SLOTS[3] ?? 32.5, pileOf(k, chunkItem(meat(2)), 2, 2.4));
    } else {
      k.top(MID, 5.5, block);
      k.top(MID, 16.5, board(k, 12, (q, z) => steaks(ctx, q, z, [meat(1), meat(2), meat(3)])));
      k.top(MID, 28, board(k, 10, (q, z) => chickenLying(ctx, q, z)));
      k.top(MID, 35.5, pileOf(k, chunkItem(meat(0)), 2, 2.2));
    }

    k.back(STALL.B - 3, 3.5, (x, y) => drawTub(ctx, x, y, { w: 11, h: 10, color: crateTone(variant), style: 'staves', hoop: '#4f4a44' }));
    k.back(STALL.B - 3, STALL.A - 4.5, crateOf(k, chunkItem(meat(1)), 8, 9, 7, 3));
    if (layout === 3) k.front(-6, 4, crateOf(k, chunkItem(meat(2)), 7, 10, 5, 2, 2));
    else k.front(-6.5, variant % 2 ? 5 : 31, block);

    const hamSprite = (i: number) => (x: number, y: number) => ham(ctx, x, y, cyc(HAMS, variant + i));
    const chicken = (x: number, y: number) => chickenHung(ctx, x, y);
    const links = (x: number, y: number) => garland(ctx, [x + 3.4, y + 1.95], [x - 3.4, y - 1.95], 6.5, wurstColor(2));
    const hang = [
      (x: number, y: number) => rail(ctx, x, y, [hamSprite(0), hamSprite(1)]),
      (x: number, y: number) => rail(ctx, x, y, [links]),
      (x: number, y: number) => rail(ctx, x, y, [chicken, hamSprite(2)]),
      (x: number, y: number) => rail(ctx, x, y, [chicken, links]),
    ];
    k.hang(1.4, 3.5, STALL.HF - 3, cyc(hang, variant));
    k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, cyc(hang, variant + 2));
  },
};
