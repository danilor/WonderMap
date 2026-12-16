import { describe, expect, it } from 'vitest';
import { FADE_TILE, tilesOf } from './layerFade';

describe('tilesOf', () => {
  it('is one tile when the rectangle fits', () => {
    expect(tilesOf(10, 20, 110, 70, 256)).toEqual([{ x: 10, y: 20, w: 100, h: 50 }]);
  });

  it('cuts a big rectangle into tiles, row by row, with smaller ones at the edge', () => {
    expect(tilesOf(0, 0, 500, 300, 256)).toEqual([
      { x: 0, y: 0, w: 256, h: 256 },
      { x: 256, y: 0, w: 244, h: 256 },
      { x: 0, y: 256, w: 256, h: 44 },
      { x: 256, y: 256, w: 244, h: 44 },
    ]);
  });

  it('covers every pixel exactly once', () => {
    const tiles = tilesOf(5, 7, 1000, 777, 300);
    const area = tiles.reduce((sum, t) => sum + t.w * t.h, 0);
    expect(area).toBe((1000 - 5) * (777 - 7));
    expect(Math.max(...tiles.map((t) => Math.max(t.w, t.h)))).toBeLessThanOrEqual(300);
  });

  it('is empty for an empty rectangle', () => {
    expect(tilesOf(0, 0, 0, 100)).toEqual([]);
    expect(tilesOf(50, 50, 20, 80)).toEqual([]);
  });

  it('uses 2048 px tiles by default', () => {
    expect(FADE_TILE).toBe(2048);
    expect(tilesOf(0, 0, 1920, 1080)).toHaveLength(1);
    expect(tilesOf(0, 0, 4000, 4000)).toHaveLength(4);
  });
});
