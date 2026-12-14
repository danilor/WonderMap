import { darken, rgba } from '../kit/colors';
import { groundShadow, linearGradient, shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, tuft } from './settle-geom';
import { COURSE, FRONT, crenels, onFace, walkway, wallRun, type Stone } from './town-fortify';
import { pennant, stains } from './town-fortify-detail';
import { DEPTH, prism, type RoofPattern, type View } from './town-fortify-round';
import { brazier, faceMarks, roundTower, type Mark } from './town-fortify-towers';

/** Square towers and flat-front buildings in the same front view as the wall: the front face, a sunlit top, and roofs seen from above. */

/** Corner stones of a flat face (face frame, call from the overlay of the masonry). */
export function quoins(ctx: Ctx2D, w: number, h: number, stone: Stone): void {
  const rows = Math.ceil(h / COURSE);
  ctx.lineWidth = 0.8;
  for (let j = 0; j < rows; j++) {
    const len = j % 2 ? 8 : 5.5;
    for (const side of [0, 1]) {
      const x = side ? w - len : 0;
      ctx.fillStyle = side ? rgba(stone.deep, 0.1) : rgba(stone.highlight, 0.3);
      ctx.fillRect(x, -(j + 1) * COURSE, len, COURSE);
      ctx.strokeStyle = rgba(stone.joint, 0.9);
      ctx.beginPath();
      ctx.moveTo(side ? x : len, -(j + 1) * COURSE);
      ctx.lineTo(side ? x : len, -j * COURSE);
      ctx.stroke();
    }
  }
}

export interface DeckOptions {
  x0: number;
  x1: number;
  /** Top edge of the front face (the floor of the deck). */
  y: number;
  /** Depth of the deck in world units; it reaches `d * 0.5` px up the screen. */
  d: number;
  stone: Stone;
}

/** The flat roof of a square tower seen from the front: sunlit floor, merlons along the back and the sides (the front ones belong to the face). */
export function deck(ctx: Ctx2D, o: DeckOptions): void {
  const { x0, x1, y, d, stone } = o;
  const depth = d * DEPTH;
  walkway(ctx, x0, x1, y, depth, stone, { open: false });
  ctx.fillStyle = rgba(stone.deep, 0.18);
  ctx.fillRect(x0, y - depth, x1 - x0, 5);
  const view: View = { x: 0, y, k: DEPTH };
  const t = 5;
  for (const [a, b] of crenels(x1 - x0, 0, { fit: true }).merlons) {
    prism(ctx, view, [[x0 + a, -d], [x0 + b, -d], [x0 + b, -d + t], [x0 + a, -d + t]], 0, 8, stone, { ink: 0.8 });
  }
  const sides = crenels(d, 0, { fit: true }).merlons.slice(1, -1);
  for (const [a, b] of sides) {
    for (const sx of [x0, x1 - t]) prism(ctx, view, [[sx, -d + a], [sx + t, -d + a], [sx + t, -d + b], [sx, -d + b]], 0, 8, stone, { ink: 0.8 });
  }
}

export interface HipRoofOptions {
  /** Extent of the eaves. */
  x0: number;
  x1: number;
  /** The eaves line at the front. */
  y: number;
  /** How far the roof rectangle reaches up the screen. */
  depth: number;
  /** Height of the ridge above the middle of the roof rectangle. */
  h: number;
  color: string;
  pattern?: RoofPattern;
  /** Length of the ridge on the screen; 0 gives a pyramid. */
  ridge?: number;
  ball?: string;
}

function polygon(pts: readonly Vec2[]): Path2D {
  const p = new Path2D();
  pts.forEach(([px, py], i) => (i ? p.lineTo(px, py) : p.moveTo(px, py)));
  p.closePath();
  return p;
}

