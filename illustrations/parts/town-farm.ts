import { rgba } from '../kit/colors';
import { clipped, ellipse, linearGradient, shades, shape, tracePoly } from '../kit/draw';
import type { Shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, WOOD, facePt, inFace, masonry, mottle } from './settle-geom';
import type { Face } from './settle-geom';

/**
 * Walls and wall details of farm buildings. Everything below draws on a `Face` (see settle-geom): local x runs along
 * the wall and local y points up, so planks, doors and windows are simply drawn flat and get sheared to the view.
 */

/** Cream trim of barn doors, window frames and corner boards. */
export const TRIM = '#eadfc4';

/** Board colours of farm buildings: painted, tarred and weathered wood. */
export const BOARD = {
  red: '#a8442f',
  rust: '#8f5033',
  grey: '#9f907a',
  silver: '#b7aa92',
  tar: '#5d4938',
  ochre: '#c79d57',
  green: '#6a7b5a',
  white: '#e9dfc7',
} as const;

export type WallKind = 'planks' | 'stone' | 'brick' | 'plaster' | 'frame' | 'logs';

export interface WallStyle {
  kind: WallKind;
  color: string;
  /** Timber colour of a framed wall. */
  trim?: string;
  /** Height of a stone plinth at the foot of the wall. */
  plinth?: number;
}

export const rectPoly = (len: number, h: number): Vec2[] => [[0, 0], [len, 0], [len, h], [0, h]];

type Texture = (ctx: Ctx2D, len: number, top: number, t: Shades, s: WallStyle, rand: Rng) => void;

const planks: Texture = (ctx, len, top, t, _s, rand) => {
  const bw = 3.2;
  ctx.lineWidth = 0.55;
  for (let x = 0; x < len; x += bw) {
    ctx.fillStyle = rgba(rand.chance(0.5) ? t.deep : t.highlight, rand.range(0.03, 0.17));
    ctx.fillRect(x, 0, bw, top);
    ctx.strokeStyle = rgba(t.deep, 0.5);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, top);
    ctx.stroke();
  }
  for (let i = 0, n = Math.round(len / 13); i < n; i++) {
    ellipse(ctx, rand.range(2, len - 2), rand.range(3, Math.max(4, top - 3)), 0.7, 1.4, { stroke: rgba(t.deep, 0.55), width: 0.5 });
  }
};

const logs: Texture = (ctx, len, top, t, _s, rand) => {
  const row = 3.6;
  for (let y = 0; y < top; y += row) {
    ctx.fillStyle = rgba(rand.chance(0.5) ? t.deep : t.highlight, rand.range(0.04, 0.16));
    ctx.fillRect(0, y, len, row);
    ctx.fillStyle = rgba(t.highlight, 0.28);
    ctx.fillRect(0, y + row - 1.1, len, 0.7);
    ctx.fillStyle = rgba(t.deep, 0.6);
    ctx.fillRect(0, y, len, 0.7);
  }
};

const stone: Texture = (ctx, len, top, t, _s, rand) => {
  mottle(ctx, len, top, { light: t.highlight, deep: t.deep }, rand, Math.round(len / 4));
  masonry(ctx, len, top, t.deep, rand, { row: 4.4, block: 7, alpha: 0.38 });
};

const brick: Texture = (ctx, len, top, t, _s, rand) => {
  mottle(ctx, len, top, { light: t.highlight, deep: t.deep }, rand, Math.round(len / 3));
  masonry(ctx, len, top, t.deep, rand, { row: 3.1, block: 5.6, alpha: 0.3 });
};

const plaster: Texture = (ctx, len, top, t, _s, rand) => {
  mottle(ctx, len, top, { light: t.highlight, deep: t.deep }, rand, Math.round(len / 5));
  ctx.strokeStyle = rgba(t.deep, 0.4);
  ctx.lineWidth = 0.5;
  for (let i = 0, n = Math.round(len / 18); i < n; i++) {
    const x = rand.range(3, len - 3);
    const y = rand.range(2, top - 6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand.range(-2, 2), y + 2.5);
    ctx.lineTo(x + rand.range(-2, 2), y + 5);
    ctx.stroke();
  }
};

