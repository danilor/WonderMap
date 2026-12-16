import { GRID_SIZE_RANGE } from './types';
import type { MapSettings, Point } from './types';

/** Distances for the ruler tool: straight legs between clicked points, told in pixels, grid cells and the map's own unit. */

export interface Measurement {
  /** Length of every leg in map px. */
  legs: number[];
  total: number;
}

export function measure(points: readonly Point[]): Measurement {
  const legs: number[] = [];
  for (let i = 1; i < points.length; i++) legs.push(Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  return { legs, total: legs.reduce((sum, leg) => sum + leg, 0) };
}

/** Number of grid cells that fit in `px` map pixels (neighbouring cell centres are one cell apart, for every kind of grid). */
export function cellsIn(px: number, settings: Pick<MapSettings, 'gridSize'>): number {
  return px / Math.max(GRID_SIZE_RANGE.min, settings.gridSize);
}

/** A number for people: three significant figures at most, no trailing zeros, thousands separated. */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '–';
  const abs = Math.abs(n);
  const decimals = abs >= 100 ? 0 : abs >= 10 ? 1 : abs >= 1 ? 2 : 3;
  return Number(n.toFixed(decimals)).toLocaleString('en-US', { maximumFractionDigits: decimals });
}

export interface Described {
  /** The distance in the map's own unit: "12.5 miles". */
  main: string;
  /** The same distance in the other ways: "2 cells · 200 px". */
  detail: string;
}

/** Tells a length in map px in the unit of the map's scale. When the scale is just "cells", they are not repeated in the detail. */
export function describeDistance(px: number, settings: Pick<MapSettings, 'gridSize' | 'gridScale' | 'gridUnit'>): Described {
  const cells = cellsIn(px, settings);
  const inCells = settings.gridScale === 1 && settings.gridUnit === 'cells';
  const main = `${formatNumber(cells * settings.gridScale)} ${settings.gridUnit}`;
  const detail = [...(inCells ? [] : [`${formatNumber(cells)} cells`]), `${formatNumber(px)} px`].join(' · ');
  return { main, detail };
}