/** A hipped roof (a pyramid on a square tower) seen from the front and above: the front slope and the two slim side slopes. Returns the apex. */
export function hipRoof(ctx: Ctx2D, o: HipRoofOptions): Vec2 {
  const { x0, x1, y, depth, h } = o;
  const rg = o.ridge ?? 0;
  const xc = (x0 + x1) / 2;
  const ya = y - depth / 2 - h;
  const rl = xc - rg / 2;
  const rr = xc + rg / 2;
  const roof = shades(o.color);
  const pattern = o.pattern ?? 'tile';
  const frontPts: Vec2[] = [[x0, y], [x1, y], [rr, ya], [rl, ya]];
  const leftPts: Vec2[] = [[x0, y], [rl, ya], [x0, y - depth]];
  const rightPts: Vec2[] = [[x1, y], [x1, y - depth], [rr, ya]];

  ctx.lineJoin = 'round';
  const slope = (pts: readonly Vec2[], a: string, b: string, horizontal: boolean, courses: () => void) => {
    const path = polygon(pts);
    ctx.fillStyle = horizontal ? linearGradient(ctx, x0, 0, x1, 0, [a, b]) : linearGradient(ctx, 0, ya, 0, y, [a, b]);
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    courses();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.stroke(path);
  };

  slope(leftPts, roof.highlight, roof.light, true, () => {
    const cols = Math.max(3, Math.round((rl - x0) / 4.6));
    ctx.strokeStyle = rgba(roof.deep, 0.45);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 1; i < cols; i++) {
      const t = i / cols;
      ctx.moveTo(x0 + (rl - x0) * t, y + (ya - y) * t);
      ctx.lineTo(x0 + (rl - x0) * t, y - depth + (ya - y + depth) * t);
    }
    ctx.stroke();
  });
  slope(rightPts, roof.shade, roof.deep, true, () => {
    const cols = Math.max(3, Math.round((x1 - rr) / 4.6));
    ctx.strokeStyle = rgba(roof.deep, 0.55);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 1; i < cols; i++) {
      const t = i / cols;
      ctx.moveTo(x1 + (rr - x1) * t, y + (ya - y) * t);
      ctx.lineTo(x1 + (rr - x1) * t, y - depth + (ya - y + depth) * t);
    }
    ctx.stroke();
  });
  slope(frontPts, roof.light, roof.base, false, () => {
    const rows = Math.max(3, Math.round((y - ya) / 5.2));
    const line = (i: number) => {
      const t = i / rows;
      return { y: y - (y - ya) * t, xl: x0 + (rl - x0) * t, xr: x1 + (rr - x1) * t };
    };
    const courses = new Path2D();
    const seams = new Path2D();
    for (let i = 0; i <= rows; i++) {
      const a = line(i);
      if (i > 0 && i < rows) {
        courses.moveTo(a.xl, a.y);
        courses.lineTo(a.xr, a.y);
      }
      if (i === rows || pattern === 'plain') continue;
      const b = line(i + 1);
      const n = Math.max(3, Math.round((a.xr - a.xl) / (pattern === 'slate' ? 5.5 : 7.5)));
      for (let j = 0; j <= n; j++) {
        const s = (j + 0.5 * (i % 2)) / n;
        if (s <= 0.01 || s >= 0.99) continue;
        seams.moveTo(a.xl + s * (a.xr - a.xl), a.y);
        seams.lineTo(b.xl + s * (b.xr - b.xl), b.y);
      }
    }
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = rgba(roof.deep, 0.5);
    ctx.stroke(courses);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = rgba(roof.deep, pattern === 'tile' ? 0.34 : 0.5);
    ctx.stroke(seams);
    ctx.fillStyle = linearGradient(ctx, 0, y - 6, 0, y, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.18)]]);
    ctx.fillRect(x0, y - 6, x1 - x0, 6);
  });

  ctx.fillStyle = darken(o.color, 0.5);
  ctx.fillRect(x0, y, x1 - x0, 2.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y, x1 - x0, 2.4);
  if (rg > 0) {
    ctx.strokeStyle = roof.highlight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rl, ya);
    ctx.lineTo(rr, ya);
    ctx.stroke();
  }
  if (o.ball) {
    ctx.fillStyle = o.ball;
    ctx.beginPath();
    ctx.arc(xc, ya - 0.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  return [xc, ya];
}

export type BoxTop =
  | { kind: 'battlements'; pole?: string; poleLen?: number; brazier?: boolean; turret?: { color: string; pattern?: RoofPattern } }
  | { kind: 'hip'; color: string; height: number; pattern?: RoofPattern; over?: number; ball?: string; pennant?: string; pennantLen?: number; ridge?: number };

export interface BoxTowerOptions {
  /** Middle of the front face, on the ground. */
  x: number;
  y: number;
  /** Width of the front face. */
  w: number;
  /** Depth of the tower in world units. */
  d: number;
  /** Height of the masonry (without merlons). */
  h: number;
  stone: Stone;
  rand: Rng;
  top: BoxTop;
  marks?: readonly Mark[];
  weather?: number;
}

/** A square tower seen from the front. Returns the highest point of its top. */
export function boxTower(ctx: Ctx2D, o: BoxTowerOptions): Vec2 {
  const { x, y, w, d, h, stone, rand, top } = o;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const marks = o.marks ?? [];
  const faceTop = y - h;
  groundShadow(ctx, x + w * 0.18, y + 2, w * 0.7, 8, 0.36);

  if (top.kind === 'battlements') {
    deck(ctx, { x0, x1, y: faceTop, d, stone });
    if (top.turret) {
      const r = 8;
      roundTower(ctx, {
        x: x1 - 12,
        y: faceTop - d * 0.34,
        r,
        h: 26,
        stone,
        rand,
        shadow: false,
        top: { kind: 'cone', color: top.turret.color, pattern: top.turret.pattern ?? 'tile', height: 17, over: 2 },
      });
    }
  }
  wallRun(ctx, x0, x1, {
    stone,
    rand,
    y,
    height: h,
    open: false,
    merlons: top.kind === 'battlements' ? { fit: true } : false,
    walk: false,
    weather: o.weather,
    overlay: () => {
      quoins(ctx, w, h, stone);
      stains(ctx, rand, 6, w - 6, -h, 3, stone);
      faceMarks(ctx, w / 2, 0, stone, rand, marks, 'stone');
    },
  });
  onFace(ctx, [x0, y], FRONT, () => faceMarks(ctx, w / 2, 0, stone, rand, marks, 'front'));
  for (const dx of [-0.46, 0.4]) tuft(ctx, x + dx * w, y + rand.range(2, 5), rand.range(4, 6.5), '#5f8c43', rand);

  if (top.kind === 'battlements') {
    const cy = faceTop - d * DEPTH * 0.5;
    if (top.brazier) brazier(ctx, x - w * 0.12, cy + 2);
    if (top.pole) pennant(ctx, x - w * 0.12, cy + 2, top.poleLen ?? 24, top.pole, 1);
    return [x, faceTop - d * DEPTH - 8];
  }
  const over = top.over ?? 3;
  ctx.fillStyle = linearGradient(ctx, 0, faceTop, 0, faceTop + 9, [[0, rgba('#1d160c', 0.34)], [1, rgba('#1d160c', 0)]]);
  ctx.fillRect(x0, faceTop, w, 9);
  const apex = hipRoof(ctx, {
    x0: x0 - over,
    x1: x1 + over,
    y: faceTop + over * DEPTH + 1,
    depth: (d + over * 2) * DEPTH,
    h: top.height,
    color: top.color,
    pattern: top.pattern,
    ridge: top.ridge,
    ball: top.ball,
  });
  if (top.pennant) pennant(ctx, apex[0], apex[1] + 2, top.pennantLen ?? 18, top.pennant, 1);
  return apex;
}
