import { mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, radialGradient, shades, shape, softBlob } from '../kit/draw';
import { clamp } from '../kit/math';
import { catmullRom, ellipsePoints } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, beam, drawBox, ironBand, panel, quadOf, quadPoly, quadPt } from './town-cart';
import type { Box, Proj } from './town-cart';

/** A noble's coach: a lacquered, rounded cabin with gilt trim, a coachman's box in front and luggage behind and on top. */

export interface Livery {
  body: string;
  trim: string;
  cloth: string;
  leather: string;
  crest: 'cross' | 'bend' | 'chevron' | 'plain';
  /** Lamps burn and the windows glow. */
  lit: boolean;
}

export type Roof = 'trunk' | 'cases' | 'rail' | 'crown';

/** Side profile of the cabin as (x, z), counter-clockwise from the rear of the belly. */
const PROFILE: readonly Vec2[] = [
  [3, 20], [8, 15], [20, 13.5], [32, 15], [37, 20], [39.5, 28], [38.5, 36], [36.5, 40.5], [32, 43.5], [22, 44.8], [10, 44.2], [5, 42], [2.2, 37], [1, 30], [1.6, 24],
];
const OUTLINE = catmullRom(PROFILE, 5, true);
const WIDTH = 22;
const SUN: Vec2 = [-0.5, 0.86];

const glass = (ctx: Ctx2D, a: Vec2, b: Vec2, lit: boolean): CanvasGradient =>
  linearGradient(ctx, a[0], a[1], b[0], b[1], lit ? ['#ffe9a8', '#e0a040'] : ['#b9d3df', '#617f95']);

/** Gilding with a dark rim so that it reads against any lacquer. */
function gilt(ctx: Ctx2D, pts: readonly Vec2[], trim: string, width = 1, closed = false): void {
  line(ctx, closed ? [...pts, pts[0]!] : pts, rgba(INK, 0.6), width + 0.9, { cap: 'round', join: 'round' });
  line(ctx, closed ? [...pts, pts[0]!] : pts, trim, width, { cap: 'round', join: 'round' });
}

/** Height of the roof above `x`. */
function roofZ(x: number): number {
  let best: Vec2 = OUTLINE[0]!;
  for (const p of OUTLINE) if (p[1] > 38 && (best[1] <= 38 || Math.abs(p[0] - x) < Math.abs(best[0] - x))) best = p;
  return best[1];
}

/* ------------------------------------------------------------------------------------ */
/* Running gear                                                                          */
/* ------------------------------------------------------------------------------------ */

/** Perch, leather braces the cabin hangs from, and the folding step. */
export function undercarriage(ctx: Ctx2D, rand: Rng, P: Proj, frame: string): void {
  beam(ctx, P(9, 11, 9.5), P(45, 11, 9.5), 3.2, frame);
  const braces = [P(2, 0, 19), P(20, 0, 10.8), P(38, 0, 19)];
  line(ctx, braces, INK, 3.6, { smooth: true });
  line(ctx, braces, '#4c3322', 2.3, { smooth: true });
  line(ctx, braces.map((p): Vec2 => [p[0], p[1] - 0.6]), rgba('#c9a070', 0.4), 0.7, { smooth: true });
  drawBox(ctx, P, { x0: 25, x1: 36, y0: -4.5, y1: 0.5, z0: 8.4, z1: 9.8 }, { wood: '#3b3733', rand, rows: 1, topRows: 1 });
}

/** The luggage boot behind the cabin. */
export function bootTrunk(ctx: Ctx2D, rand: Rng, P: Proj, liv: Livery): void {
  drawBox(ctx, P, { x0: -7, x1: 1.5, y0: 4, y1: 18, z0: 17.5, z1: 27.5 }, { wood: liv.leather, rand, rows: 1, topRows: 1, nails: true });
  ironBand(ctx, quadOf(P, [-7, 4, 17.5], [8.5, 0, 0], [0, 0, 10]), 0.5, 0.12);
}

/* ------------------------------------------------------------------------------------ */
/* Cabin                                                                                 */
/* ------------------------------------------------------------------------------------ */

