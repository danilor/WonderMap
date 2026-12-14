import { rgba } from '../kit/colors';
import { clipped, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { INK, WOOD, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

/** A frame for drying pelts. Positions are grid coordinates like the other `settle-*` parts. */

const FURS = ['#d2a873', '#b98355', '#e3d3ae', '#c29a68'] as const;
const SPOT = '#4a3322';
const PELT_LENGTH = 10.6;
// A flayed hide hanging by the neck: four paws and a tail. x is across, y down from the bar.
const PELT: readonly Vec2[] = [
  [-1.2, 0], [1.2, 0], [2.4, 1.2], [3.5, 2.3], [2.6, 3.8], [2.7, 6.2], [3.6, 8], [2.4, 9.4],
  [0.9, 8.9], [0, 10.6], [-0.9, 8.9], [-2.4, 9.4], [-3.6, 8], [-2.7, 6.2], [-2.6, 3.8], [-3.5, 2.3], [-2.4, 1.2],
];
const SPOTS: readonly Vec2[] = [[-0.9, 3.4], [1.1, 5], [-0.7, 6.8], [1, 8.2]];
const PELT_GAP = 1.3;
const SWAY = 0.12;
const POST_HEIGHT_EXTRA = 0.8;
const BAR_OVERHANG = 0.8;
const FORK_SPREAD = 1.5;

export interface PeltRackOpts {
  len?: number;
  dir?: 'u' | 'v';
  /** Height of the bar. */
  h?: number;
  pelts?: number;
  wood?: string;
}

/** A bar on forked posts with a row of pelts hanging from it. */
export function addPeltRack(st: Stage, u: number, v: number, o: PeltRackOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const len = o.len ?? 16;
  const dir = o.dir ?? 'v';
  const h = o.h ?? 10;
  const count = o.pelts ?? 3;
  const wood = o.wood ?? '#8a6a45';
  const seed = rand.fork(rand.int(0, 1e9));
  const P = (s: number, z: number): Vec2 => (dir === 'u' ? iso(u + s, v, z) : iso(u, v + s, z));
  const scale = (h - PELT_GAP) / PELT_LENGTH;
  const pelts = Array.from({ length: count }, (_, i) => ({ s: (len * (i + 0.5)) / count, color: FURS[(i + seed.int(0, FURS.length - 1)) % FURS.length]!, sway: seed.range(-SWAY, SWAY) }));
  scene.shadow(shadowOf([P(0, 0), P(len, 0)], h, 0.5));
  scene.add(dir === 'u' ? u + len / 2 + v : u + v + len / 2, () => {
    const post = (s: number): void => {
      const top = P(s, h - POST_HEIGHT_EXTRA);
      for (const [col, w] of [[INK, 2.6], [wood, 1.4]] as const) {
        line(ctx, [P(s, 0), top], col, w);
        line(ctx, [[top[0] - FORK_SPREAD, top[1] - 1.6], top, [top[0] + FORK_SPREAD, top[1] - 1.6]], col, w * 0.8);
      }
    };
    post(len);
    for (const p of pelts) {
      const [x, y] = P(p.s, h);
      const tone = shades(p.color);
      const place = ([px, py]: Vec2): Vec2 => {
        const c = Math.cos(p.sway);
        const s = Math.sin(p.sway);
        return [x + (px * c - py * s) * scale, y + (px * s + py * c) * scale];
      };
      const outline = PELT.map(place);
      shape(ctx, outline, { fill: linearGradient(ctx, 0, y, 0, y + PELT_LENGTH * scale, [[0, tone.light], [1, tone.shade]]), stroke: INK, width: 0.8, smooth: true });
      clipped(ctx, outline, () => {
        for (const spot of SPOTS) {
          const [sx, sy] = place(spot);
          ellipse(ctx, sx, sy, 0.8, 0.6, { fill: rgba(SPOT, 0.5), rotation: p.sway });
        }
        line(ctx, [place([0, 0.6]), place([0, 9])], rgba(tone.deep, 0.5), 0.5);
      }, true);
    }
    const bar = [P(-BAR_OVERHANG, h), P(len + BAR_OVERHANG, h)];
    line(ctx, bar, INK, 2.4);
    line(ctx, bar, WOOD.light, 1.2);
    post(0);
  });
}
