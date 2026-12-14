import { mix, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, tracePoly } from '../kit/draw';
import { TAU, clamp, lerp } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { MOSS } from './ruin-wear';
import { INK, convexHull, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_RADIUS = 3;
const DEFAULT_STONE = '#d9d0bd';
const DEFAULT_COUNT = 3;
const DEFAULT_DRIFT = 0.9;
const CAP_SIDES = 14;
const GAP_MIN = 0.5;
const GAP_MAX = 1.4;
const WEIGHT_MIN = 0.55;
const WEIGHT_MAX = 1.45;
const YAW = 0.35;
const LINE_WIDTH = 1;
const SHADOW_REACH = 0.5;
const SHADOW_HEIGHT = 1.4;
const FLUTES: readonly number[] = [-0.5, 0.35];
const FLUTE_ALPHA = 0.28;
const HEART = 0.55;
const MOSS_ALPHA = 0.55;
/** Screen direction towards the light. */
const LIGHT: Vec2 = [-0.55, -0.835];

export interface DrumsOpts {
  /** Direction of the shaft on the ground in radians: 0 runs along +u, a quarter turn along +v. Keep it within (-45°, 135°) so the first piece is the nearest. */
  angle: number;
  /** Length of the whole fallen shaft, gaps included. */
  len: number;
  /** Number of pieces the shaft broke into. */
  count?: number;
  r?: number;
  stone?: string;
  /** Sideways scatter between neighbouring pieces, in grid units. */
  drift?: number;
  /** Moss blotches per piece. */
  moss?: number;
}

export interface DrumsEnds {
  /** Centre of the end nearest to the viewer and of the one farthest away, on the ground. */
  near: Vec2;
  far: Vec2;
}

interface Piece {
  start: Vec2;
  end: Vec2;
}

/** A column that fell and broke into drums lying in a loose line; the end nearest to the viewer shows its cut face. */
export function addDrums(st: Stage, u: number, v: number, o: DrumsOpts): DrumsEnds {
  const { ctx, iso, scene, rand } = st;
  const r = o.r ?? DEFAULT_RADIUS;
  const count = o.count ?? DEFAULT_COUNT;
  const drift = o.drift ?? DEFAULT_DRIFT;
  const tones = shades(o.stone ?? DEFAULT_STONE);
  const seed = rand.fork(rand.int(0, 1e9));
  const dir: Vec2 = [Math.cos(o.angle), Math.sin(o.angle)];
  const across: Vec2 = [-dir[1], dir[0]];
  const at = (s: number, lateral: number): Vec2 => [u + dir[0] * s + across[0] * lateral, v + dir[1] * s + across[1] * lateral];

  const gaps = Array.from({ length: count - 1 }, () => seed.range(GAP_MIN, GAP_MAX));
  const weights = Array.from({ length: count }, () => seed.range(WEIGHT_MIN, WEIGHT_MAX));
  const share = (o.len - gaps.reduce((a, b) => a + b, 0)) / weights.reduce((a, b) => a + b, 0);
  const pieces: Piece[] = [];
  let s = 0;
  let lateral = 0;
  weights.forEach((w, i) => {
    const swing = seed.range(-YAW, YAW) * drift;
    pieces.push({ start: at(s, lateral), end: at(s + w * share, lateral + swing) });
    s += w * share + (gaps[i] ?? 0);
    lateral = clamp(lateral + swing + seed.range(-drift, drift), -drift * 2, drift * 2);
  });

  const ring = (p: Vec2): Vec2[] =>
    Array.from({ length: CAP_SIDES }, (_, i): Vec2 => {
      const t = (i / CAP_SIDES) * TAU;
      const sideways = Math.cos(t) * r;
      return iso(p[0] + across[0] * sideways, p[1] + across[1] * sideways, r + Math.sin(t) * r);
    });
  const shaped = pieces.map((p) => {
    const a = iso(p.start[0], p.start[1], r);
    const b = iso(p.end[0], p.end[1], r);
    const cap = ring(p.start);
    const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const axis = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // The lit side lies across the shaft, towards the light.
    const norm = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const turn = (a[1] - b[1]) * LIGHT[0] + (b[0] - a[0]) * LIGHT[1] < 0 ? -1 : 1;
    const side: Vec2 = [((a[1] - b[1]) / norm) * turn, ((b[0] - a[0]) / norm) * turn];
    const blots = Array.from({ length: o.moss ?? 0 }, () => {
      const t = seed.range(0.1, 0.9);
      const off = seed.range(0.15, 0.8) * r;
      return { c: [lerp(a[0], b[0], t) - side[0] * off, lerp(a[1], b[1], t) - side[1] * off] as Vec2, rx: seed.range(1.2, 2.8), ry: seed.range(0.8, 1.5) };
    });
    scene.shadow(shadowOf([...cap, ...ring(p.end)], r * SHADOW_HEIGHT, SHADOW_REACH));
    return { a, b, cap, mid, axis, side, blots, hull: convexHull([...cap, ...ring(p.end)]) };
  });

  const facing = clamp((dir[0] - dir[1] + 1) / 2, 0, 1);
  const capTone = mix(mix(tones.base, tones.shade, 0.35), mix(tones.light, tones.highlight, 0.4), facing);
  // The pieces nearest to the viewer are painted last.
  scene.add(u + v + ((dir[0] + dir[1]) * o.len) / 2, () => {
    ctx.save();
    ctx.lineJoin = 'round';
    for (const p of shaped.slice().reverse()) {
      const { side } = p;
      ctx.beginPath();
      tracePoly(ctx, p.hull, true);
      ctx.fillStyle = linearGradient(ctx, p.mid[0] + side[0] * r, p.mid[1] + side[1] * r, p.mid[0] - side[0] * r, p.mid[1] - side[1] * r, [[0, tones.highlight], [0.22, tones.light], [0.6, tones.base], [1, tones.shade]]);
      ctx.fill();
      ctx.save();
      ctx.clip();
      for (const f of FLUTES) line(ctx, [[p.a[0] - side[0] * f * r, p.a[1] - side[1] * f * r], [p.b[0] - side[0] * f * r, p.b[1] - side[1] * f * r]], rgba(tones.deep, FLUTE_ALPHA), 0.6);
      for (const m of p.blots) ellipse(ctx, m.c[0], m.c[1], m.rx, m.ry, { fill: rgba(MOSS.base, MOSS_ALPHA), rotation: p.axis });
      ctx.restore();
      ctx.beginPath();
      tracePoly(ctx, p.hull, true);
      ctx.strokeStyle = INK;
      ctx.lineWidth = LINE_WIDTH;
      ctx.stroke();
      ctx.beginPath();
      tracePoly(ctx, p.cap, true);
      ctx.fillStyle = capTone;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      tracePoly(ctx, p.cap.map((q): Vec2 => [lerp(p.a[0], q[0], HEART), lerp(p.a[1], q[1], HEART)]), true);
      ctx.strokeStyle = rgba(tones.deep, FLUTE_ALPHA);
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
    ctx.restore();
  });
  return { near: at(0, 0), far: pieces[pieces.length - 1]?.end ?? at(0, 0) };
}
