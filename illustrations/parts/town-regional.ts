import { darken, lighten, rgba } from '../kit/colors';
import { clipped, ellipse, line, linearGradient, rect, shape } from '../kit/draw';
import { bounds, lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';

export { INK };

const RAD = Math.PI / 180;

/** Dimetric view: `eu` is one pixel along the right wall, `ev` one pixel along the left wall; both run away from the viewer. */
export interface Cam {
  fx: number;
  fy: number;
  eu: Vec2;
  ev: Vec2;
}

/**
 * `ang` is the screen slope (degrees) of the right (`u`) or left (`v`) wall; the other wall's slope follows from the same
 * camera. 30 gives the classic symmetric view, flatter angles turn a long wall towards the viewer.
 */
export function makeCam(ang = 30, side: 'u' | 'v' = 'u'): Cam {
  const other = Math.atan(1 / (3 * Math.tan(ang * RAD))) / RAD;
  const au = side === 'u' ? ang : other;
  const av = side === 'u' ? other : ang;
  return { fx: 0, fy: 0, eu: [Math.cos(au * RAD), -Math.sin(au * RAD)], ev: [-Math.cos(av * RAD), -Math.sin(av * RAD)] };
}

/** Screen position of the grid point (u along the right wall, v along the left wall, z up). */
export function at(c: Cam, u: number, v: number, z = 0): Vec2 {
  return [c.fx + c.eu[0] * u + c.ev[0] * v, c.fy + c.eu[1] * u + c.ev[1] * v - z];
}

/** Same view with the origin moved to a grid point: handy for props sitting beside a building. */
export function shifted(c: Cam, u: number, v: number, z = 0): Cam {
  const [fx, fy] = at(c, u, v, z);
  return { ...c, fx, fy };
}

export type Pt3 = readonly [u: number, v: number, z: number];

/** Moves the camera so that the extreme points are centred in the design box, `pad` px above its bottom edge. */
export function fitCam(c: Cam, pts: readonly Pt3[], w: number, h: number, pad = 4, cx = w / 2): Cam {
  const b = bounds(pts.map(([u, v, z]) => at(c, u, v, z)));
  return { ...c, fx: c.fx + cx - (b.minX + b.maxX) / 2, fy: c.fy + (h - pad) - b.maxY };
}

export const tone = (color: string, t: number): string => (t < 0 ? lighten(color, -t) : darken(color, t));

export function strokeSegs(ctx: Ctx2D, segs: ReadonlyArray<readonly [number, number, number, number]>, color: string, width = 1): void {
  ctx.save();
  ctx.beginPath();
  for (const [x0, y0, x1, y1] of segs) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------------------------ */
/* Boxes and wall faces                                                                 */
/* ------------------------------------------------------------------------------------ */

/** A rectangular volume: origin corner (u, v, z), `a` along the right wall, `b` along the left wall, height `h`. */
export interface Box {
  u: number;
  v: number;
  z: number;
  a: number;
  b: number;
  h: number;
}

export const box = (u: number, v: number, a: number, b: number, h: number, z = 0): Box => ({ u, v, z, a, b, h });

/** Corner points of a box and of the roof above it, for `fitCam`. */
export function extent(bx: Box, rise = 0, over = 0, extra: readonly Pt3[] = []): Pt3[] {
  const { u, v, z, a, b, h } = bx;
  const pts: Pt3[] = [[u, v, z], [u + a, v, z], [u, v + b, z], [u + a, v + b, z]];
  const top = z + h + rise;
  pts.push([u - over, v - over, z + h], [u + a + over, v - over, z + h], [u - over, v + b + over, z + h], [u + a + over, v + b + over, z + h]);
  pts.push([u + a / 2, v - over, top], [u + a / 2, v + b + over, top], [u - over, v + b / 2, top - rise / 2], [u + a + over, v + b / 2, top - rise / 2]);
  return [...pts, ...extra];
}

export type Side = 'L' | 'R';

/** Outline of the lit left wall or the shaded right wall, optionally topped by the gable triangle. */
export function facePoly(c: Cam, bx: Box, side: Side, gable = 0): Vec2[] {
  const { u, v, z, a, b, h } = bx;
  if (side === 'L') {
    const poly = [at(c, u, v, z), at(c, u, v + b, z), at(c, u, v + b, z + h)];
    if (gable) poly.push(at(c, u, v + b / 2, z + h + gable));
    return [...poly, at(c, u, v, z + h)];
  }
  const poly = [at(c, u, v, z), at(c, u + a, v, z), at(c, u + a, v, z + h)];
  if (gable) poly.push(at(c, u + a / 2, v, z + h + gable));
  return [...poly, at(c, u, v, z + h)];
}

/** Paints in the plane of a wall: x runs along it (left to right on the screen), y runs up from the ground. */
export function onFace(ctx: Ctx2D, c: Cam, bx: Box, side: Side, fn: (w: number, h: number) => void): void {
  ctx.save();
  if (side === 'L') {
    const o = at(c, bx.u, bx.v + bx.b, bx.z);
    ctx.transform(-c.ev[0], -c.ev[1], 0, -1, o[0], o[1]);
    fn(bx.b, bx.h);
  } else {
    const o = at(c, bx.u, bx.v, bx.z);
    ctx.transform(c.eu[0], c.eu[1], 0, -1, o[0], o[1]);
    fn(bx.a, bx.h);
  }
  ctx.restore();
}

export type WallKind = 'planks' | 'logs' | 'stone' | 'brick' | 'plaster' | 'adobe' | 'ice' | 'bamboo' | 'plain';

export interface Wall {
  kind: WallKind;
  color: string;
  /** Half-timber frame painted over the wall. */
  frame?: string;
  /** Course height of logs and stones. */
  course?: number;
}

function planks(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng): void {
  const bw = 5.2;
  rect(ctx, 0, 0, w, h, { fill: color });
  const seams: Array<[number, number, number, number]> = [];
  for (let x = 0; x < w; x += bw) {
    rect(ctx, x, 0, Math.min(bw, w - x) + 0.3, h, { fill: tone(color, rand.range(-0.1, 0.14)) });
    seams.push([x, 0, x, h]);
    if (rand.chance(0.6)) {
      const gx = x + rand.range(1, bw - 1);
      const y0 = rand.range(0, h * 0.7);
      line(ctx, [[gx, y0], [gx + rand.range(-0.4, 0.4), y0 + rand.range(4, h * 0.45)]], rgba(INK, 0.16), 0.6);
    }
    if (rand.chance(0.1)) ellipse(ctx, x + bw / 2, rand.range(3, h - 3), 0.9, 1.6, { fill: rgba(INK, 0.4) });
  }
  strokeSegs(ctx, seams, rgba(INK, 0.42), 0.7);
}

function logs(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng, d: number): void {
  for (let y = 0; y < h; y += d) {
    const col = tone(color, rand.range(-0.08, 0.1));
    const top = Math.min(h, y + d);
    rect(ctx, 0, y, w, top - y, { fill: linearGradient(ctx, 0, top, 0, y, [[0, lighten(col, 0.22)], [0.3, col], [1, darken(col, 0.3)]]) });
    line(ctx, [[0, y + 0.3], [w, y + 0.3]], rgba(INK, 0.6), 0.9);
    if (rand.chance(0.6)) {
      const x0 = rand.range(0, w - 14);
      line(ctx, [[x0, y + d * 0.55], [x0 + rand.range(5, 16), y + d * 0.55 + rand.range(-0.4, 0.4)]], rgba(INK, 0.22), 0.5);
    }
    if (rand.chance(0.12)) ellipse(ctx, rand.range(4, w - 4), y + d * 0.55, 1.7, 1.1, { fill: darken(col, 0.42) });
  }
}

function stone(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng, course: number): void {
  rect(ctx, 0, 0, w, h, { fill: darken(color, 0.34) });
  for (let y = 0; y < h; ) {
    const rh = course * rand.range(0.85, 1.15);
    const y1 = Math.min(h, y + rh - 0.7);
    for (let x = -rand.range(0, 8); x < w; ) {
      const bw = rand.range(course * 1.1, course * 2.3);
      const x0 = Math.max(0, x + 0.4);
      const x1 = Math.min(w, x + bw - 0.4);
      if (x1 - x0 > 1.5 && y1 - y > 1.5) {
        shape(ctx, [[x0 + 0.8, y + 0.3], [x1 - 0.8, y + 0.3], [x1, y + 1.1], [x1, y1 - 1.1], [x1 - 0.8, y1], [x0 + 0.8, y1], [x0, y1 - 1.1], [x0, y + 1.1]], { fill: tone(color, rand.range(-0.1, 0.12)) });
        line(ctx, [[x0 + 1.2, y1 - 0.4], [x1 - 1.2, y1 - 0.4]], rgba('#ffffff', 0.2), 0.6);
      }
      x += bw;
    }
    y += rh;
  }
}

function brick(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng): void {
  const rh = 4.4;
  const bw = 9.5;
  rect(ctx, 0, 0, w, h, { fill: darken(color, 0.3) });
  for (let r = 0, y = 0; y < h; r++, y += rh) {
    for (let x = r % 2 ? -bw / 2 : 0; x < w; x += bw) {
      const x0 = Math.max(0, x + 0.45);
      const x1 = Math.min(w, x + bw - 0.45);
      if (x1 - x0 > 1) rect(ctx, x0, y + 0.45, x1 - x0, Math.min(rh, h - y) - 0.9, { fill: tone(color, rand.range(-0.1, 0.12)) });
    }
  }
}

function plaster(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng): void {
  rect(ctx, 0, 0, w, h, { fill: color });
  for (let i = 0; i < w / 12; i++) {
    ellipse(ctx, rand.range(0, w), rand.range(0, h), rand.range(5, 14), rand.range(2, 5), { fill: rand.chance(0.5) ? rgba('#ffffff', 0.13) : rgba(INK, 0.07) });
  }
  for (let i = 0; i < w / 40; i++) {
    const x = rand.range(4, w - 4);
    const y = rand.range(4, h - 4);
    line(ctx, [[x, y], [x + rand.range(-2, 2), y - 3], [x + rand.range(-3, 3), y - 6]], rgba(INK, 0.22), 0.5);
  }
}

function adobe(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng): void {
  rect(ctx, 0, 0, w, h, { fill: linearGradient(ctx, 0, h, 0, 0, [lighten(color, 0.07), color, darken(color, 0.12)]) });
  for (let i = 0; i < w / 7; i++) {
    const x = rand.range(0, w);
    const y = rand.range(0, h);
    ellipse(ctx, x, y, rand.range(4, 11), rand.range(2, 6), { fill: rand.chance(0.5) ? rgba('#fff0d0', 0.14) : rgba('#6b3a22', 0.1) });
  }
  const marks: Array<[number, number, number, number]> = [];
  for (let i = 0; i < w / 9; i++) {
    const x = rand.range(0, w);
    const y = rand.range(2, h);
    marks.push([x, y, x + rand.range(4, 11), y + rand.range(-1, 1)]);
  }
  strokeSegs(ctx, marks, rgba('#5a3320', 0.16), 0.6);
  for (let i = 0; i < w / 50; i++) {
    const x = rand.range(3, w - 3);
    const y = rand.range(h * 0.3, h);
    line(ctx, [[x, y], [x + rand.range(-2, 2), y - 4], [x + rand.range(-3, 3), y - 8]], rgba('#4a2a18', 0.3), 0.5);
  }
}

function ice(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng): void {
  const rh = 8;
  const bw = 15;
  rect(ctx, 0, 0, w, h, { fill: darken(color, 0.12) });
  for (let r = 0, y = 0; y < h; r++, y += rh) {
    for (let x = r % 2 ? -bw / 2 : 0; x < w; x += bw) {
      const x0 = Math.max(0, x + 0.6);
      const x1 = Math.min(w, x + bw - 0.6);
      if (x1 - x0 < 1) continue;
      const y1 = Math.min(h, y + rh - 0.6);
      rect(ctx, x0, y + 0.6, x1 - x0, y1 - y - 0.6, { fill: tone(color, rand.range(-0.12, 0.06)) });
      line(ctx, [[x0 + 1, y1 - 1], [x0 + 1, y + 1.5], [x1 - 2, y1 - 1]], rgba('#ffffff', 0.55), 0.7);
    }
  }
}

function bamboo(ctx: Ctx2D, w: number, h: number, color: string, rand: Rng): void {
  rect(ctx, 0, 0, w, h, { fill: darken(color, 0.4) });
  for (let x = 0; x < w; x += 3.4) {
    const col = tone(color, rand.range(-0.08, 0.12));
    rect(ctx, x, 0, 3, h, { fill: linearGradient(ctx, x, 0, x + 3, 0, [lighten(col, 0.2), col, darken(col, 0.22)]) });
    for (let y = rand.range(2, 9); y < h; y += rand.range(8, 14)) line(ctx, [[x, y], [x + 3, y]], rgba(INK, 0.5), 0.7);
  }
}

function halfTimber(ctx: Ctx2D, w: number, h: number, color: string): void {
  const bays = Math.max(1, Math.round(w / 28));
  const bay = w / bays;
  const beam = (x: number, y: number, bw: number, bh: number): void => rect(ctx, x, y, bw, bh, { fill: color, stroke: rgba(INK, 0.55), width: 0.6 });
  beam(0, 0, w, 3);
  beam(0, h * 0.5, w, 2.6);
  beam(0, h - 2.6, w, 2.6);
  for (let i = 0; i <= bays; i++) beam(Math.min(w - 3, i * bay - 1.5 + (i === 0 ? 1.5 : 0)), 0, 3, h);
  for (let i = 0; i < bays; i++) {
    const x0 = i * bay + 1.5;
    const x1 = (i + 1) * bay - 1.5;
    const flip = i % 2;
    line(ctx, [[flip ? x1 : x0, h * 0.5 + 1], [flip ? x0 : x1, h - 2.6]], color, 2.2);
  }
}

export function paintWall(ctx: Ctx2D, wall: Wall, w: number, h: number, rand: Rng): void {
  const c = wall.color;
  switch (wall.kind) {
    case 'planks': planks(ctx, w, h, c, rand); break;
    case 'logs': logs(ctx, w, h, c, rand, wall.course ?? 7); break;
    case 'stone': stone(ctx, w, h, c, rand, wall.course ?? 7); break;
    case 'brick': brick(ctx, w, h, c, rand); break;
    case 'plaster': plaster(ctx, w, h, c, rand); break;
    case 'adobe': adobe(ctx, w, h, c, rand); break;
    case 'ice': ice(ctx, w, h, c, rand); break;
    case 'bamboo': bamboo(ctx, w, h, c, rand); break;
    default: rect(ctx, 0, 0, w, h, { fill: c });
  }
  if (wall.frame) halfTimber(ctx, w, h, wall.frame);
}

/** Warm light on the left wall, cool shade on the right wall, plus a darker foot and a shadow under the eaves. */
export function lighting(ctx: Ctx2D, w: number, h: number, lit: boolean, eave: number): void {
  const grad = lit
    ? linearGradient(ctx, 0, 0, w, 0, [[0, rgba('#fff3c4', 0.28)], [0.5, rgba('#fff3c4', 0.06)], [1, rgba('#2b2552', 0.1)]])
    : linearGradient(ctx, 0, 0, w, 0, [[0, rgba('#2b2552', 0.36)], [1, rgba('#16122e', 0.52)]]);
  rect(ctx, 0, 0, w, h, { fill: grad });
  const foot = Math.min(h, 8);
  rect(ctx, 0, 0, w, foot, { fill: linearGradient(ctx, 0, 0, 0, foot, [[0, rgba(INK, 0.3)], [1, rgba(INK, 0)]]) });
  if (eave > 0) rect(ctx, 0, h - eave, w, eave, { fill: linearGradient(ctx, 0, h, 0, h - eave, [[0, rgba(INK, lit ? 0.38 : 0.3)], [1, rgba(INK, 0)]]) });
}

export interface FaceOpts {
  wall: Wall;
  /** Height of the gable triangle above the wall (gable end). */
  gable?: number;
  /** Depth of the shadow cast by the roof overhang. */
  eave?: number;
  /** Doors, windows and decorations painted in the plane of the wall (`h` is the wall height without the gable). */
  paint?: (w: number, h: number) => void;
}

export function wallFace(ctx: Ctx2D, c: Cam, bx: Box, side: Side, rand: Rng, o: FaceOpts): void {
  const poly = facePoly(c, bx, side, o.gable ?? 0);
  clipped(ctx, poly, () => {
    onFace(ctx, c, bx, side, (w, h) => {
      const full = h + (o.gable ?? 0);
      paintWall(ctx, o.wall, w, full, rand);
      o.paint?.(w, h);
      lighting(ctx, w, full, side === 'L', o.eave ?? 0);
    });
  });
  shape(ctx, poly, { stroke: INK, width: 1.1 });
}

/** Logs poking out at the corners of a log house: `top` is the screen position of the corner at the wall's base. */
export function logEnds(ctx: Ctx2D, base: Vec2, h: number, d: number, color: string, spread = 0): void {
  for (let i = 0, y = base[1] - d / 2; y > base[1] - h; i++, y -= d) {
    const x = base[0] + (i % 2 ? d * 0.22 : -d * 0.22) + spread;
    ellipse(ctx, x, y, d * 0.52, d * 0.5, { fill: lighten(color, 0.3), stroke: INK, width: 0.9 });
    ellipse(ctx, x, y, d * 0.28, d * 0.26, { stroke: rgba(darken(color, 0.4), 0.7), width: 0.6 });
  }
}

export interface BoxOpts {
  left: FaceOpts;
  right: FaceOpts;
  /** Colour of a flat top (crates, chimneys); omit when a roof covers the box. */
  top?: string;
}

/** A prism: lit left wall, shaded right wall and an optional flat lid. */
export function drawBox(ctx: Ctx2D, c: Cam, bx: Box, rand: Rng, o: BoxOpts): void {
  wallFace(ctx, c, bx, 'L', rand, o.left);
  wallFace(ctx, c, bx, 'R', rand, o.right);
  if (o.top) {
    const t = bx.z + bx.h;
    const lid = [at(c, bx.u, bx.v, t), at(c, bx.u + bx.a, bx.v, t), at(c, bx.u + bx.a, bx.v + bx.b, t), at(c, bx.u, bx.v + bx.b, t)];
    shape(ctx, lid, { fill: linearGradient(ctx, lid[3]![0], lid[3]![1], lid[1]![0], lid[1]![1], [lighten(o.top, 0.28), o.top]), stroke: INK, width: 1 });
  }
}

/** Soft ground shadow of a box, cast to the lower right by the light from the top left. */
export function castShadow(ctx: Ctx2D, c: Cam, bx: Box, reach: number, alpha = 0.34): void {
  const ground = [at(c, bx.u, bx.v), at(c, bx.u + bx.a, bx.v), at(c, bx.u + bx.a, bx.v + bx.b), at(c, bx.u, bx.v + bx.b)];
  const mid = lerp2(ground[0]!, ground[2]!, 0.5);
  for (const [grow, k] of [[1.18, 0.4], [1.08, 0.7], [1, 1]] as const) {
    const pts = ground.map((p): Vec2 => [mid[0] + (p[0] - mid[0]) * grow + reach * 0.9, mid[1] + (p[1] - mid[1]) * grow + reach * 0.25]);
    shape(ctx, pts, { fill: rgba('#1d160c', alpha * 0.45 * k), smooth: true });
  }
}

/** Loose ground cover along the foot of a building. */
export function groundTufts(ctx: Ctx2D, rand: Rng, from: Vec2, to: Vec2, n: number, color: string): void {
  for (let i = 0; i < n; i++) {
    const [x, y] = lerp2(from, to, rand.next());
    const s = rand.range(2.2, 4.2);
    const blades: Array<[number, number, number, number]> = [];
    for (let k = -1; k <= 1; k++) blades.push([x + k * 0.9, y, x + k * 1.6 + rand.range(-0.6, 0.6), y - s * (k === 0 ? 1.2 : 0.8)]);
    strokeSegs(ctx, blades, rgba(INK, 0.55), 1.7);
    strokeSegs(ctx, blades, tone(color, rand.range(-0.15, 0.1)), 1);
  }
}

/** A few grey puffs of smoke drifting to the right. */
export function puffs(ctx: Ctx2D, x: number, y: number, n = 4, s = 1, color = '#e9e4da'): void {
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const r = (2.6 + t * 4.6) * s;
    ellipse(ctx, x + t * 11 * s + (i % 2) * 1.2, y - t * 19 * s - i * 1.2, r, r * 0.86, { fill: rgba(color, 0.88 - t * 0.5), stroke: rgba(INK, 0.3 * (1 - t) + 0.05), width: 0.7 });
  }
}