/** The outline extruded along y: only faces turned to the viewer are painted, brighter the more they face the sun. */
function sweeps(ctx: Ctx2D, P: Proj, body: string): void {
  const t = shades(body);
  const n = OUTLINE.length;
  const seen: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const a = OUTLINE[i]!;
    const b = OUTLINE[(i + 1) % n]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / len;
    const nz = (a[0] - b[0]) / len;
    const visible = 0.62 * nx + 0.36 * nz > 0.01;
    seen.push(visible);
    if (!visible) continue;
    const tone = clamp(0.5 + 0.6 * (nx * SUN[0] + nz * SUN[1]), 0, 1);
    const c = tone > 0.5 ? mix(t.base, t.highlight, (tone - 0.5) * 2) : mix(t.deep, t.base, tone * 2);
    const an = P(a[0], 0, a[1]);
    const af = P(a[0], WIDTH, a[1]);
    const quad = [an, P(b[0], 0, b[1]), P(b[0], WIDTH, b[1]), af];
    shape(ctx, quad, { fill: linearGradient(ctx, an[0], an[1], af[0], af[1], [mix(c, t.highlight, 0.2), mix(c, t.deep, 0.35)]), stroke: c, width: 0.7 });
  }
  for (let i = 0; i < n; i++) {
    const a = OUTLINE[i]!;
    const b = OUTLINE[(i + 1) % n]!;
    if (seen[i]) line(ctx, [P(a[0], WIDTH, a[1]), P(b[0], WIDTH, b[1])], INK, 1.3, { cap: 'round' });
    if (seen[i] !== seen[(i + 1) % n]) line(ctx, [P(b[0], 0, b[1]), P(b[0], WIDTH, b[1])], INK, 1.3, { cap: 'round' });
  }
}

function crest(ctx: Ctx2D, at: (x: number, z: number) => Vec2, liv: Livery): void {
  const shield = ([[26.9, 27.4], [32.1, 27.4], [32.1, 24.6], [29.5, 21.4], [26.9, 24.6]] as const).map(([x, z]) => at(x, z));
  shape(ctx, shield, { fill: liv.cloth, stroke: INK, width: 1 });
  const marks: Record<Livery['crest'], readonly Vec2[]> = {
    cross: [[29.5, 22.4], [29.5, 27], [29.5, 25.3], [27.4, 25.3], [31.6, 25.3]],
    bend: [[27.2, 27.2], [31.9, 23.6]],
    chevron: [[27.2, 25.8], [29.5, 23.4], [31.8, 25.8]],
    plain: [[29.5, 25.4], [29.6, 25.3]],
  };
  line(ctx, marks[liv.crest].map(([x, z]) => at(x, z)), liv.trim, 1.1, { cap: 'round', join: 'round' });
  gilt(ctx, shield, liv.trim, 0.7, true);
}

function curtains(ctx: Ctx2D, at: (x: number, z: number) => Vec2, liv: Livery): void {
  const left: readonly Vec2[] = [[24.2, 36.5], [26.4, 38.8], [28.4, 39.3], [26.3, 35], [27, 30.6], [24.2, 30.6]];
  const right = left.map(([x, z]): Vec2 => [59 - x, z]);
  for (const side of [left, right]) {
    const pts = side.map(([x, z]) => at(x, z));
    const a = at(side[0]![0], 39);
    const b = at(side[0]![0], 30.6);
    shape(ctx, pts, { fill: linearGradient(ctx, a[0], a[1], b[0], b[1], [mix(liv.cloth, '#ffffff', 0.18), liv.cloth, mix(liv.cloth, '#000000', 0.3)]), stroke: INK, width: 0.7, join: 'round' });
    line(ctx, [pts[2]!, pts[3]!, pts[4]!], rgba(INK, 0.35), 0.5);
  }
}

