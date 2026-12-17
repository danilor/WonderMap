import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { getTheme, terrains } from '@wondermap/illustrations';
import { setCanvasFactory } from '@wondermap/illustrations/kit';
import { createTerrainLayer, paintStroke, withTerrainId } from '../../model/terrainLayer';
import { DEFAULT_SETTINGS } from '../../model/types';
import type { Rect, TerrainLayer } from '../../model/types';
import { levelIndex, pageSpan } from './chunkLevels';
import { TerrainRenderer } from './TerrainRenderer';
import type { TerrainSource } from './TerrainRenderer';

vi.mock('./tiles', async () => {
  const actual = await vi.importActual<typeof import('./tiles')>('./tiles');
  // Flat grey texture: the art is not what these tests are about, and rendering it needs a browser.
  const data = new Uint8ClampedArray(4 * 4 * 4).fill(130);
  return { ...actual, getTerrainTileData: (_def: unknown, _theme: unknown, res: number) => ({ data, width: 4, height: 4, res }) };
});

interface Put {
  width: number;
  x: number;
  y: number;
  data: Uint8ClampedArray;
}

interface FakeCanvas {
  width: number;
  height: number;
  puts: Put[];
  /** The options of every `getContext` call. */
  options: unknown[];
}

/** Pictures up to this wide are kept for comparison; the big ones would only fill the memory. */
const KEPT_WIDTH = 64;

beforeAll(() => {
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
  setCanvasFactory((width, height) => {
    const canvas: FakeCanvas & { getContext: (type: string, options?: unknown) => unknown } = {
      width,
      height,
      puts: [],
      options: [],
      getContext: (_type, options) => {
        canvas.options.push(options);
        return {
          putImageData: (img: ImageData, x: number, y: number) =>
            canvas.puts.push({ width: img.width, x, y, data: img.width <= KEPT_WIDTH ? img.data.slice() : new Uint8ClampedArray(0) }),
        };
      },
    };
    return canvas as unknown as HTMLCanvasElement;
  });
});

afterAll(() => vi.unstubAllGlobals());

const theme = getTheme('wonder');
const [GRASS, SNOW] = [terrains[0]!.id, terrains[1]!.id];

function makeSource(width: number, height: number, seed = 7): TerrainSource {
  let layer: TerrainLayer = createTerrainLayer(width, height);
  const grass = withTerrainId(layer, GRASS);
  layer = grass.layer;
  const snow = withTerrainId(layer, SNOW);
  layer = snow.layer;
  paintStroke(layer, { points: [[width * 0.2, height * 0.3], [width * 0.6, height * 0.4]], radius: 90, value: grass.value, mode: 'paint', seed: 1 });
  paintStroke(layer, { points: [[width * 0.5, height * 0.3], [width * 0.8, height * 0.7]], radius: 60, value: snow.value, mode: 'paint', seed: 2 });
  return { layer, settings: { ...DEFAULT_SETTINGS }, theme, seed };
}

/** One `drawImage` call: the part of a canvas (s) and the screen area it went to. */
interface Drawn {
  canvas: FakeCanvas;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A context that records the pictures it is asked to draw, with the view transform `scale`, `e`, `f` (and a skew, to rotate it). */
function fakeView(scale: number, e = 0, f = 0, skew = 0) {
  const drawn: Drawn[] = [];
  const ctx = {
    getTransform: () => ({ a: scale, b: skew, c: 0, d: scale, e, f }),
    save: () => {},
    restore: () => {},
    setTransform: () => {},
    drawImage: (canvas: FakeCanvas, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number) =>
      drawn.push({ canvas, sx, sy, sw, sh, x, y, w, h }),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, drawn };
}

function everything(width: number, height: number): Rect {
  return { x0: 0, y0: 0, x1: width, y1: height };
}

/** Paints until nothing is waiting. */
function settle(renderer: TerrainRenderer): void {
  for (let i = 0; i < 10_000; i++) if (!renderer.pump(1000)) return;
  throw new Error('the renderer never ran out of work');
}

describe('TerrainRenderer', () => {
  it('has nothing to do, and draws nothing, before it is synced', () => {
    const renderer = new TerrainRenderer();
    const { ctx, drawn } = fakeView(1);
    expect(renderer.draw(ctx, everything(500, 500), 1)).toBe(0);
    expect(renderer.pump(10)).toBe(false);
    expect(drawn).toHaveLength(0);
  });

  it('paints only what the view shows, and reports when it is done', () => {
    const src = makeSource(1100, 900);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const { ctx, drawn } = fakeView(0.25);
    const corner: Rect = { x0: 0, y0: 0, x1: 300, y1: 300 };
    expect(renderer.draw(ctx, corner, 0.25)).toBe(4);
    expect(drawn).toHaveLength(0);
    expect(renderer.pump(0)).toBe(true);
    expect(renderer.revision).toBe(0);
    settle(renderer);
    expect(renderer.revision).toBe(4);
    drawn.length = 0;
    expect(renderer.draw(ctx, corner, 0.25)).toBe(0);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]).toMatchObject({ sx: 0, sy: 0, sw: 128, sh: 128, x: 0, y: 0, w: 128, h: 128 });
    expect(renderer.pump(100)).toBe(false);
  });

