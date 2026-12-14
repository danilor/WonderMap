import { rgba } from '../kit/colors';
import { definePathStyle } from '../kit/define';
import { clamp } from '../kit/math';
import { dashFor, edge, hairline, lay, noise1, pathWidth, plankRow, scatter, strokePath, toner, walk } from '../parts/town-ground';
import type { Dash } from '../parts/town-ground';

const OUTLINE = '#2c2016';
const BASE = '#40301e';
const BEAM = '#7b5c3b';
const BEAM_LIGHT = '#a98458';
const POST = '#4f3a24';
const PLANKS = ['#a47e50', '#98733f', '#b08c5c', '#8b6a3f'];

export default definePathStyle({
  id: 'boardwalk',
  name: 'Boardwalk',
  icon: 'ladder',
  width: 24,
  minWidth: 10,
  maxWidth: 60,
  order: 90,
  maps: ['town'],
  blurb: 'Weathered planks laid across the way between two side beams, with nails, posts and a drop shadow',
  under({ ctx, points, widths, theme, scale }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 24);
    const bw = clamp(w * 0.09, 1.8, 3.2);
    const shadow = { dx: clamp(w * 0.09, 1.4, 3), dy: clamp(w * 0.11, 1.8, 3.8) };
    strokePath(ctx, line.path, { color: rgba(tone('#1d1a12'), 0.13), width: w + 4.5, cap: 'butt', ...shadow });
    strokePath(ctx, line.path, { color: rgba(tone('#1d1a12'), 0.2), width: w + 1.5, cap: 'butt', ...shadow });
    strokePath(ctx, line.path, { color: tone(OUTLINE), width: w + hairline(scale, 1.2), cap: 'butt' });
    const reach = w / 2 - bw / 2;
    for (const side of [-1, 1] as const) {
      const e = edge(line.t, side * reach, line.all);
      strokePath(ctx, e.path, { color: tone(BEAM), width: bw, cap: 'butt' });
      strokePath(ctx, e.path, { color: rgba(tone(BEAM_LIGHT), 0.7), width: bw * 0.35, cap: 'butt', dx: -0.2, dy: -0.3 });
    }
    const posts = new Path2D();
    const caps = new Path2D();
    const r = bw * 0.85;
    for (const side of [-1, 1] as const) {
      walk(line.t, clamp(w * 1.6, 26, 48), (p) => {
        const x = p.x + p.nx * side * reach;
        const y = p.y + p.ny * side * reach;
        posts.moveTo(x + r, y);
        posts.ellipse(x, y, r, r, 0, 0, Math.PI * 2);
        caps.moveTo(x - 0.2 + r * 0.5, y - 0.3);
        caps.ellipse(x - 0.2, y - 0.3, r * 0.5, r * 0.5, 0, 0, Math.PI * 2);
      }, 14, line.t.length - 14);
    }
    ctx.fillStyle = tone(POST);
    ctx.fill(posts);
    ctx.fillStyle = rgba(tone(BEAM_LIGHT), 0.85);
    ctx.fill(caps);
  },
  draw({ ctx, points, widths, theme, rand }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 24);
    const { t } = line;
    const bw = clamp(w * 0.09, 1.8, 3.2);
    const deck = w - 2 * bw;
    strokePath(ctx, line.path, { color: tone(BASE), width: deck, cap: 'butt' });
    const pitch = clamp(w * 0.2, 3.4, 8);
    const boards = plankRow(ctx, line.path, t.length, rand.fork('planks'), {
      width: deck,
      gap: 0.7,
      length: [pitch * 0.85, pitch * 1.1],
      tones: PLANKS.map(tone),
      shade: tone('#2e2114'),
      light: tone('#d2b27e'),
      stagger: false,
    });
    const knots = noise1(rand.fork('knots'), t.length, 12);
    const kn = edge(t, (s) => deck * (0.12 + 0.22 * knots(s)), line.all);
    strokePath(ctx, kn.path, { color: rgba(tone('#4a3520'), 0.4), width: 1.2, dash: scatter(rand.fork('knot'), kn.length, [0.01, 0.01], [10, 34]) });
    const size = clamp(w / 24, 0.7, 1.4);
    for (const side of [-1, 1] as const) {
      const e = edge(t, side * (deck / 2 - 1.4 * size), line.all);
      const nails: Dash[] = boards.map((b) => ({ start: e.at((b.start + b.end) / 2), on: 0.01, cls: 0 }));
      const dash = dashFor(nails, e.length + 1);
      strokePath(ctx, e.path, { color: tone('#241a10'), width: 1.5 * size, dash });
      strokePath(ctx, e.path, { color: rgba(tone('#c3ae8e'), 0.9), width: 0.7 * size, dash, dx: -0.1, dy: -0.15 });
    }
  },
});
