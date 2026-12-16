import { COARSE, centreOf } from './coarse';
import type { Coarse } from './coarse';
import { labelComponents } from './components';

/** A patch of the planning grid that a feature of the land fills (a range, a wood, a desert), with its middle and the way it lies. */
export interface Blob {
  cells: number[];
  /** Middle of the patch in px. */
  x: number;
  y: number;
  /** The smallest upright rectangle around its cells, in px. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Direction of its long axis in radians, between -π/2 and π/2. */
  angle: number;
  /** Length along that axis and width across it in px, of the rectangle that spreads as much as the patch does. */
  length: number;
  breadth: number;
}

/** The patches of cells where `mask` is 1 that have at least `minCells` cells, the biggest first. */
export function findBlobs(coarse: Coarse, mask: Uint8Array, minCells: number): Blob[] {
  const { cols, rows } = coarse;
  const { label, count, area, value } = labelComponents(mask, cols, rows);
  const groups: number[][] = Array.from({ length: count }, () => []);
  for (let c = 0; c < label.length; c++) {
    const id = label[c]!;
    if (value[id] === 1 && area[id]! >= minCells) groups[id]!.push(c);
  }
  const blobs: Blob[] = [];
  for (const cells of groups) {
    if (cells.length === 0) continue;
    let sx = 0;
    let sy = 0;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const c of cells) {
      const i = c % cols;
      const j = Math.floor(c / cols);
      sx += centreOf(i);
      sy += centreOf(j);
      left = Math.min(left, i * COARSE);
      top = Math.min(top, j * COARSE);
      right = Math.max(right, (i + 1) * COARSE);
      bottom = Math.max(bottom, (j + 1) * COARSE);
    }
    const x = sx / cells.length;
    const y = sy / cells.length;
    let xx = 0;
    let yy = 0;
    let xy = 0;
    for (const c of cells) {
      const dx = centreOf(c % cols) - x;
      const dy = centreOf(Math.floor(c / cols)) - y;
      xx += dx * dx;
      yy += dy * dy;
      xy += dx * dy;
    }
    // A single cell has the spread of its own square, so that a one-cell patch is not a point.
    const spread = (COARSE * COARSE) / 12;
    xx = xx / cells.length + spread;
    yy = yy / cells.length + spread;
    xy /= cells.length;
    const mean = (xx + yy) / 2;
    const gap = Math.hypot((xx - yy) / 2, xy);
    blobs.push({
      cells,
      x,
      y,
      left,
      top,
      right,
      bottom,
      angle: 0.5 * Math.atan2(2 * xy, xx - yy),
      length: Math.sqrt(12 * (mean + gap)),
      breadth: Math.sqrt(12 * Math.max(0, mean - gap)),
    });
  }
  return blobs.sort((a, b) => b.cells.length - a.cells.length || a.x - b.x || a.y - b.y);
}
