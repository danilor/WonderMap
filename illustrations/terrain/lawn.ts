import { darken, lighten, rgba } from '../kit/colors';
import { defineTerrain } from '../kit/define';
import { TAU } from '../kit/math';
import { blotches, noiseTile, speckles, wrapped } from '../kit/texture';
import type { Ctx2D, Rng } from '../kit/types';

interface BladeStyle {
  count: number;
  color: string;
  length: readonly [number, number];
  width: number;
  angle: number;
  alpha: number;
}

/** Short blades whose lean follows the mowing direction of their stripe. */
function blades(ctx: Ctx2D, size: number, rand: Rng, y0: number, y1: number, o: BladeStyle): void {
  ctx.save();
  ctx.strokeStyle = o.color;
  ctx.lineWidth = o.width;
  ctx.lineCap = 'round';
  ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  for (let i = 0; i < o.count; i++) {
    const x = rand.range(0, size);
    const y = rand.range(y0, y1);
    const len = rand.range(o.length[0], o.length[1]);
    const a = o.angle + rand.range(-0.4, 0.4);
    wrapped(size, x, y, len, (px, py) => {
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
    });
  }
  ctx.stroke();
  ctx.restore();
}

function flower(ctx: Ctx2D, x: number, y: number, kind: number): void {
  ctx.fillStyle = rgba('#1c3a12', 0.3);
  ctx.beginPath();
  ctx.ellipse(x + 0.5, y + 0.8, 1.7, 1.1, 0, 0, TAU);
  ctx.fill();
  if (kind === 0) {
    ctx.fillStyle = '#fbf8ee';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.3;
      ctx.moveTo(x + Math.cos(a) * 1.2 + 0.75, y + Math.sin(a) * 1.2);
      ctx.arc(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2, 0.75, 0, TAU);
    }
    ctx.fill();
    ctx.fillStyle = '#f0c63a';
    ctx.beginPath();
    ctx.arc(x, y, 0.8, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillStyle = kind === 1 ? '#f4d340' : kind === 2 ? '#e99ab4' : '#b79be0';
    ctx.beginPath();
    ctx.arc(x, y, kind === 1 ? 1 : 0.9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba('#fffbe6', 0.6);
    ctx.beginPath();
    ctx.arc(x - 0.3, y - 0.3, 0.35, 0, TAU);
    ctx.fill();
  }
}

export default defineTerrain({
  id: 'lawn',
  name: 'Lawn',
  swatch: '#7fb24d',
  order: 170,
  group: 'land',
  blurb: 'Neatly mown grass with stripes and a few daisies, for gardens and parks',
  colors: { base: '#78b04a', light: '#92c75e', dark: '#5e9a3c' },
  tileSize: 192,
  maps: ['town'],
  texture({ ctx, size, rand, seed, colors }) {
    noiseTile(ctx, size, { colors, seed, cells: 4, contrast: 0.75, grain: 0.25 });
    blotches(ctx, size, rand, { count: 12, color: colors.light, radius: [16, 38], alpha: 0.12, squash: 0.7 });

    const stripes = 8;
    const sh = size / stripes;
    const ramp = 2.5;
    for (let i = 0; i < stripes; i++) {
      const tone = i % 2 === 0 ? rgba(lighten(colors.light, 0.12), 0.36) : rgba(darken(colors.dark, 0.08), 0.3);
      const clear = i % 2 === 0 ? rgba(lighten(colors.light, 0.12), 0) : rgba(darken(colors.dark, 0.08), 0);
      for (const dy of [-size, 0, size]) {
        const top = i * sh + dy - ramp;
        const g = ctx.createLinearGradient(0, top, 0, top + sh + ramp * 2);
        const k = (ramp * 2) / (sh + ramp * 2);
        g.addColorStop(0, clear);
        g.addColorStop(k, tone);
        g.addColorStop(1 - k, tone);
        g.addColorStop(1, clear);
        ctx.fillStyle = g;
        ctx.fillRect(0, top, size, sh + ramp * 2);
      }
    }

    for (let i = 0; i < stripes; i++) {
      const lean = i % 2 === 0 ? -Math.PI / 2 - 0.45 : -Math.PI / 2 + 0.45;
      const y0 = i * sh;
      blades(ctx, size, rand, y0, y0 + sh, { count: 105, color: darken(colors.dark, 0.18), length: [2.2, 4.4], width: 0.8, angle: lean, alpha: 0.5 });
      blades(ctx, size, rand, y0, y0 + sh, { count: 70, color: lighten(colors.light, 0.28), length: [2, 3.8], width: 0.7, angle: lean, alpha: 0.5 });
    }

    speckles(ctx, size, rand, { count: 40, color: lighten(colors.light, 0.4), radius: [0.4, 0.8], alpha: 0.4 });
    for (let i = 0; i < 16; i++) {
      const x = rand.range(0, size);
      const y = rand.range(0, size);
      const kind = i < 6 ? 0 : i < 11 ? 1 : i < 14 ? 2 : 3;
      wrapped(size, x, y, 3, (px, py) => flower(ctx, px, py, kind));
    }
  },
});
