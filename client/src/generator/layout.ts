import { boxesOverlap } from './footprint';
import type { Box } from './footprint';

/** What is already standing on the map, found quickly by area, so that a new name or town can be put where it is free. */

/** Boxes are filed in a grid of squares this big. */
const BUCKET = 128;

/** Half the width and height of the smallest upright rectangle that holds the box. */
function reach(box: Box): [number, number] {
  const c = Math.abs(Math.cos(box.rotation));
  const s = Math.abs(Math.sin(box.rotation));
  return [c * box.halfW + s * box.halfH, s * box.halfW + c * box.halfH];
}

export class Layout {
  private readonly cols: number;
  private readonly rows: number;
  /** Symbols and names, and the squares along rivers and roads, which a big name may be written across. */
  private readonly buckets: Box[][];
  private readonly lines: Box[][];
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.cols = Math.ceil(width / BUCKET);
    this.rows = Math.ceil(height / BUCKET);
    this.buckets = Array.from({ length: this.cols * this.rows }, () => []);
    this.lines = Array.from({ length: this.cols * this.rows }, () => []);
  }

  private span(box: Box, gap: number): [number, number, number, number] {
    const [rx, ry] = reach(box);
    return [
      Math.max(0, Math.floor((box.cx - rx - gap) / BUCKET)),
      Math.min(this.cols - 1, Math.floor((box.cx + rx + gap) / BUCKET)),
      Math.max(0, Math.floor((box.cy - ry - gap) / BUCKET)),
      Math.min(this.rows - 1, Math.floor((box.cy + ry + gap) / BUCKET)),
    ];
  }

  add(box: Box, line = false): void {
    const [i0, i1, j0, j1] = this.span(box, 0);
    const where = line ? this.lines : this.buckets;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) where[j * this.cols + i]!.push(box);
  }

  /** Does the box overlap something, or come closer than `gap` px to it? Rivers and roads count unless `crossLines`. */
  hits(box: Box, gap = 0, crossLines = false): boolean {
    const [i0, i1, j0, j1] = this.span(box, gap);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        for (const other of this.buckets[j * this.cols + i]!) if (boxesOverlap(box, other, gap)) return true;
        if (crossLines) continue;
        for (const other of this.lines[j * this.cols + i]!) if (boxesOverlap(box, other, gap)) return true;
      }
    }
    return false;
  }

  /** Does the box lie within the map, at least `margin` px from its edges? */
  holds(box: Box, margin: number): boolean {
    const [rx, ry] = reach(box);
    return box.cx - rx >= margin && box.cy - ry >= margin && box.cx + rx <= this.width - margin && box.cy + ry <= this.height - margin;
  }
}

/** The share of the points over a box, one every `step` px, that satisfy `test`. */
export function share(box: Box, step: number, test: (x: number, y: number) => boolean): number {
  const cos = Math.cos(box.rotation);
  const sin = Math.sin(box.rotation);
  const nu = Math.max(1, Math.round((box.halfW * 2) / step));
  const nv = Math.max(1, Math.round((box.halfH * 2) / step));
  let passed = 0;
  for (let b = 0; b < nv; b++) {
    const v = -box.halfH + ((b + 0.5) / nv) * box.halfH * 2;
    for (let a = 0; a < nu; a++) {
      const u = -box.halfW + ((a + 0.5) / nu) * box.halfW * 2;
      if (test(box.cx + u * cos - v * sin, box.cy + u * sin + v * cos)) passed++;
    }
  }
  return passed / (nu * nv);
}