/** Door, windows, gilt bands and crest on the near side of the cabin. */
function sideFace(ctx: Ctx2D, P: Proj, liv: Livery): void {
  const t = shades(liv.body);
  const at = (x: number, z: number): Vec2 => P(x, 0, z);
  const near = OUTLINE.map(([x, z]) => at(x, z));
  const top = at(0, 46);
  const bottom = at(0, 13);
  shape(ctx, near, { fill: linearGradient(ctx, top[0], top[1], bottom[0], bottom[1], [t.light, t.base, t.shade]), stroke: INK, width: 1.4, join: 'round' });
  clipped(ctx, near, () => {
    shape(ctx, [at(3, 43.5), at(13, 43.5), at(8, 30.5), at(2, 30.5)], { fill: rgba('#ffffff', 0.09) });
    line(ctx, [at(0, 30.3), at(41, 30.3)], rgba('#ffffff', 0.22), 0.8);
    for (const [z, w] of [[17.2, 1.2], [29, 1.7], [41.9, 1.1]] as const) gilt(ctx, [at(-1, z), at(41, z)], liv.trim, w);
  });
  const door: readonly Vec2[] = [[22.5, 18.8], [36.5, 18.8], [36.5, 39.8], [34, 40.6], [25, 40.6], [22.5, 39.8]];
  shape(ctx, door.map(([x, z]) => at(x, z)), { fill: rgba('#ffffff', 0.05) });
  gilt(ctx, door.map(([x, z]) => at(x, z)), liv.trim, 0.9, true);
  const arch: readonly Vec2[] = [[24.2, 30.6], [34.8, 30.6], [34.8, 35.5], [33.6, 38.3], [29.5, 39.5], [25.4, 38.3], [24.2, 35.5]];
  const pane = arch.map(([x, z]) => at(x, z));
  shape(ctx, pane, { fill: glass(ctx, at(26, 39), at(33, 30.6), liv.lit), stroke: INK, width: 0.9, join: 'round' });
  line(ctx, [at(30.5, 38.6), at(26.5, 31.8)], rgba('#ffffff', 0.4), 0.9);
  curtains(ctx, at, liv);
  const rear = at(12, 35.2);
  ellipse(ctx, rear[0], rear[1], 4.4, 4, { fill: glass(ctx, at(9, 39), at(15, 31), liv.lit), stroke: INK, width: 1 });
  ellipse(ctx, rear[0], rear[1], 3.7, 3.3, { stroke: liv.trim, width: 0.8 });
  line(ctx, [at(14, 37.4), at(10.6, 33)], rgba('#ffffff', 0.4), 0.8);
  crest(ctx, at, liv);
  const grip = at(35.4, 27);
  dot(ctx, grip[0], grip[1], 1.5, INK);
  dot(ctx, grip[0], grip[1], 0.9, liv.trim);
  const top2 = OUTLINE.filter((p) => p[1] > 41.6).map(([x, z]) => at(x, z));
  if (top2.length > 1) line(ctx, top2, rgba('#ffffff', 0.18), 0.8);
}

/** Body, side details and the window in the front end. */
export function coachBody(ctx: Ctx2D, P: Proj, liv: Livery): void {
  sweeps(ctx, P, liv.body);
  const front = quadOf(P, [38.7, 4, 32.5], [0, 14, 0], [0, 0, 7.5]);
  const a = quadPt(front, 0, 1);
  const b = quadPt(front, 1, 0);
  shape(ctx, quadPoly(front), { fill: glass(ctx, a, b, liv.lit), stroke: INK, width: 1, join: 'round' });
  shape(ctx, quadPoly(front), { fill: rgba('#1b1209', liv.lit ? 0.12 : 0.34) });
  gilt(ctx, [quadPt(front, 0.05, 0.1), quadPt(front, 0.95, 0.1), quadPt(front, 0.95, 0.9), quadPt(front, 0.05, 0.9)], liv.trim, 0.7, true);
  sideFace(ctx, P, liv);
  const glint = OUTLINE.filter((p) => p[1] > 41.6).map(([x, z]) => P(x, 6, z));
  if (glint.length > 1) line(ctx, glint, rgba('#ffffff', 0.26), 0.9);
}

/* ------------------------------------------------------------------------------------ */
/* Coachman's box and lamps                                                              */
/* ------------------------------------------------------------------------------------ */

