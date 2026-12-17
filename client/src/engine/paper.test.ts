import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getTheme } from '@wondermap/illustrations';
import { setCanvasFactory } from '@wondermap/illustrations/kit';
import { clearPaperCache, drawPaper } from './paper';

interface FakeCanvas {
  width: number;
  height: number;
  /** The options of every `getContext` call. */
  options: unknown[];
  /** The canvases drawn onto this one. */
  copied: FakeCanvas[];
  /** The picture last put on it. */
  put: ImageData | null;
}

/** Every canvas the paper made. */
const made: FakeCanvas[] = [];

beforeAll(() => {
  setCanvasFactory((width, height) => {
    const canvas: FakeCanvas & { getContext: (type: string, options?: unknown) => unknown } = {
      width,
      height,
      options: [],
      copied: [],
      put: null,
      getContext: (_type, options) => {
        canvas.options.push(options);
        return {
          getImageData: (_x: number, _y: number, w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (img: ImageData) => {
            canvas.put = img;
          },
          drawImage: (source: FakeCanvas) => canvas.copied.push(source),
        };
      },
    };
    made.push(canvas);
    return canvas as unknown as HTMLCanvasElement;
  });
});

beforeEach(() => {
  clearPaperCache();
  made.length = 0;
});

/** A map canvas that notes what its pattern is made of. */
function fakeMap() {
  const sources: FakeCanvas[] = [];
  const ctx = {
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    fillRect: () => {},
    createPattern: (source: FakeCanvas) => {
      sources.push(source);
      return {};
    },
    createRadialGradient: () => ({ addColorStop: () => {} }),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, sources };
}

const wonder = getTheme('wonder');
const parchment = getTheme('parchment');

describe('drawPaper', () => {
  it('makes an export from a tile in software, as it always did', () => {
    const { ctx, sources } = fakeMap();
    drawPaper(ctx, wonder, 1000, 800);
    expect(sources).toHaveLength(1);
    expect(sources[0]!.options).toEqual([{ willReadFrequently: true }]);
    expect(sources[0]!.put?.data[3]).toBe(255);
  });

  it('makes the live view from a copy of that tile that stays on the GPU', () => {
    const exported = fakeMap();
    drawPaper(exported.ctx, wonder, 1000, 800);
    const live = fakeMap();
    drawPaper(live.ctx, wonder, 1000, 800, true);

    const tile = live.sources[0]!;
    expect(tile).not.toBe(exported.sources[0]);
    expect(tile.options).toEqual([{ willReadFrequently: false }]);
    expect(tile.copied).toEqual([exported.sources[0]]);
  });

  it('builds each tile once per theme and keeps it', () => {
    const first = fakeMap();
    const second = fakeMap();
    for (const map of [first, second]) {
      drawPaper(map.ctx, wonder, 1000, 800, true);
      drawPaper(map.ctx, wonder, 1000, 800);
    }
    expect(second.sources[0]).toBe(first.sources[0]);
    expect(second.sources[1]).toBe(first.sources[1]);
    expect(made).toHaveLength(2);

    drawPaper(first.ctx, parchment, 1000, 800, true);
    expect(first.sources[2]).not.toBe(first.sources[0]);
    expect(made).toHaveLength(4);
  });

  it('builds the tiles again once the cache is cleared', () => {
    const { ctx, sources } = fakeMap();
    drawPaper(ctx, wonder, 1000, 800, true);
    clearPaperCache();
    drawPaper(ctx, wonder, 1000, 800, true);
    expect(sources[1]).not.toBe(sources[0]);
    expect(made).toHaveLength(4);
  });
});
