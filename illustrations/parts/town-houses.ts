import type { Ctx2D, Rng } from '../kit/types';
import { createRig } from './town-houses-geom';
import type { Rig } from './town-houses-geom';
import { addChimney, addVolume } from './town-houses-volume';
import type { ChimneySpec, VolumeRef, VolumeSpec } from './town-houses-volume';

/** Assembles a house from a list of blocks, chimneys and extras, and paints it into the design box. */

export interface HouseKit {
  rig: Rig;
  rand: Rng;
  /** The blocks of the house, in the order of `HouseSpec.volumes`. */
  vols: readonly VolumeRef[];
}

export interface HouseSpec {
  volumes: readonly VolumeSpec[];
  /** `on` is the index of the block whose roof carries the stack. */
  chimneys?: ReadonlyArray<ChimneySpec & { on?: number }>;
  /** Porches, dormers, props: anything that adds parts to the rig. */
  extras?: ReadonlyArray<(kit: HouseKit) => void>;
  /** Shears the whole house sideways; for crooked shacks and leaning ruins. */
  lean?: number;
}

export function buildHouse(rig: Rig, rand: Rng, spec: HouseSpec): void {
  const vols = spec.volumes.map((v, i) => addVolume(rig, v, rand.fork(`vol${i}`)));
  spec.chimneys?.forEach((c, i) => addChimney(rig, vols[c.on ?? 0]!, c, rand.fork(`chimney${i}`)));
  spec.extras?.forEach((fn, i) => fn({ rig, rand: rand.fork(`extra${i}`), vols }));
}

export function drawTownHouse(ctx: Ctx2D, w: number, h: number, rand: Rng, spec: HouseSpec): void {
  const rig = createRig();
  buildHouse(rig, rand, spec);
  rig.draw(ctx, w, h, spec.lean);
}
