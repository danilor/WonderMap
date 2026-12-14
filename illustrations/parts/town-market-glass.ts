import { darken, lighten, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, radialGradient, rect, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import { isoBox } from './town-market';
import { contact, drawTub } from './town-market-items';
import { drawVessel, outline, radiusAt } from './town-market-wares';
import type { Profile } from './town-market-wares';

export const LIQUIDS = ['#4fd05a', '#9a54d6', '#e04a4a', '#4a9ae0', '#e8d44a', '#e870b8', '#3ad0c0', '#f0902a'] as const;

export type Flask = 'round' | 'conical' | 'vial' | 'bottle' | 'carboy';

const MOLDS: Record<Flask, { r: number; profile: Profile }> = {
  round: { r: 0.4, profile: [[0.5, 0], [0.9, 0.07], [1, 0.3], [0.92, 0.5], [0.52, 0.68], [0.27, 0.78], [0.27, 0.9], [0.36, 1]] },
  conical: { r: 0.4, profile: [[1, 0], [0.97, 0.05], [0.6, 0.48], [0.3, 0.72], [0.26, 0.8], [0.26, 0.92], [0.34, 1]] },
  vial: { r: 0.17, profile: [[0.78, 0], [1, 0.1], [1, 0.84], [0.78, 0.9], [0.9, 1]] },
  bottle: { r: 0.22, profile: [[1, 0], [1, 0.5], [0.82, 0.6], [0.4, 0.72], [0.36, 0.9], [0.5, 1]] },
  carboy: { r: 0.3, profile: [[0.55, 0], [0.94, 0.1], [1, 0.34], [0.84, 0.6], [0.4, 0.75], [0.3, 0.86], [0.4, 1]] },
};

export interface FlaskSpec {
  kind: Flask;
  h: number;
  liquid: string;
  /** Fill level as a fraction of the height. */
  level?: number;
  glow?: boolean;
  cap?: 'cork' | 'wax';
}

/** A glass flask half full of liquid, standing on `(x, y)`; the stopper rises about 2 px above `h`. */
export function drawFlask(ctx: Ctx2D, x: number, y: number, f: FlaskSpec): void {
  const m = MOLDS[f.kind];
  const R = m.r * f.h;
  const prof = m.profile.map(([r, t]): [number, number] => [r * R, t]);
  const pts = outline(x, y, prof, f.h);
  const t = shades(f.liquid);
  const level = f.level ?? 0.55;
  const top = y - f.h;
  const rTop = radiusAt(prof, 1);
  if (f.glow) softBlob(ctx, x, y - f.h * 0.42, R * 2.4, R * 2.4, f.liquid, 0.4);
  contact(ctx, x, y, radiusAt(prof, 0) * 1.2, 0.25);
  shape(ctx, pts, { smooth: true, fill: rgba('#eaf6f4', 0.55) });
  clipped(
    ctx,
    pts,
    () => {
      const ly = y - level * f.h;
      rect(ctx, x - R - 1, ly, R * 2 + 2, f.h * level + 3, { fill: linearGradient(ctx, x - R, 0, x + R, 0, [t.highlight, t.light, t.base, t.shade]) });
      const rl = radiusAt(prof, level);
      ellipse(ctx, x, ly, rl, rl * 0.4, { fill: t.highlight, stroke: rgba(t.deep, 0.6), width: 0.4 });
    },
    true,
  );
  shape(ctx, pts, { smooth: true, stroke: INK, width: 0.8 });
  line(ctx, [[x - R * 0.58, y - f.h * 0.14], [x - R * 0.64, y - f.h * 0.34], [x - R * 0.5, y - f.h * 0.5]], rgba('#ffffff', 0.8), Math.max(0.7, R * 0.16), { smooth: true });
  dot(ctx, x - R * 0.3, y - f.h * 0.58, Math.max(0.4, R * 0.08), rgba('#ffffff', 0.9));
  if (f.cap === 'wax') {
    const w = Math.min(rTop * 1.1 + 0.3, 3);
    const seal: Vec2[] = [[x - w, top + 2.2], [x - w * 0.9, top - 0.8], [x, top - 1.7], [x + w * 0.9, top - 0.8], [x + w, top + 2.2], [x + w * 0.5, top + 3.2], [x, top + 2.1], [x - w * 0.6, top + 3.4]];
    shape(ctx, seal, { smooth: true, fill: '#a8323a', stroke: INK, width: 0.6 });
    dot(ctx, x - w * 0.4, top - 0.4, 0.5, rgba('#ffffff', 0.5));
  } else {
    const w = Math.min(rTop * 1.05 + 0.3, 3.2);
    shape(ctx, [[x - w * 1.05, top + 1.4], [x - w * 0.88, top - 2.2], [x + w * 0.88, top - 2.2], [x + w * 1.05, top + 1.4]], {
      fill: linearGradient(ctx, x - w, 0, x + w, 0, ['#e0bd7e', '#c49a5c', '#9a6f3c']),
      stroke: INK,
      width: 0.6,
      smooth: false,
    });
  }
}

/** A bat hanging by its feet from `(x, y)`. */
export function bat(ctx: Ctx2D, x: number, y: number): void {
  const fur = '#4a3d58';
  line(ctx, [[x, y], [x, y + 1.6]], INK, 0.8);
  for (const s of [-1, 1]) {
    shape(ctx, [[x, y + 1.4], [x + s * 3.6, y + 3.6], [x + s * 2.8, y + 7.8], [x + s * 0.6, y + 7]], { smooth: true, fill: '#352b42', stroke: INK, width: 0.6 });
    shape(ctx, [[x + s * 0.7, y + 7.6], [x + s * 1.3, y + 9.6], [x + s * 2, y + 7.8]], { fill: fur, stroke: INK, width: 0.4, smooth: false });
  }
  ellipse(ctx, x, y + 4, 1.7, 2.7, { fill: fur, stroke: INK, width: 0.6 });
  ellipse(ctx, x, y + 7.2, 1.4, 1.3, { fill: fur, stroke: INK, width: 0.5 });
  for (const s of [-1, 1]) dot(ctx, x + s * 0.55, y + 7.3, 0.3, '#ff6a5a');
}

/** A human skull, `r` is the radius of the cranium; the jaw rests on `(x, y)`. */
export function skull(ctx: Ctx2D, x: number, y: number, r: number): void {
  const t = shades('#ece3cb');
  contact(ctx, x, y, r * 1.1, 0.3);
  const jaw: Vec2[] = [[x - r * 0.62, y - r * 0.8], [x + r * 0.62, y - r * 0.8], [x + r * 0.5, y - r * 0.08], [x + r * 0.25, y + r * 0.1], [x - r * 0.25, y + r * 0.1], [x - r * 0.5, y - r * 0.08]];
  shape(ctx, jaw, { fill: linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.7, smooth: false });
  const cy = y - r * 1.3;
  ellipse(ctx, x, cy, r, r * 0.95, {
    fill: radialGradient(ctx, x, cy, 0, r * 1.2, [[0, t.highlight], [0.4, t.light], [0.8, t.base], [1, t.shade]], x - r * 0.3, cy - r * 0.4),
    stroke: INK,
    width: 0.8,
  });
  for (const s of [-1, 1]) ellipse(ctx, x + s * r * 0.38, y - r * 1.18, r * 0.26, r * 0.3, { fill: '#1c1710' });
  shape(ctx, [[x, y - r * 0.84], [x - r * 0.13, y - r * 0.62], [x + r * 0.13, y - r * 0.62]], { fill: '#1c1710', smooth: false });
  for (let i = -2; i <= 2; i++) line(ctx, [[x + i * r * 0.2, y - r * 0.56], [x + i * r * 0.2, y - r * 0.1]], INK, 0.4);
  line(ctx, [[x - r * 0.42, y - r * 0.36], [x + r * 0.42, y - r * 0.36]], INK, 0.4);
}

/** A lit candle `h` tall and `w` wide. */
export function candle(ctx: Ctx2D, x: number, y: number, h: number, w: number, wax: string): void {
  const t = shades(wax);
  const rx = w / 2;
  const top = y - h;
  contact(ctx, x, y, rx * 1.5, 0.25);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - rx, top);
  ctx.lineTo(x + rx, top);
  ctx.lineTo(x + rx, y);
  ctx.ellipse(x, y, rx, rx * 0.4, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - rx, 0, x + rx, 0, [t.highlight, t.light, t.base, t.shade]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x, top, rx, rx * 0.4, { fill: t.highlight, stroke: INK, width: 0.7 });
  shape(ctx, [[x - rx * 0.5, top + rx * 0.3], [x - rx * 0.5, top + h * 0.45], [x - rx * 0.1, top + h * 0.5], [x - rx * 0.05, top + rx * 0.4]], { smooth: true, fill: t.highlight });
  line(ctx, [[x, top], [x, top - 1.6]], INK, 0.6);
  const fy = top - 1.4;
  softBlob(ctx, x, fy - 2, 6.5, 6.5, '#ffb347', 0.5);
  const flame: Vec2[] = [[x, fy - 4.6], [x + 1.5, fy - 1.8], [x + 0.9, fy + 0.2], [x - 0.9, fy + 0.2], [x - 1.5, fy - 1.8]];
  shape(ctx, flame, { smooth: true, fill: linearGradient(ctx, 0, fy - 4.6, 0, fy + 0.2, ['#ffd84a', '#f0842a']), stroke: rgba(INK, 0.5), width: 0.4 });
  shape(ctx, [[x, fy - 3], [x + 0.6, fy - 1.2], [x, fy], [x - 0.6, fy - 1.2]], { smooth: true, fill: '#fff6c0' });
}

