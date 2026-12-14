import { describe, expect, it } from 'vitest';
import { WORKSPACE_COLOR } from './MapRenderer';

/** Largest gap allowed between two colour channels: a hair of warmth is fine, a tint is not. */
const NEUTRAL_SPREAD = 6;

describe('the workspace behind the map', () => {
  it('is a neutral dark that does not tint the parchment', () => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(WORKSPACE_COLOR.slice(at, at + 2), 16)) as [number, number, number];
    expect(Math.max(r, g, b)).toBeLessThan(0x40);
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(NEUTRAL_SPREAD);
    expect(b).toBeLessThanOrEqual(r);
  });
});
