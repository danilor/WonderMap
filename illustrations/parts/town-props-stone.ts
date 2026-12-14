import { mix, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape, clipped } from '../kit/draw';
import { TAU, clamp } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawPrism } from './settle-castle';
import type { PrismResult } from './settle-castle';
import { INK, inFace, leftFace, makeIso, rightFace } from './settle-geom';
import type { Face, Iso } from './settle-geom';
import { RATIO, mossPatch } from './town-props';
import { waterPool } from './town-props-fx';
import type { PoolOpts } from './town-props-fx';

/** Stonework: round drums and basins, boxes with plaques, steps, slabs (headstones, crosses), obelisks and columns. */

/* ------------------------------------------------------------------------------------ */
/* Round stonework                                                                       */
/* ------------------------------------------------------------------------------------ */

export interface Disc {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface CylinderOpts {
  cx: number;
  /** Ground contact: the centre of the bottom circle. */
  cy: number;
  r: number;
  /** Radius at the top; defaults to `r`. */
  r1?: number;
  h: number;
  color: string;
  rand: Rng;
  /** Rows of stones; one per ~4 px by default. */
  courses?: number;
  /** Colour of the top disc; `false` leaves it to the caller. */
  cap?: string | false;
  /** Moss at the foot, 0..1. */
  moss?: number;
  inkW?: number;
}

/** A round drum of laid stones, lit from the left. Returns the top disc. */
export function cylinder(ctx: Ctx2D, o: CylinderOpts): Disc {
  const { cx, cy, r, h, rand } = o;
  const r1 = o.r1 ?? r;
  const t = shades(o.color);
  const ry0 = r * RATIO;
  const body = new Path2D();
  body.moveTo(cx - r1, cy - h);
  body.lineTo(cx - r, cy);
  body.ellipse(cx, cy, r, ry0, 0, Math.PI, 0, true);
  body.lineTo(cx + r1, cy - h);
  body.closePath();
  ctx.save();
  ctx.fillStyle = linearGradient(ctx, cx - r, 0, cx + r, 0, [[0, t.highlight], [0.22, t.light], [0.58, t.base], [0.85, t.shade], [1, t.deep]]);
  ctx.fill(body);
  ctx.clip(body);
  const n = Math.max(1, o.courses ?? Math.round(h / 4.2));
  ctx.strokeStyle = rgba(t.deep, 0.45);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const rr = r + (r1 - r) * k;
    ctx.moveTo(cx - rr, cy - h * k);
    ctx.ellipse(cx, cy - h * k, rr, rr * RATIO, 0, Math.PI, 0, true);
  }
  for (let i = 0; i < n; i++) {
    const k0 = i / n;
    const k1 = (i + 1) / n;
    const ra = r + (r1 - r) * k0;
    const rb = r + (r1 - r) * k1;
    const per = Math.max(3, Math.round((Math.PI * (ra + rb)) / 12.4));
    const off = (i % 2) * 0.5 + rand.range(-0.12, 0.12);
    for (let j = 0; j < per; j++) {
      const a = (Math.PI * (j + off)) / per;
      if (a < 0.1 || a > Math.PI - 0.1) continue;
      ctx.moveTo(cx + ra * Math.cos(a), cy - h * k0 + ra * RATIO * Math.sin(a));
      ctx.lineTo(cx + rb * Math.cos(a), cy - h * k1 + rb * RATIO * Math.sin(a));
    }
  }
  ctx.stroke();
  for (let i = 0; i < Math.round((r * h) / 36); i++) {
    ctx.fillStyle = rand.chance(0.5) ? rgba(t.highlight, 0.16) : rgba(t.deep, 0.14);
    ctx.fillRect(cx + rand.range(-r, r * 0.8), cy - h + rand.range(0, h * 0.9), rand.range(2.5, 6), rand.range(1.6, 3.4));
  }
  ctx.fillStyle = linearGradient(ctx, 0, cy - h * 0.55, 0, cy + ry0, [rgba(t.deep, 0), rgba(t.deep, 0.36)]);
  ctx.fillRect(cx - r - 1, cy - h, r * 2 + 2, h + ry0 + 1);
  const moss = o.moss ?? 0;
  for (let i = 0; i < Math.round(moss * r * 0.5); i++) mossPatch(ctx, rand, cx + rand.range(-r, r), cy + ry0 * rand.range(0.2, 0.9) - rand.range(0, h * 0.2), rand.range(2, 4.2), rand.range(1.2, 2.2));
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = o.inkW ?? 1;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ctx.restore();
  const disc: Disc = { cx, cy: cy - h, rx: r1, ry: r1 * RATIO };
  if (o.cap !== false) {
    const c = shades(o.cap ?? o.color);
    ellipse(ctx, disc.cx, disc.cy, disc.rx, disc.ry, {
      fill: linearGradient(ctx, cx - r1, disc.cy - disc.ry, cx + r1, disc.cy + disc.ry, [[0, c.highlight], [0.55, c.light], [1, c.base]]),
      stroke: INK,
      width: o.inkW ?? 1,
    });
  }
  return disc;
}

