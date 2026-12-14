import { rgba } from '../kit/colors';
import { definePathStyle } from '../kit/define';
import { clamp } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { edge, lay, noise1, part, pathWidth, polyline, ring, scatter, strokePath, toner, tufts, walk } from '../parts/town-ground';
import type { Laid } from '../parts/town-ground';

const SAND = '#d2bb8a';
const WORN = '#e8d9ae';
const RIM = '#856943';
const GRASS = '#436f2d';

type Half = (s: number) => number;

/** Irregular edges: the amplitude never drops below half a pixel, so even the narrowest footpath is not a clean line. */
function edges(length: number, w: number, rand: Rng): { left: Half; right: Half } {
  const half = w / 2;
  const amp = clamp(Math.max(half * 0.22, 0.5), 0, half * 0.45);
  const wander = (salt: string): Half => {
    const slow = noise1(rand.fork(`${salt}-slow`), length, 9);
    const fast = noise1(rand.fork(`${salt}-fast`), length, 4);
    return (s) => half + amp * (0.75 * slow(s) + 0.25 * fast(s));
  };
  return { left: wander('left'), right: wander('right') };
}

const grow = (h: Half, by: number): Half => (s) => h(s) + by;

function fill(ctx: Ctx2D, line: Laid, left: Half, right: Half, color: string): void {
  ctx.fillStyle = color;
  ctx.fill(polyline(ring(line.t, line.all, left, right), true));
}

export default definePathStyle({
  id: 'footpath',
  name: 'Footpath',
  icon: 'person-walking',
  width: 8,
  minWidth: 3,
  maxWidth: 20,
  order: 80,
  maps: ['town'],
  blurb: 'A sandy trodden path with ragged edges and a few stones',
  under({ ctx, points, widths, theme, rand }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 8);
    const { left, right } = edges(line.t.length, w, rand);
    fill(ctx, line, grow(left, 1.8), grow(right, 1.8), rgba(tone('#2a2015'), 0.1));
    fill(ctx, line, grow(left, 0.7), grow(right, 0.7), rgba(tone(RIM), 0.9));
    for (const side of [-1, 1] as const) {
      const base: Half = side < 0 ? (s) => -left(s) : right;
      const e = edge(line.t, (s) => base(s) + side * 0.9, line.all);
      const dash = tufts(rand.fork(`grass${side}`), e.length, { blade: [0.7, 1.2], within: [0.5, 1], count: [1, 3], gap: [3, 11] });
      strokePath(ctx, e.path, { color: tone(GRASS), width: 3.2, cap: 'butt', dash });
    }
  },
  draw({ ctx, points, widths, theme, rand }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 8);
    const { t } = line;
    const { left, right } = edges(t.length, w, rand);
    fill(ctx, line, left, right, tone(SAND));
    for (const k of [0.9, 0.6, 0.3, 0.1]) {
      const inset = Math.min(w * k, t.length * 0.3);
      strokePath(ctx, polyline(part(t, inset, t.length - inset)), { color: rgba(tone(WORN), 0.2), width: w * 0.5, cap: 'butt' });
    }
    [-0.28, 0.24].forEach((at, i) => {
      const grain = noise1(rand.fork(`grain${i}`), t.length, 8);
      const e = edge(t, (s) => w * (at + 0.12 * grain(s)), line.all);
      const dark = i === 0;
      strokePath(ctx, e.path, { color: rgba(tone(dark ? '#9a8156' : '#f4e8c4'), dark ? 0.5 : 0.7), width: dark ? 0.9 : 0.8, dash: scatter(rand.fork(`dots${i}`), e.length, [0.01, 0.01], [2.5, 7]) });
    });
    if (w >= 5) {
      const e = edge(t, w * 0.1, line.all);
      strokePath(ctx, e.path, { color: rgba(tone(GRASS), 0.75), width: clamp(w * 0.22, 1.1, 2.6), cap: 'butt', dash: tufts(rand.fork('weeds'), e.length, { blade: [0.7, 1.1], within: [0.5, 0.9], count: [2, 4], gap: [28, 80] }) });
    }
    const pebbles = rand.fork('pebbles');
    const shadow = new Path2D();
    const grey = new Path2D();
    const brown = new Path2D();
    const light = new Path2D();
    const r0 = clamp(w * 0.09, 0.5, 1.2);
    walk(t, () => pebbles.range(9, 26), (p) => {
      const o = pebbles.range(-0.38, 0.38) * w;
      const x = p.x + p.nx * o;
      const y = p.y + p.ny * o;
      const r = pebbles.range(0.7, 1.35) * r0;
      const a = pebbles.range(0, Math.PI);
      const set = pebbles.chance(0.6) ? grey : brown;
      shadow.moveTo(x + 0.4 + r, y + 0.5);
      shadow.ellipse(x + 0.4, y + 0.5, r, r * 0.75, a, 0, Math.PI * 2);
      set.moveTo(x + r, y);
      set.ellipse(x, y, r, r * 0.75, a, 0, Math.PI * 2);
      light.moveTo(x - 0.25 + r * 0.45, y - 0.25);
      light.ellipse(x - 0.25, y - 0.25, r * 0.45, r * 0.32, a, 0, Math.PI * 2);
    });
    ctx.fillStyle = rgba(tone('#5a4630'), 0.45);
    ctx.fill(shadow);
    ctx.fillStyle = tone('#a39c8e');
    ctx.fill(grey);
    ctx.fillStyle = tone('#9a7f5e');
    ctx.fill(brown);
    ctx.fillStyle = tone('#e2dccd');
    ctx.fill(light);
  },
});
