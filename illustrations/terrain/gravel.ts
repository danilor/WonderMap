import { darken, lighten, mix, rgba } from '../kit/colors';
import { defineTerrain } from '../kit/define';
import { radialGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import { blotches, noiseTile, speckles, wrapped } from '../kit/texture';
import type { Ctx2D, Rng } from '../kit/types';

/** Pale limestone first, then warm flints, dark stones and grey ones. */
const TONES = ['#e3dac7', '#d8cdb7', '#cfc3ab', '#e8e1d0', '#dbcfb7', '#c6b291', '#bba482', '#cfba96', '#9a8e78', '#857a65', '#a89c85', '#6f6554', '#b0ac9f', '#bfbbad', '#9e9a8d'];

function toneOf(rand: Rng): number {
  const roll = rand.next();
  if (roll < 0.4) return rand.int(0, 4);
  if (roll < 0.62) return rand.int(5, 7);
  if (roll < 0.82) return rand.int(8, 11);
  return rand.int(12, 14);
}

interface Pebble {
  x: number;
  y: number;
  r: number;
  squash: number;
  rot: number;
  tone: number;
}

function scatter(rand: Rng, size: number, count: number, r: readonly [number, number]): Pebble[] {
  return Array.from({ length: count }, () => ({
    x: rand.range(0, size),
    y: rand.range(0, size),
    r: rand.range(r[0], r[1]),
    squash: rand.range(0.6, 0.95),
    rot: rand.range(0, Math.PI),
    tone: toneOf(rand),
  }));
}

function oval(ctx: Ctx2D, x: number, y: number, rx: number, ry: number, rot: number): void {
  ctx.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}

/** Many small stones in a handful of fills: all shadows, then each tone, then the glints. */
function heap(ctx: Ctx2D, size: number, stones: readonly Pebble[], tones: readonly string[], shadow: string): void {
  const each = (visit: (p: Pebble, x: number, y: number) => void) => {
    for (const p of stones) wrapped(size, p.x, p.y, p.r + 1, (x, y) => visit(p, x, y));
  };
  ctx.fillStyle = shadow;
  ctx.beginPath();
  each((p, x, y) => oval(ctx, x + p.r * 0.28, y + p.r * 0.38, p.r, p.r * p.squash, p.rot));
  ctx.fill();
  tones.forEach((color, t) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    each((p, x, y) => {
      if (p.tone === t) oval(ctx, x, y, p.r, p.r * p.squash, p.rot);
    });
    ctx.fill();
  });
  ctx.fillStyle = rgba('#fff8e6', 0.38);
  ctx.beginPath();
  each((p, x, y) => oval(ctx, x - p.r * 0.3, y - p.r * 0.32, p.r * 0.5, p.r * 0.32 * p.squash, p.rot));
  ctx.fill();
}

/** A bigger stone with its own shading. */
function boulder(ctx: Ctx2D, x: number, y: number, p: Pebble, tone: string, shadow: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.rot);
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(p.r * 0.22, p.r * 0.34, p.r, p.r * p.squash, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = radialGradient(ctx, 0, 0, 0.2, p.r * 1.15, [[0, lighten(tone, 0.2)], [0.6, tone], [1, darken(tone, 0.22)]], -p.r * 0.3, -p.r * 0.3 * p.squash);
  ctx.beginPath();
  ctx.ellipse(0, 0, p.r, p.r * p.squash, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba('#2a2116', 0.38);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.restore();
}

export default defineTerrain({
  id: 'gravel',
  name: 'Gravel',
  swatch: '#bfb4a0',
  order: 150,
  group: 'land',
  blurb: 'Pale pebbly gravel for yards, paths and driveways',
  colors: { base: '#c5baa5', light: '#ddd4c0', dark: '#a49984' },
  texture({ ctx, size, rand, seed, colors }) {
    const under = mix(colors.base, colors.dark, 0.45);
    noiseTile(ctx, size, { colors: { base: under, light: colors.base, dark: darken(colors.dark, 0.3) }, seed, cells: 6, contrast: 0.8, grain: 0.4 });
    blotches(ctx, size, rand, { count: 10, color: colors.light, radius: [14, 32], alpha: 0.12, squash: 0.7 });
    const shadow = rgba(darken(colors.dark, 0.5), 0.55);
    heap(ctx, size, scatter(rand, size, 700, [1.7, 2.5]), TONES, shadow);
    heap(ctx, size, scatter(rand, size, 2400, [0.9, 1.6]), TONES, shadow);
    for (const p of scatter(rand, size, 70, [2.6, 3.8]).concat(scatter(rand, size, 7, [4.5, 6.5]))) {
      wrapped(size, p.x, p.y, p.r + 2, (x, y) => boulder(ctx, x, y, p, TONES[p.tone]!, shadow));
    }
    speckles(ctx, size, rand, { count: 120, color: lighten(colors.light, 0.3), radius: [0.4, 0.8], alpha: 0.45 });
    speckles(ctx, size, rand, { count: 90, color: darken(colors.dark, 0.4), radius: [0.4, 0.9], alpha: 0.4 });
  },
});
