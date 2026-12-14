import { darken, lighten, mix, rgba } from '../kit/colors';
import { defineTerrain } from '../kit/define';
import { TAU } from '../kit/math';
import { blotches, noiseTile, speckles, wrapped } from '../kit/texture';
import type { Ctx2D, Rng } from '../kit/types';

interface Furrow {
  y: number;
  amp: number;
  waves: number;
  phase: number;
  /** Alpha multipliers along the furrow; the first equals the last so the tile repeats. */
  vary: number[];
}

const wob = (f: Furrow, x: number, size: number): number => Math.sin((x / size) * TAU * f.waves + f.phase) * f.amp;

/** One band of a furrow: a wobbling stroke whose strength varies along its length. */
function band(ctx: Ctx2D, size: number, f: Furrow, dy: number, width: number, color: string, alpha: number): void {
  const g = ctx.createLinearGradient(0, 0, size, 0);
  f.vary.forEach((v, i) => g.addColorStop(i / (f.vary.length - 1), rgba(color, Math.min(1, alpha * v))));
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  for (const shift of [-size, 0, size]) {
    if (f.y + shift > size + 8 || f.y + shift < -8) continue;
    ctx.beginPath();
    for (let x = 0; x <= size + 4; x += 4) {
      const y = f.y + dy + wob(f, x, size) + shift;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

interface Leaf {
  a: number;
  l: number;
  pale: boolean;
}

function sprout(ctx: Ctx2D, x: number, y: number, leaves: readonly Leaf[]): void {
  ctx.fillStyle = rgba('#1d130a', 0.4);
  ctx.beginPath();
  ctx.ellipse(x + 0.4, y + 0.7, 1.9, 1, 0, 0, TAU);
  ctx.fill();
  for (const leaf of leaves) {
    const cx = x + Math.cos(leaf.a) * leaf.l;
    const cy = y + Math.sin(leaf.a) * leaf.l;
    ctx.strokeStyle = leaf.pale ? '#8db84f' : '#6c9a3a';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.fillStyle = '#a7cd62';
    ctx.beginPath();
    ctx.arc(cx, cy, 0.55, 0, TAU);
    ctx.fill();
  }
}

function leaves(rand: Rng): Leaf[] {
  const n = rand.int(2, 3);
  return Array.from({ length: n }, (_, i) => ({
    a: -Math.PI / 2 + (n === 2 ? (i - 0.5) * 1.1 : (i - 1) * 0.75) + rand.range(-0.2, 0.2),
    l: rand.range(2.4, 4),
    pale: n === 3 && i === 1,
  }));
}

export default defineTerrain({
  id: 'farmland',
  name: 'Farmland',
  swatch: '#6f5136',
  order: 180,
  group: 'land',
  blurb: 'Rich tilled soil in parallel furrows with the first green shoots',
  colors: { base: '#7b5b3b', light: '#957250', dark: '#5b4129' },
  tileSize: 192,
  maps: ['world', 'town'],
  texture({ ctx, size, rand, seed, colors }) {
    noiseTile(ctx, size, { colors, seed, cells: 5, contrast: 1.1, grain: 0.5 });
    blotches(ctx, size, rand, { count: 12, color: darken(colors.dark, 0.2), radius: [14, 34], alpha: 0.14, squash: 0.7 });

    const count = 12;
    const pitch = size / count;
    const furrows: Furrow[] = Array.from({ length: count }, (_, i) => {
      const vary = Array.from({ length: 6 }, () => rand.range(0.6, 1.1));
      vary.push(vary[0]!);
      return { y: i * pitch + pitch * 0.5, amp: rand.range(0.5, 1.3), waves: rand.int(1, 3), phase: rand.range(0, TAU), vary };
    });
    const deep = darken(colors.dark, 0.3);
    for (const f of furrows) {
      band(ctx, size, f, -0.2, 5.4, deep, 0.2);
      band(ctx, size, f, -0.9, 3, deep, 0.3);
      band(ctx, size, f, -1, 1.2, darken(colors.dark, 0.5), 0.3);
      band(ctx, size, f, 2.6, 3.4, lighten(colors.light, 0.12), 0.26);
      band(ctx, size, f, 2.3, 1.1, lighten(colors.light, 0.3), 0.26);
    }

    for (let i = 0; i < 70; i++) {
      const x = rand.range(0, size);
      const y = rand.range(0, size);
      const r = rand.range(1.3, 3.2);
      const tone = mix(colors.base, rand.chance(0.5) ? colors.light : colors.dark, rand.range(0.2, 0.7));
      wrapped(size, x, y, r + 1, (px, py) => {
        ctx.fillStyle = rgba(darken(colors.dark, 0.45), 0.5);
        ctx.beginPath();
        ctx.ellipse(px + 0.6, py + 0.8, r, r * 0.75, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * 0.75, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba(lighten(colors.light, 0.3), 0.35);
        ctx.beginPath();
        ctx.ellipse(px - r * 0.25, py - r * 0.25, r * 0.45, r * 0.3, 0, 0, TAU);
        ctx.fill();
      });
    }

    for (const f of furrows) {
      const spacing = size / 12;
      for (let k = 0; k < 12; k++) {
        if (!rand.chance(0.2)) continue;
        const x = (k + rand.range(0.2, 0.8)) * spacing;
        const y = f.y + pitch * 0.5 + wob(f, x, size) - 0.5;
        const shoot = leaves(rand);
        wrapped(size, x, y, 6, (px, py) => sprout(ctx, px, py, shoot));
      }
    }

    speckles(ctx, size, rand, { count: 90, color: lighten(colors.light, 0.25), radius: [0.5, 1.1], alpha: 0.5 });
    speckles(ctx, size, rand, { count: 70, color: darken(colors.dark, 0.35), radius: [0.5, 1.2], alpha: 0.45 });
  },
});
