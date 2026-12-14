import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import type { Iso } from './settle-geom';
import { cyc, isoBox } from './town-market';
import { boxShadow, heap } from './town-market-items';

export interface ChestSpec {
  /** Footprint along `u` (depth) and `v` (length), and the height of the body. */
  a: number;
  b: number;
  h: number;
  wood: string;
  iron: string;
  open?: boolean;
  /** A golden padlock instead of the iron hasp. */
  gold?: boolean;
  /** Spilled coins and gems in front of an open chest. */
  treasure?: boolean;
}

export const GOLD = '#e3b83a';

/** Cross-section of the vaulted lid: fraction of the depth against fraction of the lid height. */
const ARCH: readonly (readonly [number, number])[] = [[0, 0], [0.14, 0.68], [0.5, 1], [0.86, 0.68], [1, 0]];

function coin(ctx: Ctx2D, x: number, y: number, r: number): void {
  const t = shades(GOLD);
  ellipse(ctx, x, y, r * 1.15, r * 0.78, { fill: linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 0.5 });
  ellipse(ctx, x - r * 0.1, y - r * 0.05, r * 0.55, r * 0.34, { stroke: rgba(t.deep, 0.7), width: 0.3 });
}

function strap(ctx: Ctx2D, pts: readonly Vec2[], iron: string): void {
  line(ctx, pts, INK, 2.5);
  line(ctx, pts, iron, 1.5);
  line(ctx, pts, rgba(lighten(iron, 0.5), 0.5), 0.4);
}

function lidShell(ctx: Ctx2D, p: Iso, s: ChestSpec): Array<[number, number]> {
  const { a, b, h } = s;
  const t = shades(s.wood);
  const lh = Math.max(3.2, h * 0.58);
  const prof = ARCH.map(([f, g]): [number, number] => [f * a, h + g * lh]);
  const tones: readonly [string, string][] = [[t.light, t.base], [t.highlight, t.light], [t.light, t.base]];
  for (let i = 0; i < 3; i++) {
    const [u0, z0] = prof[i] ?? [0, h];
    const [u1, z1] = prof[i + 1] ?? [a, h];
    const quad = [p(u0, 0, z0), p(u0, b, z0), p(u1, b, z1), p(u1, 0, z1)];
    const bx = bounds(quad);
    const [c0, c1] = cyc(tones, i);
    shape(ctx, quad, { fill: linearGradient(ctx, bx.minX, 0, bx.maxX, 0, [c0, c1]), stroke: INK, width: 0.9 });
  }
  shape(ctx, prof.map(([u, z]) => p(u, 0, z)), { fill: t.shade, stroke: INK, width: 0.9 });
  return prof;
}

