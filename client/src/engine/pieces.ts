import type { PathPieceInfo, Vec2 } from '@wondermap/illustrations/kit';
import type { Rect } from '../model/types';

/**
 * Cuts the line of an upright path (a wall, a fence, a hedge) into the short pieces the scene draws in depth order.
 * It knows nothing about styles or maps: a line, its widths, and how the style wants to be cut.
 */

/** Neighbouring pieces overlap by this much (map px) so the antialiased ends leave no seam. */
export const SEAM = 1.5;
/** A piece never travels more than about this far up or down the map, which keeps its depth order close to the truth. */
export const DEPTH_SPAN = 36;
export const MAX_PIECES = 600;

export interface Cut {
  /** Position of the piece along the line. */
  index: number;
  points: Vec2[];
  widths: number[];
  info: PathPieceInfo;
  /** Depth: the y of the piece's back end. A symbol with a larger y is drawn over the piece. */
  y: number;
  /** Everything the piece can paint, including what it raises above its line. */
  bounds: Rect;
}

export interface CutOptions {
  /** How long a piece should be, about (`PathStyleDef.piece`). */
  piece: number;
  /** How far the style rises above its line (`PathStyleDef.rise`). */
  rise: number;
  /** The width of the path: pieces paint this far to the side of the line. */
  width: number;
}

/** Index of the segment `[cum[i], cum[i + 1]]` that contains the distance `d`. */
function segmentAt(cum: readonly number[], d: number): number {
  let lo = 0;
  let hi = cum.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cum[mid]! <= d) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function sliceAt(points: readonly Vec2[], widths: readonly number[], cum: readonly number[], d: number) {
  const i = segmentAt(cum, d);
  const span = cum[i + 1]! - cum[i]!;
  const t = span > 0 ? Math.min(1, Math.max(0, (d - cum[i]!) / span)) : 0;
  const a = points[i]!;
  const b = points[i + 1]!;
  return {
    i,
    point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as Vec2,
    width: widths[i]! + (widths[i + 1]! - widths[i]!) * t,
  };
}

/**
 * The pieces of a line, of equal length, in order. There are enough of them that none is much longer than `piece`
 * or travels much more than `DEPTH_SPAN` up or down the map.
 */
export function cutLine(points: readonly Vec2[], widths: readonly number[], options: CutOptions): Cut[] {
  const n = points.length;
  if (n < 2) return [];
  const cum: number[] = [0];
  let travelY = 0;
  for (let i = 1; i < n; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    cum.push(cum[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
    travelY += Math.abs(b[1] - a[1]);
  }
  const total = cum[n - 1]!;
  if (!(total > 0)) return [];
  const count = Math.min(MAX_PIECES, Math.max(1, Math.round(total / options.piece), Math.ceil(travelY / DEPTH_SPAN)));
  const step = total / count;
  const pad = options.width + 6;
  const cuts: Cut[] = [];
  for (let k = 0; k < count; k++) {
    const from = k === 0 ? 0 : k * step - SEAM;
    const to = k === count - 1 ? total : (k + 1) * step + SEAM;
    const start = sliceAt(points, widths, cum, from);
    const end = sliceAt(points, widths, cum, to);
    const pts: Vec2[] = [start.point];
    const ws: number[] = [start.width];
    for (let j = start.i + 1; j <= end.i; j++) {
      if (cum[j]! > from + 1e-6 && cum[j]! < to - 1e-6) {
        pts.push(points[j]!);
        ws.push(widths[j]!);
      }
    }
    pts.push(end.point);
    ws.push(end.width);
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of pts) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
    cuts.push({
      index: k,
      points: pts,
      widths: ws,
      info: { offset: from, length: to - from, start: k * step, end: k === count - 1 ? total : (k + 1) * step, total, first: k === 0, last: k === count - 1 },
      y: y0,
      bounds: { x0: x0 - pad, y0: y0 - pad - options.rise, x1: x1 + pad, y1: y1 + pad },
    });
  }
  return cuts;
}
