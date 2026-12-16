import { describe, expect, it } from 'vitest';
import { cellsIn, describeDistance, formatNumber, measure } from './ruler';
import { DEFAULT_SETTINGS } from './types';

describe('measure', () => {
  it('has no length for fewer than two points', () => {
    expect(measure([])).toEqual({ legs: [], total: 0 });
    expect(measure([[5, 5]])).toEqual({ legs: [], total: 0 });
  });

  it('adds up the straight legs between the points', () => {
    const m = measure([[0, 0], [30, 40], [30, 140]]);
    expect(m.legs).toEqual([50, 100]);
    expect(m.total).toBe(150);
  });

  it('does not mind going back on itself', () => {
    expect(measure([[0, 0], [100, 0], [0, 0]]).total).toBe(200);
  });
});

describe('cellsIn', () => {
  it('counts cells of the grid size', () => {
    expect(cellsIn(250, { gridSize: 100 })).toBe(2.5);
  });

  it('never divides by less than the smallest grid size', () => {
    expect(cellsIn(100, { gridSize: 0 })).toBe(10);
  });
});

describe('formatNumber', () => {
  it('keeps three significant figures at most', () => {
    expect(formatNumber(0.12345)).toBe('0.123');
    expect(formatNumber(2.34567)).toBe('2.35');
    expect(formatNumber(12.3456)).toBe('12.3');
    expect(formatNumber(123.456)).toBe('123');
  });

  it('drops trailing zeros and separates thousands', () => {
    expect(formatNumber(5)).toBe('5');
    expect(formatNumber(2.5)).toBe('2.5');
    expect(formatNumber(12000)).toBe('12,000');
    expect(formatNumber(0)).toBe('0');
  });

  it('copes with values that are not numbers', () => {
    expect(formatNumber(Number.NaN)).toBe('–');
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('–');
  });
});

describe('describeDistance', () => {
  const settings = { ...DEFAULT_SETTINGS, gridSize: 100 };

  it('tells cells and pixels when the scale is just cells', () => {
    expect(describeDistance(250, settings)).toEqual({ main: '2.5 cells', detail: '250 px' });
  });

  it('turns cells into the unit of the scale', () => {
    const scaled = { ...settings, gridScale: 6, gridUnit: 'miles' };
    expect(describeDistance(250, scaled)).toEqual({ main: '15 miles', detail: '2.5 cells · 250 px' });
  });

  it('copes with a fraction of a unit per cell', () => {
    const scaled = { ...settings, gridScale: 0.25, gridUnit: 'km' };
    expect(describeDistance(400, scaled).main).toBe('1 km');
  });
});
