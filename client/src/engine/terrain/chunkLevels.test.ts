import { describe, expect, it } from 'vitest';
import { CHUNK } from './chunkPainter';
import { LEVELS, PAGE_PX, chunkEdges, chunkLevel, levelIndex, pageSpan } from './chunkLevels';

describe('LEVELS', () => {
  it('are ascending powers of two, so chunk pictures are whole pixels', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      const level = LEVELS[i]!;
      expect(Number.isInteger(Math.log2(level))).toBe(true);
      expect(Number.isInteger(CHUNK * level)).toBe(true);
      if (i > 0) expect(level).toBe(LEVELS[i - 1]! * 2);
    }
  });

  it('keep the fine levels and add 16, 32 and 64 px pictures in front of them', () => {
    expect(LEVELS.slice(-4)).toEqual([0.5, 1, 2, 4]);
    expect(LEVELS.slice(0, 3).map((level) => CHUNK * level)).toEqual([16, 32, 64]);
  });
});

describe('pageSpan', () => {
  it('packs as many chunk pictures into a page as fit in PAGE_PX, one per page from 512 px up', () => {
    expect(LEVELS.map((_, li) => pageSpan(li))).toEqual([32, 16, 8, 4, 2, 1, 1]);
  });

  it('is a power of two, and every page is a whole number of pixels about PAGE_PX wide', () => {
    for (let li = 0; li < LEVELS.length; li++) {
      const span = pageSpan(li);
      expect(Number.isInteger(Math.log2(span))).toBe(true);
      const width = span * CHUNK * LEVELS[li]!;
      expect(width).toBeLessThanOrEqual(Math.max(PAGE_PX, CHUNK * LEVELS[li]!));
      expect(width).toBeGreaterThanOrEqual(Math.min(PAGE_PX, CHUNK * LEVELS[li]!));
    }
  });

  it('keeps the pages a view needs few at every zoom, however large the map', () => {
    const mostChunks = 63;
    for (let li = 0; li < LEVELS.length; li++) {
      // The zoomed-out end of the level is where most of the map fits on the screen; the coarsest level goes down to 0.02.
      const scale = li === 0 ? 0.02 : LEVELS[li]! * 0.63;
      expect(levelIndex(scale)).toBe(li);
      const page = pageSpan(li) * CHUNK * scale;
      const across = Math.min(Math.ceil(1400 / page) + 1, Math.ceil(mostChunks / pageSpan(li)));
      const down = Math.min(Math.ceil(900 / page) + 1, Math.ceil(mostChunks / pageSpan(li)));
      expect(across * down).toBeLessThanOrEqual(30);
    }
  });
});

describe('chunkLevel', () => {
  it('picks the smallest level that is at most 25 % smaller than the screen scale', () => {
    expect(chunkLevel(0.5)).toBe(0.5);
    expect(chunkLevel(0.62)).toBe(0.5);
    expect(chunkLevel(0.65)).toBe(1);
    expect(chunkLevel(1)).toBe(1);
    expect(chunkLevel(1.25)).toBe(1);
    expect(chunkLevel(1.3)).toBe(2);
    expect(chunkLevel(2.5)).toBe(2);
    expect(chunkLevel(2.6)).toBe(4);
    expect(chunkLevel(8)).toBe(4);
  });

  it('zooming out below 0.5 now steps through the coarse levels', () => {
    expect(chunkLevel(0.4)).toBe(0.5);
    expect(chunkLevel(0.3)).toBe(0.25);
    expect(chunkLevel(0.2)).toBe(0.25);
    expect(chunkLevel(0.1)).toBe(0.125);
    expect(chunkLevel(0.078)).toBe(0.0625);
    expect(chunkLevel(0.08)).toBe(0.125);
    expect(chunkLevel(0.02)).toBe(0.0625);
    expect(chunkLevel(0)).toBe(0.0625);
  });

  it('never shows a picture larger than 1.25x its pixels, nor smaller than 0.6x (above the coarsest level)', () => {
    for (let s = 0.08; s <= 4; s *= 1.01) {
      const ratio = s / chunkLevel(s);
      expect(ratio).toBeLessThanOrEqual(1.25 + 1e-9);
      expect(ratio).toBeGreaterThan(0.62);
    }
  });

  it('is monotonic', () => {
    let last = 0;
    for (let s = 0.01; s < 10; s *= 1.02) {
      const level = chunkLevel(s);
      expect(level).toBeGreaterThanOrEqual(last);
      last = level;
    }
  });

  it('levelIndex is the position of the level', () => {
    for (const s of [0.03, 0.09, 0.3, 0.7, 1.5, 3, 7]) expect(LEVELS[levelIndex(s)]).toBe(chunkLevel(s));
  });
});

describe('chunkEdges', () => {
  it('lists the borders of the chunks first..last, one more than there are chunks', () => {
    expect(chunkEdges(0, 1, 2, 4)).toEqual([512, 768, 1024, 1280]);
  });

  it('keeps neighbours seamless: every border is shared and the order never reverses', () => {
    for (const scale of [0.0625, 0.0777, 0.1, 0.33, 0.9, 1, 1.7, 4]) {
      for (const offset of [0, 0.25, 13.5, -300.75, 799.99]) {
        const edges = chunkEdges(offset, scale, 0, 62);
        expect(edges).toHaveLength(64);
        for (let i = 1; i < edges.length; i++) {
          const width = edges[i]! - edges[i - 1]!;
          expect(Math.abs(width - CHUNK * scale)).toBeLessThanOrEqual(1);
          expect(width).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('puts a chunk picture exactly on whole pixels when its bitmap is as large as its span', () => {
    for (const offset of [0, 0.4, 100.5, -1234.3]) {
      const edges = chunkEdges(offset, 0.125, 0, 40);
      for (let i = 1; i < edges.length; i++) expect(edges[i]! - edges[i - 1]!).toBe(32);
    }
  });

  it('stays within half a pixel of the exact position', () => {
    const edges = chunkEdges(12.3, 0.37, 5, 9);
    edges.forEach((edge, i) => expect(Math.abs(edge - (12.3 + (5 + i) * CHUNK * 0.37))).toBeLessThanOrEqual(0.5));
  });
});
