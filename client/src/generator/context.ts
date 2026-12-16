import type { Layout } from './layout';
import type { MapBuilder } from './MapBuilder';
import type { Coarse } from './coarse';
import { LAND, cellIndex } from './landmass';
import type { Namer } from './names';
import type { Terrain } from './terrain';

/** What the steps that put things on the map share: the land they stand on, the builder they add to and what is taken already. */
export interface Context {
  seed: number;
  /** Symbols and names are drawn this many times larger than in the catalog. */
  unit: number;
  terrain: Terrain;
  coarse: Coarse;
  builder: MapBuilder;
  layout: Layout;
  namer: Namer;
}

/** LAND, SEA or LAKE at a point of the map. */
export function waterAt(terrain: Terrain, x: number, y: number): number {
  return terrain.water[cellIndex(terrain.grid, x, y)]!;
}

export function isLandAt(terrain: Terrain, x: number, y: number): boolean {
  return waterAt(terrain, x, y) === LAND;
}
