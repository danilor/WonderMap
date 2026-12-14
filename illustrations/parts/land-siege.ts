import { darken, lighten, mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { OUTLINE, SHADOW } from './land-weapons';
import { INK, pebble, quadPts } from './nature-common';
import { K, WOOD } from './settle-geom';

const CHAR = '#2a1f16';
const EMBER = '#ff9a3c';
const EMBER_CORE = '#ffd27a';
const IRON = '#5b5148';
const ROPE = '#b79a6a';
const STONE = '#8d8478';
const POUCH = '#5a3f28';
/** Timbers are charred more at the foot than at the head by this much each way. */
const BURN_SPREAD = 0.28;
/** Glowing cracks in the charred legs. */
const CRACKS: readonly (readonly Vec2[])[] = [
  [[-14.1, -6.1], [-13.2, -7.4], [-13, -8.6], [-12.1, -9.9]],
  [[14.2, -3.5], [13.6, -4.6], [13.9, -5.6], [13, -6.8]],
];
/** The far frame stands behind the near one: up and to the left on the screen. */
const FAR: Vec2 = [-6, -3.5];

export interface WreckStyle {
  /** The ground under the pivot. */
  x: number;
  y: number;
  s?: number;
}

/** A timber charred from `char` 0 (still wood) to 1 (black), burnt blackest at its foot `a`: an inked bar with a light edge. */
function beam(ctx: Ctx2D, a: Vec2, b: Vec2, w: number, char: number): void {
  const foot = mix(WOOD.base, CHAR, Math.min(1, char + BURN_SPREAD));
  const head = mix(WOOD.base, CHAR, Math.max(0, char - BURN_SPREAD));
  line(ctx, [a, b], INK, w + OUTLINE * 2);
  line(ctx, [a, b], linearGradient(ctx, a[0], a[1], b[0], b[1], [[0, foot], [1, head]]), w);
  line(ctx, [[a[0] - w * 0.18, a[1] - w * 0.22], [b[0] - w * 0.18, b[1] - w * 0.22]], rgba(mix(head, '#e0b684', 0.4), 0.45), w * 0.28);
}

/** The jagged, pale end of a timber that has snapped: `dir` is the way the timber runs on. */
function splinters(ctx: Ctx2D, at: Vec2, dir: Vec2, w: number): void {
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(Math.atan2(dir[1], dir[0]) + Math.PI / 2);
  const tooth: Vec2[] = [[-w * 0.5, 0.6], [-w * 0.42, -w * 0.9], [-w * 0.12, -w * 0.3], [w * 0.14, -w * 1.25], [w * 0.5, -w * 0.2], [w * 0.5, 0.6]];
  shape(ctx, tooth, { fill: '#d9b27c', stroke: INK, width: OUTLINE * 0.8 });
  ctx.restore();
}

function glow(ctx: Ctx2D, at: Vec2, r: number): void {
  softBlob(ctx, at[0], at[1], r * 2.2, r * 1.7, EMBER, 0.6);
  dot(ctx, at[0], at[1], r * 0.55, EMBER);
  dot(ctx, at[0] - r * 0.1, at[1] - r * 0.1, r * 0.28, EMBER_CORE);
}

/** A charred ballast box in the same projection as the isometric symbols: three faces and a heap of stones. */
function ballastBox(ctx: Ctx2D, rand: Rng, x: number, y: number): void {
  const a = 10;
  const b = 9;
  const h = 9;
  const P = (u: number, v: number, z: number): Vec2 => [x + (u - v) * K, y - (u + v) * 0.5 - z];
  const wood = mix(WOOD.base, CHAR, 0.5);
  const left = [P(0, 0, 0), P(0, b, 0), P(0, b, h), P(0, 0, h)];
  const right = [P(0, 0, 0), P(a, 0, 0), P(a, 0, h), P(0, 0, h)];
  const top = [P(0, 0, h), P(a, 0, h), P(a, b, h), P(0, b, h)];
  softBlob(ctx, x + 5, y - 1, 17, 5, SHADOW, 0.4);
  for (const f of [left, right, top]) shape(ctx, f, { fill: INK, stroke: INK, width: OUTLINE * 2 });
  shape(ctx, left, { fill: lighten(wood, 0.12) });
  shape(ctx, right, { fill: darken(wood, 0.28) });
  shape(ctx, top, { fill: '#1d160c' });
  line(ctx, [P(0, 0, h * 0.5), P(0, b, h * 0.5)], rgba(INK, 0.55), 0.6);
  line(ctx, [P(0, 0, h * 0.5), P(a, 0, h * 0.5)], rgba(INK, 0.55), 0.6);
  for (const [u, v, r] of [[3.4, 3, 2.6], [6.6, 2.8, 2.3], [4.6, 6, 2.2]] as const) {
    const [px, py] = P(u, v, h + 0.5);
    pebble(ctx, rand, px, py, r, STONE, INK);
  }
  for (const [dx, dy, r] of [[-12, 1.5, 2.2], [-17, 3.4, 1.7], [-8, 3.6, 1.5]] as const) pebble(ctx, rand, x + dx, y + dy, r, STONE, INK);
}

/** The wreck of a trebuchet, burnt and broken: an A-frame with a snapped leg, a splintered arm, a loose sling and a fallen ballast box. */
export function drawTrebuchetWreck(ctx: Ctx2D, rand: Rng, o: WreckStyle): void {
  const far = (p: Vec2): Vec2 => [p[0] + FAR[0], p[1] + FAR[1]];
  const apex: Vec2 = [0, -34];
  const footL: Vec2 = [-17, 0];
  const footR: Vec2 = [16, 0];
  const railL: Vec2 = [-30, 0];
  const railR: Vec2 = [30, 0];
  const pivot: Vec2 = [-3, -35.75];
  const up: Vec2 = [-0.5, -0.866];
  const tip: Vec2 = [pivot[0] + up[0] * 31, pivot[1] + up[1] * 31];
  const butt: Vec2 = [pivot[0] - up[0] * 11, pivot[1] - up[1] * 11];
  const stub: Vec2 = [9.6, -13];
  const braceEnd: Vec2 = [3.2, -10.6];
  const rodEnd: Vec2 = [3.4, -13.6];
  const iron = shades(IRON);
  const sling = quadPts(tip, [-33, -46], [-38, 0.6], 16);

  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(o.s ?? 1, o.s ?? 1);
  softBlob(ctx, 4, 1.5, 46, 7, SHADOW, 0.4);

  beam(ctx, far(railL), far(railR), 3, 0.7);
  beam(ctx, far(footL), far(apex), 3.2, 0.6);
  beam(ctx, far(footR), far(apex), 3.2, 0.6);
  beam(ctx, [-15.8, -18] as Vec2, [3.2, -18] as Vec2, 2.4, 0.65);
  beam(ctx, railL, far(railL), 2.6, 0.7);
  beam(ctx, railR, far(railR), 2.6, 0.7);
  beam(ctx, butt, tip, 3.6, 0.42);
  splinters(ctx, tip, up, 3.6);
  beam(ctx, railL, railR, 3.4, 0.72);
  beam(ctx, footL, apex, 3.4, 0.6);
  beam(ctx, footR, stub, 3.4, 0.78);
  splinters(ctx, stub, [-0.3, -1], 3.4);
  beam(ctx, [-9.5, -15], braceEnd, 2.4, 0.7);
  splinters(ctx, braceEnd, [0.9, 0.4], 2.4);
  beam(ctx, butt, rodEnd, 1.6, 0.75);
  splinters(ctx, rodEnd, [0, 1], 1.6);
  line(ctx, [apex, far(apex)], INK, 3 + OUTLINE * 2);
  line(ctx, [apex, far(apex)], iron.base, 3);
  line(ctx, [[apex[0] - 0.4, apex[1] - 0.6], [far(apex)[0] - 0.4, far(apex)[1] - 0.6]], iron.highlight, 0.8);
  for (const p of [apex, far(apex)]) {
    dot(ctx, p[0], p[1], 2.2 + OUTLINE, INK);
    dot(ctx, p[0], p[1], 2.2, iron.light);
  }

  line(ctx, sling, INK, 1.8 + OUTLINE);
  line(ctx, sling, ROPE, 1);
  ellipse(ctx, -39, 1.4, 4.6, 2.5, { fill: POUCH, stroke: INK, width: OUTLINE });
  ellipse(ctx, -39.8, 0.8, 2.6, 1.2, { fill: lighten(POUCH, 0.25) });

  ballastBox(ctx, rand, 30, -2);
  beam(ctx, [40, 1], [54, -2.5], 3, 0.85);
  splinters(ctx, [54, -2.5], [1, -0.25], 3);
  for (const crack of CRACKS) {
    line(ctx, crack, rgba(EMBER, 0.85), 0.8);
    line(ctx, crack, rgba(EMBER_CORE, 0.8), 0.35);
  }
  glow(ctx, stub, 2.4);
  glow(ctx, braceEnd, 1.9);
  glow(ctx, rodEnd, 1.5);
  glow(ctx, [-10, -0.6], 2.2);
  glow(ctx, [12.5, -0.6], 1.9);
  ctx.restore();
}
