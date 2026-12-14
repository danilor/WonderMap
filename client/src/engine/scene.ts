import { combineSeed, createRng } from '@wondermap/illustrations/kit';
import { getFrame } from '@wondermap/illustrations';
import type { MapTheme } from '@wondermap/illustrations';
import type { MapDocument, MapPath, MapSymbol, Rect } from '../model/types';
import { drawLabel, labelBounds } from './labels';
import { drawPaper } from './paper';
import { drawPath, drawPathUnder, drawPiece, isUpright, pathGeometry, pathPieces, styleOf } from './paths';
import type { PathPiece } from './paths';
import { drawSymbol } from './sprites/spriteCache';
import { defOf, intersects, orderSymbols, symbolPaintBounds } from './symbols';

/**
 * Everything that sits on top of the terrain. Shared by the live editor view and by image export, so the exported
 * picture is guaranteed to match what you see. `ctx` must be in map space (1 unit = 1 map px).
 */

export interface SceneOptions {
  /** Visible map rectangle (map px); anything outside is skipped. */
  view: Rect;
  /** Bitmap pixels per map pixel (zoom × device pixel ratio, or the export scale). */
  pixelScale: number;
  /** Draw the helper grid (editor option, off for exports unless requested). */
  grid: boolean;
  /**
   * Screen px per map px. Only the live view sets it, so names are enlarged while zoomed out (`labelBoost`);
   * exports leave it out and draw every name at its true size.
   */
  zoom?: number;
}

function drawVisible(ctx: CanvasRenderingContext2D, s: MapSymbol, theme: MapTheme, view: Rect, pixelScale: number): void {
  const def = defOf(s);
  if (def && intersects(symbolPaintBounds(s, def), view)) drawSymbol(ctx, def, theme, s, pixelScale);
}

function drawSymbols(ctx: CanvasRenderingContext2D, list: readonly MapSymbol[], theme: MapTheme, view: Rect, pixelScale: number): void {
  for (const s of list) drawVisible(ctx, s, theme, view, pixelScale);
}

/** The visible paths: flat ones whole, upright ones as pieces sorted back to front. */
function visiblePaths(paths: readonly MapPath[], view: Rect): { flat: MapPath[]; pieces: PathPiece[] } {
  const flat: MapPath[] = [];
  const pieces: PathPiece[] = [];
  for (const path of paths) {
    if (!intersects(pathGeometry(path).bounds, view)) continue;
    if (!isUpright(styleOf(path))) flat.push(path);
    else for (const piece of pathPieces(path)) if (intersects(piece.bounds, view)) pieces.push(piece);
  }
  // Array.prototype.sort is stable, so pieces at the same depth keep their path order.
  pieces.sort((a, b) => a.y - b.y);
  return { flat, pieces };
}

/**
 * Symbols lying on the ground, then flat paths, then upright objects and the pieces of walls and fences (back to
 * front) and landmarks, and flying things last.
 */
export function drawObjects(ctx: CanvasRenderingContext2D, doc: MapDocument, theme: MapTheme, o: SceneOptions): void {
  const order = orderSymbols(doc.symbols);
  drawSymbols(ctx, order.ground, theme, o.view, o.pixelScale);
  const { flat, pieces } = visiblePaths(doc.paths, o.view);
  for (const path of flat) drawPathUnder(ctx, path, theme, o.pixelScale);
  for (const path of flat) drawPath(ctx, path, theme, o.pixelScale);
  let next = 0;
  for (const s of order.objects) {
    // A piece goes first when it ties with a symbol, so a tower or gate at the end of a wall covers the wall's end.
    while (next < pieces.length && pieces[next]!.y <= s.y) drawPiece(ctx, pieces[next++]!, theme, o.pixelScale);
    drawVisible(ctx, s, theme, o.view, o.pixelScale);
  }
  while (next < pieces.length) drawPiece(ctx, pieces[next++]!, theme, o.pixelScale);
  drawSymbols(ctx, order.landmarks, theme, o.view, o.pixelScale);
  drawSymbols(ctx, order.air, theme, o.view, o.pixelScale);
}

export function drawLabels(ctx: CanvasRenderingContext2D, doc: MapDocument, theme: MapTheme, o: SceneOptions): void {
  for (const label of doc.labels) {
    if (label.text && intersects(labelBounds(label, theme, o.zoom), o.view)) drawLabel(ctx, label, theme, o.zoom);
  }
}

export function drawGrid(ctx: CanvasRenderingContext2D, doc: MapDocument, o: SceneOptions): void {
  const step = Math.max(10, doc.settings.gridSize);
  const { view } = o;
  ctx.save();
  ctx.beginPath();
  const x0 = Math.max(0, Math.floor(view.x0 / step) * step);
  const y0 = Math.max(0, Math.floor(view.y0 / step) * step);
  for (let x = x0; x <= Math.min(doc.width, view.x1); x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, doc.height);
  }
  for (let y = y0; y <= Math.min(doc.height, view.y1); y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(doc.width, y);
  }
  ctx.lineWidth = Math.max(1, 1.2 / o.pixelScale);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.lineWidth = Math.max(0.5, 0.6 / o.pixelScale);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.stroke();
  ctx.restore();
}

/** Paper texture, labels, the frame and the optional grid. */
export function drawFinish(ctx: CanvasRenderingContext2D, doc: MapDocument, theme: MapTheme, o: SceneOptions): void {
  drawPaper(ctx, theme, doc.width, doc.height);
  drawLabels(ctx, doc, theme, o);
  const frame = getFrame(doc.frameId);
  ctx.save();
  frame.draw({ ctx, width: doc.width, height: doc.height, theme, rand: createRng(combineSeed('frame', doc.seed)) });
  ctx.restore();
  if (o.grid) drawGrid(ctx, doc, o);
}