export interface BasinOpts {
  cx: number;
  cy: number;
  r: number;
  h: number;
  color: string;
  rand: Rng;
  /** Radius at the foot when the basin flares towards the rim, like a bowl. */
  r0?: number;
  /** Thickness of the rim ring. */
  wall?: number;
  /** How far the water lies below the rim. */
  drop?: number;
  /** `false` leaves the basin dry. */
  water?: PoolOpts | false;
  moss?: number;
}

/** A round stone basin with a rim, the inner wall and the water surface. Returns the rim disc. */
export function basin(ctx: Ctx2D, o: BasinOpts): Disc {
  const wall = o.wall ?? Math.max(2.2, o.r * 0.13);
  const drop = o.drop ?? Math.min(o.h * 0.45, 3.2);
  const t = shades(o.color);
  const top = cylinder(ctx, { cx: o.cx, cy: o.cy, r: o.r0 ?? o.r, r1: o.r * 1.035, h: o.h, color: o.color, rand: o.rand, cap: false, moss: o.moss });
  ellipse(ctx, top.cx, top.cy, top.rx, top.ry, {
    fill: linearGradient(ctx, top.cx - top.rx, top.cy - top.ry, top.cx + top.rx, top.cy + top.ry, [[0, t.highlight], [0.5, t.light], [1, t.base]]),
    stroke: INK,
    width: 1,
  });
  const ix = top.rx - wall;
  const iy = ix * RATIO;
  ctx.save();
  ctx.strokeStyle = rgba(t.deep, 0.5);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  const joints = Math.max(6, Math.round(o.r / 3.2));
  for (let i = 0; i < joints; i++) {
    const a = (i / joints) * TAU + 0.2;
    ctx.moveTo(top.cx + Math.cos(a) * ix, top.cy + Math.sin(a) * iy);
    ctx.lineTo(top.cx + Math.cos(a) * top.rx, top.cy + Math.sin(a) * top.ry);
  }
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, top.cx, top.cy, ix, iy, { fill: linearGradient(ctx, top.cx - ix, 0, top.cx + ix, 0, [t.deep, t.shade, t.light]) });
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(top.cx, top.cy, ix, iy, 0, 0, TAU);
  ctx.clip();
  if (o.water === false) {
    ellipse(ctx, top.cx, top.cy + drop, ix, iy, { fill: mix(t.deep, '#2b2118', 0.5) });
    ellipse(ctx, top.cx + ix * 0.15, top.cy + drop + iy * 0.2, ix * 0.45, iy * 0.3, { fill: rgba('#3a3226', 0.7) });
  } else {
    waterPool(ctx, o.rand, top.cx, top.cy + drop, ix, iy, o.water);
  }
  ctx.restore();
  ellipse(ctx, top.cx, top.cy, ix, iy, { stroke: INK, width: 0.9 });
  line(ctx, [[top.cx - top.rx * 0.8, top.cy - top.ry * 0.62], [top.cx - top.rx * 0.2, top.cy - top.ry * 0.94]], rgba(t.highlight, 0.9), 0.8);
  return { cx: top.cx, cy: top.cy + drop, rx: ix, ry: iy };
}

/** Concentric round steps going up; `(cx, cy)` is the ground centre. Returns the top disc. */
export function roundSteps(ctx: Ctx2D, rand: Rng, o: { cx: number; cy: number; r: number; count: number; stepH: number; shrink: number; color: string }): Disc {
  let disc: Disc = { cx: o.cx, cy: o.cy, rx: o.r, ry: o.r * RATIO };
  for (let i = 0; i < o.count; i++) {
    disc = cylinder(ctx, { cx: o.cx, cy: o.cy - i * o.stepH, r: o.r - i * o.shrink, h: o.stepH, color: o.color, rand, courses: 1 });
  }
  return disc;
}

