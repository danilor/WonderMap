import { mix, rgba } from '../../kit/colors';
import { defineSymbol } from '../../kit/define';
import { clipped, dot, ellipse, line, radialGradient, shades, shape } from '../../kit/draw';
import { lerp2 } from '../../kit/math';
import { blob } from '../../kit/shapes';
import type { Ctx2D, Rng } from '../../kit/types';
import { pebble } from '../../parts/nature-common';
import { INK, IRON, TIMBER, beam, oblique, panel, vehicleShadow, wheelAt } from '../../parts/town-cart';
import type { Corners, Proj } from '../../parts/town-cart';
import { SACK, hayMound, log, produce, sack } from '../../parts/town-cart-load';
import type { Produce } from '../../parts/town-cart-load';

type Cargo = 'earth' | 'stones' | 'logs' | 'veg' | 'sacks' | 'hay';

interface Barrow {
  tray: string;
  frame: string;
  cargo: Cargo;
  steel?: boolean;
}

const BARROWS: readonly Barrow[] = [
  { tray: TIMBER.pine, frame: TIMBER.oak, cargo: 'earth' },
  { tray: '#7f8a93', frame: TIMBER.walnut, cargo: 'stones', steel: true },
  { tray: TIMBER.red, frame: TIMBER.ash, cargo: 'logs' },
  { tray: TIMBER.green, frame: TIMBER.oak, cargo: 'veg' },
  { tray: TIMBER.grey, frame: TIMBER.walnut, cargo: 'sacks' },
  { tray: TIMBER.ochre, frame: TIMBER.oak, cargo: 'hay' },
];

function heap(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, color: string): void {
  const t = shades(color);
  const pts = blob(rand, cx, cy, rx, ry, { points: 16, jitter: 0.06, lobes: 5, lobeAmp: 0.08 });
  shape(ctx, pts, { fill: radialGradient(ctx, cx, cy, 1, rx * 1.2, [t.highlight, t.base, t.shade], cx - rx * 0.3, cy - ry * 0.5), smooth: true });
  clipped(ctx, pts, () => {
    for (let i = 0; i < rx * 1.6; i++) {
      ellipse(ctx, cx + rand.range(-0.9, 0.9) * rx, cy + rand.range(-0.8, 0.8) * ry, rand.range(0.6, 1.5), rand.range(0.4, 0.9), { fill: rgba(rand.chance(0.5) ? t.deep : t.highlight, 0.55) });
    }
  }, true);
  shape(ctx, pts, { stroke: INK, width: 1, smooth: true });
}

const STONES: readonly (readonly [dx: number, dy: number, r: number, tone: string])[] = [
  [-9, -0.5, 3.1, '#8d8d86'], [-3, 0.6, 3.4, '#9b968a'], [4, -0.2, 3.2, '#7f8178'], [10, 0.3, 2.9, '#a29c8e'],
  [-6, -4.6, 3, '#a8a296'], [1, -5, 3.4, '#8a8c86'], [7, -4.2, 2.8, '#9a9488'], [-1.5, -8.6, 3, '#b0aa9c'],
];

const VEG: readonly (readonly [dx: number, dy: number, kind: Produce, r: number])[] = [
  [-9, -1.2, 'cabbage', 3.2], [-3, -0.4, 'pumpkin', 3.5], [4, -1, 'cabbage', 3.2], [10, -1.6, 'turnip', 2.6],
  [-6, -5, 'cabbage', 3.1], [1, -5.5, 'cabbage', 3.3], [7, -5, 'pumpkin', 3.2], [-2, -9.3, 'cabbage', 3],
];

