import { describe, expect, it } from 'vitest';
import { FAR_ZOOM, labelBoost, MAX_BOOST, NEAR_ZOOM, READABLE_PX } from './labelBoost';

/** How many screen px a name of `size` map px is drawn at. */
const seen = (size: number, zoom: number): number => size * zoom * labelBoost(size, zoom);

describe('labelBoost', () => {
  it('leaves names alone when no zoom is given: exports and tests ask for the true size', () => {
    expect(labelBoost(22, undefined)).toBe(1);
    expect(labelBoost(6, undefined)).toBe(1);
  });

  it('leaves names alone at 100% and above, so the Inspector size is what you see', () => {
    for (const zoom of [NEAR_ZOOM, 1.5, 4, 16]) expect(labelBoost(6, zoom)).toBe(1);
  });

  it('ignores a zoom that makes no sense', () => {
    for (const zoom of [0, -1, Number.NaN]) expect(labelBoost(22, zoom)).toBe(1);
  });

  it('enlarges a small name until it is READABLE_PX high once the map is far away', () => {
    expect(seen(20, FAR_ZOOM)).toBeCloseTo(READABLE_PX, 6);
    expect(seen(20, 0.4)).toBeCloseTo(READABLE_PX, 6);
    expect(labelBoost(20, 0.4)).toBeGreaterThan(1);
  });

  it('does not touch a name that is large enough already', () => {
    expect(labelBoost(300, FAR_ZOOM)).toBe(1);
    expect(labelBoost(40, 0.4)).toBe(1); // 16 px
    expect(seen(40, 0.4)).toBeCloseTo(16, 6);
  });

  it('stops at MAX_BOOST, so far-away names fade into the map instead of piling up', () => {
    expect(labelBoost(6, 0.05)).toBe(MAX_BOOST);
    expect(seen(22, 0.1)).toBeCloseTo(22 * 0.1 * MAX_BOOST, 6);
  });

  it('fades in from NEAR_ZOOM without a jump', () => {
    expect(labelBoost(6, NEAR_ZOOM - 1e-6)).toBeCloseTo(1, 4);
    // half way to FAR_ZOOM, a name that is too small is lifted to half of the readable height
    expect(seen(6, (NEAR_ZOOM + FAR_ZOOM) / 2)).toBeCloseTo(READABLE_PX / 2, 6);
  });

  it('grows monotonically while zooming out', () => {
    for (const size of [6, 17, 22, 40, 90]) {
      let last = 1;
      for (let zoom = NEAR_ZOOM; zoom >= 0.05; zoom -= 0.01) {
        const k = labelBoost(size, zoom);
        expect(k).toBeGreaterThanOrEqual(last - 1e-12);
        last = k;
      }
    }
  });

  it('never makes a bigger name look smaller than a smaller one', () => {
    const sizes = [6, 12, 17, 22, 30, 40, 60, 90, 300];
    for (const zoom of [0.9, 0.7, 0.5, 0.35, 0.21, 0.1]) {
      const shown = sizes.map((size) => Math.round(seen(size, zoom) * 1e6) / 1e6);
      expect(shown).toEqual([...shown].sort((a, b) => a - b));
    }
  });
});