export interface ColumnOpts {
  cx: number;
  cy: number;
  r: number;
  h: number;
  color: string;
  rand: Rng;
  fluted?: boolean;
  /** Add a wider foot and a capital. */
  ends?: boolean;
}

/** A round column; returns its top disc. */
export function column(ctx: Ctx2D, o: ColumnOpts): Disc {
  const foot = o.ends ? Math.max(2, o.h * 0.1) : 0;
  if (o.ends) cylinder(ctx, { cx: o.cx, cy: o.cy, r: o.r * 1.35, h: foot, color: o.color, rand: o.rand, courses: 1 });
  const shaftH = o.h - foot * 2;
  const top = cylinder(ctx, { cx: o.cx, cy: o.cy - foot, r: o.r, r1: o.r * 0.9, h: o.ends ? shaftH : o.h, color: o.color, rand: o.rand, courses: o.fluted ? 1 : Math.max(2, Math.round(o.h / 6)), cap: o.ends ? false : o.color });
  if (o.fluted) {
    ctx.save();
    ctx.strokeStyle = rgba(shades(o.color).deep, 0.5);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let i = 1; i < 6; i++) {
      const x = o.cx + o.r * (-1 + i / 3);
      ctx.moveTo(x, o.cy - foot - 1);
      ctx.lineTo(x * 0.96 + o.cx * 0.04, o.cy - foot - shaftH + 1);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (!o.ends) return top;
  return cylinder(ctx, { cx: o.cx, cy: o.cy - foot - shaftH, r: o.r * 1.4, h: foot, color: o.color, rand: o.rand, courses: 1 });
}

/* ------------------------------------------------------------------------------------ */
/* Boxes                                                                                 */
/* ------------------------------------------------------------------------------------ */

export const boxPoly = (a: number, b: number, u = 0, v = 0): Vec2[] => [[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]];

export interface StoneBoxOpts {
  /** Half extents along u and v. */
  a: number;
  b: number;
  h: number;
  z0?: number;
  u?: number;
  v?: number;
  color: string;
  rand?: Rng;
  top?: string | false;
  row?: number;
  block?: number;
  lineWidth?: number;
}

export function stoneBox(ctx: Ctx2D, iso: Iso, o: StoneBoxOpts): PrismResult {
  return drawPrism(ctx, iso, { poly: boxPoly(o.a, o.b, o.u, o.v), z0: o.z0, h: o.h, stone: o.color, rand: o.rand, top: o.top, lineWidth: o.lineWidth, row: o.row, block: o.block });
}

/** The two visible walls of a box (lit left, shaded right) with their screen lengths. */
export function boxFaces(iso: Iso, a: number, b: number, z = 0, u = 0, v = 0): { left: Face; right: Face; lenL: number; lenR: number } {
  return { left: leftFace(iso, u - a, v - b, 2 * b, z), right: rightFace(iso, u - a, v - b, z), lenL: 2 * b, lenR: 2 * a };
}

export type EmblemKind = 'shield' | 'star' | 'sun' | 'laurel' | 'sword' | 'crown' | 'cross' | 'fleur' | 'book' | 'none';

/** Carved emblem (no letters) in a face's local frame, centred on (x, y) with radius `s`. */
function emblem(ctx: Ctx2D, kind: EmblemKind, x: number, y: number, s: number, deep: string, light: string): void {
  type Pt = (px: number, py: number) => Vec2;
  const passes = [[0.5, rgba(light, 0.75), undefined], [0, rgba(deep, 0.85), rgba(deep, 0.2)]] as const;
  const engrave = (draw: (P: Pt, stroke: string, fill: string | undefined) => void): void => {
    for (const [o, stroke, fill] of passes) draw((px, py) => [x + o + px * s, y - o + py * s], stroke, fill);
  };
  switch (kind) {
    case 'shield':
      engrave((P, c, f) => {
        shape(ctx, [P(-0.8, 0.9), P(0.8, 0.9), P(0.8, 0.1), P(0, -1), P(-0.8, 0.1)], { fill: f, stroke: c, width: 0.6 });
        line(ctx, [P(0, 0.9), P(0, -0.9)], c, 0.5);
        line(ctx, [P(-0.8, 0.35), P(0.8, 0.35)], c, 0.5);
      });
      break;
    case 'star':
      engrave((P, c, f) => {
        const pts: Vec2[] = [];
        for (let i = 0; i < 10; i++) pts.push(P(Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.42 : 1), Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.42 : 1)));
        shape(ctx, pts, { fill: f, stroke: c, width: 0.6 });
      });
      break;
    case 'sun':
      engrave((P, c, f) => {
        const [cx, cy] = P(0, 0);
        ellipse(ctx, cx, cy, s * 0.42, s * 0.42, { fill: f, stroke: c, width: 0.6 });
        for (let i = 0; i < 8; i++) line(ctx, [P(Math.cos((i * TAU) / 8) * 0.66, Math.sin((i * TAU) / 8) * 0.66), P(Math.cos((i * TAU) / 8), Math.sin((i * TAU) / 8))], c, 0.6);
      });
      break;
    case 'laurel':
      engrave((P, c) => {
        for (const side of [-1, 1]) {
          const arc: Vec2[] = [];
          for (let i = 0; i <= 6; i++) {
            const a = -1.15 + (i / 6) * 2.3;
            arc.push(P(side * Math.cos(a) * 0.74, Math.sin(a)));
          }
          line(ctx, arc, c, 0.6, { smooth: true });
          for (let i = 1; i < 6; i++) ellipse(ctx, arc[i]![0] + side * s * 0.14, arc[i]![1], s * 0.17, s * 0.08, { stroke: c, width: 0.45, rotation: side * 0.9 });
        }
      });
      break;
    case 'sword':
      engrave((P, c) => {
        line(ctx, [P(0, -1), P(0, 0.85)], c, 0.8);
        line(ctx, [P(-0.5, -0.4), P(0.5, -0.4)], c, 0.8);
      });
      break;
    case 'crown':
      engrave((P, c, f) => shape(ctx, [P(-0.9, -0.6), P(0.9, -0.6), P(0.9, 0.4), P(0.45, -0.1), P(0, 0.8), P(-0.45, -0.1), P(-0.9, 0.4)], { fill: f, stroke: c, width: 0.6 }));
      break;
    case 'cross':
      engrave((P, c) => {
        line(ctx, [P(0, -1), P(0, 1)], c, 0.9);
        line(ctx, [P(-0.62, 0.3), P(0.62, 0.3)], c, 0.9);
      });
      break;
    case 'fleur':
      engrave((P, c) => {
        const [cx, cy] = P(0, 0);
        ellipse(ctx, cx, cy + s * 0.2, s * 0.26, s * 0.62, { stroke: c, width: 0.6 });
        for (const side of [-1, 1]) ellipse(ctx, cx + side * s * 0.5, cy, s * 0.2, s * 0.5, { stroke: c, width: 0.6, rotation: side * 0.7 });
        line(ctx, [P(-0.6, -0.5), P(0.6, -0.5)], c, 0.7);
      });
      break;
    case 'book':
      engrave((P, c, f) => {
        shape(ctx, [P(-1, 0.5), P(0, 0.3), P(1, 0.5), P(1, -0.6), P(0, -0.8), P(-1, -0.6)], { fill: f, stroke: c, width: 0.6 });
        line(ctx, [P(0, 0.3), P(0, -0.8)], c, 0.6);
      });
      break;
    case 'none':
      break;
  }
}

