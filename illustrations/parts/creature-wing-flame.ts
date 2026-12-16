import { rgba } from '../kit/colors';
import { dot, ellipse, linearGradient, radialGradient, shape } from '../kit/draw';
import { TAU, smoothstep } from '../kit/math';
import { normals, ribbon } from '../kit/shapes';
import type { Ctx2D, Vec2 } from '../kit/types';

/** Flowing flame-coloured plumes, sparks and the glow around them. */

/** A long plume that sways in an S-curve and thins to a point. */
export interface Streamer {
  base: Vec2;
  /** Heading in radians. */
  angle: number;
  length: number;
  width: number;
  /** Sideways swing of the S-curve in px. */
  sway: number;
  /** How far the tip drifts sideways, as a share of the length. */
  curl: number;
  /** Where the S-curve starts, in turns. */
  phase: number;
}

export interface FlamePalette {
  /** Colours of a plume from its base to its tip. */
  streamer: readonly string[];
  /** The bright line along the middle of a plume. */
  core: string;
  edge: string;
}

const STEPS = 24;
const SWAY_TURNS = 1.25;
const SWAY_FROM = 0.3;
const BASE_WIDTH = 0.4;
const TAPER = 1.5;
/** The edges of a plume ripple like a flame: by how much, and how many times along it. */
const FLICKER = 0.22;
const FLICKER_TURNS = 3.2;
const EDGE_WIDTH = 1.2;
const CORE_SHARE = 0.34;
const CORE_ALPHA = 0.75;
const CORE_TIP = 4;
const SPARK_HALO = 3;
const STAR: readonly Vec2[] = [[0, -1], [0.22, -0.22], [1, 0], [0.22, 0.22], [0, 1], [-0.22, 0.22], [-1, 0], [-0.22, -0.22]];
const GLOW_FADE = 0.45;

function pathOf(s: Streamer): Vec2[] {
  const dx = Math.cos(s.angle);
  const dy = Math.sin(s.angle);
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const side = s.sway * Math.sin(TAU * (SWAY_TURNS * t + s.phase)) * smoothstep(0, SWAY_FROM, t) + s.curl * s.length * t * t;
    return [s.base[0] + dx * s.length * t - dy * side, s.base[1] + dy * s.length * t + dx * side];
  });
}

/** The outline of a plume: the two edges ripple out of step with each other. */
function rippled(path: readonly Vec2[], widths: readonly number[], phase: number): Vec2[] {
  const nm = normals(path);
  const edge = (k: 1 | -1): Vec2[] =>
    path.map((p, i) => {
      const half = (widths[i]! / 2) * (1 + FLICKER * Math.sin(TAU * (FLICKER_TURNS * (i / STEPS) + phase) + (k < 0 ? Math.PI : 0)));
      return [p[0] + nm[i]![0] * half * k, p[1] + nm[i]![1] * half * k];
    });
  return [...edge(1), ...edge(-1).reverse()];
}

/** One plume with a gradient along it, a bright core and a thin outline. */
export function paintStreamer(ctx: Ctx2D, s: Streamer, p: FlamePalette): void {
  const path = pathOf(s);
  const widths = path.map((_, i) => {
    const t = i / STEPS;
    return s.width * (BASE_WIDTH + (1 - BASE_WIDTH) * smoothstep(0, SWAY_FROM, t)) * (1 - t ** TAPER);
  });
  const tip = path[STEPS]!;
  const fill = linearGradient(ctx, s.base[0], s.base[1], tip[0], tip[1], p.streamer);
  shape(ctx, rippled(path, widths, s.phase), { fill, stroke: p.edge, width: EDGE_WIDTH, smooth: true });
  const core = path.slice(1, STEPS - CORE_TIP + 1);
  shape(ctx, ribbon(core, widths.slice(1, STEPS - CORE_TIP + 1).map((w) => w * CORE_SHARE)), { fill: rgba(p.core, CORE_ALPHA), smooth: true });
}

/** A glowing ember, or a four-pointed glint when `star` is set. */
export function paintSpark(ctx: Ctx2D, at: Vec2, radius: number, color: string, star: boolean): void {
  ellipse(ctx, at[0], at[1], radius * SPARK_HALO, radius * SPARK_HALO, { fill: radialGradient(ctx, at[0], at[1], 0, radius * SPARK_HALO, [rgba(color, 0.5), rgba(color, 0)]) });
  if (star) shape(ctx, STAR.map(([x, y]): Vec2 => [at[0] + x * radius * 1.6, at[1] + y * radius * 1.6]), { fill: color });
  else dot(ctx, at[0], at[1], radius, color);
}

/** A soft glow around `at` that fades out at `radius`. */
export function paintGlow(ctx: Ctx2D, at: Vec2, radius: number, color: string, alpha: number): void {
  const stops: [number, string][] = [[0, rgba(color, alpha)], [GLOW_FADE, rgba(color, alpha * GLOW_FADE)], [1, rgba(color, 0)]];
  ellipse(ctx, at[0], at[1], radius, radius, { fill: radialGradient(ctx, at[0], at[1], 0, radius, stops) });
}
