import { describe, expect, it } from 'vitest';
import { createTerrainLayer, fillTerrain, paintStroke, withTerrainId } from '../../model/terrainLayer';
import type { Rect, TerrainLayer } from '../../model/types';
import { BLUR, computeFields, FIELD_REACH, terrainValuesIn } from './fields';
import type { BlurSpec, CellGrid, FieldWindow } from './fields';

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

/** Round blobs of up to `terrains` terrain values (some of them sea) on a map with a few stray cells. */
function randomMap(seed: number, cols: number, rows: number, terrains: number): CellGrid {
  const rand = lcg(seed);
  const data = new Uint8Array(cols * rows);
  for (let blob = 0, n = 6 + Math.floor(rand() * 8); blob < n; blob++) {
    const [cx, cy, radius] = [rand() * cols, rand() * rows, 3 + rand() * 22];
    const value = rand() < 0.2 ? 0 : 1 + Math.floor(rand() * terrains);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) if ((x - cx) ** 2 + (y - cy) ** 2 < radius ** 2) data[y * cols + x] = value;
    }
  }
  for (let i = 0, n = Math.floor(cols * rows * 0.02); i < n; i++) data[Math.floor(rand() * data.length)] = Math.floor(rand() * (terrains + 1));
  return { cols, rows, data };
}

const clamp = (v: number, n: number) => Math.min(n - 1, Math.max(0, v));
const land = (v: number) => v !== 0;

const kernels = new Map<BlurSpec, number[]>();

/** What `passes` box blurs of the same width add up to along one axis: a triangle for two passes. */
function kernelOf(spec: BlurSpec): number[] {
  let kernel = kernels.get(spec);
  if (!kernel) {
    kernel = [1];
    for (let p = 0; p < spec.passes; p++) {
      const next = new Array<number>(kernel.length + 2 * spec.radius).fill(0);
      kernel.forEach((k, i) => {
        for (let d = 0; d <= 2 * spec.radius; d++) next[i + d]! += k;
      });
      kernel = next;
    }
    kernels.set(spec, kernel);
  }
  return kernel;
}

/**
 * The blur written down as what it is: the sum of the mask over a square around the cell, weighted by the kernel of the
 * blur, with the cells past the map edge repeating the edge cells, and rounded half up. It shares nothing with the running
 * sums and windows of the implementation.
 */
function referenceField(grid: CellGrid, mask: (v: number) => boolean, spec: BlurSpec, x: number, y: number): number {
  const kernel = kernelOf(spec);
  const reach = (kernel.length - 1) / 2;
  let sum = 0;
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      if (mask(grid.data[clamp(y + dy, grid.rows) * grid.cols + clamp(x + dx, grid.cols)]!)) sum += kernel[dy + reach]! * kernel[dx + reach]!;
    }
  }
  const total = (2 * spec.radius + 1) ** (2 * spec.passes);
  return Math.floor((2 * 255 * sum + total) / (2 * total));
}

/** Coast, mid, big and the weight of every terrain of `values` at a cell of the map, as the window has them. */
function cellOf(f: FieldWindow, values: readonly number[], x: number, y: number): number[] {
  const i = (y - f.y0) * f.width + (x - f.x0);
  return [f.coast[i]!, f.mid[i]!, f.big[i]!, ...values.map((v) => f.weights.get(v)![i]!)];
}

/** The same numbers according to the brute force blur of the whole map. */
function referenceCell(grid: CellGrid, values: readonly number[], x: number, y: number): number[] {
  return [
    referenceField(grid, land, BLUR.coast, x, y),
    referenceField(grid, land, BLUR.mid, x, y),
    referenceField(grid, land, BLUR.big, x, y),
    ...values.map((v) => referenceField(grid, (c) => c === v, BLUR.weight, x, y)),
  ];
}

/** The first cells of `rect` where two sources disagree, as text (empty when they agree everywhere). */
function disagreements(rect: Rect, got: (x: number, y: number) => number[], want: (x: number, y: number) => number[]): string[] {
  const found: string[] = [];
  for (let y = rect.y0; y < rect.y1; y++) {
    for (let x = rect.x0; x < rect.x1; x++) {
      const [g, w] = [got(x, y), want(x, y)];
      if (g.some((v, i) => v !== w[i])) found.push(`${x},${y}: got ${g.join(' ')}, want ${w.join(' ')}`);
      if (found.length >= 5) return found;
    }
  }
  return found;
}

function expectMatchesReference(grid: CellGrid, rect: Rect, values: readonly number[]) {
  const f = computeFields(grid, rect, values);
  expect([f.x0, f.y0, f.width, f.height]).toEqual([rect.x0, rect.y0, rect.x1 - rect.x0, rect.y1 - rect.y0]);
  expect(disagreements(rect, (x, y) => cellOf(f, values, x, y), (x, y) => referenceCell(grid, values, x, y)), JSON.stringify(rect)).toEqual([]);
}

/** The whole map as one window. */
const whole = (grid: CellGrid, values: readonly number[] = []) => computeFields(grid, { x0: 0, y0: 0, x1: grid.cols, y1: grid.rows }, values);

