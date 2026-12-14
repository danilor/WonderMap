import { mix, rgba } from '../kit/colors';
import { linearGradient, radialGradient, shades } from '../kit/draw';
import { TAU } from '../kit/math';
import { INK, ellipseFootprint, shadowOf, tuft } from './settle-geom';
import type { Stage } from './settle-geom';

/** Screen half-axes of a ground circle, per grid unit of radius. */
const RX = 1.2247;
const RY = 0.7071;
const DEFAULT_COLOR = '#88985a';
const EARTH = '#7a5a35';
const EARTH_ALPHA = 0.32;
const TUFT_REACH = 0.82;
const TUFT_SIZE = 3.2;
const SHADOW_REACH = 0.45;
const OUTLINE_WIDTH = 1.2;

export interface HillOpts {
  /** Radius of the footprint in grid units. */
  r: number;
  /** Height of the crown in px. */
  h: number;
  color?: string;
  /** Grass tufts on the slope. */
  tufts?: number;
}

/** A broad, smooth grassy knoll. Returns the surface height at an offset from its centre, so props can stand on it with `raised`. */
export function addHill(st: Stage, u: number, v: number, o: HillOpts): (du: number, dv: number) => number {
  const { ctx, iso, scene, rand } = st;
  const { r, h } = o;
  const color = o.color ?? DEFAULT_COLOR;
  const tones = shades(color);
  const [cx, cy] = iso(u, v);
  const rx = r * RX;
  const ry = r * RY;
  const rise = (du: number, dv: number): number => h * (1 - Math.min(1, Math.hypot(du, dv) / r) ** 2);
  const seed = rand.fork(rand.int(0, 1e9));
  const grass = Array.from({ length: o.tufts ?? 0 }, () => {
    const a = rand.range(0, TAU);
    const d = Math.sqrt(rand.next()) * r * TUFT_REACH;
    const du = Math.cos(a) * d;
    const dv = Math.sin(a) * d;
    return { at: iso(u + du, v + dv, rise(du, dv)), du, dv };
  });

  scene.shadow(shadowOf(ellipseFootprint(cx, cy, rx, ry, 16), h, SHADOW_REACH));
  // Behind everything that stands on the slope.
  scene.add(u + v + r * Math.SQRT2 + 0.5, () => {
    const body = new Path2D();
    body.ellipse(cx, cy, rx, ry + h, 0, Math.PI, TAU);
    body.ellipse(cx, cy, rx, ry, 0, 0, Math.PI);
    body.closePath();
    ctx.save();
    ctx.fillStyle = radialGradient(ctx, cx - rx * 0.3, cy - ry - h * 0.6, 0, rx * 1.25, [[0, tones.highlight], [0.3, tones.light], [0.62, tones.base], [1, tones.shade]]);
    ctx.fill(body);
    ctx.clip(body);
    ctx.fillStyle = linearGradient(ctx, 0, cy - ry * 0.3, 0, cy + ry, [rgba(EARTH, 0), rgba(mix(EARTH, INK, 0.2), EARTH_ALPHA)]);
    ctx.fillRect(cx - rx, cy - ry * 0.3, rx * 2, ry * 1.4);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUTLINE_WIDTH;
    ctx.lineJoin = 'round';
    ctx.stroke(body);
    ctx.restore();
    for (const g of grass) tuft(ctx, g.at[0], g.at[1], TUFT_SIZE, color, seed);
  });
  return rise;
}
