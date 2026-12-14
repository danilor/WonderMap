import { mix, rgba } from '../kit/colors';
import { clipped, ellipse, line, linearGradient, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import { blob } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, quadPts } from './nature-common';

const MUD = '#241a10';
const STRAW = '#b79d5a';
const PUDDLE = '#5d6f75';
const RUT_GAP = 2.8;
const CLOD_COUNT = 24;
const STRAW_COUNT = 16;

export interface ChurnedStyle {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Colour of the trampled earth. */
  soil: string;
  /** Pairs of wheel ruts running across the patch. */
  ruts?: number;
  puddles?: number;
  /** Scatter of trampled straw; 0 leaves it out. */
  straw?: number;
}

/** A point inside the ellipse, `reach` being the largest fraction of the radii it may use. */
function within(rand: Rng, o: ChurnedStyle, reach: number): Vec2 {
  const a = rand.range(0, TAU);
  const r = Math.sqrt(rand.next()) * reach;
  return [o.x + Math.cos(a) * r * o.rx, o.y + Math.sin(a) * r * o.ry];
}

/** One wheel rut: a dark groove with the thrown-up earth catching the light above it. */
function rut(ctx: Ctx2D, pts: readonly Vec2[]): void {
  line(ctx, pts, rgba(MUD, 0.7), 1.9);
  line(ctx, pts.map(([x, y]): Vec2 => [x - 0.3, y - 1.2]), rgba('#a2825a', 0.5), 0.8);
}

/** A raised clod of earth with a shadow below it and a lit top. */
function clod(ctx: Ctx2D, x: number, y: number, r: number, soil: string): void {
  ellipse(ctx, x + 0.5, y + 0.6, r, r * 0.62, { fill: MUD, alpha: 0.7 });
  ellipse(ctx, x, y, r, r * 0.62, { fill: mix(soil, '#2a1c10', 0.15), stroke: rgba(INK, 0.45), width: 0.5 });
  ellipse(ctx, x - r * 0.3, y - r * 0.2, r * 0.5, r * 0.26, { fill: mix(soil, '#d2b17a', 0.45) });
}

/** A churned, trampled patch of dark earth: the ground a battle was fought on. */
export function drawChurned(ctx: Ctx2D, rand: Rng, o: ChurnedStyle): void {
  softBlob(ctx, o.x + o.rx * 0.05, o.y + o.ry * 0.12, o.rx * 1.16, o.ry * 1.24, '#1d160c', 0.3);
  const patch = blob(rand, o.x, o.y, o.rx, o.ry, { points: 24, jitter: 0.1, lobes: 4, lobeAmp: 0.1 });
  shape(ctx, patch, {
    fill: linearGradient(ctx, o.x - o.rx, o.y - o.ry, o.x + o.rx * 0.9, o.y + o.ry, [[0, mix(o.soil, '#d8b784', 0.22)], [0.5, o.soil], [1, mix(o.soil, MUD, 0.45)]]),
    stroke: rgba(INK, 0.45),
    width: 0.9,
    smooth: true,
  });
  clipped(
    ctx,
    patch,
    () => {
      softBlob(ctx, o.x + o.rx * 0.08, o.y + o.ry * 0.1, o.rx * 0.78, o.ry * 0.74, MUD, 0.5);
      for (let i = 0; i < (o.ruts ?? 0); i++) {
        const y0 = o.y + (i - ((o.ruts ?? 1) - 1) / 2) * o.ry * 0.62 + rand.range(-2, 2);
        const bend = rand.range(-o.ry * 0.5, o.ry * 0.5);
        const track = quadPts([o.x - o.rx * 1.05, y0 + rand.range(-2, 2)], [o.x + rand.range(-8, 8), y0 + bend], [o.x + o.rx * 1.05, y0 + rand.range(-3, 3)], 12);
        rut(ctx, track);
        rut(ctx, track.map(([x, y]): Vec2 => [x, y + RUT_GAP]));
      }
      for (let i = 0; i < (o.puddles ?? 0); i++) {
        const [px, py] = within(rand, o, 0.6);
        const r = rand.range(2.6, 4.2);
        ellipse(ctx, px, py, r, r * 0.45, { fill: PUDDLE, stroke: rgba(INK, 0.6), width: 0.6 });
        ellipse(ctx, px - r * 0.2, py - r * 0.1, r * 0.55, r * 0.16, { fill: '#a9bcc0', alpha: 0.8 });
      }
      for (let i = 0; i < CLOD_COUNT; i++) {
        const [cx, cy] = within(rand, o, 0.94);
        clod(ctx, cx, cy, rand.range(1, 2.5), o.soil);
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(STRAW, 0.85);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let i = 0; i < (o.straw ?? 0) * STRAW_COUNT; i++) {
        const [sx, sy] = within(rand, o, 0.92);
        const a = rand.range(-0.6, 0.6);
        const len = rand.range(2.2, 4.6);
        ctx.moveTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len * 0.6);
        ctx.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len * 0.6);
      }
      ctx.stroke();
    },
    true,
  );
}
