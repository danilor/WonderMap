import { darken, lighten, rgba } from '../kit/colors';
import { ellipse, linearGradient, shape, softBlob, taper } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import { SHADOW } from './land-weapons';

const DOME_POINTS = 14;
/** Depth of the foot's front edge, as a fraction of the mound's width. */
const FOOT = 0.17;
/** The dome is rounder than a sine, so the mound looks heaped rather than pointed. */
const ROUNDNESS = 0.8;
const CLODS = 9;
const SPROUTS = 4;
const BLADE_W = 1.4;
const GRASS = ['#4c7c37', '#6e9f45'] as const;

export interface GraveStyle {
  /** Centre of the mound's foot. */
  x: number;
  y: number;
  w: number;
  h: number;
  soil: string;
}

/** A mound of turned earth over a grave, lit from the top left, with a few clods and sprouts of new grass. */
export function drawGraveMound(ctx: Ctx2D, rand: Rng, o: GraveStyle): void {
  const rx = o.w / 2;
  const ry = o.w * FOOT;
  const outline: Vec2[] = [];
  for (let i = 0; i <= DOME_POINTS; i++) {
    const a = Math.PI * (1 - i / DOME_POINTS);
    outline.push([o.x + Math.cos(a) * rx, o.y - Math.max(0, Math.sin(a)) ** ROUNDNESS * o.h]);
  }
  for (let i = 1; i < DOME_POINTS; i++) {
    const a = (Math.PI * i) / DOME_POINTS;
    outline.push([o.x + Math.cos(a) * rx, o.y + Math.sin(a) * ry]);
  }
  softBlob(ctx, o.x + rx * 0.3, o.y + ry * 0.6, rx * 1.15, ry * 1.2, SHADOW, 0.45);
  shape(ctx, outline, { fill: INK, stroke: INK, width: 1.8, smooth: true });
  shape(ctx, outline, {
    fill: linearGradient(ctx, o.x - rx * 0.7, o.y - o.h, o.x + rx * 0.8, o.y + ry, [[0, lighten(o.soil, 0.3)], [0.45, o.soil], [1, darken(o.soil, 0.4)]]),
    smooth: true,
  });
  for (let i = 0; i < CLODS; i++) {
    const a = rand.range(0.2, 0.85) * Math.PI;
    const r = rand.range(0.15, 0.82);
    const cx = o.x - Math.cos(a) * rx * r;
    const cy = o.y - Math.sin(a) * o.h * r * 0.9 + ry * 0.12;
    const size = rand.range(0.9, 1.7);
    ellipse(ctx, cx + 0.3, cy + 0.4, size, size * 0.62, { fill: rgba(SHADOW, 0.45) });
    ellipse(ctx, cx, cy, size, size * 0.62, { fill: lighten(o.soil, rand.range(0.05, 0.32)), stroke: rgba(INK, 0.4), width: 0.4 });
  }
  for (let i = 0; i < SPROUTS; i++) {
    const t = (i + rand.range(0.2, 0.8)) / SPROUTS;
    const bx = o.x + Math.cos(Math.PI * (1 - t)) * rx * 0.92;
    const by = o.y + Math.max(0, Math.sin(Math.PI * t)) * ry * 0.7;
    for (let k = 0; k < 3; k++) {
      const h = rand.range(2.2, 4.2);
      const tip: Vec2 = [bx + (k - 1) * rand.range(0.8, 1.6), by - h];
      const mid: Vec2 = [bx + (k - 1) * 0.5, by - h * 0.5];
      const blade: Vec2[] = [[bx + (k - 1) * 0.3, by], mid, tip];
      taper(ctx, blade, BLADE_W + 1.2, 0.8, INK);
      taper(ctx, blade, BLADE_W, 0.2, GRASS[k === 1 ? 1 : 0]);
    }
  }
}