/** A recessed panel with an emblem on a box face. `s` runs along the face, `z` is the height of the panel's lower edge. */
export function plaque(ctx: Ctx2D, face: Face, s: number, z: number, w: number, h: number, kind: EmblemKind, color: string): void {
  const t = shades(color);
  inFace(ctx, face, () => {
    ctx.fillStyle = rgba(t.deep, 0.16);
    ctx.fillRect(s - w / 2, z, w, h);
    ctx.strokeStyle = rgba(t.deep, 0.65);
    ctx.lineWidth = 0.6;
    ctx.strokeRect(s - w / 2, z, w, h);
    ctx.strokeStyle = rgba(t.highlight, 0.7);
    ctx.beginPath();
    ctx.moveTo(s - w / 2, z - 0.5);
    ctx.lineTo(s + w / 2, z - 0.5);
    ctx.stroke();
    emblem(ctx, kind, s, z + h / 2, Math.min(w, h) * 0.34, t.deep, t.highlight);
  });
}

export interface PedestalOpts {
  cx: number;
  cy: number;
  a: number;
  b: number;
  h: number;
  color: string;
  rand: Rng;
  emblem?: EmblemKind;
  /** Adds a stepped foot of this many steps. */
  steps?: number;
}

/** A classical pedestal: plinth, die with an emblem plaque, cornice. Returns the screen point of the top-face centre. */
export function pedestal(ctx: Ctx2D, o: PedestalOpts): Vec2 {
  const iso = makeIso(o.cx, o.cy);
  let z = 0;
  for (let i = o.steps ?? 0; i > 0; i--) {
    stoneBox(ctx, iso, { a: o.a + 1.4 + i * 1.5, b: o.b + 1.4 + i * 1.5, h: 2.6, z0: z, color: o.color, rand: o.rand, row: 2.6 });
    z += 2.6;
  }
  const foot = Math.max(3.5, o.h * 0.1);
  const cornice = Math.max(3, o.h * 0.08);
  const die = o.h - foot - cornice;
  stoneBox(ctx, iso, { a: o.a + 1.6, b: o.b + 1.6, h: foot, z0: z, color: o.color, rand: o.rand, row: foot });
  stoneBox(ctx, iso, { a: o.a, b: o.b, h: die, z0: z + foot, color: o.color, rand: o.rand, row: 5.2, block: 7.5 });
  if (o.emblem && o.emblem !== 'none' && die > 8) {
    const f = boxFaces(iso, o.a, o.b, z + foot);
    const ph = Math.min(die * 0.62, 14);
    plaque(ctx, f.left, f.lenL / 2, die * 0.2, Math.min(f.lenL * 0.6, 12), ph, o.emblem, o.color);
    plaque(ctx, f.right, f.lenR / 2, die * 0.2, Math.min(f.lenR * 0.6, 12), ph, o.emblem, o.color);
  }
  stoneBox(ctx, iso, { a: o.a + 1.4, b: o.b + 1.4, h: cornice, z0: z + foot + die, color: o.color, rand: o.rand, row: cornice, top: shades(o.color).highlight });
  return iso(0, 0, o.h + z);
}

