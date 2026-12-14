import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, WOOD } from './settle-geom';

/** Small farm props: hay, barrels, crates, sacks, tools and the like. Screen space; (x, y) is where the prop touches the ground. */

export const STRAW = { light: '#f0de9d', base: '#d8b866', shade: '#b6944b', deep: '#8c6c33' } as const;

const SHADOW = '#1d160c';

/** A straight timber with an ink outline, from `a` to `b`. */
export const beam = (ctx: Ctx2D, a: Vec2, b: Vec2, wood: string, w = 2.2): void => {
  shape(ctx, [a, b], { stroke: INK, width: w + 1.3, closed: false });
  shape(ctx, [a, b], { stroke: wood, width: w, closed: false });
};

/** A lumpy heap of loose hay. */
export function hayHeap(ctx: Ctx2D, x: number, y: number, r: number, rand: Rng): void {
  softBlob(ctx, x + r * 0.25, y + 0.5, r * 1.2, r * 0.32, SHADOW, 0.3);
  const pts: Vec2[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = (Math.PI * i) / 8;
    pts.push([x - Math.cos(a) * r * rand.range(0.92, 1.04), y - Math.sin(a) * r * 0.82 * rand.range(0.86, 1.04)]);
  }
  pts.push([x + r * 0.82, y + r * 0.1], [x, y + r * 0.18], [x - r * 0.82, y + r * 0.1]);
  shape(ctx, pts, { fill: linearGradient(ctx, x - r, y - r, x + r, y, [STRAW.light, STRAW.base, STRAW.shade]), stroke: INK, width: 0.9, smooth: true });
  ctx.lineCap = 'round';
  for (let i = 0; i < r * 1.6; i++) {
    const px = x + rand.range(-0.8, 0.8) * r;
    const py = y - rand.next() * r * 0.7;
    const len = rand.range(2, 4);
    const tilt = rand.range(-1.2, 1.2);
    ctx.strokeStyle = rgba(rand.chance(0.5) ? STRAW.light : STRAW.deep, rand.range(0.5, 0.9));
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + tilt, py - len * 0.4);
    ctx.stroke();
  }
}

/** Hay spilling over a sill, in a face's local frame: `x` is the left end of the sill at height `y`. */
export function hayWisps(ctx: Ctx2D, x: number, y: number, w: number, rand: Rng): void {
  const lump: Vec2[] = [[x - 1.5, y + 2], [x - 1, y - 0.6], [x + w * 0.3, y - 2.6], [x + w * 0.7, y - 2], [x + w + 1, y - 0.4], [x + w + 1.5, y + 2]];
  shape(ctx, lump, { fill: STRAW.base, smooth: true, stroke: rgba(INK, 0.8), width: 0.5 });
  ctx.lineCap = 'round';
  for (let i = 0; i < w * 1.1; i++) {
    const px = x + rand.range(-1, w + 1);
    const len = rand.range(2, 6.5);
    ctx.strokeStyle = rgba(i % 2 ? STRAW.light : STRAW.shade, 0.95);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(px, y + 1);
    ctx.quadraticCurveTo(px + rand.range(-1.5, 1.5), y - len * 0.4, px + rand.range(-2.4, 2.4), y - len);
    ctx.stroke();
  }
}

/** A small box on the ground; (x, y) is its nearest bottom corner, `a` runs to the right/back, `b` to the left/back. */
export function isoBlock(ctx: Ctx2D, x: number, y: number, a: number, b: number, h: number, color: string, o: { top?: string; width?: number } = {}): void {
  const t = shades(color);
  const F: Vec2 = [x, y];
  const R: Vec2 = [x + a * K, y - a / 2];
  const L: Vec2 = [x - b * K, y - b / 2];
  const B: Vec2 = [R[0] - b * K, R[1] - b / 2];
  const up = (p: Vec2): Vec2 => [p[0], p[1] - h];
  const width = o.width ?? 0.9;
  shape(ctx, [F, L, up(L), up(F)], { fill: linearGradient(ctx, L[0], 0, F[0], 0, [t.light, t.base]), stroke: INK, width });
  shape(ctx, [F, R, up(R), up(F)], { fill: linearGradient(ctx, F[0], 0, R[0], 0, [t.shade, t.deep]), stroke: INK, width });
  shape(ctx, [up(F), up(R), up(B), up(L)], { fill: o.top ?? t.highlight, stroke: INK, width });
}