export const BOOK_H = 2.5;
const COVERS = ['#7a2f3a', '#2f4a7a', '#2f6a4a', '#5a3a2a', '#6a3a7a'] as const;

/** A stack of thick books, bottom to top; the top surface is `covers.length * BOOK_H` above `y`. */
export function bookStack(ctx: Ctx2D, x: number, y: number, covers: readonly string[]): void {
  const q = makeIso(x, y);
  contact(ctx, x, y, 7, 0.3);
  covers.forEach((color, i) => {
    const z0 = i * BOOK_H;
    const du = (i % 2) * 0.7 - 0.3;
    const dv = (i % 2 ? 1 : -1) * 0.6;
    const [u0, u1, v0, v1] = [-3.8 + du, 3.8 + du, -5.2 + dv, 5.2 + dv];
    isoBox(ctx, q, { u0, v0, u1, v1, z0, z1: z0 + BOOK_H, color, ink: 0.7 });
    shape(ctx, [q(u0 + 0.9, v0, z0 + 0.5), q(u1, v0, z0 + 0.5), q(u1, v0, z0 + BOOK_H - 0.5), q(u0 + 0.9, v0, z0 + BOOK_H - 0.5)], { fill: '#d6c9a8', smooth: false });
    for (const v of [v0 + 1.8, v1 - 1.8]) line(ctx, [q(u0, v, z0 + 0.3), q(u0, v, z0 + BOOK_H - 0.3)], '#d9b24a', 0.5);
  });
}

