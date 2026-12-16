import { combineSeed } from '@wondermap/illustrations/kit';

/**
 * Seeded value noise for the world generator. A lookup table is much faster than hashing every lattice point, and the
 * generator asks for tens of millions of samples. The table wraps every 256 lattice cells, which stays unseen because
 * the lowest frequency used has only a handful of cells across a map and the highest about a hundred.
 * Results are in [0, 1].
 */

const SIZE = 256;
const MASK = SIZE - 1;
const TABLE = new Float32Array(SIZE * SIZE);

(function fill() {
  let s = 0x1b873593;
  for (let i = 0; i < TABLE.length; i++) {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    TABLE[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
})();

/** Each octave is turned and doubled in frequency, so that the grid of the lattice does not show in the sum. */
const TURN_A = 1.6;
const TURN_B = 1.2;

/** A different part of the table for every use of the noise, so that two fields of one world are unrelated. */
export interface NoiseLayer {
  readonly ox: number;
  readonly oy: number;
}

export function noiseLayer(seed: number, salt: string): NoiseLayer {
  const h = combineSeed(seed, salt);
  return { ox: (h & 0xffff) / 256, oy: (h >>> 16) / 256 };
}

function sample(x: number, y: number): number {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  const tx = x - fx;
  const ty = y - fy;
  const ix = fx & MASK;
  const iy = fy & MASK;
  const ix1 = (ix + 1) & MASK;
  const iy1 = (iy + 1) & MASK;
  const a = TABLE[iy * SIZE + ix]!;
  const b = TABLE[iy * SIZE + ix1]!;
  const c = TABLE[iy1 * SIZE + ix]!;
  const d = TABLE[iy1 * SIZE + ix1]!;
  const u = tx * tx * (3 - 2 * tx);
  const v = ty * ty * (3 - 2 * ty);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Smooth noise: `x` and `y` are in lattice cells, so the biggest features are about one unit wide. */
export function fbm(layer: NoiseLayer, x: number, y: number, octaves: number, gain = 0.5): number {
  let px = x + layer.ox;
  let py = y + layer.oy;
  let amp = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += sample(px, py) * amp;
    norm += amp;
    amp *= gain;
    const nx = TURN_A * px - TURN_B * py;
    py = TURN_B * px + TURN_A * py;
    px = nx;
  }
  return sum / norm;
}

/** Noise with sharp crests like mountain ridges: 1 on the crest lines, falling to 0 in between. */
export function ridged(layer: NoiseLayer, x: number, y: number, octaves: number, gain = 0.5): number {
  let px = x + layer.ox;
  let py = y + layer.oy;
  let amp = 1;
  let sum = 0;
  let norm = 0;
  let sharp = 1;
  for (let o = 0; o < octaves; o++) {
    let n = 1 - Math.abs(sample(px, py) * 2 - 1);
    n = n * n * sharp;
    sharp = Math.min(1, n * 2);
    sum += n * amp;
    norm += amp;
    amp *= gain;
    const nx = TURN_A * px - TURN_B * py;
    py = TURN_B * px + TURN_A * py;
    px = nx;
  }
  return sum / norm;
}
