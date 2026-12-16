import { describe, expect, it } from 'vitest';
import { LIMITS } from '../model/types';
import { exportSize, maxExportScale, thumbnailScale } from './exportMap';

const map = (width: number, height: number) => ({ width, height });
const BIGGEST = map(LIMITS.maxSize, LIMITS.maxArea / LIMITS.maxSize);

describe('maxExportScale', () => {
  it('lets usual maps export at the sizes they always had', () => {
    expect(maxExportScale(map(3200, 2000))).toBe(3); // 57.6 MP; ×3.5 would be 78 MP
    expect(maxExportScale(map(400, 400))).toBe(4);
  });

  it('never goes over the pixel limit, however big the map', () => {
    for (const [w, h] of [[400, 400], [2400, 1600], [6000, 4000], [8000, 8000], [12000, 8000], [16000, 10000], [10000, 16000]] as const) {
      const doc = map(w, h);
      expect(exportSize(doc, maxExportScale(doc)).pixels).toBeLessThanOrEqual(LIMITS.maxExportPixels);
    }
    expect(maxExportScale(map(8000, 8000))).toBe(1);
    expect(maxExportScale(map(12000, 8000))).toBe(0.5);
    expect(maxExportScale(BIGGEST)).toBe(0.5);
  });

  it('falls back to ×0.25 only when even ×0.5 is too much', () => {
    expect(maxExportScale(map(40000, 20000))).toBe(0.25);
  });
});

describe('thumbnailScale', () => {
  it('stays at ×0.5 for the maps that fit into 12 megapixels at that size', () => {
    expect(thumbnailScale(map(3200, 2000))).toBe(0.5);
    expect(thumbnailScale(map(8000, 5000))).toBe(0.5);
  });

  it('halves until the picture has at most 12 megapixels', () => {
    expect(thumbnailScale(map(12000, 8000))).toBe(0.25);
    expect(thumbnailScale(BIGGEST)).toBe(0.25);
    expect(thumbnailScale(map(32000, 16000))).toBe(0.125);
    expect(thumbnailScale(map(200000, 100000))).toBe(0.0625);
  });

  it('only uses scales that leave the 256-px terrain chunks on whole pixels', () => {
    for (const [w, h] of [[400, 400], [3200, 2000], [8000, 5000], [12000, 8000], [16000, 10000], [200000, 100000]] as const) {
      const scale = thumbnailScale(map(w, h));
      expect(Number.isInteger(256 * scale)).toBe(true);
      expect(Number.isInteger(Math.log2(scale))).toBe(true);
    }
  });
});