export const bookColors = (i: number, n: number): string[] => Array.from({ length: n }, (_, k) => COVERS[(((i + k * 2) % 5) + 5) % 5] as string);

/** A black iron cauldron brewing `liquid`, with bubbles and a wisp of steam. */
export function cauldron(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, liquid: string): void {
  const rx = w / 2;
  const h = w * 0.78;
  for (const s of [-1, 1]) {
    line(ctx, [[x + s * rx * 0.62, y - 2], [x + s * rx * 0.8, y + 1]], INK, 2);
    line(ctx, [[x + s * rx * 0.62, y - 2], [x + s * rx * 0.8, y + 1]], '#4a4a52', 0.8);
  }
  drawVessel(ctx, x, y - 1, {
    h,
    profile: [[rx * 0.6, 0], [rx * 0.97, 0.22], [rx, 0.55], [rx * 0.9, 0.86], [rx * 0.94, 1]],
    color: '#3b3b42',
    accent: '#6c6c76',
    decor: 'plain',
    handles: 'ears',
    inner: liquid,
  });
  const sy = y - 1 - h + rx * 0.05;
  softBlob(ctx, x, sy - 1.5, rx * 1.2, rx * 0.8, liquid, 0.35);
  for (let i = 0; i < 3; i++) {
    const bx = x + rand.range(-rx * 0.4, rx * 0.4);
    const br = rand.range(0.7, 1.3);
    ellipse(ctx, bx, sy + rand.range(-0.6, 0.6), br, br * 0.85, { fill: rgba(lighten(liquid, 0.5), 0.9), stroke: rgba(INK, 0.55), width: 0.4 });
  }
  line(ctx, [[x - 0.5, sy - 2], [x - 2, sy - 5], [x - 0.4, sy - 8], [x - 1.8, sy - 11]], rgba('#f4f1e8', 0.55), 1.3, { smooth: true });
  line(ctx, [[x + 2.4, sy - 2], [x + 3.4, sy - 5], [x + 2, sy - 7.5]], rgba('#f4f1e8', 0.4), 1, { smooth: true });
}

