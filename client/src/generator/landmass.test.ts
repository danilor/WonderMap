import { describe, expect, it } from 'vitest';
import { CELL } from '../model/types';
import { labelComponents } from './components';
import { LAND, LAND_KINDS, SEA, makeLandmass } from './landmass';
import type { Grid, LandKind } from './landmass';

function gridOf(width: number, height: number, cell = CELL): Grid {
  return { width, height, cols: width / cell, rows: height / cell, cell };
}

function landShare(water: Uint8Array): number {
  let land = 0;
  for (const v of water) if (v === LAND) land++;
  return land / water.length;
}

const SEEDS = [1, 2, 3, 99, -7, 123456789];

describe('makeLandmass', () => {
  it('gives the same land for the same seed and another for another', () => {
    const grid = gridOf(1200, 800);
    expect(makeLandmass(grid, 5, 'continent')).toEqual(makeLandmass(grid, 5, 'continent'));
    expect(makeLandmass(grid, 5, 'continent')).not.toEqual(makeLandmass(grid, 6, 'continent'));
    expect(makeLandmass(grid, 5, 'continent')).not.toEqual(makeLandmass(grid, 5, 'islands'));
  });

  it('covers about the share of the map each kind of world asks for', () => {
    const grid = gridOf(1600, 1000);
    const range: Record<LandKind, [number, number]> = { continent: [0.33, 0.47], islands: [0.28, 0.44], archipelago: [0.1, 0.27] };
    for (const kind of LAND_KINDS) {
      for (const seed of SEEDS) {
        const share = landShare(makeLandmass(grid, seed, kind));
        expect(share, `${kind} ${seed}`).toBeGreaterThanOrEqual(range[kind][0]);
        expect(share, `${kind} ${seed}`).toBeLessThanOrEqual(range[kind][1]);
      }
    }
  });

  it('keeps the sea all around, so that the land never touches the edge', () => {
    const grid = gridOf(1200, 800);
    for (const kind of LAND_KINDS) {
      for (const seed of SEEDS) {
        const water = makeLandmass(grid, seed, kind);
        const margin = Math.floor((0.05 * 800) / CELL);
        for (let j = 0; j < grid.rows; j++) {
          for (let i = 0; i < grid.cols; i++) {
            if (i < margin || j < margin || i >= grid.cols - margin || j >= grid.rows - margin) expect(water[j * grid.cols + i], `${kind} ${seed}`).toBe(SEA);
          }
        }
      }
    }
  });

  it('has no specks: every islet and pond is big enough to be a place of its own', () => {
    const grid = gridOf(1600, 1000);
    for (const kind of LAND_KINDS) {
      for (const seed of SEEDS) {
        const water = makeLandmass(grid, seed, kind);
        const found = labelComponents(water, grid.cols, grid.rows);
        for (let c = 0; c < found.count; c++) {
          expect(found.area[c], `${kind} ${seed}`).toBeGreaterThanOrEqual(found.value[c] === LAND ? 60 : 30);
        }
      }
    }
  });

  it('draws the same world at another resolution of the grid', () => {
    const fine = makeLandmass(gridOf(1600, 1000, 4), 11, 'continent');
    const coarse = makeLandmass(gridOf(1600, 1000, 8), 11, 'continent');
    expect(Math.abs(landShare(fine) - landShare(coarse))).toBeLessThan(0.02);
    let same = 0;
    for (let j = 0; j < 125; j++) for (let i = 0; i < 200; i++) if (coarse[j * 200 + i] === fine[2 * j * 400 + 2 * i]) same++;
    expect(same / (125 * 200)).toBeGreaterThan(0.95);
  });

  it('makes several lands for the island kinds and one big one for a continent', () => {
    const grid = gridOf(1600, 1000);
    const lands = (kind: LandKind, seed: number) => {
      const found = labelComponents(makeLandmass(grid, seed, kind), grid.cols, grid.rows);
      return [...found.area].filter((_, c) => found.value[c] === LAND).sort((a, b) => b - a);
    };
    for (const seed of SEEDS) {
      const continent = lands('continent', seed);
      expect(continent[0]! / continent.reduce((a, b) => a + b, 0), `continent ${seed}`).toBeGreaterThan(0.7);
      expect(lands('islands', seed).length, `islands ${seed}`).toBeGreaterThanOrEqual(2);
      expect(lands('archipelago', seed).length, `archipelago ${seed}`).toBeGreaterThanOrEqual(6);
    }
  });
});
