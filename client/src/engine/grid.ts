import type { GridKind, MapDocument, Point, Rect } from '../model/types';
import { GRID_SIZE_RANGE } from '../model/types';

/**
 * The helper grid: square cells, or hexagons with a flat or a pointed top.
 * `size` is always the distance between the centres of two neighbouring cells, so a scale of "1 cell = 6 miles" means
 * the same thing for every kind of grid.
 *
 * The first cell sits in the top-left corner of the map, touching both edges.
 */

export type HexKind = Exclude<GridKind, 'square'>;

const SQRT3 = Math.sqrt(3);

/**
 * A hex grid costs several path segments per cell, and below this many screen pixels per cell it is only a haze, so
 * it is left out. (Square grids are plain lines and stay cheap at any density.)
 */
export const MIN_HEX_CELL_PX = 8;

export const isHex = (kind: GridKind): kind is HexKind => kind !== 'square';

/** Distance from the middle of a hexagon to each of its corners. */
export const hexRadius = (size: number): number => size / SQRT3;

/**
 * Four connected corners of a hexagon, relative to its centre: the three edges a cell draws itself. Its neighbours draw
 * the other three, so every edge of the grid is drawn exactly once.
 * Flat top: the top, upper-right and lower-right edges. Pointed top: the upper-left, upper-right and right edges.
 */
export function hexEdges(kind: HexKind, size: number): readonly [Point, Point, Point, Point] {
  const r = hexRadius(size);
  const corner = (degrees: number): Point => [r * Math.cos((degrees * Math.PI) / 180), r * Math.sin((degrees * Math.PI) / 180)];
  return kind === 'hex-flat' ? [corner(240), corner(300), corner(0), corner(60)] : [corner(210), corner(270), corner(330), corner(30)];
}

/** The centre of the cell in this column and row. Odd columns (flat top) or odd rows (pointed top) sit half a cell lower or further right. */
export function hexCentre(kind: HexKind, size: number, col: number, row: number): Point {
  const r = hexRadius(size);
  const odd = (n: number) => Math.abs(n % 2) === 1;
  return kind === 'hex-flat'
    ? [r + col * 1.5 * r, size / 2 + row * size + (odd(col) ? size / 2 : 0)]
    : [size / 2 + col * size + (odd(row) ? size / 2 : 0), r + row * 1.5 * r];
}

/** Calls `visit` with the centre of every cell whose own edges may reach into `rect`. */
export function forEachHex(kind: HexKind, size: number, rect: Rect, visit: (cx: number, cy: number) => void): void {
  const r = hexRadius(size);
  // Along the staggered axis cells are 1.5 radii apart, along the other one `size` apart; a margin of cells on every side catches edges that reach in.
  const [stepX, stepY] = kind === 'hex-flat' ? [1.5 * r, size] : [size, 1.5 * r];
  const [originX, originY] = hexCentre(kind, size, 0, 0);
  const col0 = Math.floor((rect.x0 - originX) / stepX) - 2;
  const col1 = Math.ceil((rect.x1 - originX) / stepX) + 1;
  const row0 = Math.floor((rect.y0 - originY) / stepY) - 2;
  const row1 = Math.ceil((rect.y1 - originY) / stepY) + 1;
  for (let col = col0; col <= col1; col++) {
    for (let row = row0; row <= row1; row++) {
      const [cx, cy] = hexCentre(kind, size, col, row);
      visit(cx, cy);
    }
  }
}

/** Draws the grid of the map inside `view`. Lines stay about a pixel wide whatever the scale. */
export function drawGrid(ctx: CanvasRenderingContext2D, doc: MapDocument, view: Rect, pixelScale: number): void {
  const { gridKind: kind, gridSize } = doc.settings;
  const size = Math.max(GRID_SIZE_RANGE.min, gridSize);
  if (isHex(kind) && size * pixelScale < MIN_HEX_CELL_PX) return;
  const area: Rect = { x0: Math.max(0, view.x0), y0: Math.max(0, view.y0), x1: Math.min(doc.width, view.x1), y1: Math.min(doc.height, view.y1) };
  if (area.x1 <= area.x0 || area.y1 <= area.y0) return;

  ctx.save();
  // One path for the whole grid, so lines that meet are not blended twice.
  ctx.beginPath();
  if (isHex(kind)) {
    // Cells along the border are cut off by the map's edge rather than sticking out of it.
    ctx.rect(0, 0, doc.width, doc.height);
    ctx.clip();
    ctx.beginPath();
    const [a, b, c, d] = hexEdges(kind, size);
    forEachHex(kind, size, area, (cx, cy) => {
      ctx.moveTo(cx + a[0], cy + a[1]);
      ctx.lineTo(cx + b[0], cy + b[1]);
      ctx.lineTo(cx + c[0], cy + c[1]);
      ctx.lineTo(cx + d[0], cy + d[1]);
    });
  } else {
    for (let x = Math.floor(area.x0 / size) * size; x <= area.x1; x += size) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, doc.height);
    }
    for (let y = Math.floor(area.y0 / size) * size; y <= area.y1; y += size) {
      ctx.moveTo(0, y);
      ctx.lineTo(doc.width, y);
    }
  }
  ctx.lineWidth = Math.max(1, 1.2 / pixelScale);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.lineWidth = Math.max(0.5, 0.6 / pixelScale);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.stroke();
  ctx.restore();
}
