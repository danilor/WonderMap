import { rgba } from '../kit/colors';
import { dot, ellipse, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';

/**
 * Small farm animals, 6 to 20 px long. Each one is drawn facing right in a local frame with its feet on (0, 0)
 * and y pointing down, then mirrored and scaled to the requested size.
 */

function placed(ctx: Ctx2D, x: number, y: number, s: number, dir: number, fn: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  fn();
  ctx.restore();
}

const leg = (ctx: Ctx2D, x: number, y0: number, color: string, w = 0.8): void => {
  shape(ctx, [[x, y0], [x + 0.2, 0]], { stroke: color, width: w, closed: false });
  shape(ctx, [[x - 0.9, 0], [x + 0.2, 0], [x + 1.3, 0.2]], { stroke: color, width: w * 0.8, closed: false });
};

export type Plumage = 'white' | 'brown' | 'black' | 'speckled';

const FEATHERS: Record<Plumage, string> = { white: '#f1ece0', brown: '#a9693a', black: '#3b3a42', speckled: '#8c8272' };

/** Hen or rooster; `peck` lowers the head to the ground. */
export function hen(ctx: Ctx2D, x: number, y: number, s: number, plumage: Plumage, dir: 1 | -1, o: { peck?: boolean; rooster?: boolean } = {}): void {
  const t = shades(FEATHERS[plumage]);
  const rooster = o.rooster ?? false;
  placed(ctx, x, y, s, dir, () => {
    leg(ctx, -0.6, -2.2, '#c98a2c');
    leg(ctx, 1.6, -2.2, '#c98a2c');
    const tail: Vec2[] = rooster ? [[-3.4, -5.6], [-8.2, -12], [-6.6, -7.2], [-8.6, -8.6], [-4.4, -3.6]] : [[-3.6, -5.8], [-7.2, -10], [-6.4, -5.4], [-4.4, -3.4]];
    shape(ctx, tail, { fill: rooster ? '#3e5b46' : t.shade, stroke: INK, width: 0.6, smooth: true });
    ellipse(ctx, 0, -5, 4.7, 3.6, { fill: t.base, stroke: INK, width: 0.7, rotation: -0.15 });
    ellipse(ctx, -0.8, -5.2, 2.7, 1.7, { fill: rgba(t.deep, 0.5), rotation: -0.2 });
    ellipse(ctx, 1.2, -6.4, 2.6, 1.6, { fill: rgba(t.highlight, 0.5), rotation: -0.4 });
    const hx = o.peck ? 5.6 : 4.2;
    const hy = o.peck ? -4 : rooster ? -9.8 : -9;
    shape(ctx, [[2.6, -6], [hx - 0.4, hy + 1.6], [hx + 1, hy + 1.6], [4.2, -4.4]], { fill: t.base });
    ellipse(ctx, hx, hy, 2, 1.9, { fill: t.light, stroke: INK, width: 0.6 });
    shape(ctx, [[hx + 1.6, hy - 0.4], [hx + 3.6, hy + 0.5], [hx + 1.6, hy + 1.1]], { fill: '#e2a53a', stroke: INK, width: 0.4 });
    const comb = rooster ? 1.4 : 0.9;
    ellipse(ctx, hx - 0.2, hy - 1.9, comb, comb * 0.9, { fill: '#c43a2c', stroke: INK, width: 0.4 });
    dot(ctx, hx + 1.2, hy + 1.9, 0.7, '#c43a2c');
    dot(ctx, hx + 0.8, hy - 0.3, 0.38, '#1a120c');
  });
}

export type Coat = 'pink' | 'spotted' | 'dark' | 'mud';

const COATS: Record<Coat, string> = { pink: '#e9a99b', spotted: '#eab3a3', dark: '#6a5a54', mud: '#a37b5c' };

/** Pig; `lying` flops it down on its belly. */
export function pig(ctx: Ctx2D, x: number, y: number, s: number, coat: Coat, dir: 1 | -1, lying = false): void {
  const t = shades(COATS[coat]);
  placed(ctx, x, y, s, dir, () => {
    const lift = lying ? 1.4 : 3.2;
    if (!lying) {
      for (const [lx, w] of [[-6.2, 1.9], [4.2, 2.1], [-2.8, 2.1], [7.4, 1.9]] as const) {
        shape(ctx, [[lx - w / 2, -4], [lx - w / 2, 0], [lx + w / 2, 0], [lx + w / 2, -4]], { fill: lx < 0 || lx === 4.2 ? t.shade : t.base, stroke: INK, width: 0.5 });
      }
    }
    shape(ctx, [[-9.2, -9.6], [-10.6, -8.4], [-10.2, -7.2]], { stroke: t.deep, width: 0.8, closed: false, smooth: true });
    ellipse(ctx, -0.4, -6.6 + (3.2 - lift) * 0.5, 10, 6.3, { fill: t.base, stroke: INK, width: 0.8 });
    ellipse(ctx, -1.8, -9, 6.6, 2.4, { fill: rgba(t.highlight, 0.55) });
    ellipse(ctx, 3.2, -4.2, 6.6, 1.8, { fill: rgba(t.deep, 0.4) });
    if (coat === 'spotted') for (const [px, py, r] of [[-4, -7.5, 3], [4.6, -5.6, 2.2]] as const) ellipse(ctx, px, py, r, r * 0.8, { fill: '#4b3e39', alpha: 0.85 });
    ellipse(ctx, 9.6, -6.4, 4.7, 4.3, { fill: t.light, stroke: INK, width: 0.8 });
    shape(ctx, [[8, -9.4], [9.4, -12.4], [11.2, -9]], { fill: t.shade, stroke: INK, width: 0.6 });
    ellipse(ctx, 13.6, -5.4, 1.9, 2.3, { fill: '#f0b9ab', stroke: INK, width: 0.6 });
    dot(ctx, 14.2, -5.9, 0.4, '#5b3a30');
    dot(ctx, 14.2, -4.6, 0.4, '#5b3a30');
    dot(ctx, 10.6, -7.6, 0.5, '#1a120c');
  });
}

/** Crow standing or in flight. */
export function crow(ctx: Ctx2D, x: number, y: number, s: number, dir: 1 | -1, flying = false): void {
  placed(ctx, x, y, s, dir, () => {
    if (flying) {
      shape(ctx, [[-1.5, -3], [-5.5, -9.4], [-1.8, -7.6], [0.8, -3.2]], { fill: '#1d1b22', stroke: INK, width: 0.4, smooth: true });
      ellipse(ctx, 0, -2.4, 3.4, 1.6, { fill: '#26242c', stroke: INK, width: 0.5, rotation: -0.1 });
      shape(ctx, [[0.6, -2.6], [3.2, -8], [2.4, -3.4], [-0.6, -1.8]], { fill: '#2b2931', stroke: INK, width: 0.4, smooth: true });
      shape(ctx, [[3, -3], [5.6, -3.2], [3, -1.9]], { fill: '#4a4950', stroke: INK, width: 0.35 });
      return;
    }
    leg(ctx, -0.4, -2, '#3a2d26', 0.6);
    leg(ctx, 1.4, -2, '#3a2d26', 0.6);
    shape(ctx, [[-3, -4.4], [-7.4, -2.6], [-6.8, -5.2]], { fill: '#1d1b22', stroke: INK, width: 0.45 });
    ellipse(ctx, 0.2, -4.2, 3.6, 2.5, { fill: '#26242c', stroke: INK, width: 0.55, rotation: -0.2 });
    ellipse(ctx, -0.8, -4.4, 2.2, 1.2, { fill: '#3a3842', rotation: -0.2 });
    ellipse(ctx, 3, -6.6, 1.7, 1.6, { fill: '#2b2931', stroke: INK, width: 0.5 });
    shape(ctx, [[4.3, -7.1], [6.8, -6.4], [4.3, -5.8]], { fill: '#55545b', stroke: INK, width: 0.4 });
    dot(ctx, 3.6, -6.9, 0.35, '#e9e2cc');
  });
}

/** Dove: perched, or flying with raised wings. */
export function dove(ctx: Ctx2D, x: number, y: number, s: number, dir: 1 | -1, flying = false): void {
  placed(ctx, x, y, s, dir, () => {
    if (flying) {
      shape(ctx, [[-1, -3], [-3, -8], [0.6, -6.4], [1.6, -3]], { fill: '#f1ede2', stroke: INK, width: 0.4, smooth: true });
      shape(ctx, [[-4.4, -2.6], [-7.4, -2.2], [-4.4, -1.4]], { fill: '#d9d5cb', stroke: INK, width: 0.35 });
      ellipse(ctx, 0, -2.4, 3.2, 1.7, { fill: '#f4f0e6', stroke: INK, width: 0.5 });
      shape(ctx, [[0.6, -2.8], [3.2, -7.4], [2.2, -3.2]], { fill: '#e2ded3', stroke: INK, width: 0.4, smooth: true });
      ellipse(ctx, 3.2, -3.4, 1.2, 1.1, { fill: '#f4f0e6', stroke: INK, width: 0.4 });
      shape(ctx, [[4.2, -3.5], [5.2, -3.2], [4.2, -2.9]], { fill: '#d9a14a' });
      return;
    }
    leg(ctx, 0.2, -1.4, '#c46f6a', 0.5);
    shape(ctx, [[-2.6, -3.4], [-6.4, -1.8], [-5.6, -4.2]], { fill: '#d9d5cb', stroke: INK, width: 0.4 });
    ellipse(ctx, 0.2, -3.4, 3.2, 2.2, { fill: '#f1ede2', stroke: INK, width: 0.5, rotation: -0.25 });
    ellipse(ctx, -0.6, -3.5, 2, 1.1, { fill: '#cfcbc0', rotation: -0.25 });
    ellipse(ctx, 2.9, -5.5, 1.4, 1.3, { fill: '#f4f0e6', stroke: INK, width: 0.45 });
    shape(ctx, [[4, -5.7], [5.2, -5.3], [4, -4.9]], { fill: '#d9a14a', stroke: INK, width: 0.3 });
    dot(ctx, 3.3, -5.8, 0.3, '#1a120c');
  });
}

/** A few bees: dark specks with a pale wing blur. */
export function bees(ctx: Ctx2D, x: number, y: number, n: number, spread: number, rand: Rng): void {
  for (let i = 0; i < n; i++) {
    const bx = x + rand.range(-spread, spread);
    const by = y + rand.range(-spread * 0.6, spread * 0.6);
    ellipse(ctx, bx - 0.5, by - 0.7, 0.9, 0.5, { fill: rgba('#ffffff', 0.55) });
    ellipse(ctx, bx, by, 0.9, 0.65, { fill: i % 3 ? '#2b2417' : '#e9b52e' });
  }
}