  it('keeps its pages in software canvases, which stay cheap to draw from in any number', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(1100, 900));
    const { ctx, drawn } = fakeView(0.25);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    settle(renderer);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    const page = drawn[0]!.canvas;
    expect(page.options.length).toBeGreaterThan(0);
    for (const options of page.options) expect(options).toEqual({ willReadFrequently: true });
  });

  it('keeps the pictures of neighbouring chunks side by side in one page canvas', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(1100, 900));
    const { ctx, drawn } = fakeView(0.25);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    settle(renderer);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    expect(drawn).toHaveLength(1);
    const page = drawn[0]!.canvas;
    expect([page.width, page.height]).toEqual([512, 512]);
    const slots = page.puts.map((p) => [p.x, p.y]).sort((a, b) => a[1]! - b[1]! || a[0]! - b[0]!);
    const expected: number[][] = [];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) expected.push([col * 64, row * 64]);
    expect(slots).toEqual(expected);
  });

  it('draws only the part of a page the view shows', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(1100, 900));
    const { ctx, drawn } = fakeView(0.25);
    const inside: Rect = { x0: 300, y0: 300, x1: 400, y1: 400 };
    expect(renderer.draw(ctx, inside, 0.25)).toBe(1);
    settle(renderer);
    renderer.draw(ctx, inside, 0.25);
    expect(drawn).toEqual([expect.objectContaining({ sx: 64, sy: 64, sw: 64, sh: 64, x: 64, y: 64, w: 64, h: 64 })]);
  });

  it('draws the pages on whole pixels that meet exactly, at any zoom and offset', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(5000, 2600));
    const [nx, ny] = [20, 11];
    for (const [scale, e, f] of [[0.25, 10.37, 4.91], [0.3, -12.5, 7.77], [0.1, 0.5, 0.5]] as const) {
      const span = pageSpan(levelIndex(scale));
      const [across, down] = [Math.ceil(nx / span), Math.ceil(ny / span)];
      const { ctx, drawn } = fakeView(scale, e, f);
      renderer.draw(ctx, everything(5000, 2600), scale);
      settle(renderer);
      drawn.length = 0;
      expect(renderer.draw(ctx, everything(5000, 2600), scale)).toBe(0);
      expect(across * down).toBeGreaterThan(1);
      expect(drawn).toHaveLength(across * down);
      for (const d of drawn) for (const v of [d.x, d.y, d.w, d.h]) expect(Number.isInteger(v)).toBe(true);
      for (let py = 0; py < down; py++) {
        for (let px = 0; px < across; px++) {
          const d = drawn[py * across + px]!;
          if (px < across - 1) expect(drawn[py * across + px + 1]!.x).toBe(d.x + d.w);
          if (py < down - 1) expect(drawn[(py + 1) * across + px]!.y).toBe(d.y + d.h);
          expect(Math.abs(d.w - Math.min(span, nx - px * span) * 256 * scale)).toBeLessThanOrEqual(1);
          expect(Math.abs(d.h - Math.min(span, ny - py * span) * 256 * scale)).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('lets the pages of a rotated view overlap by a screen pixel instead of leaving gaps', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(1100, 900));
    const { ctx, drawn } = fakeView(0.25, 0, 0, 0.1);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    settle(renderer);
    drawn.length = 0;
    renderer.draw(ctx, everything(1100, 900), 0.25);
    expect(drawn).toEqual([expect.objectContaining({ sx: 0, sy: 0, sw: 320, sh: 256, x: 0, y: 0, w: 5 * 256 + 4, h: 4 * 256 + 4 })]);
  });

  it('shows 16, 32 and 64 px pictures when zoomed out, and the old pictures meanwhile', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(1100, 900));
    const look = (scale: number) => {
      const { ctx, drawn } = fakeView(scale);
      const pending = renderer.draw(ctx, everything(1100, 900), scale);
      return { pending, drawn: drawn.length, sources: [...new Set(drawn.map((d) => d.sw))] };
    };
    expect(look(0.25)).toEqual({ pending: 20, drawn: 0, sources: [] });
    settle(renderer);
    expect(look(0.25)).toEqual({ pending: 0, drawn: 1, sources: [5 * 64] });
    // Nothing exists at the new level yet, so the pictures of the old one stand in, chunk by chunk.
    expect(look(0.1)).toEqual({ pending: 20, drawn: 20, sources: [64] });
    settle(renderer);
    expect(look(0.1)).toEqual({ pending: 0, drawn: 1, sources: [5 * 32] });
    expect(look(0.05)).toEqual({ pending: 20, drawn: 20, sources: [32] });
    settle(renderer);
    expect(look(0.05)).toEqual({ pending: 0, drawn: 1, sources: [5 * 16] });
  });

  it('prefers a fresh stand-in from a farther level to a stale one from a closer level', () => {
    const src = makeSource(1100, 900);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const look = (scale: number) => {
      const { ctx, drawn } = fakeView(scale);
      const pending = renderer.draw(ctx, { x0: 0, y0: 0, x1: 100, y1: 100 }, scale);
      return { pending, sources: [...new Set(drawn.map((d) => d.sw))] };
    };
    look(0.5);
    settle(renderer);
    // Chunk (0, 0) is edited, which makes its 0.5 picture stale, and then painted at 0.25.
    paintStroke(src.layer, { points: [[20, 20]], radius: 10, value: 1, mode: 'paint' });
    renderer.sync(src);
    look(0.25);
    settle(renderer);
    // The fresh 0.25 picture stands in for the missing 1.0 one, although the stale 0.5 one is closer.
    expect(look(1)).toEqual({ pending: 1, sources: [64] });
  });

  it('repaints only the chunks around an edit, and keeps showing the old pictures until they are ready', () => {
    const src = makeSource(1100, 900);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const { ctx, drawn } = fakeView(0.25);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    settle(renderer);
    const before = renderer.revision;

    paintStroke(src.layer, { points: [[500, 500]], radius: 20, value: 1, mode: 'paint' });
    renderer.sync(src);
    drawn.length = 0;
    expect(renderer.draw(ctx, everything(1100, 900), 0.25)).toBe(4);
    expect(drawn).toHaveLength(1);
    const page = drawn[0]!.canvas;
    const puts = page.puts.length;
    settle(renderer);
    expect(renderer.revision - before).toBe(4);
    expect(page.puts.length - puts).toBe(4);
    drawn.length = 0;
    expect(renderer.draw(ctx, everything(1100, 900), 0.25)).toBe(0);
    expect(drawn.map((d) => d.canvas)).toEqual([page]);
  });

  it('does nothing when the grid is unchanged, even if it is synced again', () => {
    const src = makeSource(600, 600);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const { ctx } = fakeView(0.25);
    renderer.draw(ctx, everything(600, 600), 0.25);
    settle(renderer);
    renderer.sync(src);
    renderer.sync({ ...src, settings: { ...src.settings } });
    expect(renderer.draw(ctx, everything(600, 600), 0.25)).toBe(0);
  });

  it('repaints everything when the look changes', () => {
    const src = makeSource(600, 600);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const { ctx } = fakeView(0.25);
    renderer.draw(ctx, everything(600, 600), 0.25);
    settle(renderer);
    renderer.sync({ ...src, seed: src.seed + 1 });
    expect(renderer.draw(ctx, everything(600, 600), 0.25)).toBe(3 * 3);
    settle(renderer);
    renderer.sync({ ...src, seed: src.seed + 1, settings: { ...src.settings, beaches: !src.settings.beaches } });
    expect(renderer.draw(ctx, everything(600, 600), 0.25)).toBe(3 * 3);
  });

  it('starts over when the map gets another size', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(1100, 900));
    const { ctx } = fakeView(0.25);
    renderer.draw(ctx, everything(1100, 900), 0.25);
    renderer.pump(5);
    renderer.sync(makeSource(300, 300));
    expect(renderer.draw(ctx, everything(300, 300), 0.25)).toBe(4);
    settle(renderer);
    expect(renderer.draw(ctx, everything(300, 300), 0.25)).toBe(0);
  });

  it('paints a chunk of a 160 megapixel map from the grid alone', () => {
    const renderer = new TerrainRenderer();
    const src = makeSource(16000, 10000);
    renderer.sync(src);
    const { ctx, drawn } = fakeView(0.1);
    const view = everything(16000, 10000);
    expect(renderer.draw(ctx, view, 0.1)).toBe(63 * 40);
    const start = performance.now();
    renderer.pump(30);
    expect(renderer.revision).toBeGreaterThan(0);
    expect(performance.now() - start).toBeLessThan(500);
    renderer.draw(ctx, view, 0.1);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.length).toBeLessThanOrEqual(4 * 3);
  });

  it('shows a whole 160 megapixel map from four canvases at the lowest zoom', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(16000, 10000));
    const { ctx, drawn } = fakeView(0.02);
    const view = everything(16000, 10000);
    expect(renderer.draw(ctx, view, 0.02)).toBe(63 * 40);
    settle(renderer);
    drawn.length = 0;
    expect(renderer.draw(ctx, view, 0.02)).toBe(0);
    expect(drawn).toHaveLength(4);
    expect(new Set(drawn.map((d) => d.canvas)).size).toBe(4);
    expect(drawn.map((d) => d.canvas.width)).toEqual([512, 512, 512, 512]);
  }, 20_000);

  it('drops the pages used longest ago when more than the pixel budget has been painted', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(16000, 10000));
    // A 1024 px picture is a page of its own, and 40 of them are over 40 megapixels.
    const look = (cx: number) => {
      const { ctx } = fakeView(4, -cx * 1024);
      return renderer.draw(ctx, { x0: cx * 256 + 10, y0: 10, x1: cx * 256 + 200, y1: 200 }, 4);
    };
    for (let cx = 0; cx < 45; cx++) {
      expect(look(cx)).toBe(1);
      settle(renderer);
    }
    expect(look(44)).toBe(0);
    expect(look(0)).toBe(1);
  }, 20_000);

  it('exports chunks side by side on whole pixels and reports progress', async () => {
    const src = makeSource(600, 300);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const puts: Array<{ x: number; y: number; width: number }> = [];
    const target = { putImageData: (img: ImageData, x: number, y: number) => puts.push({ x, y, width: img.width }) } as unknown as CanvasRenderingContext2D;
    const progress: number[] = [];
    await renderer.renderTo(target, 0.25, (f) => progress.push(f));
    expect(puts.map((p) => [p.x, p.y, p.width])).toEqual([
      [0, 0, 64],
      [64, 0, 64],
      [128, 0, 64],
      [0, 64, 64],
      [64, 64, 64],
      [128, 64, 64],
    ]);
    expect(progress[progress.length - 1]).toBe(1);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
  });

  it('exports the same picture as the one it shows', async () => {
    const src = makeSource(600, 300);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const { ctx, drawn } = fakeView(0.25);
    renderer.draw(ctx, everything(600, 300), 0.25);
    settle(renderer);
    renderer.draw(ctx, everything(600, 300), 0.25);
    const shown = drawn[0]!.canvas.puts.find((p) => p.x === 0 && p.y === 0)!.data;
    const exported: Uint8ClampedArray[] = [];
    const target = { putImageData: (img: ImageData, x: number, y: number) => (x === 0 && y === 0 ? exported.push(img.data.slice()) : 0) } as unknown as CanvasRenderingContext2D;
    await renderer.renderTo(target, 0.25);
    expect(exported).toHaveLength(1);
    expect(Array.from(exported[0]!)).toEqual(Array.from(shown));
  });

  it('refuses scales that would cut chunks at fractions of a pixel', async () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(300, 300));
    const target = { putImageData: () => {} } as unknown as CanvasRenderingContext2D;
    await expect(renderer.renderTo(target, 0.3)).rejects.toThrow(RangeError);
    await expect(renderer.renderTo(target, 0.0625)).resolves.toBeUndefined();
  });

  it('stops exporting when aborted', async () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(600, 600));
    let puts = 0;
    const target = { putImageData: () => puts++ } as unknown as CanvasRenderingContext2D;
    const abort = new AbortController();
    abort.abort();
    await renderer.renderTo(target, 0.25, undefined, abort.signal);
    expect(puts).toBe(0);
  });

  it('lets go of its pictures on dispose', () => {
    const renderer = new TerrainRenderer();
    renderer.sync(makeSource(600, 600));
    const { ctx } = fakeView(0.25);
    renderer.draw(ctx, everything(600, 600), 0.25);
    settle(renderer);
    renderer.dispose();
    expect(renderer.draw(ctx, everything(600, 600), 0.25)).toBe(9);
  });
});