/** An upright barrel with hoops. */
export function barrel(ctx: Ctx2D, x: number, y: number, r: number, h: number, color: string = WOOD.base): void {
  const t = shades(color);
  const ry = r * 0.48;
  softBlob(ctx, x + r * 0.35, y + 0.5, r * 1.25, ry * 0.9, SHADOW, 0.3);
  const bulge = (f: number): number => r * (0.84 + 0.22 * Math.sin(Math.PI * f));
  ctx.beginPath();
  ctx.moveTo(x - bulge(1), y - h);
  ctx.quadraticCurveTo(x - r * 1.06, y - h / 2, x - bulge(0), y);
  ctx.ellipse(x, y, bulge(0), ry * 0.84, 0, Math.PI, 0, true);
  ctx.quadraticCurveTo(x + r * 1.06, y - h / 2, x + bulge(1), y - h);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [[0, t.light], [0.45, t.base], [1, t.shade]]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  for (const f of [0.14, 0.82]) {
    ctx.beginPath();
    ctx.ellipse(x, y - h * f, bulge(f), ry * (bulge(f) / r), 0, 0.12, Math.PI - 0.12);
    ctx.strokeStyle = '#4b4034';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = rgba('#d9cfb8', 0.5);
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  ellipse(ctx, x, y - h, bulge(1), ry * 0.84, { fill: t.highlight, stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - h, bulge(1) * 0.7, ry * 0.58, { stroke: rgba(t.deep, 0.5), width: 0.5 });
}

export function bucket(ctx: Ctx2D, x: number, y: number, s: number, color: string = WOOD.base): void {
  const t = shades(color);
  const rt = s * 0.5;
  const rb = s * 0.38;
  ctx.beginPath();
  ctx.moveTo(x - rt, y - s * 0.8);
  ctx.lineTo(x - rb, y);
  ctx.ellipse(x, y, rb, rb * 0.42, 0, Math.PI, 0, true);
  ctx.lineTo(x + rt, y - s * 0.8);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - rt, 0, x + rt, 0, [t.light, t.base, t.shade]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = '#4b4034';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x - rt * 0.93, y - s * 0.55);
  ctx.quadraticCurveTo(x, y - s * 0.38, x + rt * 0.93, y - s * 0.55);
  ctx.stroke();
  ellipse(ctx, x, y - s * 0.8, rt, rt * 0.42, { fill: '#3d4d57', stroke: INK, width: 0.8 });
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.8, rt * 0.95, s * 0.6, 0, Math.PI, 0);
  ctx.stroke();
}

export function sack(ctx: Ctx2D, x: number, y: number, s: number, color = '#cdbb8d'): void {
  const t = shades(color);
  softBlob(ctx, x + s * 0.2, y + 0.4, s * 0.8, s * 0.2, SHADOW, 0.28);
  const body: Vec2[] = [[x - s * 0.45, y], [x - s * 0.52, y - s * 0.5], [x - s * 0.25, y - s * 0.95], [x - s * 0.12, y - s * 1.12], [x + s * 0.12, y - s * 1.12], [x + s * 0.25, y - s * 0.95], [x + s * 0.52, y - s * 0.5], [x + s * 0.45, y]];
  shape(ctx, body, { fill: linearGradient(ctx, x - s * 0.5, 0, x + s * 0.5, 0, [t.light, t.base, t.shade]), stroke: INK, width: 0.85, smooth: true });
  line(ctx, [[x - s * 0.22, y - s * 0.88], [x + s * 0.22, y - s * 0.88]], rgba(INK, 0.6), 0.8);
  line(ctx, [[x - s * 0.15, y - s * 0.55], [x - s * 0.05, y - s * 0.2]], rgba(t.deep, 0.5), 0.5);
}

export type ToolKind = 'fork' | 'rake' | 'spade' | 'hoe' | 'axe' | 'scythe';

