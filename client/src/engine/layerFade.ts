import type { Rect } from '../model/types';

/**
 * A faded layer is painted as one picture and then laid on the map with the layer's opacity. Fading every item on its
 * own instead would show each overlap, as if the layer were made of glass. The picture is made in tiles, so a big view
 * never needs a big scratch canvas.
 */

/** Edge of a tile in device pixels: a 2048 × 2048 scratch canvas is 16 MB. */
export const FADE_TILE = 2048;

export interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Splits a rectangle of device pixels into tiles of at most `size` × `size`, row by row. */
export function tilesOf(x0: number, y0: number, x1: number, y1: number, size = FADE_TILE): Tile[] {
  const tiles: Tile[] = [];
  for (let y = y0; y < y1; y += size) {
    for (let x = x0; x < x1; x += size) tiles.push({ x, y, w: Math.min(size, x1 - x), h: Math.min(size, y1 - y) });
  }
  return tiles;
}

let scratch: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function scratchFor(w: number, h: number): CanvasRenderingContext2D {
  if (!scratch || !scratchCtx) {
    scratch = document.createElement('canvas');
    scratchCtx = scratch.getContext('2d')!;
  }
  if (scratch.width < w || scratch.height < h) {
    scratch.width = Math.max(scratch.width, w);
    scratch.height = Math.max(scratch.height, h);
  }
  return scratchCtx;
}

/** The map rectangle covered by a rectangle of device pixels, for a transform without rotation. */
function mapRectOf(inverse: DOMMatrix, tile: Tile): Rect {
  const a = inverse.transformPoint({ x: tile.x, y: tile.y });
  const b = inverse.transformPoint({ x: tile.x + tile.w, y: tile.y + tile.h });
  return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
}

/**
 * Paints with `paint` into a scratch tile and lays the result over `ctx` at `opacity`. `view` is the map rectangle that
 * matters; `paint` is called once per tile with the part of it that tile covers, so it can skip everything outside.
 * The clip of `ctx` applies to the result, so a faded layer stays inside the map like any other.
 */
export function drawFaded(ctx: CanvasRenderingContext2D, view: Rect, opacity: number, paint: (ctx: CanvasRenderingContext2D, view: Rect) => void): void {
  const m = ctx.getTransform();
  const inverse = m.inverse();
  const corners = [
    m.transformPoint({ x: view.x0, y: view.y0 }),
    m.transformPoint({ x: view.x1, y: view.y0 }),
    m.transformPoint({ x: view.x1, y: view.y1 }),
    m.transformPoint({ x: view.x0, y: view.y1 }),
  ];
  const x0 = Math.max(0, Math.floor(Math.min(...corners.map((p) => p.x))));
  const y0 = Math.max(0, Math.floor(Math.min(...corners.map((p) => p.y))));
  const x1 = Math.min(ctx.canvas.width, Math.ceil(Math.max(...corners.map((p) => p.x))));
  const y1 = Math.min(ctx.canvas.height, Math.ceil(Math.max(...corners.map((p) => p.y))));
  for (const tile of tilesOf(x0, y0, x1, y1)) {
    const mapRect = mapRectOf(inverse, tile);
    const sub: Rect = {
      x0: Math.max(view.x0, mapRect.x0),
      y0: Math.max(view.y0, mapRect.y0),
      x1: Math.min(view.x1, mapRect.x1),
      y1: Math.min(view.y1, mapRect.y1),
    };
    const sctx = scratchFor(tile.w, tile.h);
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, tile.w, tile.h);
    sctx.save();
    sctx.setTransform(m.a, m.b, m.c, m.d, m.e - tile.x, m.f - tile.y);
    paint(sctx, sub);
    sctx.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha *= opacity;
    ctx.drawImage(scratch!, 0, 0, tile.w, tile.h, tile.x, tile.y, tile.w, tile.h);
    ctx.restore();
  }
}