describe('TerrainRenderer sketches', () => {
  // Nine chunks, of which an edit at (500, 500) touches four.
  const view: Rect = { x0: 0, y0: 0, x1: 750, y1: 650 };

  /** A renderer that has painted all of `view` at `scale`, with the source it paints and the context it draws to. */
  function paintedAt(scale: number, skew = 0) {
    const src = makeSource(1100, 900);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    const { ctx, drawn } = fakeView(scale, 0, 0, skew);
    renderer.draw(ctx, view, scale);
    settle(renderer);
    return { src, renderer, ctx, drawn };
  }

  /** Paints grass round (x, y) and syncs the renderer with it. */
  function dab(renderer: TerrainRenderer, src: TerrainSource, x: number, y: number, radius = 20): void {
    paintStroke(src.layer, { points: [[x, y]], radius, value: 1, mode: 'paint' });
    renderer.sync(src);
  }

  /** The draws of parts of chunk pictures, which sketches are; a whole chunk of a sketch is 128 px wide. */
  const sketches = (drawn: Drawn[]) => drawn.filter((d) => d.sw < 128);

  /** The area (screen px) that `draws` cover together. */
  const cover = (draws: Drawn[]): Rect => ({
    x0: Math.min(...draws.map((d) => d.x)),
    y0: Math.min(...draws.map((d) => d.y)),
    x1: Math.max(...draws.map((d) => d.x + d.w)),
    y1: Math.max(...draws.map((d) => d.y + d.h)),
  });

  /** Asserts that `value` is strictly between `low` and `high`. */
  function between(value: number, low: number, high: number): void {
    expect(value).toBeGreaterThan(low);
    expect(value).toBeLessThan(high);
  }

  /** What each slot of a page shows, by its latest picture. */
  function slotsOf(page: FakeCanvas): Map<string, string> {
    const slots = new Map<string, string>();
    for (const put of page.puts) slots.set(`${put.x},${put.y}`, put.data.join());
    return slots;
  }

  /** Runs `body` with a clock that stands still until it is moved. */
  function withClock(body: (setTime: (ms: number) => void) => void): void {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
    try {
      body((ms) => clock.mockReturnValue(ms));
    } finally {
      clock.mockRestore();
    }
  }

  it('paints an edit before the frame where that is as quick as a sketch, to the same picture as any other painting', () => {
    const { src, renderer, ctx, drawn } = paintedAt(0.25);
    const before = renderer.revision;
    dab(renderer, src, 500, 500);
    renderer.sketch(view, 0.25, 1000);
    expect(renderer.revision - before).toBe(4);
    drawn.length = 0;
    expect(renderer.draw(ctx, view, 0.25)).toBe(0);
    expect(drawn).toHaveLength(1);
    expect(renderer.pump(100)).toBe(false);
    expect(renderer.revision - before).toBe(4);

    const scratch = new TerrainRenderer();
    scratch.sync(src);
    const fresh = fakeView(0.25);
    scratch.draw(fresh.ctx, view, 0.25);
    settle(scratch);
    scratch.draw(fresh.ctx, view, 0.25);
    expect(slotsOf(drawn[0]!.canvas)).toEqual(slotsOf(fresh.drawn[0]!.canvas));
  });

  for (const [name, skew] of [['an upright', 0], ['a rotated', 0.1]] as const) {
    it(`shows an edit at once as a sketch of the part around it in ${name} view, until the exact picture is painted`, () => {
      const { src, renderer, ctx, drawn } = paintedAt(1, skew);
      const before = renderer.revision;
      dab(renderer, src, 500, 500);
      renderer.sketch(view, 1, 1000);
      expect(renderer.revision - before).toBe(4);
      drawn.length = 0;
      expect(renderer.draw(ctx, view, 1)).toBe(4);
      const over = sketches(drawn);
      expect(over).toHaveLength(4);
      // Parts of the pictures at half the resolution of the view, which reach beyond the edit, but not as far as the exact picture does.
      for (const d of over) expect([d.w, d.h]).toEqual([d.sw * 2, d.sh * 2]);
      const box = cover(over);
      between(box.x0, 408, 480);
      between(box.y0, 408, 480);
      between(box.x1, 520, 592);
      between(box.y1, 520, 592);

      settle(renderer);
      drawn.length = 0;
      expect(renderer.draw(ctx, view, 1)).toBe(0);
      expect(sketches(drawn)).toHaveLength(0);
    });
  }

  it('does not sketch a chunk that only the far reach of an edit touches', () => {
    const { src, renderer, ctx, drawn } = paintedAt(1);
    const before = renderer.revision;
    dab(renderer, src, 200, 100, 10);
    renderer.sketch(view, 1, 1000);
    // The shallows around the edit reach into chunk (1, 0), but it shows nothing of the edit itself.
    expect(renderer.revision - before).toBe(1);
    drawn.length = 0;
    expect(renderer.draw(ctx, view, 1)).toBe(2);
    const over = sketches(drawn);
    expect(over).toHaveLength(1);
    expect(cover(over).x1).toBeLessThan(256);
    settle(renderer);
    // The sketch, and the exact pictures of both chunks.
    expect(renderer.revision - before).toBe(3);
    expect(renderer.draw(ctx, view, 1)).toBe(0);
  });

  it('stands in for chunks that were never painted at the zoom with their sketches', () => {
    const src = makeSource(1100, 900);
    const renderer = new TerrainRenderer();
    renderer.sync(src);
    dab(renderer, src, 500, 500);
    renderer.sketch(view, 1, 1000);
    const { ctx, drawn } = fakeView(1);
    expect(renderer.draw(ctx, view, 1)).toBe(9);
    // The four chunks of the edit, whole and once each.
    expect(drawn.map((d) => [d.x, d.y, d.w, d.sw])).toEqual([[256, 256, 256, 128], [512, 256, 256, 128], [256, 512, 256, 128], [512, 512, 256, 128]]);
  });

  it('sketches only the chunks the view shows, and none once the time for it is up', () => {
    const { src, renderer } = paintedAt(1);
    const before = renderer.revision;
    dab(renderer, src, 500, 500);
    renderer.sketch(view, 1, 0);
    expect(renderer.revision).toBe(before);
    renderer.sketch({ x0: 0, y0: 0, x1: 300, y1: 300 }, 1, 1000);
    expect(renderer.revision - before).toBe(1);
    renderer.sketch(view, 1, 1000);
    expect(renderer.revision - before).toBe(4);
    renderer.sketch(view, 1, 1000);
    expect(renderer.revision - before).toBe(4);
  });

  it('keeps all that the edits of a stroke changed in view while it is sketched again and again', () => {
    const { src, renderer, ctx, drawn } = paintedAt(1);
    dab(renderer, src, 400, 400);
    renderer.sketch(view, 1, 1000);
    dab(renderer, src, 470, 400);
    renderer.sketch(view, 1, 1000);
    drawn.length = 0;
    renderer.draw(ctx, view, 1);
    const box = cover(sketches(drawn));
    expect(box.x0).toBeLessThan(380);
    expect(box.x1).toBeGreaterThan(490);
  });

  it('forgets the sketches when the look changes, and does not patch pictures of the old look with new ones', () => {
    const { src, renderer, ctx, drawn } = paintedAt(1);
    dab(renderer, src, 500, 500);
    renderer.sketch(view, 1, 1000);
    const next = { ...src, seed: src.seed + 1 };
    renderer.sync(next);
    const before = renderer.revision;
    renderer.sketch(view, 1, 1000);
    expect(renderer.revision).toBe(before);

    dab(renderer, next, 540, 500);
    renderer.sketch(view, 1, 1000);
    drawn.length = 0;
    expect(renderer.draw(ctx, view, 1)).toBe(9);
    expect(sketches(drawn)).toHaveLength(0);
  });

  it('does not lay a sketch over an exact picture that is newer than it, only a sketch that has caught up', () => {
    const { src, renderer, ctx, drawn } = paintedAt(1);
    dab(renderer, src, 500, 500);
    renderer.sketch(view, 1, 1000);
    // The exact pictures catch up with an edit that was never sketched, so the sketches are the older ones now.
    dab(renderer, src, 510, 500);
    renderer.draw(ctx, view, 1);
    settle(renderer);
    dab(renderer, src, 520, 500);
    renderer.sketch(view, 1, 0);
    drawn.length = 0;
    expect(renderer.draw(ctx, view, 1)).toBe(4);
    expect(sketches(drawn)).toHaveLength(0);

    renderer.sketch(view, 1, 1000);
    drawn.length = 0;
    renderer.draw(ctx, view, 1);
    expect(sketches(drawn)).toHaveLength(4);
  });

  it('paints at once by default, even the chunks that were edited a moment ago', () => {
    const { src, renderer, ctx } = paintedAt(1);
    dab(renderer, src, 500, 500);
    renderer.draw(ctx, view, 1);
    const before = renderer.revision;
    expect(renderer.pump(1000)).toBe(false);
    expect(renderer.revision - before).toBe(4);
  });

  it('holds the exact pictures of edited chunks back until the edits pause, but not the pictures of other chunks', () => {
    withClock((setTime) => {
      const src = makeSource(1100, 900);
      const renderer = new TerrainRenderer();
      renderer.settleMs = 50;
      renderer.sync(src);
      const { ctx } = fakeView(1);
      renderer.draw(ctx, { x0: 300, y0: 300, x1: 700, y1: 700 }, 1);
      settle(renderer);

      dab(renderer, src, 500, 500);
      expect(renderer.draw(ctx, view, 1)).toBe(9);
      const before = renderer.revision;
      setTime(10);
      // Five chunks were not edited; the frames keep coming for the four that were.
      expect(renderer.pump(1000)).toBe(true);
      expect(renderer.revision - before).toBe(5);

      // Every edit lets the exact pictures wait for another 50 ms.
      setTime(40);
      dab(renderer, src, 560, 500);
      renderer.draw(ctx, view, 1);
      setTime(60);
      expect(renderer.pump(1000)).toBe(true);
      expect(renderer.revision - before).toBe(5);
      setTime(95);
      expect(renderer.pump(1000)).toBe(false);
      expect(renderer.revision - before).toBe(9);
    });
  });

  it('does not hold the exact pictures back where they are as quick as a sketch', () => {
    withClock((setTime) => {
      const src = makeSource(1100, 900);
      const renderer = new TerrainRenderer();
      renderer.settleMs = 50;
      renderer.sync(src);
      const { ctx } = fakeView(0.25);
      renderer.draw(ctx, view, 0.25);
      settle(renderer);

      dab(renderer, src, 500, 500);
      renderer.draw(ctx, view, 0.25);
      const before = renderer.revision;
      setTime(10);
      expect(renderer.pump(1000)).toBe(false);
      expect(renderer.revision - before).toBe(4);
    });
  });

  it('paints at once after the look changed, even the chunks that were edited a moment ago', () => {
    withClock((setTime) => {
      const src = makeSource(1100, 900);
      const renderer = new TerrainRenderer();
      renderer.settleMs = 50;
      renderer.sync(src);
      const { ctx } = fakeView(1);
      renderer.draw(ctx, view, 1);
      settle(renderer);

      dab(renderer, src, 500, 500);
      renderer.sync({ ...src, seed: src.seed + 1 });
      expect(renderer.draw(ctx, view, 1)).toBe(9);
      const before = renderer.revision;
      setTime(10);
      expect(renderer.pump(1000)).toBe(false);
      expect(renderer.revision - before).toBe(9);
    });
  });

  const painters: Array<[string, (renderer: TerrainRenderer) => void]> = [
    ['sketch pass', (renderer) => renderer.sketch(view, 0.25, 1000)],
    ['pump', settle],
  ];
  it.each(painters)('the %s paints the chunks of the latest edit first, nearest to its middle, then those of older edits, nearest to the view', (_name, paint) => {
    const { src, renderer, ctx, drawn } = paintedAt(0.25);
    dab(renderer, src, 500, 500);
    dab(renderer, src, 250, 120);
    drawn.length = 0;
    renderer.draw(ctx, view, 0.25);
    const page = drawn[0]!.canvas;
    const painted = page.puts.length;
    paint(renderer);
    // Pictures of 64 px wide, side by side by chunk.
    expect(page.puts.slice(painted).map((p) => [p.x / 64, p.y / 64])).toEqual([[0, 0], [1, 0], [1, 1], [2, 1], [1, 2], [2, 2]]);
  });
});
