import type { LandKind } from './landmass';

export type { LandKind };

/** The map's seed as the 32-bit integer it is stored as. */
export const seedOf = (seed: number): number => seed | 0;

export interface WorldOptions {
  /** Any 32-bit integer: the same options always give the same world, byte for byte. */
  seed: number;
  /** Map size in px, multiples of the terrain cell (4). */
  width: number;
  height: number;
  themeId: string;
  /** A name is made up from the seed when this is empty or missing. */
  name?: string;
  /** The kind of world. Default 'continent'. */
  land?: LandKind;
}