/** Half-timbered wall: plaster panels between dark posts, rails and diagonal braces. */
const frame: Texture = (ctx, len, top, t, s, rand) => {
  plaster(ctx, len, top, t, s, rand);
  const wood = shades(s.trim ?? WOOD.dark);
  const bays = Math.max(1, Math.round(len / 13));
  const bay = len / bays;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = wood.base;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= bays; i++) {
    ctx.moveTo(i * bay, 0);
    ctx.lineTo(i * bay, top);
  }
  for (const y of [0.8, top / 2, top - 0.8]) {
    ctx.moveTo(0, y);
    ctx.lineTo(len, y);
  }
  for (let i = 0; i < bays; i++) {
    const [x0, x1] = i % 2 ? [(i + 1) * bay, i * bay] : [i * bay, (i + 1) * bay];
    ctx.moveTo(x0, 0);
    ctx.lineTo(x1, top / 2);
  }
  ctx.stroke();
  ctx.strokeStyle = rgba(wood.deep, 0.55);
  ctx.lineWidth = 0.5;
  ctx.stroke();
};

const TEXTURES: Record<WallKind, Texture> = { planks, logs, stone, brick, plaster, frame };

/**
 * Paint one wall (or gable end) of a building. `poly` is the outline in the face's local frame and `detail` runs
 * inside it, still clipped, to put doors and windows on the wall.
 */
export function paintWall(ctx: Ctx2D, face: Face, poly: readonly Vec2[], style: WallStyle, lit: boolean, rand: Rng, detail?: () => void): void {
  const t = shades(style.color);
  const len = Math.max(...poly.map((p) => p[0]));
  const top = Math.max(...poly.map((p) => p[1]));
  inFace(ctx, face, () => {
    ctx.beginPath();
    tracePoly(ctx, poly, true);
    ctx.fillStyle = linearGradient(ctx, 0, 0, len, 0, lit ? [t.light, t.base] : [t.shade, t.deep]);
    ctx.fill();
    clipped(ctx, poly, () => {
      TEXTURES[style.kind](ctx, len, top, t, style, rand);
      if (style.plinth) {
        const base = shades(WOOD.gray);
        ctx.fillStyle = lit ? base.base : base.shade;
        ctx.fillRect(0, 0, len, style.plinth);
        masonry(ctx, len, style.plinth, base.deep, rand, { row: style.plinth / 2, block: 6, alpha: 0.5 });
        ctx.fillStyle = rgba(INK, 0.5);
        ctx.fillRect(0, style.plinth, len, 0.6);
      }
      ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 5, [rgba('#2b1d10', 0.3), rgba('#2b1d10', 0)]);
      ctx.fillRect(0, 0, len, 5);
      detail?.();
    });
  });
  shape(ctx, poly.map(([x, y]) => facePt(face, x, y)), { stroke: INK, width: 1.1 });
}

/* ------------------------------------------------------------------------------------ */
/* Openings (call inside `paintWall`'s detail callback: local frame, y up)                */
/* ------------------------------------------------------------------------------------ */

const outline = (ctx: Ctx2D, x: number, y: number, w: number, h: number, width = 0.6): void => {
  ctx.strokeStyle = rgba(INK, 0.85);
  ctx.lineWidth = width;
  ctx.strokeRect(x, y, w, h);
};

/** Big double barn doors in a cream frame; every leaf carries a diagonal brace. */
export function barnDoors(ctx: Ctx2D, x: number, w: number, h: number, wood: string, trim: string = TRIM): void {
  const t = shades(wood);
  ctx.fillStyle = trim;
  ctx.fillRect(x - 1.3, 0, w + 2.6, h + 1.3);
  outline(ctx, x - 1.3, 0, w + 2.6, h + 1.3, 0.7);
  const half = w / 2;
  for (const [i, lx] of [x, x + half].entries()) {
    ctx.fillStyle = linearGradient(ctx, lx, 0, lx + half, 0, i ? [t.shade, t.deep] : [t.base, t.shade]);
    ctx.fillRect(lx, 0, half, h);
    ctx.strokeStyle = rgba(t.deep, 0.5);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let px = lx + 3.2; px < lx + half - 1; px += 3.2) {
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
    }
    ctx.stroke();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(lx + 1, 1, half - 2, h - 2);
    ctx.moveTo(lx + 1, 1);
    ctx.lineTo(lx + half - 1, h - 1);
    ctx.moveTo(lx + 1, h - 1);
    ctx.lineTo(lx + half - 1, 1);
    ctx.stroke();
    outline(ctx, lx, 0, half, h, 0.5);
  }
  ctx.fillStyle = rgba(INK, 0.6);
  ctx.fillRect(x - 2, h + 1.3, w + 4, 1);
}

