import { gradeColor, lighten, mix, rgba } from '../kit/colors';
import { linearGradient } from '../kit/draw';
import { TAU, clamp } from '../kit/math';
import type { Ctx2D, PathDrawContext } from '../kit/types';
import { INK } from './settle-geom';
import type { Wood } from './town-fortify-wood';
import { between, facingOf, groundOf, railBetween, railOf, runsOf, thicknessOf } from './upright';
import type { Rail, Run } from './upright';
import { SHADOW, castShadow, fillPoly, inkPoly } from './upright-draw';
import { gradedWood, rowOf } from './upright-row';

/**
 * Fences laid along a path: posts with rails between them, and pickets with rails behind. A post is as wide as the
 * path is thick (a little less); bigger posts stand where the line ends or bends.
 */

export interface RailFenceSpec {
  /** Tones of the timber, before the theme grades them. */
  wood: Wood;
  /** Distance between posts, and their height. */
  pitch: number;
  height: number;
  /** Heights of the centres of the rails, and how thick they are. */
  rails: readonly number[];
  thickness: number;
}

export interface PicketFenceSpec {
  /** Tones of the paint on the pickets and of the rails behind them, before the theme grades them. */
  paint: Wood;
  rail: Wood;
  height: number;
  /** Heights of the centres of the rails, and how thick they are. */
  rails: readonly number[];
  thickness: number;
}

/** How much bigger a post at a corner is. */
const POST = { w: 1.25, h: 1.12 };

interface Look {
  ctx: Ctx2D;
  ink: string;
  inkWidth: number;
  shade: string;
}

function lookOf(p: PathDrawContext): Look {
  return { ctx: p.ctx, ink: gradeColor(INK, p.theme.grade), inkWidth: Math.max(0.8, 0.8 / p.scale), shade: gradeColor(SHADOW, p.theme.grade) };
}

/** A square post seen from the front and a little from above. */
function drawPost(l: Look, x: number, y: number, w: number, h: number, wood: Wood): void {
  const { ctx } = l;
  const cap = Math.max(1.2, w * 0.55);
  ctx.fillStyle = rgba(l.shade, 0.3);
  ctx.beginPath();
  ctx.ellipse(x + 0.7, y + 0.4, w * 0.8, w * 0.3, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [[0, wood.light], [0.5, wood.base], [1, wood.dark]]);
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = lighten(wood.light, 0.16);
  ctx.fillRect(x - w / 2, y - h - cap, w, cap);
  ctx.strokeStyle = l.ink;
  ctx.lineWidth = l.inkWidth;
  ctx.lineJoin = 'round';
  ctx.strokeRect(x - w / 2, y - h - cap, w, h + cap);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h);
  ctx.lineTo(x + w / 2, y - h);
  ctx.stroke();
}

/** A rail between two distances along a run, `z` above the ground: its front face, its top and an ink outline. */
function drawRail(l: Look, near: Rail, far: Rail, a: number, b: number, z: number, t: number, wood: Wood): void {
  const top = railBetween(near, a, b, z + t / 2);
  const face = between(top, railBetween(near, a, b, z - t / 2));
  fillPoly(l.ctx, face, wood.base);
  fillPoly(l.ctx, between(top, railBetween(far, a, b, z + t / 2)), wood.light);
  inkPoly(l.ctx, l.ink, l.inkWidth, [...face, face[0]!]);
}

/** The near and far sides of the rails of a run: `offset` to the side of the line of the fence (negative: behind it) and `thickness` apart. */
function railSides(runs: readonly Run[], offset: number, thickness: number): Map<Run, [Rail, Rail]> {
  const sides = new Map<Run, [Rail, Rail]>();
  for (const run of runs) sides.set(run, [railOf(run, offset + thickness / 2), railOf(run, offset - thickness / 2)]);
  return sides;
}

interface Item {
  key: number;
  draw: () => void;
}

const paint = (items: Item[]): void => {
  items.sort((a, b) => a.key - b.key);
  for (const item of items) item.draw();
};