export function coachBox(ctx: Ctx2D, P: Proj, liv: Livery): void {
  const b: Box = { x0: 38, x1: 54, y0: 1.5, y1: 20.5, z0: 16.5, z1: 27.5 };
  const t = shades(liv.body);
  const at = (x: number, z: number, y = b.y0): Vec2 => P(x, y, z);
  panel(ctx, [P(b.x1, b.y0, b.z0), P(b.x1, b.y1, b.z0), P(b.x1, b.y1, b.z1), P(b.x1, b.y0, b.z1)], [t.deep, t.shade], 0);
  panel(ctx, [P(b.x0, b.y0, b.z1), P(b.x1, b.y0, b.z1), P(b.x1, b.y1, b.z1), P(b.x0, b.y1, b.z1)], [t.light, t.highlight], 0);
  panel(ctx, [at(b.x0, b.z0), at(b.x1, b.z0), at(b.x1, b.z1), at(b.x0, b.z1)], [t.shade, t.light], 0);
  // The hammercloth hangs over the front of the box with a gilt fringe.
  const steps = 8;
  const cloth: Vec2[] = [at(b.x0 + 0.8, b.z1 - 0.2), at(b.x1 - 0.8, b.z1 - 0.2)];
  for (let k = 0; k <= steps; k++) cloth.push(at(b.x1 - 0.8 - ((b.x1 - b.x0 - 1.6) * k) / steps, b.z0 + (k % 2 === 0 ? 1.4 : 2.6)));
  const hi = at(0, b.z1);
  const lo = at(0, b.z0);
  shape(ctx, cloth, { fill: linearGradient(ctx, hi[0], hi[1], lo[0], lo[1], [mix(liv.cloth, '#ffffff', 0.15), mix(liv.cloth, '#000000', 0.25)]), stroke: INK, width: 0.9, join: 'round' });
  gilt(ctx, cloth.slice(2), liv.trim, 0.7);
  gilt(ctx, [at(b.x0 + 1.6, b.z1 - 1.4), at(b.x1 - 1.6, b.z1 - 1.4)], liv.trim, 0.6);
  // Seat cushion.
  const seat = mix(liv.cloth, '#000000', 0.12);
  const s = shades(seat);
  const front: readonly Vec2[] = [at(b.x0 + 1.4, b.z1, 3), at(b.x1 - 1.4, b.z1, 3), at(b.x1 - 0.8, b.z1 + 2.2, 3), at(b.x1 - 2, b.z1 + 3.2, 3), at(b.x0 + 2, b.z1 + 3.2, 3), at(b.x0 + 0.8, b.z1 + 2.2, 3)];
  const top = [P(b.x0 + 2, 3, b.z1 + 3.2), P(b.x1 - 2, 3, b.z1 + 3.2), P(b.x1 - 2.4, 18.5, b.z1 + 3), P(b.x0 + 2.4, 18.5, b.z1 + 3)];
  shape(ctx, top, { fill: s.highlight, stroke: INK, width: 0.9, join: 'round' });
  shape(ctx, front, { fill: linearGradient(ctx, front[3]![0], front[3]![1], front[0]![0], front[0]![1], [s.light, s.shade]), stroke: INK, width: 0.9, join: 'round' });
  for (const x of [b.x0 + 5, b.x0 + 11]) {
    const p = at(x, b.z1 + 2, 3);
    dot(ctx, p[0], p[1], 0.55, rgba(INK, 0.7));
  }
}

/** A brass carriage lamp standing on a bracket; `at` is the foot of the lamp. */
export function coachLamp(ctx: Ctx2D, at: Vec2, s: number, liv: Livery): void {
  const [x, y] = at;
  const w = s * 0.34;
  if (liv.lit) softBlob(ctx, x, y - s * 0.45, s * 0.95, s * 0.95, '#ffd37a', 0.34);
  line(ctx, [[x, y + 1], [x, y - s * 0.12]], INK, 2);
  shape(ctx, [[x - w * 1.1, y - s * 0.1], [x + w * 1.1, y - s * 0.1], [x + w, y - s * 0.22], [x - w, y - s * 0.22]], { fill: liv.trim, stroke: INK, width: 0.8 });
  shape(ctx, [[x - w, y - s * 0.22], [x + w, y - s * 0.22], [x + w * 1.2, y - s * 0.72], [x - w * 1.2, y - s * 0.72]], {
    fill: radialGradient(ctx, x, y - s * 0.46, 0.3, s * 0.4, liv.lit ? ['#fff3b8', '#f0b448', '#b4702a'] : ['#e4efe9', '#9fb8b6', '#5e7270']),
    stroke: INK,
    width: 0.85,
    join: 'round',
  });
  line(ctx, [[x, y - s * 0.22], [x, y - s * 0.72]], rgba(INK, 0.55), 0.5);
  shape(ctx, [[x - w * 1.45, y - s * 0.72], [x + w * 1.45, y - s * 0.72], [x + w * 0.4, y - s * 0.96], [x - w * 0.4, y - s * 0.96]], { fill: liv.trim, stroke: INK, width: 0.8, join: 'round' });
  dot(ctx, x, y - s * 1.0, 0.7, liv.trim);
}

