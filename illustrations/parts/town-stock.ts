import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, radialGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './town-cart';

/** Small wares for stalls and wagons: vessels, cloth, pans, bunches and lanterns. Positions are sprite pixels; `baseY` is where an item stands. */

export type Vessel = 'jug' | 'bottle' | 'jar' | 'urn';

/** Half width and height fractions, from the base up the right-hand side. */
const PROFILE: Record<Vessel, readonly Vec2[]> = {
  jug: [[0.26, 0], [0.35, 0.14], [0.37, 0.42], [0.28, 0.7], [0.13, 0.8], [0.15, 0.9], [0.2, 1]],
  bottle: [[0.19, 0], [0.22, 0.08], [0.22, 0.52], [0.12, 0.68], [0.08, 0.8], [0.09, 1]],
  jar: [[0.3, 0], [0.38, 0.2], [0.41, 0.55], [0.3, 0.82], [0.33, 0.9], [0.33, 1]],
  urn: [[0.17, 0], [0.33, 0.25], [0.37, 0.5], [0.22, 0.75], [0.13, 0.85], [0.19, 1]],
};

/** A pot, bottle or jar of the given height. */
export function vessel(ctx: Ctx2D, x: number, baseY: number, h: number, color: string, kind: Vessel): void {
  const t = shades(color);
  const prof = PROFILE[kind];
  const right = prof.map(([hw, f]): Vec2 => [x + hw * h, baseY - f * h]);
  const left = [...prof].reverse().map(([hw, f]): Vec2 => [x - hw * h, baseY - f * h]);
  if (kind === 'jug' || kind === 'urn') {
    const side = kind === 'jug' ? [[0.34, 0.66], [0.58, 0.55], [0.4, 0.3]] : [[0.3, 0.8], [0.52, 0.62], [0.36, 0.5]];
    const handle = side.map(([dx, f]): Vec2 => [x + dx! * h, baseY - f! * h]);
    line(ctx, handle, INK, 1.9, { smooth: true });
    line(ctx, handle, t.base, 0.95, { smooth: true });
    if (kind === 'urn') line(ctx, handle.map((p): Vec2 => [2 * x - p[0], p[1]]), INK, 1.9, { smooth: true });
  }
  shape(ctx, [...right, ...left], { fill: linearGradient(ctx, x - h * 0.4, 0, x + h * 0.4, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.9, smooth: true });
  line(ctx, [[x - h * 0.2, baseY - h * 0.2], [x - h * 0.24, baseY - h * 0.5], [x - h * 0.12, baseY - h * 0.66]], rgba(t.highlight, 0.9), 0.7, { smooth: true });
  line(ctx, [[x - h * 0.3, baseY - h * 0.42], [x + h * 0.3, baseY - h * 0.42]], rgba(t.deep, 0.45), 0.6);
  if (kind === 'bottle') line(ctx, [[x, baseY - h * 1.02], [x, baseY - h * 1.12]], '#a8794a', 1.6);
}

/** A bolt of cloth lying across a shelf: a roll with its spiral end on the right. */
export function bolt(ctx: Ctx2D, x0: number, x1: number, cy: number, r: number, color: string, band?: string): void {
  const t = shades(color);
  const grad = linearGradient(ctx, 0, cy - r, 0, cy + r, [t.highlight, t.base, t.shade, t.deep]);
  shape(ctx, [[x0, cy - r], [x1, cy - r], [x1, cy + r], [x0, cy + r]], { fill: grad, stroke: INK, width: 0.85 });
  if (band) {
    for (const k of [0.3, 0.62]) line(ctx, [[x0 + (x1 - x0) * k, cy - r], [x0 + (x1 - x0) * k, cy + r]], band, 1.1);
  }
  ellipse(ctx, x1, cy, r * 0.5, r, { fill: t.light, stroke: INK, width: 0.85 });
  ellipse(ctx, x1, cy, r * 0.22, r * 0.45, { stroke: rgba(t.deep, 0.8), width: 0.55 });
}

/** A cooking pan on a hook: `hook` is where it is hung, it dangles beneath. */
export function pan(ctx: Ctx2D, hook: Vec2, r: number, iron = '#5c5a58'): void {
  const t = shades(iron);
  line(ctx, [hook, [hook[0], hook[1] + r * 0.8]], INK, 1.2);
  line(ctx, [hook, [hook[0], hook[1] + r * 0.8]], '#8a8478', 0.5);
  ellipse(ctx, hook[0], hook[1] + r * 1.7, r, r * 0.92, { fill: radialGradient(ctx, hook[0], hook[1] + r * 1.7, r * 0.1, r * 1.1, [t.highlight, t.base, t.deep], hook[0] - r * 0.4, hook[1] + r * 1.3), stroke: INK, width: 0.9 });
  ellipse(ctx, hook[0], hook[1] + r * 1.7, r * 0.66, r * 0.58, { stroke: rgba(t.deep, 0.8), width: 0.6 });
}

/** A string of onions, garlic bulbs or dried peppers. */
export function strand(ctx: Ctx2D, hook: Vec2, len: number, color: string): void {
  line(ctx, [hook, [hook[0], hook[1] + len]], INK, 1.1);
  line(ctx, [hook, [hook[0], hook[1] + len]], '#b79b66', 0.55);
  const n = Math.max(2, Math.round(len / 3.6));
  for (let i = 0; i < n; i++) {
    const y = hook[1] + 2.4 + i * 3.6;
    const side = i % 2 ? 1 : -1;
    ellipse(ctx, hook[0] + side * 1.5, y, 2.1, 2.5 - i * 0.05, { fill: radialGradient(ctx, hook[0] + side * 1.5, y, 0.3, 2.8, [mix(color, '#fff', 0.4), color, mix(color, '#1b1209', 0.35)], hook[0] + side - 1, y - 1), stroke: INK, width: 0.7 });
  }
}

/** Herbs or flowers hung upside down to dry. */
export function bunch(ctx: Ctx2D, rand: Rng, hook: Vec2, len: number, color: string): void {
  const base: Vec2 = [hook[0], hook[1] + len * 0.3];
  line(ctx, [hook, base], '#7b6040', 0.9);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI / 2 + (i - 4) * 0.2 + rand.range(-0.05, 0.05);
    const l = len * rand.range(0.6, 0.85);
    const end: Vec2 = [base[0] + Math.cos(a) * l, base[1] + Math.sin(a) * l];
    line(ctx, [base, end], rgba(mix(color, '#1b1209', 0.35), 0.9), 1.2, { smooth: true });
    dot(ctx, end[0], end[1], 1.1, rgba(i % 3 === 0 ? mix(color, '#fff', 0.45) : color, 0.95));
  }
  line(ctx, [[base[0] - 1.8, base[1]], [base[0] + 1.8, base[1]]], '#c7b27c', 1);
}