/** An iron-bound chest; `(x, y)` is the nearest ground corner of its footprint. */
export function drawChest(ctx: Ctx2D, rand: Rng, x: number, y: number, s: ChestSpec): void {
  const p = makeIso(x, y);
  const { a, b, h } = s;
  const t = shades(s.wood);
  boxShadow(ctx, x, y, a + 2, b);
  const straps = [b * 0.17, b * 0.83];

  if (s.open) {
    const up = h * 0.95;
    const lean = a * 0.22;
    shape(ctx, [p(a, 0, h), p(a, b, h), p(a + lean, b, h + up), p(a + lean, 0, h + up)], { fill: t.deep, stroke: INK, width: 0.9 });
    shape(ctx, [p(a - 0.4, 1, h + 0.6), p(a - 0.4, b - 1, h + 0.6), p(a + lean - 0.4, b - 1, h + up - 1), p(a + lean - 0.4, 1, h + up - 1)], { fill: '#7a2a3a', stroke: rgba(INK, 0.7), width: 0.6 });
    shape(ctx, [p(a - 0.4, 1, h + 0.6), p(a - 0.4, b - 1, h + 0.6), p(a + lean - 0.4, b - 1, h + up - 1), p(a + lean - 0.4, 1, h + up - 1)], { fill: linearGradient(ctx, p(a, b)[0], 0, p(a, 0)[0], 0, [rgba('#fff0c0', 0.25), rgba('#000', 0.18)]) });
    shape(ctx, [p(a, 0, 0.4), p(a, b, 0.4), p(a, b, h), p(a, 0, h)], { fill: t.base, stroke: INK, width: 0.8 });
    shape(ctx, [p(0.6, b - 0.6, 0.4), p(a, b - 0.6, 0.4), p(a, b - 0.6, h), p(0.6, b - 0.6, h)], { fill: t.deep, stroke: INK, width: 0.8 });
    const [cx, cy] = p(a * 0.5, b * 0.5, h - 1);
    heap(rand, cx, cy + 3, 3, 2.2, (ix, iy, i) => (i % 5 === 2 ? dot(ctx, ix, iy, 1.5, '#d03a4a') : coin(ctx, ix, iy, 2.2)));
    isoBox(ctx, p, { u0: 0, v0: 0, u1: a, v1: b, z0: 0, z1: h, color: s.wood, planks: 5, open: true });
    line(ctx, [p(a, 0, h), p(a, b, h), p(0, b, h)], INK, 0.9);
    for (const c of straps) strap(ctx, [p(0, c, 0.4), p(0, c, h)], s.iron);
    if (s.treasure) {
      const [tx, ty] = p(-3.5, b * 0.35, 0);
      const spill: readonly Vec2[] = [[0, 0], [3.6, -1.2], [-3, -1.6], [1.4, -2.8]];
      spill.forEach(([dx, dy]) => coin(ctx, tx + dx, ty + dy, 2));
      dot(ctx, tx - 1, ty - 4.2, 1.5, '#4a9ae0');
    }
    return;
  }

  isoBox(ctx, p, { u0: 0, v0: 0, u1: a, v1: b, z0: 0, z1: h, color: s.wood, planks: 6 });
  const prof = lidShell(ctx, p, s);
  for (const c of straps) {
    const pts = [p(0, c, 0.4), p(0, c, h), ...prof.slice(1, 4).map(([u, z]) => p(u, c, z))];
    strap(ctx, pts, s.iron);
    for (const q of [p(0, c, 1.6), p(0, c, h - 1.2)]) dot(ctx, q[0], q[1], 0.45, lighten(s.iron, 0.55));
  }
  for (const v of [0.8, b - 0.8]) {
    shape(ctx, [p(-0.1, v - 1.1, 0.4), p(-0.1, v + 1.1, 0.4), p(-0.1, v + 1.1, 2.2), p(-0.1, v - 1.1, 2.2)], { fill: s.iron, stroke: INK, width: 0.5 });
  }
  const [lx, ly] = p(-0.1, b / 2, h - 1);
  if (s.gold) {
    ctx.beginPath();
    ctx.arc(lx, ly - 2.4, 1.7, Math.PI, 0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.strokeStyle = '#c8cdd2';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    shape(ctx, [[lx - 2.4, ly - 2.5], [lx + 2.4, ly - 2.5], [lx + 2.4, ly + 1.6], [lx - 2.4, ly + 1.6]], { fill: linearGradient(ctx, lx - 2.4, 0, lx + 2.4, 0, [lighten(GOLD, 0.4), GOLD, darken(GOLD, 0.3)]), stroke: INK, width: 0.7, smooth: false });
    dot(ctx, lx, ly - 0.2, 0.5, INK);
  } else {
    shape(ctx, [[lx - 2, ly - 3.4], [lx + 2, ly - 3.4], [lx + 2, ly + 0.8], [lx, ly + 2.2], [lx - 2, ly + 0.8]], { fill: s.iron, stroke: INK, width: 0.7 });
    dot(ctx, lx, ly - 0.8, 0.55, INK);
  }
}