/* ------------------------------------------------------------------------------------ */
/* Slabs: headstones, crosses, plaques standing upright                                  */
/* ------------------------------------------------------------------------------------ */

export interface SlabOpts {
  /** Depth of the slab in px; it is extruded to the upper right. */
  thick: number;
  color: string;
  rand?: Rng;
  /** 0..1 weathering: speckles, cracks and dark stains. */
  wear?: number;
}

/** An upright slab: its front outline `pts` plus thickness, lit from the left, with the top and right sides visible. */
export function slab(ctx: Ctx2D, pts: readonly Vec2[], o: SlabOpts): void {
  const t = shades(o.color);
  const dx = 0.866 * o.thick;
  const dy = -0.5 * o.thick;
  const shifted = (k: number): Vec2[] => pts.map((p): Vec2 => [p[0] + dx * k, p[1] + dy * k]);
  const steps = Math.max(1, Math.ceil(o.thick / 0.8));
  for (let i = steps; i >= 0; i--) shape(ctx, shifted(i / steps), { stroke: INK, width: 2 });
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % pts.length]!;
    area += p[0] * q[1] - q[0] * p[1];
  }
  const sign = area >= 0 ? 1 : -1;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % pts.length]!;
    const ex = q[0] - p[0];
    const ey = q[1] - p[1];
    const l = Math.hypot(ex, ey);
    if (l < 0.01) continue;
    const nx = (sign * ey) / l;
    const ny = (-sign * ex) / l;
    if (nx * 0.866 - ny * 0.5 <= 0.04) continue;
    const quad: Vec2[] = [p, q, [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]];
    shape(ctx, quad, { fill: mix(t.shade, t.highlight, clamp(-ny * 1.1, 0, 1)) });
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  shape(ctx, pts, { fill: linearGradient(ctx, x0, y0, x1, y1, [[0, t.light], [0.55, t.base], [1, t.shade]]) });
  const rand = o.rand;
  if (rand) {
    const wear = o.wear ?? 0.4;
    clipped(ctx, pts, () => {
      for (let i = 0; i < Math.round(wear * (x1 - x0) * (y1 - y0) * 0.05); i++) {
        ctx.fillStyle = rand.chance(0.55) ? rgba(t.deep, 0.18) : rgba(t.highlight, 0.22);
        ctx.fillRect(rand.range(x0, x1), rand.range(y0, y1), rand.range(0.8, 2.2), rand.range(0.6, 1.4));
      }
      if (wear > 0.5) {
        const cx = rand.range(x0 + 2, x1 - 2);
        line(ctx, [[cx, y0 + 1], [cx + rand.range(-2, 2), (y0 + y1) / 2], [cx + rand.range(-2, 2), (y0 + y1) / 2 + 3]], rgba(t.deep, 0.5), 0.5);
      }
    });
  }
  shape(ctx, pts, { stroke: INK, width: 1 });
}

