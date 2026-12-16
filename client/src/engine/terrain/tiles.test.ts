import { describe, expect, it } from 'vitest';
import { tileResolution } from './tiles';

describe('tileResolution', () => {
  it('keeps the old resolutions for the scales the editor and the export always had', () => {
    expect(tileResolution(0.5)).toBe(0.5);
    expect(tileResolution(0.4)).toBe(0.5);
    expect(tileResolution(1)).toBe(1);
    expect(tileResolution(0.51)).toBe(1);
    expect(tileResolution(2)).toBe(2);
    expect(tileResolution(1.01)).toBe(2);
    expect(tileResolution(4)).toBe(2);
    expect(tileResolution(8)).toBe(2);
  });

  it('has a tile for every level below 0.5', () => {
    expect(tileResolution(0.25)).toBe(0.25);
    expect(tileResolution(0.2)).toBe(0.25);
    expect(tileResolution(0.125)).toBe(0.125);
    expect(tileResolution(0.1)).toBe(0.125);
    expect(tileResolution(0.0625)).toBe(0.0625);
    expect(tileResolution(0.01)).toBe(0.0625);
  });

  it('never gives a tile finer than needed', () => {
    for (let s = 0.01; s < 4; s *= 1.07) {
      const res = tileResolution(s);
      expect(res).toBeGreaterThanOrEqual(Math.min(s, 2));
      expect(res / 2 < s || res === 0.0625).toBe(true);
    }
  });
});
