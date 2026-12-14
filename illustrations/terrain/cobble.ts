import { darken, lighten, mix, rgba } from '../kit/colors';
import { defineTerrain } from '../kit/define';
import { radialGradient, shape, softBlob } from '../kit/draw';
import { blotches, noiseTile, speckles, wrapped } from '../kit/texture';
import type { Vec2 } from '../kit/types';
import { layPavers } from '../parts/town-ground';

const STONES = ['#988d7d', '#8c8171', '#a39888', '#80766a', '#9f917e', '#908677', '#aaa090', '#877c6c', '#9a8468', '#8a7358', '#a58f72', '#7f6c57', '#8f8a7f', '#9c978b'];

interface Cobble {
  x: number;
  y: number;
  reach: number;
  w: number;
  h: number;
  pts: Vec2[];
  tone: string;
  moss: Vec2[];
}

export default defineTerrain({
  id: 'cobble',
  name: 'Cobblestone',
  swatch: '#8c8173',
  order: 130,
  group: 'land',
  blurb: 'Round cobbles laid in bending rows, for squares and old streets',
  colors: { base: '#8f8577', light: '#b0a594', dark: '#5f564b' },
  tileSize: 160,
  beach: false,
  maps: ['town'],
  texture({ ctx, size, rand, seed, colors }) {
    const joint = darken(colors.dark, 0.32);
    noiseTile(ctx, size, { colors: { base: joint, light: colors.dark, dark: darken(joint, 0.35) }, seed, cells: 8, contrast: 1, grain: 0.5 });
    blotches(ctx, size, rand, { count: 80, color: '#5c7a38', radius: [2.5, 6], alpha: 0.5, squash: 0.8 });

    const cobbles: Cobble[] = layPavers(size, rand, { rows: 16, sway: 4, width: [8.5, 14.5], gap: 0.7, jitter: 0.5, mids: true, coherent: true }).map((p) => {
      const pts = p.pts.map((q, i): Vec2 => (i % 2 === 0 ? [q[0] * 0.88, q[1] * 0.88] : q));
      return {
        x: p.x,
        y: p.y,
        reach: Math.max(p.w, p.h) / 2 + 3,
        w: p.w,
        h: p.h,
        pts,
        tone: mix(rand.pick(STONES), rand.chance(0.5) ? '#fff4dc' : '#241c14', rand.range(0.02, 0.16)),
        moss: rand.chance(0.18) ? Array.from({ length: rand.int(1, 2) }, () => pts[rand.int(0, pts.length - 1)]!) : [],
      };
    });

    for (const c of cobbles) {
      wrapped(size, c.x, c.y, c.reach, (x, y) => {
        ctx.save();
        ctx.translate(x + 0.9, y + 1.1);
        shape(ctx, c.pts, { fill: rgba('#17120c', 0.5), smooth: true });
        ctx.restore();
      });
    }
    for (const c of cobbles) {
      wrapped(size, c.x, c.y, c.reach, (x, y) => {
        ctx.save();
        ctx.translate(x, y);
        const r = Math.max(c.w, c.h) * 0.62;
        const fill = radialGradient(ctx, 0, 0, 0.5, r, [[0, lighten(c.tone, 0.2)], [0.55, c.tone], [1, darken(c.tone, 0.26)]], -c.w * 0.2, -c.h * 0.26);
        shape(ctx, c.pts, { fill, stroke: rgba('#1a140d', 0.5), width: 0.7, smooth: true });
        for (const m of c.moss) softBlob(ctx, m[0], m[1], 2.6, 2, '#5f7f3a', 0.7);
        ctx.restore();
      });
    }

    blotches(ctx, size, rand, { count: 8, color: colors.light, radius: [18, 36], alpha: 0.07, squash: 0.7 });
    blotches(ctx, size, rand, { count: 8, color: colors.dark, radius: [18, 36], alpha: 0.1, squash: 0.7 });
    speckles(ctx, size, rand, { count: 120, color: lighten(colors.light, 0.3), radius: [0.4, 0.8], alpha: 0.45 });
    speckles(ctx, size, rand, { count: 110, color: darken(colors.dark, 0.3), radius: [0.4, 0.9], alpha: 0.5 });
  },
});