/** Rounded top for a headstone: left foot, right foot, springing height and rise give the outline (clockwise from the left foot). */
export function archedSlab(x0: number, x1: number, yBase: number, ySpring: number, rise: number): Vec2[] {
  const out: Vec2[] = [[x0, yBase]];
  const n = 10;
  const mid = (x0 + x1) / 2;
  const rx = (x1 - x0) / 2;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (i / n) * Math.PI;
    out.push([mid + Math.cos(a) * rx, ySpring - Math.sin(a) * rise]);
  }
  out.push([x1, yBase]);
  return out;
}

/** Short wavy engraved lines that stand in for an inscription. */
export function scribbles(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, rows: number, color: string, gap = 2.4): void {
  for (let i = 0; i < rows; i++) {
    const ww = w * rand.range(0.55, 1) * (i === rows - 1 ? 0.7 : 1);
    const x0 = x - ww / 2 + rand.range(-0.4, 0.4);
    const pts: Vec2[] = [];
    for (let k = 0; k <= 4; k++) pts.push([x0 + (ww * k) / 4, y + i * gap + (k % 2 ? 0.35 : -0.25) * rand.range(0.5, 1.2)]);
    line(ctx, pts, rgba(color, 0.55), 0.5, { smooth: true });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Obelisk                                                                               */
/* ------------------------------------------------------------------------------------ */

export interface ObeliskOpts {
  /** Half extents of the square at the bottom and at the top of the shaft. */
  a0: number;
  a1: number;
  h: number;
  tip: number;
  color: string;
  rand: Rng;
  z0?: number;
}

/** A tapering shaft with a pyramid tip. Returns the screen point of the apex. */
export function obelisk(ctx: Ctx2D, iso: Iso, o: ObeliskOpts): Vec2 {
  const z0 = o.z0 ?? 0;
  const z1 = z0 + o.h;
  const t = shades(o.color);
  const corner = (a: number, sx: number, sy: number, z: number): Vec2 => iso(sx * a, sy * a, z);
  const faces: Array<{ pts: Vec2[]; lit: boolean }> = [
    { pts: [corner(o.a0, -1, 1, z0), corner(o.a0, -1, -1, z0), corner(o.a1, -1, -1, z1), corner(o.a1, -1, 1, z1)], lit: true },
    { pts: [corner(o.a0, -1, -1, z0), corner(o.a0, 1, -1, z0), corner(o.a1, 1, -1, z1), corner(o.a1, -1, -1, z1)], lit: false },
  ];
  for (const f of faces) {
    const [p0, p1, p2, p3] = f.pts as [Vec2, Vec2, Vec2, Vec2];
    // Point on the face: `s` across (0 = far edge), `k` up (0 = bottom).
    const at = (s: number, k: number): Vec2 => {
      const bx = p0[0] + (p1[0] - p0[0]) * s;
      const by = p0[1] + (p1[1] - p0[1]) * s;
      const tx = p3[0] + (p2[0] - p3[0]) * s;
      const ty = p3[1] + (p2[1] - p3[1]) * s;
      return [bx + (tx - bx) * k, by + (ty - by) * k];
    };
    shape(ctx, f.pts, { fill: linearGradient(ctx, 0, p3[1], 0, p0[1], f.lit ? [t.highlight, t.light, t.base] : [t.base, t.shade, t.deep]), stroke: INK, width: 1 });
    clipped(ctx, f.pts, () => {
      const rows = Math.max(2, Math.round(o.h / 5));
      for (let i = 0; i < rows; i++) {
        const k0 = i / rows;
        const k1 = (i + 1) / rows;
        if (i > 0) line(ctx, [at(0, k0), at(1, k0)], rgba(t.deep, 0.4), 0.5);
        const s = 0.3 + ((i * 0.37) % 0.4);
        line(ctx, [at(s, k0), at(s, k1)], rgba(t.deep, 0.4), 0.5);
      }
    });
  }
  const apex = iso(0, 0, z1 + o.tip);
  shape(ctx, [corner(o.a1, -1, 1, z1), corner(o.a1, -1, -1, z1), apex], { fill: t.highlight, stroke: INK, width: 1 });
  shape(ctx, [corner(o.a1, -1, -1, z1), corner(o.a1, 1, -1, z1), apex], { fill: t.base, stroke: INK, width: 1 });
  return apex;
}