/** A stone mortar with a pestle leaning in it. */
export function mortar(ctx: Ctx2D, x: number, y: number, w: number, stone: string): void {
  drawTub(ctx, x, y, {
    w,
    h: w * 0.6,
    taper: 0.55,
    color: stone,
    style: 'plain',
    inner: darken(stone, 0.5),
    contents: (cx, cy) => {
      const tip: Vec2 = [cx + w * 0.34, cy - w * 0.95];
      line(ctx, [[cx + 0.4, cy + 1.6], tip], INK, w * 0.26 + 0.9);
      line(ctx, [[cx + 0.4, cy + 1.6], tip], lighten(stone, 0.25), w * 0.26);
      ellipse(ctx, tip[0], tip[1], w * 0.17, w * 0.14, { fill: lighten(stone, 0.35), stroke: INK, width: 0.7 });
    },
  });
}

/** A crystal ball on a little brass stand. */
export function orb(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  contact(ctx, x, y, r, 0.3);
  shape(ctx, [[x - r * 0.75, y], [x - r * 0.38, y - r * 0.55], [x + r * 0.38, y - r * 0.55], [x + r * 0.75, y]], {
    fill: linearGradient(ctx, x - r, 0, x + r, 0, ['#f0d27a', '#c9a04a', '#8a6a2a']),
    stroke: INK,
    width: 0.7,
    smooth: false,
  });
  const cy = y - r * 1.4;
  const t = shades(color);
  softBlob(ctx, x, cy, r * 2.2, r * 2.2, color, 0.4);
  ellipse(ctx, x, cy, r, r, {
    fill: radialGradient(ctx, x, cy, 0, r * 1.15, [[0, '#ffffff'], [0.28, t.highlight], [0.7, t.base], [1, t.shade]], x - r * 0.35, cy - r * 0.4),
    stroke: INK,
    width: 0.8,
  });
  line(ctx, [[x - r * 0.5, cy + r * 0.2], [x - r * 0.1, cy - r * 0.15], [x + r * 0.25, cy + r * 0.2], [x + r * 0.55, cy - r * 0.1]], rgba('#ffffff', 0.55), 0.6, { smooth: true });
  dot(ctx, x - r * 0.4, cy - r * 0.45, r * 0.13, rgba('#ffffff', 0.9));
}
