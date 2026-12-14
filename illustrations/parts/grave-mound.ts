import { mix, rgba } from '../kit/colors';
import { dot, linearGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { INK, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

const RING_POINTS = 12;
const DEFAULT_LENGTH = 5.4;
const DEFAULT_WIDTH = 2.9;
const DEFAULT_HEIGHT = 2.6;
const CROWN_SCALE = 0.66;
const RING_JITTER = 0.1;
const CLODS = 4;
const CLOD_REACH = 0.8;
const EARTH = '#8c6b46';
/** The long axis points away from the viewer, so a headstone at the far end faces the front. */
const AWAY = Math.PI / 4;

export interface GraveMoundOpts {
  /** Footprint size in grid units. */
  len?: number;
  wid?: number;
  /** Direction of the long axis in grid space, in radians from +u. */
  angle?: number;
  /** Height of the crown in px. */
  h?: number;
  /** Grass on the crown; bare earth when omitted. */
  turf?: string;
  earth?: string;
}

/** A low, elongated burial mound centred on `(u, v)`: bare earth or turf-covered. */
export function addGraveMound(st: Stage, u: number, v: number, o: GraveMoundOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const len = o.len ?? DEFAULT_LENGTH;
  const wid = o.wid ?? DEFAULT_WIDTH;
  const h = o.h ?? DEFAULT_HEIGHT;
  const angle = o.angle ?? AWAY;
  const earth = shades(o.earth ?? EARTH);
  const crown = shades(o.turf ?? o.earth ?? EARTH);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  // Point at fraction `k` of the footprint ellipse, in direction `t`, lifted by `z`.
  const at = (t: number, k: number, z: number): Vec2 => {
    const x = (Math.cos(t) * len * k) / 2;
    const y = (Math.sin(t) * wid * k) / 2;
    return iso(u + x * c - y * s, v + x * s + y * c, z);
  };
  const jitter = Array.from({ length: RING_POINTS }, () => 1 + rand.range(-RING_JITTER, RING_JITTER));
  const ring = (k: number, z: number): Vec2[] => jitter.map((j, i) => at((i / RING_POINTS) * TAU, k * j, z));
  const foot = ring(1, 0);
  const top = ring(CROWN_SCALE, h);
  const clods = Array.from({ length: CLODS }, () => ({ p: at(rand.range(0, TAU), Math.sqrt(rand.next()) * CLOD_REACH, h * 0.8), light: rand.chance(0.5) }));
  scene.shadow(shadowOf(foot, h, 0.6));
  scene.add(u + v, () => {
    const xs = top.map((p) => p[0]);
    const ys = top.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    shape(ctx, foot, { fill: mix(earth.base, INK, 0.2), stroke: rgba(INK, 0.6), width: 0.8, smooth: true });
    shape(ctx, top, {
      fill: linearGradient(ctx, x0, y0, x1, y1 + h, [crown.light, crown.base, crown.shade]),
      stroke: rgba(mix(crown.deep, INK, 0.4), 0.55),
      width: 0.6,
      smooth: true,
    });
    for (const k of clods) dot(ctx, k.p[0], k.p[1], 0.55, k.light ? rgba(crown.highlight, 0.7) : rgba(crown.deep, 0.65));
  });
}
