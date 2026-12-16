import { describe, expect, it } from 'vitest';
import { fbm, noiseLayer, ridged } from './noise';

const STEPS = 400;

describe('noise', () => {
  it('stays inside 0..1 and gives the same value every time', () => {
    const layer = noiseLayer(7, 'test');
    for (let i = 0; i < STEPS; i++) {
      const x = i * 0.37;
      const y = i * 0.11 - 20;
      const a = fbm(layer, x, y, 5);
      const b = ridged(layer, x, y, 4);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(1);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
      expect(fbm(layer, x, y, 5)).toBe(a);
    }
  });

  it('is unrelated for another seed or another salt', () => {
    const base = noiseLayer(7, 'a');
    const sum = (layer: ReturnType<typeof noiseLayer>) => {
      let total = 0;
      for (let i = 0; i < STEPS; i++) total += fbm(layer, i * 0.5, i * 0.25, 4);
      return total;
    };
    expect(sum(noiseLayer(8, 'a'))).not.toBeCloseTo(sum(base), 3);
    expect(sum(noiseLayer(7, 'b'))).not.toBeCloseTo(sum(base), 3);
  });

  it('changes smoothly from one point to the next', () => {
    const layer = noiseLayer(3, 'smooth');
    for (let i = 0; i < STEPS; i++) {
      const x = i * 0.05;
      expect(Math.abs(fbm(layer, x + 0.02, 1, 5) - fbm(layer, x, 1, 5))).toBeLessThan(0.1);
    }
  });

  it('varies over the map instead of staying flat', () => {
    const layer = noiseLayer(11, 'spread');
    let low = 1;
    let high = 0;
    for (let i = 0; i < 2000; i++) {
      const v = fbm(layer, (i % 50) * 0.3, Math.floor(i / 50) * 0.3, 5);
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
    expect(high - low).toBeGreaterThan(0.3);
  });
});
