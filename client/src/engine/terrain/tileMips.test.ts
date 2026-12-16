import { describe, expect, it } from 'vitest';
import { boxDownscale } from './tileMips';

/** A `width` x `height` image whose pixel (x, y) is (`f(x, y)`, 0, 0, 255). */
function image(width: number, height: number, f: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set([f(x, y), 0, 0, 255], (y * width + x) * 4);
  }
  return { data, width, height };
}

describe('boxDownscale', () => {
  it('averages blocks of pixels', () => {
    const out = boxDownscale(image(4, 4, (x, y) => (x < 2 ? 0 : 100) + (y < 2 ? 0 : 20)), 2);
    expect([out.width, out.height]).toEqual([2, 2]);
    expect([...out.data]).toEqual([0, 0, 0, 255, 100, 0, 0, 255, 20, 0, 0, 255, 120, 0, 0, 255]);
  });

  it('rounds the average to the nearest value', () => {
    // 1, 2, 2, 2 average 1.75; 1, 1, 2, 2 average 1.5 (rounds up); 0, 0, 0, 1 average 0.25.
    expect(boxDownscale(image(2, 2, (x, y) => [1, 2, 2, 2][y * 2 + x]!), 2).data[0]).toBe(2);
    expect(boxDownscale(image(2, 2, (x, y) => [1, 1, 2, 2][y * 2 + x]!), 2).data[0]).toBe(2);
    expect(boxDownscale(image(2, 2, (x, y) => [0, 0, 0, 1][y * 2 + x]!), 2).data[0]).toBe(0);
  });

  it('keeps a flat colour and the opacity', () => {
    const out = boxDownscale(image(16, 8, () => 77), 8);
    expect([out.width, out.height]).toEqual([2, 1]);
    expect([...out.data]).toEqual([77, 0, 0, 255, 77, 0, 0, 255]);
  });

  it('is the same as shrinking in steps for a power of two', () => {
    const base = image(32, 32, (x, y) => (x * 7 + y * 13 + x * y) % 256);
    const once = boxDownscale(base, 4);
    const twice = boxDownscale(boxDownscale(base, 2), 2);
    // Rounding in between can move a value by at most one.
    for (let i = 0; i < once.data.length; i++) expect(Math.abs(once.data[i]! - twice.data[i]!)).toBeLessThanOrEqual(1);
  });

  it('returns the image itself for a factor of 1', () => {
    const base = image(3, 2, (x, y) => x * 10 + y);
    expect([...boxDownscale(base, 1).data]).toEqual([...base.data]);
  });

  it('refuses a factor that does not divide the sides', () => {
    expect(() => boxDownscale(image(6, 6, () => 0), 4)).toThrow(RangeError);
    expect(() => boxDownscale(image(4, 4, () => 0), 0)).toThrow(RangeError);
    expect(() => boxDownscale(image(4, 4, () => 0), 1.5)).toThrow(RangeError);
  });
});
