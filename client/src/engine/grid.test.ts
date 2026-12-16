import { describe, expect, it } from 'vitest';
import { createDocument } from '../model/document';
import { updateSettings } from '../model/ops';
import type { GridKind, Point } from '../model/types';
import { drawGrid, forEachHex, hexCentre, hexEdges, hexRadius, MIN_HEX_CELL_PX } from './grid';
import type { HexKind } from './grid';

const KINDS: HexKind[] = ['hex-flat', 'hex-pointy'];
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The six centres around a cell, found by the column and row steps of the grid. */
function neighbours(kind: HexKind, col: number, row: number): Array<[number, number]> {
  const odd = (n: number) => Math.abs(n % 2) === 1;
  if (kind === 'hex-flat') {
    const shift = odd(col) ? 1 : 0;
    return [[col, row - 1], [col, row + 1], [col - 1, row - 1 + shift], [col - 1, row + shift], [col + 1, row - 1 + shift], [col + 1, row + shift]];
  }
  const shift = odd(row) ? 1 : 0;
  return [[col - 1, row], [col + 1, row], [col - 1 + shift, row - 1], [col + shift, row - 1], [col - 1 + shift, row + 1], [col + shift, row + 1]];
}

describe('hexagon geometry', () => {
  it('has a radius that makes opposite sides exactly one cell apart', () => {
    expect(hexRadius(100) * Math.sqrt(3)).toBeCloseTo(100, 9);
  });

  it.each(KINDS)('puts every neighbour of a %s cell one size away', (kind) => {
    for (const [col, row] of [[3, 4], [4, 3], [0, 0], [5, 5]] as const) {
      const here = hexCentre(kind, 90, col, row);
      for (const [c, r] of neighbours(kind, col, row)) expect(dist(here, hexCentre(kind, 90, c, r))).toBeCloseTo(90, 6);
    }
  });

  it.each(KINDS)('lets the first %s cell touch the top-left corner of the map', (kind) => {
    const [cx, cy] = hexCentre(kind, 120, 0, 0);
    const corners = hexEdges(kind, 120);
    const all = [
      ...corners,
      // The edges the cell does not draw itself are mirrored through its centre.
      ...corners.map(([x, y]): Point => [-x, -y]),
    ];
    expect(Math.min(...all.map(([x]) => cx + x))).toBeCloseTo(0, 6);
    expect(Math.min(...all.map(([, y]) => cy + y))).toBeCloseTo(0, 6);
  });

  it.each(KINDS)('draws every %s edge exactly once', (kind) => {
    const key = (a: Point, b: Point) => {
      const p = `${a[0].toFixed(3)},${a[1].toFixed(3)}`;
      const q = `${b[0].toFixed(3)},${b[1].toFixed(3)}`;
      return p < q ? `${p}|${q}` : `${q}|${p}`;
    };
    const seen = new Set<string>();
    let drawn = 0;
    const [a, b, c, d] = hexEdges(kind, 100);
    forEachHex(kind, 100, { x0: 0, y0: 0, x1: 1500, y1: 1500 }, (cx, cy) => {
      const corner = (p: Point): Point => [cx + p[0], cy + p[1]];
      for (const [from, to] of [[a, b], [b, c], [c, d]] as const) {
        seen.add(key(corner(from), corner(to)));
        drawn += 1;
      }
    });
    expect(seen.size).toBe(drawn);
  });

  it.each(KINDS)('visits every cell that reaches into the area for %s', (kind) => {
    const size = 80;
    const rect = { x0: 300, y0: 200, x1: 640, y1: 520 };
    const visited = new Set<string>();
    forEachHex(kind, size, rect, (cx, cy) => visited.add(`${cx.toFixed(3)},${cy.toFixed(3)}`));
    const r = hexRadius(size);
    // Walk a wide block of cells; each one close enough to the area has to have been visited.
    for (let col = -2; col < 30; col++) {
      for (let row = -2; row < 30; row++) {
        const [cx, cy] = hexCentre(kind, size, col, row);
        const near = cx > rect.x0 - r && cx < rect.x1 + r && cy > rect.y0 - r && cy < rect.y1 + r;
        if (near) expect(visited.has(`${cx.toFixed(3)},${cy.toFixed(3)}`)).toBe(true);
      }
    }
  });
});

/** A canvas stand-in that only counts what a grid asks of it. */
function recorder() {
  const calls = { move: 0, line: 0, stroke: 0, clip: 0 };
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip: () => void (calls.clip += 1),
    moveTo: () => void (calls.move += 1),
    lineTo: () => void (calls.line += 1),
    stroke: () => void (calls.stroke += 1),
    lineWidth: 1,
    strokeStyle: '',
  };
  return { calls, ctx: ctx as unknown as CanvasRenderingContext2D };
}

const docWith = (gridKind: GridKind, gridSize: number, width = 1000, height = 800) =>
  updateSettings(createDocument({ id: 'grid', width, height, seed: 1 }), { grid: true, gridKind, gridSize });

describe('drawGrid', () => {
  const view = { x0: 0, y0: 0, x1: 1000, y1: 800 };

  it('draws a square grid as plain lines', () => {
    const { ctx, calls } = recorder();
    drawGrid(ctx, docWith('square', 100), view, 1);
    expect(calls.move).toBe(11 + 9);
    expect(calls.line).toBe(11 + 9);
    expect(calls.stroke).toBe(2);
    expect(calls.clip).toBe(0);
  });

  it('keeps square grids even when the lines are very close together', () => {
    const { ctx, calls } = recorder();
    drawGrid(ctx, docWith('square', 10), view, 0.1);
    expect(calls.stroke).toBe(2);
  });

  it.each(KINDS)('draws a %s grid as three edges per cell, in one path', (kind) => {
    const { ctx, calls } = recorder();
    drawGrid(ctx, docWith(kind, 100), view, 1);
    expect(calls.stroke).toBe(2);
    expect(calls.clip).toBe(1);
    expect(calls.line).toBe(calls.move * 3);
    expect(calls.move).toBeGreaterThan(50);
  });

  it.each(KINDS)('leaves a %s grid out once its cells would be smaller than a few pixels', (kind) => {
    const { ctx, calls } = recorder();
    drawGrid(ctx, docWith(kind, 100), view, (MIN_HEX_CELL_PX - 1) / 100);
    expect(calls.stroke).toBe(0);
  });

  it('draws nothing for an area that is outside the map', () => {
    const { ctx, calls } = recorder();
    drawGrid(ctx, docWith('hex-flat', 100), { x0: 2000, y0: 2000, x1: 3000, y1: 3000 }, 1);
    expect(calls.stroke).toBe(0);
  });

  it('only visits the cells in view, however large the map is', () => {
    const { ctx, calls } = recorder();
    drawGrid(ctx, docWith('hex-pointy', 100, 16000, 16000), { x0: 8000, y0: 8000, x1: 8800, y1: 8600 }, 1);
    expect(calls.move).toBeLessThan(200);
  });
});
