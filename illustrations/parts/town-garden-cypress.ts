import { mix, rgba } from '../kit/colors';
import { line, linearGradient, shades, shape, softBlob, traceSmooth } from '../kit/draw';
import { TAU, clamp, lerp, smoothstep } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import { LEAF, footGrass, treeShadow, type LeafPalette } from './town-garden';
import { drawTrunk } from './town-garden-trunk';

export interface CypressVariant {
  leaf: LeafPalette;
  /** Half width of the column in px. */
  half: number;
  tall?: number;
  /** Sideways displacement of the tip in px. */
  lean?: number;
  /** Sideways swing of the axis in px. */
  wave?: number;
  /** A second, shorter stem beside the first. */
  twin?: boolean;
}

interface Column {
  x: number;
  top: number;
  base: number;
  half: number;
  lean: number;
  wave: number;
  phase: number;
}

/** A tongue of foliage pointing up: a teardrop centred on (x, y), `ry` high above the centre. */
interface Lick {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Sideways shift of the tip. */
  lean: number;
}

/** Centre line of the column at `t`, from the tip (0) to the base (1). */
const axis = (c: Column, t: number): number => c.x + c.lean * (1 - t) ** 2 + Math.sin(t * 4.5 + c.phase) * c.wave;

/** Half width of the column at `t`: a pointed tip, the belly low down and a rounded foot. */
const width = (c: Column, t: number): number => c.half * (t < 0.72 ? (t / 0.72) ** 0.78 : 1 - 0.5 * ((t - 0.72) / 0.28) ** 2.2);

/** Rows of licks down the column; the lower rows are painted last and cover the feet of the rows above. */
function layout(rand: Rng, c: Column): Lick[] {
  const rows = Math.round((c.base - c.top) / 7);
  const out: Lick[] = [];
  for (let r = 0; r < rows; r++) {
    const t = 0.1 + (0.84 * r) / (rows - 1);
    const hw = width(c, t);
    const rx = clamp(hw * 0.36, 2.2, 4.6);
    const count = Math.max(1, Math.round((2 * (hw - rx * 0.7)) / (rx * 1.15)) + 1);
    for (let k = 0; k < count; k++) {
      const u = count === 1 ? 0 : -1 + (2 * k) / (count - 1);
      out.push({
        x: axis(c, t) + u * (hw - rx * 0.7) + rand.range(-0.8, 0.8),
        y: lerp(c.top, c.base, t) + rand.range(-1.5, 1.5) + Math.abs(u) * 2,
        rx: rx * rand.range(0.9, 1.15),
        ry: rand.range(10, 16),
        lean: u * rand.range(1, 3),
      });
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

function lickShape(l: Lick): Vec2[] {
  const up = 6;
  const side = (dir: number, v: number): Vec2 => [l.x + dir * l.rx * (1 - v) ** 0.95 + l.lean * v * v, l.y - l.ry * v];
  const left = Array.from({ length: up }, (_, i) => side(-1, i / up));
  const right = Array.from({ length: up }, (_, i) => side(1, (up - 1 - i) / up));
  const tip = side(1, 1);
  const foot = [0.25, 0.5, 0.75].map((a): Vec2 => [l.x + l.rx * Math.cos(Math.PI * (1 - a)), l.y + l.ry * 0.4 * Math.sin(Math.PI * a)]);
  return [...left, tip, tip, ...right, ...foot];
}

function paintColumn(ctx: Ctx2D, rand: Rng, c: Column, leaf: LeafPalette): void {
  const licks = layout(rand, c);
  const polys = licks.map(lickShape);
  for (const p of polys) shape(ctx, p, { fill: INK, stroke: INK, width: 3, smooth: true });
  licks.forEach((l, i) => {
    const tones = shades(mix(leaf.base, leaf.alt, rand.next()));
    const g = smoothstep(-1, 1, (l.x - axis(c, 0.5)) / c.half);
    const body = linearGradient(ctx, l.x - l.rx, 0, l.x + l.rx, 0, [[0, mix(tones.light, tones.base, g)], [0.55, mix(tones.base, tones.shade, g)], [1, tones.deep]]);
    shape(ctx, polys[i]!, { fill: body, stroke: rgba(tones.deep, 0.45), width: 0.8, smooth: true });
    line(ctx, [[l.x - l.rx * 0.2 + l.lean, l.y - l.ry * 0.85], [l.x - l.rx * 0.25 + l.lean * 0.4, l.y - l.ry * 0.2]], rgba(tones.highlight, 0.6 - g * 0.3), 0.9, { smooth: true });
  });
  ctx.save();
  ctx.beginPath();
  for (const p of polys) traceSmooth(ctx, p, true);
  ctx.clip();
  const reach = c.half + 4;
  ctx.fillStyle = linearGradient(ctx, c.x - reach, 0, c.x + reach, 0, [rgba('#fff0c0', 0.12), rgba('#fff0c0', 0), rgba('#14281c', 0.3)]);
  ctx.fillRect(c.x - reach - 6, c.top - 4, reach * 2 + 12, c.base - c.top + 12);
  ctx.fillStyle = linearGradient(ctx, 0, lerp(c.top, c.base, 0.6), 0, c.base + 4, [rgba('#14281c', 0), rgba('#14281c', 0.4)]);
  ctx.fillRect(c.x - reach - 6, c.top - 4, reach * 2 + 12, c.base - c.top + 12);
  ctx.restore();
  softBlob(ctx, c.x - c.half * 0.4, lerp(c.top, c.base, 0.32), c.half * 0.3, (c.base - c.top) * 0.16, '#fff4d2', 0.16);
}

/** A cypress: a dark, narrow flame of foliage on a short trunk. */
export function drawCypress(ctx: Ctx2D, rand: Rng, v: CypressVariant, w: number, h: number): void {
  const x = w / 2;
  const baseY = h * 0.94;
  const column: Column = {
    x,
    top: h * 0.04 + h * 0.8 * (1 - (v.tall ?? 1)),
    base: h * 0.84,
    half: v.half,
    lean: v.lean ?? 0,
    wave: v.wave ?? 0.8,
    phase: rand.range(0, TAU),
  };
  treeShadow(ctx, x, baseY, w * 0.42);
  drawTrunk(ctx, { rand, x, baseY, topY: column.base - 6, w0: 8, w1: 5.5, color: '#5b4129', bark: 'furrow', gnarl: 0.2, flare: 0.5, roots: 3, inkW: 1.4 });
  if (v.twin) paintColumn(ctx, rand, { ...column, x: x + v.half * 0.5, top: column.top + 16, half: v.half * 0.7, lean: 3, phase: column.phase + 2 }, v.leaf);
  paintColumn(ctx, rand, v.twin ? { ...column, x: x - v.half * 0.3 } : column, v.leaf);
  footGrass(ctx, rand, x, baseY, 10);
}

export const CYPRESS_VARIANTS: readonly CypressVariant[] = [
  { leaf: LEAF.cypress, half: 16 },
  { leaf: LEAF.cypress, half: 17, lean: 4, wave: 1.5 },
  { leaf: LEAF.fresh, half: 15 },
  { leaf: LEAF.spruce, half: 14, tall: 0.92 },
  { leaf: LEAF.cypress, half: 10 },
  { leaf: LEAF.cypress, half: 15, wave: 3.5 },
  { leaf: LEAF.blue, half: 16 },
  { leaf: LEAF.cypress, half: 13, twin: true },
  { leaf: LEAF.olive, half: 15, tall: 0.85 },
  { leaf: LEAF.cypress, half: 18, tall: 0.78 },
];