/** A hanging lantern of height `s` with a warm glass; `lit` adds a glow. */
export function lantern(ctx: Ctx2D, x: number, y: number, s: number, frame = '#2f2a26', lit = true): void {
  const w = s * 0.62;
  if (lit) softBlob(ctx, x, y + s * 0.5, s * 1.1, s * 1.1, '#ffd37a', 0.32);
  line(ctx, [[x, y - s * 0.3], [x, y]], INK, 1);
  shape(ctx, [[x - w * 0.5, y + s * 0.18], [x, y - s * 0.02], [x + w * 0.5, y + s * 0.18]], { fill: frame, stroke: INK, width: 0.8 });
  shape(ctx, [[x - w * 0.42, y + s * 0.18], [x + w * 0.42, y + s * 0.18], [x + w * 0.34, y + s * 0.82], [x - w * 0.34, y + s * 0.82]], {
    fill: radialGradient(ctx, x, y + s * 0.5, 0.4, s * 0.55, [lit ? '#fff3b8' : '#cfd6d4', lit ? '#f0b448' : '#8d9694', lit ? '#b4702a' : '#5e6664']),
    stroke: INK,
    width: 0.8,
  });
  line(ctx, [[x, y + s * 0.18], [x, y + s * 0.82]], rgba(frame, 0.8), 0.5);
  shape(ctx, [[x - w * 0.46, y + s * 0.82], [x + w * 0.46, y + s * 0.82], [x + w * 0.36, y + s * 0.96], [x - w * 0.36, y + s * 0.96]], { fill: frame, stroke: INK, width: 0.7 });
}
