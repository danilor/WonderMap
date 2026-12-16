import { describe, expect, it } from 'vitest';
import { PageCache, pageCost } from './pageCache';

const canvas = (n: number) => ({ width: n, height: n });

describe('pageCost', () => {
  it('is the number of bitmap pixels', () => {
    expect(pageCost(canvas(256))).toBe(65536);
    expect(pageCost(canvas(1024))).toBe(1024 * 1024);
    expect(pageCost({ width: 128, height: 100 })).toBe(12800);
  });
});

describe('PageCache', () => {
  it('adds up the cost of what it holds and gives it back on replace and clear', () => {
    const cache = new PageCache(1e9);
    cache.set(1, canvas(256), 4, 1);
    cache.set(2, canvas(512), 4, 1);
    expect(cache.cost).toBe(256 * 256 + 512 * 512);
    expect(cache.size).toBe(2);
    cache.set(2, canvas(128), 4, 2);
    expect(cache.cost).toBe(256 * 256 + 128 * 128);
    cache.clear();
    expect(cache.cost).toBe(0);
    expect(cache.size).toBe(0);
    expect(cache.get(1)).toBeUndefined();
  });

  it('starts every page with empty slots', () => {
    const cache = new PageCache(1e9);
    const page = cache.set(7, canvas(512), 16, 3);
    expect(page.versions).toHaveLength(16);
    expect(Array.from(page.versions).every((version) => version === 0)).toBe(true);
    expect(page.used).toBe(3);
    page.versions[5] = 9;
    expect(cache.get(7)!.versions[5]).toBe(9);
    expect(cache.set(7, canvas(512), 16, 4).versions[5]).toBe(0);
  });

  it('keeps everything while under budget', () => {
    const cache = new PageCache(10 * 65536);
    for (let i = 0; i < 10; i++) cache.set(i, canvas(256), 1, i);
    cache.trim(100);
    expect(cache.size).toBe(10);
  });

  it('drops the least recently used pages first, down to 85 % of the budget', () => {
    const cache = new PageCache(20 * 65536);
    for (let i = 0; i < 30; i++) cache.set(i, canvas(256), 1, i + 1);
    cache.trim(100);
    expect(cache.cost).toBeLessThanOrEqual(0.85 * 20 * 65536);
    expect(cache.cost).toBeGreaterThan(0.85 * 20 * 65536 - 65536);
    expect(cache.get(0)).toBeUndefined();
    expect(cache.get(12)).toBeUndefined();
    expect(cache.get(29)).toBeDefined();
  });

  it('keeps a page that was drawn again, however old it is', () => {
    const cache = new PageCache(5 * 65536);
    for (let i = 0; i < 10; i++) cache.set(i, canvas(256), 1, i + 1);
    cache.get(0)!.used = 50;
    cache.trim(100);
    expect(cache.get(0)).toBeDefined();
    expect(cache.get(1)).toBeUndefined();
  });

  it('never drops what the current or the previous frame drew, even when that exceeds the budget', () => {
    const cache = new PageCache(3 * 65536);
    for (let i = 0; i < 10; i++) cache.set(i, canvas(256), 1, 99 + (i % 2));
    cache.trim(100);
    expect(cache.size).toBe(10);
    cache.trim(101);
    expect(cache.size).toBeLessThan(10);
    expect(cache.get(0)).toBeUndefined();
    expect(cache.get(1)).toBeDefined();
  });

  it('holds a whole zoomed-out view of the biggest map in a few pages', () => {
    const budget = 40_000_000;
    const cache = new PageCache(budget);
    let frame = 0;
    // The fit view of a 160 MP map: 63 x 40 chunk pictures of 32 px fit into 4 x 3 pages of 512 px.
    for (let i = 0; i < 12; i++) cache.set(i, canvas(512), 256, ++frame);
    expect(cache.cost).toBe(12 * 512 * 512);
    cache.trim(frame + 10);
    expect(cache.size).toBe(12);
    // A few dozen pages of the finest level push the old ones out.
    for (let i = 0; i < 40; i++) cache.set(10_000 + i, canvas(1024), 1, ++frame);
    cache.trim(frame + 10);
    expect(cache.cost).toBeLessThanOrEqual(budget * 0.85);
    expect(cache.get(10_039)).toBeDefined();
    expect(cache.get(0)).toBeUndefined();
  });

  it('trims in a handful of passes when pages arrive one by one', () => {
    const cache = new PageCache(100 * 65536);
    let frame = 0;
    let passes = 0;
    for (let i = 0; i < 1000; i++) {
      cache.set(i, canvas(256), 1, ++frame);
      const before = cache.size;
      cache.trim(frame + 2);
      if (cache.size < before) passes++;
    }
    expect(passes).toBeLessThan(1000 / 10);
    expect(cache.cost).toBeLessThanOrEqual(100 * 65536);
  });
});