describe('computeFields', () => {
  it('equals the brute force blur of the whole map, for the whole map as one window', () => {
    for (const seed of [1, 2, 3]) {
      const grid = randomMap(seed, 60, 45, 3 + (seed % 3));
      const rect = { x0: 0, y0: 0, x1: grid.cols, y1: grid.rows };
      expectMatchesReference(grid, rect, terrainValuesIn(grid, rect));
    }
  });

  it('equals the brute force blur in windows at the corners, the edges and the middle of the map', () => {
    const grid = randomMap(11, 97, 71, 5);
    const values = [1, 2, 3, 4, 5];
    const [w, h] = [11, 9];
    for (const y of [0, 31, grid.rows - h]) {
      for (const x of [0, 43, grid.cols - w]) expectMatchesReference(grid, { x0: x, y0: y, x1: x + w, y1: y + h }, values);
    }
    // A single cell in two corners, a row along the top edge and a column along the left edge.
    expectMatchesReference(grid, { x0: 0, y0: 0, x1: 1, y1: 1 }, values);
    expectMatchesReference(grid, { x0: grid.cols - 1, y0: grid.rows - 1, x1: grid.cols, y1: grid.rows }, values);
    expectMatchesReference(grid, { x0: 20, y0: 0, x1: 60, y1: 1 }, values);
    expectMatchesReference(grid, { x0: 0, y0: 5, x1: 1, y1: 40 }, values);
  });

  it('equals the brute force blur on maps narrower than the reach', () => {
    for (const [cols, rows] of [[1, 1], [3, 20], [20, 2], [9, 9]] as const) {
      expectMatchesReference(randomMap(cols * 100 + rows, cols, rows, 3), { x0: 0, y0: 0, x1: cols, y1: rows }, [1, 2, 3]);
    }
  });

  it('gives a cell the same value from every window that contains it', () => {
    const grid = randomMap(5, 120, 90, 4);
    const values = [1, 2, 3, 4];
    const rand = lcg(99);
    const small: Rect = { x0: 50, y0: 40, x1: 64, y1: 52 };
    const base = computeFields(grid, small, values);
    for (let round = 0; round < 40; round++) {
      const rect: Rect = {
        x0: Math.max(0, small.x0 - Math.floor(rand() * 40)),
        y0: Math.max(0, small.y0 - Math.floor(rand() * 40)),
        x1: Math.min(grid.cols, small.x1 + Math.floor(rand() * 40)),
        y1: Math.min(grid.rows, small.y1 + Math.floor(rand() * 40)),
      };
      const other = computeFields(grid, rect, values);
      expect(disagreements(small, (x, y) => cellOf(other, values, x, y), (x, y) => cellOf(base, values, x, y)), JSON.stringify(rect)).toEqual([]);
    }
  });

  it('tiles the map without seams: windows side by side agree with the whole map', () => {
    const grid = randomMap(8, 150, 100, 3);
    const values = [1, 2, 3];
    const all = whole(grid, values);
    const step = 37;
    for (let y0 = 0; y0 < grid.rows; y0 += step) {
      for (let x0 = 0; x0 < grid.cols; x0 += step) {
        const rect: Rect = { x0, y0, x1: Math.min(grid.cols, x0 + step), y1: Math.min(grid.rows, y0 + step) };
        const part = computeFields(grid, rect, values);
        expect(disagreements(rect, (x, y) => cellOf(part, values, x, y), (x, y) => cellOf(all, values, x, y)), JSON.stringify(rect)).toEqual([]);
      }
    }
  });

  it('is not disturbed by an earlier, larger window', () => {
    const grid = randomMap(21, 100, 80, 3);
    const rect: Rect = { x0: 10, y0: 10, x1: 20, y1: 20 };
    const before = computeFields(grid, rect, [1, 2, 3]);
    computeFields(grid, { x0: 0, y0: 0, x1: 100, y1: 80 }, [1, 2, 3]);
    expect(computeFields(grid, rect, [1, 2, 3])).toEqual(before);
  });

  it('finds no coast and no weight in an empty sea', () => {
    const f = whole(createTerrainLayer(480, 360), [1]);
    expect([f.width, f.height]).toEqual([120, 90]);
    for (const field of [f.coast, f.mid, f.big, f.weights.get(1)!]) expect(field.every((v) => v === 0)).toBe(true);
  });

  it('does not invent a coast where land runs off the map edge', () => {
    const t = withTerrainId(createTerrainLayer(480, 360), 'grass');
    fillTerrain(t.layer, t.value);
    const f = whole(t.layer, [t.value]);
    for (const field of [f.coast, f.mid, f.big, f.weights.get(t.value)!]) expect(field.every((v) => v === 255)).toBe(true);
  });

  it('knows the blur of open sea and of the inside of a continent without computing it', () => {
    const grid = { cols: 200, rows: 160, data: new Uint8Array(200 * 160).fill(2) };
    const rect = { x0: 80, y0: 60, x1: 144, y1: 124 };
    const inside = computeFields(grid, rect, [2, 3]);
    for (const field of [inside.coast, inside.mid, inside.big, inside.weights.get(2)!]) expect(field.every((v) => v === 255)).toBe(true);
    expect(inside.weights.get(3)!.every((v) => v === 0)).toBe(true);
    grid.data.fill(0);
    const sea = computeFields(grid, rect, [1]);
    for (const field of [sea.coast, sea.mid, sea.big, sea.weights.get(1)!]) expect(field.every((v) => v === 0)).toBe(true);
  });

  it('fades smoothly from the land into the sea', () => {
    const t = withTerrainId(createTerrainLayer(960, 720), 'grass');
    paintStroke(t.layer, { points: [[480, 360]], radius: 100, value: t.value, mode: 'paint', roughness: 0 });
    const f = whole(t.layer); // 240 × 180 cells
    const row = 90 * f.width; // through the middle of the island
    const centre = 120;
    const shore = 145; // first sea cell east of the island
    for (const field of [f.coast, f.mid, f.big]) {
      expect(field[row + centre]).toBe(255);
      expect(field[row + f.width - 1]).toBe(0);
      for (let x = centre; x < f.width - 1; x++) expect(field[row + x + 1]!).toBeLessThanOrEqual(field[row + x]!);
    }
    // The wider the blur, the further it reaches out into the sea.
    expect(f.coast[row + 144]!).toBeGreaterThan(0);
    expect(f.coast[row + 144]!).toBeLessThan(255);
    expect(f.coast[row + shore + 4]!).toBe(0);
    expect(f.mid[row + shore + 8]!).toBe(0);
    expect(f.big[row + shore + 8]!).toBeGreaterThan(0);
    expect(f.big[row + shore + FIELD_REACH + 2]!).toBe(0);
  });

  it('computes the weights of the requested terrains only', () => {
    const grid = randomMap(4, 60, 40, 3);
    expect([...whole(grid, [2]).weights.keys()]).toEqual([2]);
    expect(whole(grid).weights.size).toBe(0);
  });

  it('weighs a terrain by how much of its neighbourhood it fills', () => {
    const a = withTerrainId(createTerrainLayer(480, 360), 'grass');
    const b = withTerrainId(a.layer, 'sand');
    paintStroke(b.layer, { points: [[150, 160]], radius: 90, value: a.value, mode: 'paint', roughness: 0 });
    paintStroke(b.layer, { points: [[360, 200]], radius: 60, value: b.value, mode: 'paint', roughness: 0 });
    const f = whole(b.layer, [a.value, b.value]);
    const cell = (x: number, y: number) => Math.floor(y / 4) * f.width + Math.floor(x / 4);
    expect(f.weights.get(a.value)![cell(150, 160)]).toBe(255);
    expect(f.weights.get(b.value)![cell(150, 160)]).toBe(0);
    expect(f.weights.get(b.value)![cell(360, 200)]).toBe(255);
    expect(f.weights.get(a.value)![cell(360, 200)]).toBe(0);
  });

  it('only changes cells within FIELD_REACH of an edit', () => {
    const t = withTerrainId(createTerrainLayer(480, 360), 'grass');
    paintStroke(t.layer, { points: [[150, 160]], radius: 90, value: t.value, mode: 'paint', roughness: 0 });
    const before = whole(t.layer, [t.value]);
    const edited: TerrainLayer = { ...t.layer, data: t.layer.data.slice() };
    const rect = paintStroke(edited, { points: [[150, 66]], radius: 10, value: t.value, mode: 'paint', roughness: 0 })!;
    const after = whole(edited, [t.value]);
    let changed = 0;
    for (const name of ['coast', 'mid', 'big'] as const) {
      for (let y = 0; y < before.height; y++) {
        for (let x = 0; x < before.width; x++) {
          if (before[name][y * before.width + x] === after[name][y * after.width + x]) continue;
          changed++;
          expect(x).toBeGreaterThanOrEqual(rect.x0 - FIELD_REACH);
          expect(x).toBeLessThan(rect.x1 + FIELD_REACH);
          expect(y).toBeGreaterThanOrEqual(rect.y0 - FIELD_REACH);
          expect(y).toBeLessThan(rect.y1 + FIELD_REACH);
        }
      }
    }
    expect(changed).toBeGreaterThan(0);
  });

  it('reaches further than the widest blur', () => {
    for (const spec of Object.values(BLUR)) expect(FIELD_REACH).toBeGreaterThan(spec.radius * spec.passes);
  });
});

describe('terrainValuesIn', () => {
  it('lists the terrain values of a rectangle, lowest first, without the sea', () => {
    const grid = { cols: 6, rows: 4, data: Uint8Array.from([0, 0, 3, 3, 0, 0, 0, 1, 3, 3, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 2]) };
    expect(terrainValuesIn(grid, { x0: 0, y0: 0, x1: 6, y1: 4 })).toEqual([1, 2, 3, 7]);
    expect(terrainValuesIn(grid, { x0: 0, y0: 0, x1: 2, y1: 1 })).toEqual([]);
    expect(terrainValuesIn(grid, { x0: 1, y0: 1, x1: 4, y1: 2 })).toEqual([1, 3]);
  });
});