/** Posts with rails nailed across their front. */
export function drawRailFence(p: PathDrawContext, spec: RailFenceSpec): void {
  const g = groundOf(p);
  const runs = runsOf(g);
  if (runs.length === 0) return;
  const l = lookOf(p);
  const wood = gradedWood(spec.wood, p.theme.grade);
  const w = clamp(thicknessOf(p) * 0.8, 2.4, 7);
  const depth = spec.thickness * 0.8;
  for (const run of runs) castShadow(l.ctx, g, run, facingOf(run), { height: spec.height * 0.9, half: w / 2, shade: l.shade, strength: 0.26 });

  const row = rowOf(g, runs, spec.pitch, w);
  const sides = railSides(runs, w * 0.3, depth);
  const items: Item[] = [];
  for (const s of row.stands) {
    const r = p.rand.fork(s.corner ? `c${Math.round(s.x)},${Math.round(s.y)}` : s.index);
    const big = s.corner;
    const h = spec.height * (big ? POST.h : 1) + (big ? 0 : r.range(-0.7, 0.7));
    items.push({ key: s.y, draw: () => drawPost(l, s.x, s.y, w * (big ? POST.w : 1), h, wood) });
  }
  // The rails are in front of the posts they join, whichever way the fence runs.
  for (const t of row.stretches) {
    const [near, far] = sides.get(t.run)!;
    items.push({ key: t.near + 0.001, draw: () => spec.rails.forEach((z) => drawRail(l, near, far, t.a, t.b, z, spec.thickness, wood)) });
  }
  paint(items);
}

/** A picket with a pointed top. */
function drawPicket(l: Look, x: number, y: number, w: number, h: number, wood: Wood): void {
  const { ctx } = l;
  const tip = w * 0.55;
  ctx.fillStyle = rgba(l.shade, 0.26);
  ctx.beginPath();
  ctx.ellipse(x + 0.6, y + 0.3, w * 0.8, w * 0.25, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w / 2, y - h + tip);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w / 2, y - h + tip);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [[0, wood.light], [0.55, wood.base], [1, wood.dark]]);
  ctx.fill();
  ctx.strokeStyle = mix(l.ink, wood.dark, 0.4);
  ctx.lineWidth = l.inkWidth;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Pickets standing close together in front of two rails. */
export function drawPicketFence(p: PathDrawContext, spec: PicketFenceSpec): void {
  const g = groundOf(p);
  const runs = runsOf(g);
  if (runs.length === 0) return;
  const l = lookOf(p);
  const paintOf = gradedWood(spec.paint, p.theme.grade);
  const railWood = gradedWood(spec.rail, p.theme.grade);
  const w = clamp(thicknessOf(p) * 0.9, 2.8, 6);
  for (const run of runs) castShadow(l.ctx, g, run, facingOf(run), { height: spec.height * 0.9, half: w / 2, shade: l.shade, strength: 0.24 });

  const row = rowOf(g, runs, w * 1.5, w);
  const sides = railSides(runs, -w * 0.3, spec.thickness * 0.8);
  const items: Item[] = [];
  for (const s of row.stands) {
    const r = p.rand.fork(s.corner ? `c${Math.round(s.x)},${Math.round(s.y)}` : s.index);
    if (s.corner) items.push({ key: s.y, draw: () => drawPost(l, s.x, s.y, w * 1.5, spec.height * 1.18, paintOf) });
    else {
      const h = spec.height + r.range(-0.6, 0.6);
      items.push({ key: s.y, draw: () => drawPicket(l, s.x, s.y, w, h, paintOf) });
    }
  }
  // The rails are behind the pickets they join.
  for (const t of row.stretches) {
    const [near, far] = sides.get(t.run)!;
    items.push({ key: t.far - 0.001, draw: () => spec.rails.forEach((z) => drawRail(l, near, far, t.a, t.b, z, spec.thickness, railWood)) });
  }
  paint(items);
}