/** A dark opening in a cream frame: hayloft hatch, vent or doorway. */
export function openingAt(ctx: Ctx2D, x: number, y: number, w: number, h: number, trim: string = TRIM, glow = '#1f150e'): void {
  ctx.fillStyle = trim;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  outline(ctx, x - 1, y - 1, w + 2, h + 2, 0.6);
  ctx.fillStyle = linearGradient(ctx, 0, y + h, 0, y, [glow, '#3a2a1d']);
  ctx.fillRect(x, y, w, h);
}

/** A small framed window with glass bars, optionally with painted shutters. */
export function windowAt(ctx: Ctx2D, x: number, y: number, w: number, h: number, o: { trim?: string; shutter?: string; glow?: string } = {}): void {
  const trim = o.trim ?? TRIM;
  if (o.shutter) {
    const s = shades(o.shutter);
    for (const sx of [x - w * 0.5 - 0.4, x + w + 0.4]) {
      ctx.fillStyle = s.base;
      ctx.fillRect(sx, y, w * 0.5, h);
      outline(ctx, sx, y, w * 0.5, h, 0.5);
    }
  }
  ctx.fillStyle = trim;
  ctx.fillRect(x - 0.9, y - 0.9, w + 1.8, h + 1.8);
  ctx.fillStyle = linearGradient(ctx, 0, y + h, 0, y, [o.glow ?? '#e9c777', '#7c8a82']);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  outline(ctx, x - 0.9, y - 0.9, w + 1.8, h + 1.8, 0.55);
}

/** A plain plank door with iron hinges and a latch. */
export function plankDoor(ctx: Ctx2D, x: number, y: number, w: number, h: number, wood: string): void {
  const t = shades(wood);
  ctx.fillStyle = linearGradient(ctx, x, 0, x + w, 0, [t.base, t.deep]);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(t.deep, 0.7);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let px = x + 2.4; px < x + w - 0.5; px += 2.4) {
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
  }
  ctx.stroke();
  ctx.fillStyle = '#2b2118';
  for (const hy of [0.22, 0.72]) ctx.fillRect(x, y + h * hy, w * 0.6, 0.9);
  ctx.fillRect(x + w - 1.6, y + h * 0.48, 0.9, 1.6);
  outline(ctx, x, y, w, h, 0.7);
}

/** Louvred vent: a row of slats under a small cream hood. */
export function louvre(ctx: Ctx2D, x: number, y: number, w: number, h: number, trim: string = TRIM): void {
  openingAt(ctx, x, y, w, h, trim);
  ctx.strokeStyle = rgba(trim, 0.85);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let ly = y + 1.2; ly < y + h; ly += 1.5) {
    ctx.moveTo(x, ly);
    ctx.lineTo(x + w, ly);
  }
  ctx.stroke();
}

/** Corner boards: cream strips down the edges of a face. */
export function cornerBoards(ctx: Ctx2D, len: number, h: number, trim: string = TRIM, w = 1.8): void {
  ctx.fillStyle = trim;
  ctx.fillRect(0, 0, w, h);
  ctx.fillRect(len - w, 0, w, h);
  ctx.fillStyle = rgba(INK, 0.35);
  ctx.fillRect(w, 0, 0.5, h);
  ctx.fillRect(len - w - 0.5, 0, 0.5, h);
}

/** The shadow of the roof overhang along the top of a wall. */
export function eaveShade(ctx: Ctx2D, len: number, h: number, depth = 6, alpha = 0.34): void {
  ctx.fillStyle = linearGradient(ctx, 0, h, 0, h - depth, [rgba(INK, alpha), rgba(INK, 0)]);
  ctx.fillRect(0, h - depth, len, depth);
}
