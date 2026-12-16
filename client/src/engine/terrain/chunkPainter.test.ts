import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTerrainLayer, paintStroke, withTerrainId } from '../../model/terrainLayer';
import { CELL } from '../../model/types';
import type { Rect, TerrainLayer } from '../../model/types';
import { CHUNK, createJob, fieldRect, paintRows } from './chunkPainter';
import type { ChunkTerrain, PaintJob, PaintStyle } from './chunkPainter';
import { computeFields, FIELD_REACH, terrainValuesIn } from './fields';
import type { TileData } from './tiles';

beforeAll(() => {
  // Node has no ImageData; the painter only needs its size and its data.
  vi.stubGlobal(
    'ImageData',
    class {
      readonly data: Uint8ClampedArray;
      readonly width: number;
      readonly height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
        this.data = new Uint8ClampedArray(width * height * 4);
      }
    },
  );
});

afterAll(() => vi.unstubAllGlobals());

const STYLE: PaintStyle = {
  deep: [24, 52, 96],
  mid: [48, 110, 150],
  shallow: [120, 190, 200],
  ripple: [220, 240, 240],
  shadow: [10, 24, 48],
  ink: [50, 38, 28],
  mottle: 0.1,
  inkWidth: 1.4,
  innerShade: 0.3,
  jitter: 4,
  beaches: true,
  shallows: true,
  off: Array.from({ length: 16 }, (_, i) => i * 37.31),
};

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

/** A wrapping tile of coloured noise, `res` bitmap px per map px. */
function texture(seed: number, res: number): TileData {
  const rand = lcg(seed);
  const size = 24;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = 40 + rand() * 160;
    data[i * 4 + 1] = 40 + rand() * 160;
    data[i * 4 + 2] = 40 + rand() * 160;
    data[i * 4 + 3] = 255;
  }
  return { data, width: size, height: size, res };
}

/**
 * 1100 x 900 px (275 x 225 cells, 5 x 4 chunks, the last of each row and column only partly on the map): three terrains,
 * a lake, thin rough strokes, and land that runs off the right and the bottom edge.
 */
function makeMap(): TerrainLayer {
  let layer = createTerrainLayer(1100, 900);
  const stroke = (id: string, points: [number, number][], radius: number, roughness: number, seed: number, mode: 'paint' | 'erase' = 'paint') => {
    const t = withTerrainId(layer, id);
    layer = t.layer;
    paintStroke(layer, { points, radius, value: t.value, mode, roughness, seed });
  };
  stroke('grass', [[250, 250]], 300, 0.7, 1);
  stroke('sand', [[700, 450]], 260, 0.8, 2);
  stroke('snow', [[950, 750]], 200, 0.5, 3);
  stroke('grass', [[100, 800], [300, 850], [520, 790], [640, 860]], 22, 1, 4);
  stroke('grass', [[250, 250]], 70, 0.6, 5, 'erase');
  return layer;
}

const CHUNK_CELLS = CHUNK / CELL;

/** The terrain values the renderer finds around a chunk. */
function nearby(layer: TerrainLayer, cx: number, cy: number): number[] {
  return terrainValuesIn(layer, {
    x0: Math.max(0, cx * CHUNK_CELLS - FIELD_REACH),
    y0: Math.max(0, cy * CHUNK_CELLS - FIELD_REACH),
    x1: Math.min(layer.cols, (cx + 1) * CHUNK_CELLS + FIELD_REACH),
    y1: Math.min(layer.rows, (cy + 1) * CHUNK_CELLS + FIELD_REACH),
  });
}

const grow = (rect: Rect, by: number, layer: TerrainLayer): Rect => ({
  x0: Math.max(0, rect.x0 - by),
  y0: Math.max(0, rect.y0 - by),
  x1: Math.min(layer.cols, rect.x1 + by),
  y1: Math.min(layer.rows, rect.y1 + by),
});

const wholeMap = (layer: TerrainLayer): Rect => ({ x0: 0, y0: 0, x1: layer.cols, y1: layer.rows });

/** A job for a chunk, fed with fields computed for `window`; `res` is the resolution of its textures. */
function jobFor(layer: TerrainLayer, cx: number, cy: number, level: number, window: Rect, res = level): PaintJob {
  const values = nearby(layer, cx, cy);
  const fields = computeFields(layer, window, values.length > 1 ? values : []);
  const terrains: ChunkTerrain[] = (values.length ? values : [1]).map((v) => ({
    weights: fields.weights.get(v) ?? new Uint8Array(0),
    tile: texture(v, res),
    beach: v !== 3,
  }));
  return createJob(fields, terrains, texture(9, res), cx, cy, level);
}

/** Paints all rows, or only `rows` (the rest of the picture stays empty in both pictures that get compared). */
function paint(job: PaintJob, rows?: number[]): Uint8ClampedArray {
  if (rows) {
    for (const r of rows) {
      job.row = r;
      paintRows(job, STYLE, 1);
    }
  } else {
    expect(paintRows(job, STYLE, job.n)).toBe(true);
  }
  return job.img.data;
}

