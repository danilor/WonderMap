import { combineSeed } from '@wondermap/illustrations/kit';
import { absorbSmall } from './components';
import { LAKE, LAND, SEA } from './landmass';
import type { Grid } from './landmass';
import { fbm, noiseLayer } from './noise';

/** Of the land that is far enough from the sea, the share that becomes lake. */
const LAKE_SHARE = 0.03;

/** Of the short side: lakes keep this far from the sea, and the size of the lake noise. */
const LAKE_INSET = 0.05;
const LAKE_SCALE = 0.17;
const LAKE_OCTAVES = 3;

/** Of the short side squared: a lake smaller than this is filled in again. */
const MIN_LAKE = 0.0006;

const BINS = 512;

/** Turns inland spots that the noise makes low into lakes. `water` is changed in place; lakes are `LAKE`. */
export function addLakes(grid: Grid, water: Uint8Array, seaDistance: Float32Array, seed: number): void {
  const { width, height, cols, rows, cell } = grid;
  const short = Math.min(width, height);
  const layer = noiseLayer(combineSeed(seed, 'lakes'), 'basin');
  const unit = 1 / (LAKE_SCALE * short);
  const inset = LAKE_INSET * short;

  const noise = new Float32Array(cols * rows);
  const bins = new Int32Array(BINS);
  let eligible = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (water[k] !== LAND || seaDistance[k]! < inset) continue;
      const v = fbm(layer, (i + 0.5) * cell * unit, (j + 0.5) * cell * unit, LAKE_OCTAVES);
      noise[k] = v;
      bins[Math.min(BINS - 1, Math.floor(v * BINS))]!++;
      eligible++;
    }
  }
  if (eligible === 0) return;

  let above = 0;
  let level = 0;
  for (let b = BINS - 1; b >= 0; b--) {
    above += bins[b]!;
    if (above > eligible * LAKE_SHARE) {
      level = (b + 1) / BINS;
      break;
    }
  }

  const pond = new Uint8Array(cols * rows);
  for (let k = 0; k < pond.length; k++) pond[k] = water[k] === LAND && seaDistance[k]! >= inset && noise[k]! >= level ? 1 : 0;
  const minLake = Math.max(2, (MIN_LAKE * short * short) / (cell * cell));
  absorbSmall(pond, cols, rows, (v) => (v === 1 ? minLake : 0));
  for (let k = 0; k < pond.length; k++) if (pond[k] === 1 && water[k] !== SEA) water[k] = LAKE;
}
