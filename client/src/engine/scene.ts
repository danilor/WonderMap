import { combineSeed, createRng } from '@wondermap/illustrations/kit';
import { getFrame } from '@wondermap/illustrations';
import type { MapTheme } from '@wondermap/illustrations';
import { layerState } from '../model/layers';
import type { LayerId, MapDocument, MapPath, MapSymbol, Rect } from '../model/types';
import { drawFaded } from './layerFade';
import { drawGrid } from './grid';
import { drawLabel, labelBounds, pathOfLabel } from './labels';
import { drawPaper } from './paper';
import { drawPath, drawPathUnder, drawPiece, isUpright, pathGeometry, pathPieces, styleOf } from './paths';
import type { PathPiece } from './paths';
import { drawSymbol } from './sprites/spriteCache';
import { defOf, intersects, orderSymbols, symbolPaintBounds } from './symbols';

/**
 * Everything that sits on top of the terrain. Shared by the live editor view and by image export, so the exported
 * picture is guaranteed to match what you see. `ctx` must be in map space (1 unit = 1 map px).
 *
 * The picture is made of the layers listed in `LayerId`, drawn from the bottom up. A hidden layer is skipped and a
 * faded one is drawn as a whole and laid on the map with its opacity (see `drawFaded`), in the editor and in exports alike.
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
  /** Set by the live editor view, which repaints all the time, so that the paper texture comes from the GPU (see `drawPaper`). Exports leave it out. */
  live?: boolean;
}

type Paint = (ctx: CanvasRenderingContext2D, o: SceneOptions) => void;

/** Paints one layer: not at all when it is hidden, straight onto the map when it is opaque, and as one faded picture otherwise. */
function drawLayer(ctx: CanvasRenderingContext2D, doc: MapDocument, id: LayerId, o: SceneOptions, paint: Paint): void {
  const { visible, opacity } = layerState(doc, id);
  if (!visible) return;
  if (opacity >= 1) paint(ctx, o);
  else drawFaded(ctx, o.view, opacity, (faded, view) => paint(faded, { ...o, view }));
}

function drawVisible(ctx: CanvasRenderingContext2D, s: MapSymbol, theme: MapTheme, view: Rect, pixelScale: number): void {
  const def = defOf(s);
  if (def && intersects(symbolPaintBounds(s, def), view)) drawSymbol(ctx, def, theme, s, pixelScale);
}

function drawSymbols(ctx: CanvasRenderingContext2D, list: readonly MapSymbol[], theme: MapTheme, view: Rect, pixelScale: number): void {
  for (const s of list) drawVisible(ctx, s, theme, view, pixelScale);
}

/** The visible flat paths (rivers, roads, streets), in document order. */
function visibleFlat(paths: readonly MapPath[], view: Rect): MapPath[] {
  return paths.filter((path) => !isUpright(styleOf(path)) && intersects(pathGeometry(path).bounds, view));
}

/** The visible pieces of walls and fences, sorted back to front. */
function visiblePieces(paths: readonly MapPath[], view: Rect): PathPiece[] {
  const pieces: PathPiece[] = [];
  for (const path of paths) {
    if (!isUpright(styleOf(path)) || !intersects(pathGeometry(path).bounds, view)) continue;
    for (const piece of pathPieces(path)) if (intersects(piece.bounds, view)) pieces.push(piece);
  }
  // Array.prototype.sort is stable, so pieces at the same depth keep their path order.
  pieces.sort((a, b) => a.y - b.y);
  return pieces;
}

/**
 * Symbols lying on the ground, then flat paths, then upright objects and the pieces of walls and fences (back to
 * front) and landmarks, and flying things last.
 */
export function drawObjects(ctx: CanvasRenderingContext2D, doc: MapDocument, theme: MapTheme, o: SceneOptions): void {
  const order = orderSymbols(doc.symbols);
  drawLayer(ctx, doc, 'ground', o, (c, s) => drawSymbols(c, order.ground, theme, s.view, s.pixelScale));
  drawLayer(ctx, doc, 'paths', o, (c, s) => {
    const flat = visibleFlat(doc.paths, s.view);
    for (const path of flat) drawPathUnder(c, path, theme, s.pixelScale);
    for (const path of flat) drawPath(c, path, theme, s.pixelScale);
  });
  drawLayer(ctx, doc, 'objects', o, (c, s) => {
    const pieces = visiblePieces(doc.paths, s.view);
    let next = 0;
    for (const symbol of order.objects) {
      // A piece goes first when it ties with a symbol, so a tower or gate at the end of a wall covers the wall's end.
      while (next < pieces.length && pieces[next]!.y <= symbol.y) drawPiece(c, pieces[next++]!, theme, s.pixelScale);
      drawVisible(c, symbol, theme, s.view, s.pixelScale);
    }
    while (next < pieces.length) drawPiece(c, pieces[next++]!, theme, s.pixelScale);
  });
  drawLayer(ctx, doc, 'landmarks', o, (c, s) => drawSymbols(c, order.landmarks, theme, s.view, s.pixelScale));
  drawLayer(ctx, doc, 'air', o, (c, s) => drawSymbols(c, order.air, theme, s.view, s.pixelScale));
}

export function drawLabels(ctx: CanvasRenderingContext2D, doc: MapDocument, theme: MapTheme, o: SceneOptions): void {
  drawLayer(ctx, doc, 'labels', o, (c, s) => {
    for (const label of doc.labels) {
      const path = pathOfLabel(label, doc.paths);
      if (label.text && intersects(labelBounds(label, theme, s.zoom, path), s.view)) drawLabel(c, label, theme, s.zoom, path);
    }
  });
}

/** Paper texture, labels, the frame and the optional grid. */
export function drawFinish(ctx: CanvasRenderingContext2D, doc: MapDocument, theme: MapTheme, o: SceneOptions): void {
  drawPaper(ctx, theme, doc.width, doc.height, o.live);
  drawLabels(ctx, doc, theme, o);
  const frame = getFrame(doc.frameId);
  ctx.save();
  frame.draw({ ctx, width: doc.width, height: doc.height, theme, rand: createRng(combineSeed('frame', doc.seed)) });
  ctx.restore();
  if (o.grid) drawGrid(ctx, doc, o.view, o.pixelScale);
}