function cargo(ctx: Ctx2D, rand: Rng, P: Proj, load: Cargo): void {
  const c = P(19, 4.5, 16);
  switch (load) {
    case 'earth': {
      heap(ctx, rand, c[0], c[1] - 1.5, 11.5, 6.5, '#6b4f33');
      const blade = P(23, 2.5, 17.5);
      const top = P(12.5, 2.8, 26);
      line(ctx, [blade, top], INK, 2.2);
      line(ctx, [blade, top], '#b08a58', 1.1);
      shape(ctx, [[blade[0] - 2.6, blade[1] - 1.4], [blade[0] + 2.6, blade[1] - 0.4], [blade[0] + 0.6, blade[1] + 3.6]], { fill: '#8f949a', stroke: INK, width: 0.9 });
      break;
    }
    case 'stones':
      [...STONES].sort((a, b) => a[1] - b[1]).forEach(([dx, dy, r, tone]) => pebble(ctx, rand, c[0] + dx, c[1] + dy + 3, r, tone, INK, false));
      break;
    case 'logs':
      log(ctx, P, 8, 29.5, 2.8, 13.4, 1.9, '#6f4c2d');
      log(ctx, P, 8, 27, 6.4, 13.4, 1.9, '#7b5a38');
      log(ctx, P, 9, 30, 4.5, 16.6, 1.9, '#5f4026');
      break;
    case 'veg':
      [...VEG].sort((a, b) => a[1] - b[1]).forEach(([dx, dy, kind, r]) => produce(ctx, kind, c[0] + dx, c[1] + dy + 3, r));
      break;
    case 'sacks':
      sack(ctx, c[0] - 6, c[1] + 4, 10, 12.5, SACK.burlap, -0.3);
      sack(ctx, c[0] + 5, c[1] + 4.4, 10, 12, SACK.flour, 0.4);
      break;
    case 'hay':
      hayMound(ctx, rand, c[0] + 0.5, c[1] + 3.5, 25, 11, '#d9b45a');
      break;
  }
}

function drawBarrow(ctx: Ctx2D, rand: Rng, look: Barrow, ox: number, oy: number): void {
  const P = oblique(ox, oy);
  const tone = shades(look.tray);
  const dark = mix(look.frame, '#1b1209', 0.25);
  vehicleShadow(ctx, P, { x0: -1, x1: 32, y0: 0, y1: 8 }, 0.32);

  const handle = (y: number, wood: string): void => beam(ctx, P(21, y, 9), P(-1.5, y, 12.4), 1.7, wood);
  const leg = (y: number, wood: string): void => beam(ctx, P(11.5, y, 10.6), P(13.2, y, 0.4), 1.6, wood);
  handle(7.8, dark);
  leg(7.6, dark);
  beam(ctx, P(12.4, 1.5, 3.6), P(12.4, 7.6, 3.6), 1.3, look.frame);
  wheelAt(ctx, P, 27.8, 3.4, 6.4, { wood: look.frame, spokes: 6, width: 2.4 });

  const nw: Corners = [P(6, 0, 16.5), P(31, 1.75, 15.5), P(29.5, 2.6, 10.8), P(8, 1.5, 10.8)];
  const fw: Corners = [P(6, 9, 16.5), P(31, 7.25, 15.5), P(29.5, 6.4, 10.8), P(8, 7.5, 10.8)];
  shape(ctx, [nw[0], nw[1], fw[1], fw[0]], { fill: tone.deep });
  panel(ctx, [fw[0], nw[0], nw[3], fw[3]], [tone.deep, tone.deep], 0);
  panel(ctx, fw, [tone.shade, tone.deep], look.steel ? 0 : 1);
  cargo(ctx, rand, P, look.cargo);
  panel(ctx, [nw[1], fw[1], fw[2], nw[2]], [tone.shade, tone.deep], look.steel ? 0 : 1);
  panel(ctx, nw, [tone.light, tone.shade], look.steel ? 0 : 2);
  shape(ctx, [nw[0], nw[1], lerp2(nw[1], nw[2], 0.17), lerp2(nw[0], nw[3], 0.17)], { fill: tone.highlight, stroke: INK, width: 0.9 });
  if (look.steel) {
    for (let k = 0; k < 6; k++) {
      const p = lerp2(lerp2(nw[0], nw[1], (k + 0.5) / 6), lerp2(nw[3], nw[2], (k + 0.5) / 6), 0.55);
      dot(ctx, p[0], p[1], 0.55, rgba('#e8eef2', 0.8));
    }
  }

  beam(ctx, P(30, 1.4, 11), P(27.8, 3.4, 6.4), 1.5, IRON);
  handle(1.2, look.frame);
  beam(ctx, P(1.2, 1.2, 12.1), P(-1.5, 1.2, 12.4), 2.3, TIMBER.walnut);
  leg(1.4, look.frame);
}

export default [
  defineSymbol({
    id: 'wheelbarrow',
    category: 'transport',
    name: 'Wheelbarrow',
    tags: ['barrow', 'cart', 'earth', 'stones', 'builder', 'garden'],
    order: 50,
    size: [42, 30],
    anchor: [0.5, 0.9],
    variants: BARROWS.length,
    rotatable: true,
    draw({ ctx, rand, variant }) {
      drawBarrow(ctx, rand, BARROWS[variant]!, 3, 27);
    },
  }),
];