function firstDifference(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  if (a.length !== b.length) return 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return i;
  return -1;
}

/** Chunks in the corners, along the edges (partly outside the map) and in the middle of the map. */
const CHUNKS: [number, number][] = [[0, 0], [1, 0], [4, 0], [0, 3], [4, 3], [2, 1], [1, 2], [3, 2]];

describe('fieldRect', () => {
  it('takes the cells of the chunk and three more on every side', () => {
    expect(fieldRect(1, 1, 275, 225)).toEqual({ x0: 61, y0: 61, x1: 131, y1: 131 });
  });

  it('stops at the edges of the map', () => {
    expect(fieldRect(0, 0, 275, 225)).toEqual({ x0: 0, y0: 0, x1: 67, y1: 67 });
    expect(fieldRect(4, 3, 275, 225)).toEqual({ x0: 253, y0: 189, x1: 275, y1: 225 });
    expect(fieldRect(0, 0, 10, 5)).toEqual({ x0: 0, y0: 0, x1: 10, y1: 5 });
  });
});

describe('paintRows', () => {
  it('works through the chunk a few rows at a time', () => {
    const layer = makeMap();
    const job = jobFor(layer, 1, 1, 0.0625, fieldRect(1, 1, layer.cols, layer.rows));
    expect(job.n).toBe(16);
    expect(paintRows(job, STYLE, 10)).toBe(false);
    expect(job.row).toBe(10);
    expect(paintRows(job, STYLE, 10)).toBe(true);
    expect(job.row).toBe(16);
  });
});

describe('painting a chunk from a window of fields', () => {
  const layer = makeMap();

  it('is done on a map with chunks of one terrain and of several', () => {
    const counts = new Set(CHUNKS.map(([cx, cy]) => nearby(layer, cx, cy).length));
    expect(counts.has(1)).toBe(true);
    expect([...counts].some((k) => k > 1)).toBe(true);
  });

  it('gives the same picture from the window it needs as from one with a wide margin, at the coarse levels', () => {
    for (const level of [0.0625, 0.125, 0.25, 0.5]) {
      for (const [cx, cy] of CHUNKS) {
        const tight = paint(jobFor(layer, cx, cy, level, fieldRect(cx, cy, layer.cols, layer.rows)));
        const wide = paint(jobFor(layer, cx, cy, level, grow(fieldRect(cx, cy, layer.cols, layer.rows), 24, layer)));
        expect(firstDifference(tight, wide), `chunk ${cx},${cy} at ${level}`).toBe(-1);
      }
    }
  });

  it('gives the same picture from the window it needs as from the whole map', () => {
    for (const level of [0.0625, 0.25]) {
      for (const [cx, cy] of CHUNKS) {
        const tight = paint(jobFor(layer, cx, cy, level, fieldRect(cx, cy, layer.cols, layer.rows)));
        const whole = paint(jobFor(layer, cx, cy, level, wholeMap(layer)));
        expect(firstDifference(tight, whole), `chunk ${cx},${cy} at ${level}`).toBe(-1);
      }
    }
  });

  it('gives the same picture along every edge of the chunk at the fine levels', () => {
    for (const level of [1, 2, 4]) {
      const n = CHUNK * level;
      const rows = [0, 1, 2, Math.floor(n / 2), n - 3, n - 2, n - 1];
      for (const [cx, cy] of [[0, 0], [4, 3], [2, 1], [1, 2]] as const) {
        const tight = paint(jobFor(layer, cx, cy, level, fieldRect(cx, cy, layer.cols, layer.rows)), rows);
        const wide = paint(jobFor(layer, cx, cy, level, grow(fieldRect(cx, cy, layer.cols, layer.rows), 24, layer)), rows);
        expect(firstDifference(tight, wide), `chunk ${cx},${cy} at ${level}`).toBe(-1);
      }
    }
  });

  it('does so with textures sampled bilinearly too', () => {
    for (const level of [0.25, 0.5]) {
      for (const [cx, cy] of [[0, 0], [4, 3], [2, 1]] as const) {
        const tight = paint(jobFor(layer, cx, cy, level, fieldRect(cx, cy, layer.cols, layer.rows), level / 2));
        const wide = paint(jobFor(layer, cx, cy, level, grow(fieldRect(cx, cy, layer.cols, layer.rows), 24, layer), level / 2));
        expect(firstDifference(tight, wide), `chunk ${cx},${cy} at ${level}`).toBe(-1);
      }
    }
  });

  it('would notice a window that is too small', () => {
    const [cx, cy] = [2, 1];
    const own = { x0: cx * CHUNK_CELLS, y0: cy * CHUNK_CELLS, x1: (cx + 1) * CHUNK_CELLS, y1: (cy + 1) * CHUNK_CELLS };
    const small = paint(jobFor(layer, cx, cy, 0.5, own));
    const right = paint(jobFor(layer, cx, cy, 0.5, fieldRect(cx, cy, layer.cols, layer.rows)));
    expect(firstDifference(small, right)).toBeGreaterThanOrEqual(0);
  });
});
