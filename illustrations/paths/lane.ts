import { rgba } from '../kit/colors';
import { definePathStyle } from '../kit/define';
import { clamp } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { edge, lay, noise1, part, pathWidth, polyline, ring, scatter, strokePath, toner, tufts, walk } from '../parts/town-ground';
import type { Laid } from '../parts/town-ground';

const EARTH = '#a07c52';
const RIM = '#6d5336';
const CROWN = '#c4a070';
const RUT = '#5c4430';
/** Blades of grass leaning on the edge: dark outermost, light inside. */
const GRASS = [
  { color: '#2b4a24', width: 4.8, shift: 1.2 },
  { color: '#477530', width: 3.4, shift: 1.6 },
  { color: '#86ad50', width: 2, shift: 2 },
] as const;

type Half = (s: number) => number;

/** The ragged edges of the lane: each side wanders by about a tenth of the width. */
function edges(length: number, w: number, rand: Rng): { left: Half; right: Half } {
  const wander = (salt: string): Half => {
    const noise = noise1(rand.fork(salt), length, 11);
    return (s) => (w / 2) * (1 + 0.1 * noise(s));
  };
  return { left: wander('left'), right: wander('right') };
}

const grow = (h: Half, by: number): Half => (s) => h(s) + by;

function fill(ctx: Ctx2D, line: Laid, left: Half, right: Half, color: string): void {
  ctx.fillStyle = color;
  ctx.fill(polyline(ring(line.t, line.all, left, right), true));
}

export default definePathStyle({
  id: 'lane',
  name: 'Dirt Lane',
  icon: 'signpost-2-fill',
  width: 20,
  minWidth: 8,
  maxWidth: 50,
  order: 70,
  maps: ['town'],
  blurb: 'Packed brown earth with two wheel ruts, grass along both edges and a few pebbles',
  under({ ctx, points, widths, theme, rand }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 20);
    const { left, right } = edges(line.t.length, w, rand);
    fill(ctx, line, grow(left, 3.4), grow(right, 3.4), rgba(tone('#2a2015'), 0.1));
    fill(ctx, line, grow(left, 1.8), grow(right, 1.8), rgba(tone('#2a2015'), 0.14));
    fill(ctx, line, grow(left, 0.9), grow(right, 0.9), tone(RIM));
    for (const side of [-1, 1] as const) {
      const base: Half = side < 0 ? (s) => -left(s) : right;
      GRASS.forEach((pass, i) => {
        const e = edge(line.t, (s) => base(s) + side * pass.shift, line.all);
        const dash = tufts(rand.fork(`grass${side}${i}`), e.length, { blade: [0.7, 1.3], within: [0.4, 1], count: [1, 3], gap: [1.2, 5] });
        strokePath(ctx, e.path, { color: tone(pass.color), width: pass.width, cap: 'butt', dash });
      });
    }
  },
  draw({ ctx, points, widths, theme, rand }) {
    const line = lay(points);
    if (!line) return;
    const tone = toner(theme);
    const w = pathWidth(widths, 20);
    const { t } = line;
    const { left, right } = edges(t.length, w, rand);
    fill(ctx, line, left, right, tone(EARTH));
    for (const k of [0.9, 0.6, 0.3, 0.1]) {
      const inset = Math.min(w * k, t.length * 0.3);
      strokePath(ctx, polyline(part(t, inset, t.length - inset)), { color: rgba(tone(CROWN), 0.09), width: w * 0.5, cap: 'butt' });
    }
    [-0.33, 0.02, 0.33].forEach((at, i) => {
      const grain = noise1(rand.fork(`grain${i}`), t.length, 10);
      const e = edge(t, (s) => w * (at + 0.1 * grain(s)), line.all);
      const dark = i !== 1;
      strokePath(ctx, e.path, { color: rgba(tone(dark ? RUT : CROWN), dark ? 0.32 : 0.55), width: dark ? 1.5 : 1.2, dash: scatter(rand.fork(`dots${i}`), e.length, [0.01, 0.01], [2.5, 8]) });
    });
    const fade = Math.min(w * 0.6, t.length / 3);
    const rut = clamp(w * 0.12, 1.4, 3.4);
    for (const side of [-1, 1] as const) {
      const e = edge(t, side * w * 0.27, line.all);
      const dash = scatter(rand.fork(`rut${side}`), e.length, [12, 36], [2, 9], fade, e.length - fade);
      strokePath(ctx, e.path, { color: rgba(tone(CROWN), 0.6), width: rut + 0.5, dash, dx: 0.5, dy: 0.7 });
      strokePath(ctx, e.path, { color: rgba(tone(RUT), 0.85), width: rut, dash });
    }
    const pebbles = rand.fork('pebbles');
    const shadow = new Path2D();
    const stones = new Path2D();
    const light = new Path2D();
    walk(t, () => pebbles.range(6, 18), (p) => {
      const o = pebbles.range(-0.42, 0.42) * w;
      const x = p.x + p.nx * o;
      const y = p.y + p.ny * o;
      const r = pebbles.range(0.7, 1.6);
      const a = pebbles.range(0, Math.PI);
      shadow.moveTo(x + 0.5 + r, y + 0.6);
      shadow.ellipse(x + 0.5, y + 0.6, r, r * 0.75, a, 0, Math.PI * 2);
      stones.moveTo(x + r, y);
      stones.ellipse(x, y, r, r * 0.75, a, 0, Math.PI * 2);
      light.moveTo(x - 0.3 + r * 0.5, y - 0.3);
      light.ellipse(x - 0.3, y - 0.3, r * 0.5, r * 0.35, a, 0, Math.PI * 2);
    });
    ctx.fillStyle = rgba(tone(RUT), 0.4);
    ctx.fill(shadow);
    ctx.fillStyle = tone('#a9a191');
    ctx.fill(stones);
    ctx.fillStyle = tone('#d6cfc0');
    ctx.fill(light);
  },
});
