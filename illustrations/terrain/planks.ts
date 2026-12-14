import { darken, lighten, mix, rgba } from '../kit/colors';
import { defineTerrain } from '../kit/define';
import { TAU } from '../kit/math';
import { noiseTile, wrapped } from '../kit/texture';
import type { Rng } from '../kit/types';
import { cuts } from '../parts/town-ground';

const WOOD = ['#8f6f4a', '#7f6141', '#9a7a53', '#725739', '#a0825a', '#86705a', '#8a6844'];

interface Plank {
  x: number;
  y: number;
  w: number;
  h: number;
  tone: string;
  grain: { dy: number; amp: number; waves: number; phase: number; light: boolean }[];
  knot: { x: number; y: number } | null;
}

function lay(size: number, boards: number, rand: Rng): Plank[] {
  const h = size / boards;
  const out: Plank[] = [];
  for (let r = 0; r < boards; r++) {
    const xs = cuts(size, rand, [58, 112]);
    for (let k = 0; k < xs.length - 1; k++) {
      const w = xs[k + 1]! - xs[k]!;
      const grain = Array.from({ length: rand.int(2, 4) }, () => ({
        dy: rand.range(0.18, 0.82) * h,
        amp: rand.range(0.2, 0.7),
        waves: rand.int(1, 3),
        phase: rand.range(0, TAU),
        light: rand.chance(0.3),
      }));
      out.push({
        x: xs[k]! + w / 2,
        y: r * h + h / 2,
        w,
        h,
        tone: mix(rand.pick(WOOD), rand.chance(0.5) ? '#d9c8a4' : '#2a1f14', rand.range(0.02, 0.12)),
        grain,
        knot: rand.chance(0.14) ? { x: rand.range(-w * 0.35, w * 0.35), y: rand.range(-h * 0.2, h * 0.2) } : null,
      });
    }
  }
  return out;
}

export default defineTerrain({
  id: 'planks',
  name: 'Wooden planks',
  swatch: '#8b6b48',
  order: 160,
  group: 'land',
  blurb: 'Weathered boards with nails, for boardwalks, piers and floors',
  colors: { base: '#85694a', light: '#a68660', dark: '#5f4830' },
  tileSize: 160,
  beach: false,
  maps: ['town'],
  texture({ ctx, size, rand, seed, colors }) {
    const gap = darken(colors.dark, 0.45);
    noiseTile(ctx, size, { colors: { base: gap, light: colors.dark, dark: darken(gap, 0.3) }, seed, cells: 8, contrast: 0.8, grain: 0.3 });
    const planks = lay(size, 16, rand);
    for (const p of planks) {
      wrapped(size, p.x, p.y, p.w / 2 + 2, (px, py) => {
        const x0 = px - p.w / 2 + 0.55;
        const x1 = px + p.w / 2 - 0.55;
        const y0 = py - p.h / 2 + 0.6;
        const y1 = py + p.h / 2 - 0.6;
        ctx.fillStyle = p.tone;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        // The board is a little rounder in the middle: pale on the lit upper half, darker toward the gap below.
        const g = ctx.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, rgba('#fff0d0', 0.2));
        g.addColorStop(0.45, rgba('#fff0d0', 0));
        g.addColorStop(1, rgba('#1d140b', 0.22));
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

        ctx.lineCap = 'round';
        ctx.lineWidth = 0.55;
        for (const gr of p.grain) {
          ctx.strokeStyle = gr.light ? rgba(lighten(p.tone, 0.3), 0.3) : rgba(darken(p.tone, 0.4), 0.38);
          ctx.beginPath();
          for (let x = x0 + 1; x <= x1 - 1; x += 4) {
            const y = y0 + gr.dy + Math.sin(((x - x0) / p.w) * TAU * gr.waves + gr.phase) * gr.amp;
            if (x === x0 + 1) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        if (p.knot) {
          const kx = px + p.knot.x;
          const ky = py + p.knot.y;
          ctx.strokeStyle = rgba(darken(p.tone, 0.45), 0.5);
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.ellipse(kx, ky, 3.4, 1.9, 0, 0, TAU);
          ctx.stroke();
          ctx.fillStyle = rgba(darken(p.tone, 0.5), 0.75);
          ctx.beginPath();
          ctx.ellipse(kx, ky, 1.7, 1.05, 0, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = rgba('#fff2d2', 0.32);
        ctx.fillRect(x0, y0, x1 - x0, 0.7);
        ctx.fillStyle = rgba('#1d140b', 0.45);
        ctx.fillRect(x0, y1 - 0.7, x1 - x0, 0.7);
        ctx.fillStyle = rgba('#1d140b', 0.5);
        ctx.fillRect(x1 - 0.6, y0, 0.9, y1 - y0);
        ctx.fillStyle = rgba('#fff2d2', 0.22);
        ctx.fillRect(x0, y0, 0.7, y1 - y0);

        // Two nails at each end of the board.
        for (const nx of [x0 + 2.4, x1 - 2.4]) {
          for (const ny of [y0 + 2.2, y1 - 2.2]) {
            ctx.fillStyle = rgba('#17100a', 0.6);
            ctx.beginPath();
            ctx.arc(nx + 0.25, ny + 0.3, 0.8, 0, TAU);
            ctx.fill();
            ctx.fillStyle = '#b9ad99';
            ctx.beginPath();
            ctx.arc(nx, ny, 0.55, 0, TAU);
            ctx.fill();
          }
        }
      });
    }
  },
});
