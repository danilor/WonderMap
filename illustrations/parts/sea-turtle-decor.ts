import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, taper } from '../kit/draw';
import { blob, catmullRom } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { domePoint } from './sea-turtle';
import type { Dome } from './sea-turtle';
import type { Pen } from './ship-parts';
import { drawPalm } from './tree';

/** Things that grow on the back of an old turtle: a whole island, moss, barnacles and coral. */

/** A sandy hill with a grassy top and two palms, sitting over the top of the shell. */
export function island(pen: Pen, d: Dome): void {
  const { ctx, rand, ink, u } = pen;
  const P = (phi: number, t: number): Vec2 => domePoint(d, phi, t);
  const hill = catmullRom([P(-0.92, 0.62), P(-0.78, 1.0), P(-0.45, 1.3), P(0, 1.42), P(0.45, 1.34), P(0.8, 1.05), P(0.95, 0.62), P(0.65, 0.5), P(0.2, 0.58), P(-0.25, 0.5), P(-0.62, 0.58)], 6, true);
  const sand = shades('#e2cf94');
  shape(ctx, hill, { fill: linearGradient(ctx, d.x - d.rx * 0.7, d.wl - d.ry * 1.6, d.x + d.rx * 0.7, d.wl - d.ry * 0.3, [sand.highlight, sand.light, sand.base, sand.shade]), stroke: ink, width: 1.9 * u });
  // The shaded lip where the sand meets the shell, and pebbles in the sand.
  shape(ctx, hill.slice(Math.round(hill.length * 0.58)), { stroke: rgba(sand.deep, 0.5), width: 2.2 * u, closed: false, smooth: true });
  for (let i = 0; i < 14; i++) {
    const [px, py] = P(rand.range(-0.8, 0.85), rand.range(0.62, 1.15));
    dot(ctx, px, py, rand.range(0.4, 0.9), rgba(i % 3 ? sand.shade : sand.highlight, 0.6));
  }
  // Grass over the top.
  const [gx, gy] = P(-0.02, 1.22);
  const grass = shades('#6aa650');
  const turf = blob(rand, gx, gy, d.rx * 0.27, d.ry * 0.2, { points: 16, jitter: 0.08, lobes: 5, lobeAmp: 0.12 });
  shape(ctx, turf, { fill: linearGradient(ctx, gx - d.rx * 0.27, gy - d.ry * 0.2, gx + d.rx * 0.27, gy + d.ry * 0.2, [grass.highlight, grass.light, grass.base, grass.shade]), stroke: rgba(grass.deep, 0.8), width: 1 * u, smooth: true });
  for (let i = 0; i < 6; i++) {
    const x = gx + rand.range(-0.8, 0.8) * d.rx * 0.27;
    const y = gy + rand.range(-0.5, 0.6) * d.ry * 0.2;
    line(ctx, [[x, y], [x + rand.range(-1, 1), y - rand.range(1.4, 2.6)]], grass.highlight, 0.8 * u);
  }
  const palms: Array<[number, number, number, number, number]> = [[0.34, 1.2, 17, 22, 0.14], [-0.28, 1.3, 23, 30, -0.12]];
  for (const [phi, t, w, h, lean] of palms) {
    const [px, py] = P(phi, t);
    drawPalm(ctx, { cx: px, baseY: py, w, h, leaf: '#4f9a4a', ink, rand, shadow: false, lean });
  }
}

/** Green algae smeared over the shell: `[phi, t, radius]` for each patch. */
export function moss(pen: Pen, d: Dome, spots: ReadonlyArray<readonly [number, number, number]>): void {
  const { ctx, rand, u } = pen;
  for (const [phi, t, r] of spots) {
    const [x, y] = domePoint(d, phi, t);
    shape(ctx, blob(rand, x, y, r, r * 0.62, { points: 14, jitter: 0.12, lobes: 4, lobeAmp: 0.18 }), { fill: rgba('#3f7d3f', 0.66), smooth: true });
    shape(ctx, blob(rand, x - r * 0.12, y - r * 0.14, r * 0.62, r * 0.36, { points: 12, jitter: 0.1, lobes: 3, lobeAmp: 0.15 }), { fill: rgba('#86c768', 0.55), smooth: true });
    for (let i = 0; i < 5; i++) {
      const px = x + rand.range(-0.8, 0.8) * r;
      const py = y + rand.range(-0.4, 0.4) * r;
      line(ctx, [[px, py], [px + rand.range(-0.8, 0.8), py - rand.range(1.4, 2.8)]], rgba('#a6dc84', 0.85), 0.7 * u);
    }
  }
}

/** A cluster of barnacles: little pale cones with a dark mouth. */
export function barnacles(pen: Pen, x: number, y: number, count: number, spread: number): void {
  const { ctx, rand, ink, u } = pen;
  for (let i = 0; i < count; i++) {
    const px = x + rand.range(-1, 1) * spread;
    const py = y + rand.range(-0.5, 0.5) * spread * 0.6;
    const r = rand.range(1.4, 2.5);
    ellipse(ctx, px + 0.5, py + 0.5, r * 1.1, r * 0.55, { fill: 'rgba(29,22,12,0.35)' });
    shape(ctx, [[px - r, py], [px - r * 0.62, py - r * 1.3], [px + r * 0.62, py - r * 1.3], [px + r, py]], { fill: i % 2 ? '#e7e2d2' : '#d8d2bd', stroke: ink, width: 0.7 * u, smooth: true });
    dot(ctx, px, py - r * 1.2, r * 0.4, '#3a3126');
  }
}

/** A branching coral, `h` tall. */
export function coral(pen: Pen, x: number, y: number, h: number, color: string): void {
  const { ctx, ink, u } = pen;
  const T = shades(color);
  ctx.save();
  ctx.lineJoin = 'round';
  const tips: Vec2[] = [];
  const branch = (x0: number, y0: number, lean: number, len: number, width: number, depth: number): void => {
    const x1 = x0 + lean * len;
    const y1 = y0 - len;
    const pts = catmullRom([[x0, y0], [x0 + lean * len * 0.25, y0 - len * 0.5], [x1, y1]], 5);
    taper(ctx, pts, width + 1.8 * u, width * 0.7 + 1.8 * u, ink);
    taper(ctx, pts, width, width * 0.7, linearGradient(ctx, Math.min(x0, x1) - width, 0, Math.max(x0, x1) + width, 0, [T.light, T.base, T.shade]));
    if (depth > 0) {
      branch(x1, y1, lean - 0.55, len * 0.62, width * 0.7, depth - 1);
      branch(x1, y1, lean + 0.55, len * 0.62, width * 0.7, depth - 1);
    } else {
      tips.push([x1, y1]);
    }
  };
  branch(x, y, 0.05, h * 0.46, h * 0.17, 2);
  for (const [tx, ty] of tips) dot(ctx, tx, ty, h * 0.05, mix(color, '#ffe9d6', 0.5));
  ctx.restore();
}
