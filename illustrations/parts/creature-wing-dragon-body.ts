import { mix, rgba } from '../kit/colors';
import { clipped, line, linearGradient, shades, shape } from '../kit/draw';
import { bounds, clamp, smoothstep } from '../kit/math';
import { cumulativeLength, normals } from '../kit/shapes';
import type { Ctx2D, Vec2 } from '../kit/types';
import type { Spine, WidthProfile } from './dragon-body';
import type { DragonSkin } from './dragon-skin';
import { INK } from './nature-common';

/** The long scaly tube of a standing dragon seen from the side: pale underside, lit back, scales and a row of spikes. */

const BODY_INK = 2.5;
const BELLY_SHARE = 0.4;
const SCALE_STEP = 5.4;
/** Rows of scale marks: how far across the body they lie and how far the row is pushed back along it, so that the rows stagger. */
const SCALE_ROWS: readonly (readonly [across: number, back: number])[] = [[-0.2, 0], [0.04, 1.1]];
const PLATE_STEP = 4.2;
const SPIKE_EVERY = 3;
/** Tail and neck samples left without spikes at either end, as a fraction of the spine. */
const SPIKE_FROM = 0.16;
const SPIKE_TO = 0.97;
const SPIKE_TINT = 0.5;

/** A small V-shaped scale mark centred on `c`, its point facing back along `d`; `n` is the unit normal and `s` the half width. */
function chevron(ctx: Ctx2D, c: Vec2, d: Vec2, n: Vec2, s: number, color: string): void {
  const at = (along: number, across: number): Vec2 => [c[0] + d[0] * along + n[0] * across, c[1] + d[1] * along + n[1] * across];
  shape(ctx, [at(s * 0.4, s), at(-s * 0.55, 0), at(s * 0.4, -s)], { stroke: color, width: 0.8, closed: false });
}

/** Width profile of a dragon from the tail tip to the base of the head: a thin tail, a deep chest and a slim neck. */
export function sideProfile(torso: readonly [number, number], girth: number): WidthProfile {
  const [a, b] = torso;
  const at = (k: number): number => a + (b - a) * k;
  return [[0, 1.4], [a * 0.5, 5], [a * 0.85, 9], [a, girth * 0.58], [at(0.35), girth * 0.78], [at(0.72), girth], [b, girth * 0.6], [b + (1 - b) * 0.5, girth * 0.36], [1, girth * 0.32]];
}

/** Paints the body along `sp`; the belly is on the side `normals()` points to, which is down when the spine runs to the right. */
export function paintSideBody(ctx: Ctx2D, sp: Spine, widths: readonly number[], skin: DragonSkin, spikes: number): void {
  const nm = normals(sp.pts);
  const arc = cumulativeLength(sp.pts);
  const tones = shades(skin.body);
  const belly = shades(skin.belly);
  const n = sp.pts.length;
  const idx = sp.pts.map((_, i) => i);
  const pos = (i: number, k: number): Vec2 => [sp.pts[i]![0] + nm[i]![0] * widths[i]! * k, sp.pts[i]![1] + nm[i]![1] * widths[i]! * k];
  const curve = (f: (i: number) => number): Vec2[] => idx.map((i) => pos(i, f(i)));
  const band = (f0: (i: number) => number, f1: (i: number) => number): Vec2[] => [...curve(f0), ...curve(f1).reverse()];
  const share = (i: number): number => BELLY_SHARE * smoothstep(0.1, 0.42, sp.t[i]!);
  const poly = band(() => -0.5, () => 0.5);
  const b = bounds(poly);
  const plate = mix(skin.horn, skin.body, SPIKE_TINT);
  const plateTones = shades(plate);

  for (let i = Math.round(n * SPIKE_FROM); i < n * SPIKE_TO; i += SPIKE_EVERY) {
    const size = spikes * clamp(widths[i]! * 0.2, 1.8, 6.4) * smoothstep(0.1, 0.3, sp.t[i]!);
    if (size < 1.5) continue;
    const root = pos(i, -0.46);
    const d = sp.dir[i]!;
    const out: Vec2 = [-nm[i]![0], -nm[i]![1]];
    const tip: Vec2 = [root[0] + out[0] * size - d[0] * size * 0.55, root[1] + out[1] * size - d[1] * size * 0.55];
    const tri: Vec2[] = [[root[0] + d[0] * size * 0.5, root[1] + d[1] * size * 0.5], tip, [root[0] - d[0] * size * 0.5, root[1] - d[1] * size * 0.5]];
    shape(ctx, tri, { fill: plateTones.light, stroke: INK, width: 1.1 });
  }

  shape(ctx, poly, { fill: INK, stroke: INK, width: BODY_INK, smooth: true });
  shape(ctx, poly, { fill: linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [tones.light, skin.body, tones.shade]), smooth: true });
  clipped(ctx, poly, () => {
    shape(ctx, band((i) => 0.5 - share(i), () => 0.5), { fill: belly.base, smooth: true });
    shape(ctx, band((i) => 0.5 - share(i), () => 0.5), { fill: linearGradient(ctx, b.minX, b.minY, b.maxX, b.maxY, [rgba(belly.highlight, 0.5), rgba(belly.base, 0), rgba(belly.deep, 0.34)]), smooth: true });
    shape(ctx, band(() => 0.22, () => 0.5), { fill: rgba(tones.deep, 0.26), smooth: true });
    shape(ctx, band(() => -0.5, () => -0.26), { fill: rgba(tones.highlight, 0.42), smooth: true });
    shape(ctx, curve(() => -0.36), { stroke: rgba('#ffffff', 0.34), width: 1.1, closed: false });
    for (const i of idx) {
      if (i === 0 || widths[i]! < 3.4) continue;
      const crossedScale = Math.floor(arc[i]! / SCALE_STEP) !== Math.floor(arc[i - 1]! / SCALE_STEP);
      const crossedPlate = Math.floor(arc[i]! / PLATE_STEP) !== Math.floor(arc[i - 1]! / PLATE_STEP);
      if (crossedPlate && share(i) > 0.1) line(ctx, [pos(i, 0.5 - share(i) + 0.02), pos(i, 0.46)], rgba(belly.deep, 0.5), 0.9);
      if (!crossedScale) continue;
      const d = sp.dir[i]!;
      for (const [row, back] of SCALE_ROWS) {
        const c = pos(i, row);
        chevron(ctx, [c[0] - d[0] * back, c[1] - d[1] * back], d, nm[i]!, clamp(widths[i]! * 0.11, 1, 2.8), rgba(tones.deep, 0.4));
      }
    }
  });
}