/** A tool standing at an angle: `lean` is the tilt of the handle in radians (positive leans to the right). */
export function tool(ctx: Ctx2D, kind: ToolKind, x: number, y: number, len: number, lean: number): void {
  const dx = Math.sin(lean);
  const dy = -Math.cos(lean);
  const top: Vec2 = [x + dx * len, y + dy * len];
  const along = (k: number): Vec2 => [x + dx * len * k, y + dy * len * k];
  line(ctx, [[x, y], top], INK, 2.2);
  line(ctx, [[x, y], top], WOOD.light, 1.1);
  const iron = '#8c8e90';
  const head = (pts: Vec2[], fill = iron): void => shape(ctx, pts, { fill, stroke: INK, width: 0.7 });
  const side: Vec2 = [-dy, dx];
  const at = (k: number, s: number): Vec2 => [along(k)[0] + side[0] * s, along(k)[1] + side[1] * s];
  const tip = (k: number, s: number, ext: number): Vec2 => [at(k, s)[0] + dx * ext, at(k, s)[1] + dy * ext];
  if (kind === 'fork') {
    for (const s of [-2.4, 0, 2.4]) line(ctx, [at(1, s), tip(1, s, 6)], INK, 1.5);
    for (const s of [-2.4, 0, 2.4]) line(ctx, [at(1, s), tip(1, s, 6)], iron, 0.7);
    line(ctx, [at(1, -2.6), at(1, 2.6)], INK, 1.4);
    line(ctx, [at(1, -2.4), at(1, 2.4)], iron, 0.7);
  } else if (kind === 'rake') {
    line(ctx, [at(1, -4), at(1, 4)], INK, 1.9);
    line(ctx, [at(1, -4), at(1, 4)], WOOD.base, 1);
    for (const s of [-3.4, -1.1, 1.1, 3.4]) line(ctx, [at(1, s), tip(1, s, -2.6)], INK, 0.8);
  } else if (kind === 'spade') {
    head([at(0.02, -2.6), at(0.02, 2.6), tip(0, 2.2, -4.5), tip(0, 0, -7), tip(0, -2.2, -4.5)]);
  } else if (kind === 'hoe') {
    head([at(1, -0.8), tip(1, -0.8, 3), tip(1, -0.8, 3.5), at(1, 4.4), tip(1, 4.4, 1)]);
  } else if (kind === 'axe') {
    head([tip(0.9, 0, 0.8), at(0.9, 3.8), at(0.7, 3.2), at(0.7, -0.4), at(0.98, -0.4)]);
  } else {
    ctx.beginPath();
    ctx.moveTo(top[0], top[1]);
    ctx.quadraticCurveTo(top[0] + side[0] * 7, top[1] + side[1] * 7 - 4, top[0] + side[0] * 13, top[1] + side[1] * 13 + 3);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = '#c3c5c6';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

/** A ladder on a wall in the face's local frame: `x` is the left rail, from the ground (y0) up to y1. */
export function wallLadder(ctx: Ctx2D, x: number, y0: number, y1: number, w: number, wood: string = WOOD.base): void {
  const t = shades(wood);
  ctx.lineCap = 'butt';
  for (const rx of [x, x + w]) {
    line(ctx, [[rx, y0], [rx, y1]], INK, 2.1);
    line(ctx, [[rx, y0], [rx, y1]], t.light, 1.1);
  }
  for (let ry = y0 + 3.2; ry < y1 - 1; ry += 3.6) {
    line(ctx, [[x, ry], [x + w, ry]], INK, 1.7);
    line(ctx, [[x, ry], [x + w, ry]], t.base, 0.8);
  }
}

/** A stack of split logs seen from the end (a face-on panel that is `w` wide and `h` tall). */
export function logEnds(ctx: Ctx2D, x: number, y: number, cols: number, rows: number, r: number, rand: Rng): void {
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols - (j % 2); i++) {
      const px = x + (i + (j % 2) * 0.5) * r * 2;
      const py = y - r - j * r * 1.75;
      const tone = rand.chance(0.5) ? '#c9a06a' : '#b78d58';
      dot(ctx, px, py, r + 0.55, INK);
      dot(ctx, px, py, r, tone);
      ellipse(ctx, px, py, r * 0.55, r * 0.55, { stroke: rgba('#6b4a2b', 0.7), width: 0.5 });
      dot(ctx, px + rand.range(-0.3, 0.3), py, 0.5, '#6b4a2b');
    }
  }
}

/** A few wild flowers on short stems. */
export function flowers(ctx: Ctx2D, x: number, y: number, n: number, spread: number, palette: readonly string[], rand: Rng): void {
  for (let i = 0; i < n; i++) {
    const px = x + rand.range(-spread, spread);
    const py = y + rand.range(-spread * 0.35, spread * 0.35);
    const hgt = rand.range(3, 6);
    line(ctx, [[px, py], [px + rand.range(-0.6, 0.6), py - hgt]], '#4f6a37', 0.8);
    const c = palette[rand.int(0, palette.length - 1)]!;
    dot(ctx, px, py - hgt, 1.7, INK);
    dot(ctx, px, py - hgt, 1.25, c);
    dot(ctx, px, py - hgt, 0.5, mix(c, '#ffffff', 0.6));
  }
}