/* ------------------------------------------------------------------------------------ */
/* On the roof                                                                           */
/* ------------------------------------------------------------------------------------ */

const RAIL_X = [6, 13, 20, 27, 34] as const;

function rail(ctx: Ctx2D, P: Proj, trim: string, y: number, ends: boolean): void {
  const tops = RAIL_X.map((x) => P(x, y, roofZ(x) + 3.6));
  for (const x of RAIL_X) {
    const base = P(x, y, roofZ(x) - 0.6);
    const head = P(x, y, roofZ(x) + 3.6);
    line(ctx, [base, head], INK, 1.9);
    line(ctx, [base, head], trim, 0.9);
  }
  gilt(ctx, tops, trim, 1);
  if (ends) for (const x of [RAIL_X[0], RAIL_X[RAIL_X.length - 1]!]) gilt(ctx, [P(x, 3.5, roofZ(x) + 3.6), P(x, 18.5, roofZ(x) + 3.6)], trim, 1);
}

function hatbox(ctx: Ctx2D, c: Vec2, r: number, h: number, color: string, trim: string): void {
  const t = shades(color);
  const sides = [c[0] - r, c[0] + r] as const;
  ellipse(ctx, c[0], c[1], r, r * 0.45, { fill: t.deep, stroke: INK, width: 1 });
  shape(ctx, [[sides[0], c[1]], [sides[0], c[1] - h], [sides[1], c[1] - h], [sides[1], c[1]]], { fill: linearGradient(ctx, sides[0], 0, sides[1], 0, [t.light, t.base, t.shade]) });
  line(ctx, [[sides[0], c[1] - h], [sides[0], c[1]]], INK, 1);
  line(ctx, [[sides[1], c[1] - h], [sides[1], c[1]]], INK, 1);
  const lower = ellipsePoints(c[0], c[1], r, r * 0.45, 20).filter((p) => p[1] >= c[1]);
  line(ctx, lower, INK, 1);
  line(ctx, lower.map((p): Vec2 => [p[0], p[1] - h * 0.45]), trim, 0.9);
  ellipse(ctx, c[0], c[1] - h, r, r * 0.45, { fill: t.highlight, stroke: INK, width: 1 });
}

export function roofTop(ctx: Ctx2D, rand: Rng, P: Proj, liv: Livery, kind: Roof): void {
  const z = roofZ(20) - 0.4;
  if (kind === 'crown') {
    for (const [x, y] of [[6, 3.5], [34, 3.5], [6, 18.5], [34, 18.5]] as const) {
      const base = P(x, y, roofZ(x) - 0.4);
      line(ctx, [base, [base[0], base[1] - 3.4]], INK, 2.2);
      line(ctx, [base, [base[0], base[1] - 3.4]], liv.trim, 1.1);
      dot(ctx, base[0], base[1] - 4.4, 2, INK);
      dot(ctx, base[0], base[1] - 4.4, 1.3, liv.trim);
    }
    return;
  }
  rail(ctx, P, liv.trim, 18.5, true);
  if (kind === 'trunk') {
    drawBox(ctx, P, { x0: 9, x1: 31, y0: 5, y1: 17, z0: z, z1: z + 8 }, { wood: liv.leather, rand, rows: 2, topRows: 2, nails: true });
    for (const s of [0.2, 0.8]) ironBand(ctx, quadOf(P, [9, 5, z], [22, 0, 0], [0, 0, 8]), s, 0.07);
    const lock = P(20, 5, z + 5);
    dot(ctx, lock[0], lock[1], 1.2, INK);
    dot(ctx, lock[0], lock[1], 0.7, liv.trim);
  } else if (kind === 'cases') {
    drawBox(ctx, P, { x0: 8, x1: 24, y0: 5, y1: 17, z0: z, z1: z + 5.5 }, { wood: mix(liv.leather, '#b9a27a', 0.25), rand, rows: 1, topRows: 2, nails: true });
    ironBand(ctx, quadOf(P, [8, 5, z], [16, 0, 0], [0, 0, 5.5]), 0.5, 0.1);
    hatbox(ctx, P(29, 9, z), 4.4, 6, mix(liv.cloth, '#e8dcc0', 0.35), liv.trim);
  }
  rail(ctx, P, liv.trim, 3.5, false);
}
