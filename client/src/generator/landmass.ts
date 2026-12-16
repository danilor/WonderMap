import { combineSeed, createRng } from '@wondermap/illustrations/kit';
import type { Rng } from '@wondermap/illustrations/kit';
import { absorbSmall, labelComponents } from './components';
import { fbm, noiseLayer } from './noise';

/**
 * Stage 1a: where the land is. A few blobs say roughly where the continents go, warped noise makes the coasts, and a
 * threshold picked from the sample quantile gives the wanted share of land. Everything is measured in px of the map, so
 * the same world comes out at any resolution of the grid.
 */

export type LandKind = 'continent' | 'islands' | 'archipelago';

export const LAND_KINDS: readonly LandKind[] = ['continent', 'islands', 'archipelago'];

/** What a cell of the water map holds. */
export const LAND = 0;
export const SEA = 1;
export const LAKE = 2;

export interface Grid {
  /** Map size in px. */
  width: number;
  height: number;
  cols: number;
  rows: number;
  /** Size of a cell in px: 4 for the terrain layer, more for a preview. */
  cell: number;
}

/** The cell that holds a point of the map (the nearest one for a point outside). */
export function cellIndex(grid: Grid, x: number, y: number): number {
  const i = Math.min(grid.cols - 1, Math.max(0, Math.floor(x / grid.cell)));
  const j = Math.min(grid.rows - 1, Math.max(0, Math.floor(y / grid.cell)));
  return j * grid.cols + i;
}

/** Share of the map the land covers before the specks are removed. */
const LAND_SHARE: Record<LandKind, number> = { continent: 0.41, islands: 0.37, archipelago: 0.2 };

/** Of the short side: the sea that is always left at the edges, how far inside it the land is allowed to rise, and how much it is pulled down there. */
const SEA_MARGIN = 0.07;
const EDGE_RAMP = 0.12;
const EDGE_DROP = 1.5;

/** Of the short side: how far the warp pushes the coast, and the size of its waves. */
const WARP_AMOUNT = 0.15;
const WARP_SCALE = 0.55;
const WARP_OCTAVES = 5;

/** How strongly the noise bends the coast compared with the blobs (the blobs rise from 0 at their edge to 1): less for many small islands, or they merge. */
const COAST_NOISE: Record<LandKind, number> = { continent: 1.0, islands: 0.9, archipelago: 0.5 };
const COAST_OCTAVES = 6;

/** How much of its strength each finer octave of the noises keeps: high, so that bays and capes come in all sizes. */
const GAIN = 0.62;

/** Of the short side squared: land and water patches smaller than this are removed. */
const MIN_ISLET = 0.0011;
const MIN_POND = 0.0007;

/** The threshold is taken from this many samples across the map, whatever the grid, so previews and maps agree on it. */
const QUANTILE_COLS = 128;

/** How many places are tried for each blob. */
const TRIES = 48;

/** How far the coast may grow the blobs, as a share of their radius: the share of land that is asked for is not worth merging the islands. */
const MAX_GROWTH: Record<LandKind, number> = { continent: Infinity, islands: 0.45, archipelago: 0.4 };

interface Blob {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  cos: number;
  sin: number;
}

function blob(cx: number, cy: number, rx: number, ry: number, rotation: number): Blob {
  return { cx, cy, rx, ry, cos: Math.cos(rotation), sin: Math.sin(rotation) };
}

interface Placing {
  count: number;
  /** Radius of blob `i` as a share of the short side; they are placed in this order, so that the big ones find room first. */
  radius: (i: number, count: number) => number;
  /** How far apart the centres should be, in the sum of the radii (the coast grows the blobs again). */
  apart: number;
  /** A blob with less room than this to its neighbours is left out instead of merging with them. */
  minRoom: number;
  /** Clusters the blobs gather in. */
  around?: { x: number; y: number; spread: number }[];
}

/** Places the blobs, each as far from the others as it can be among a few tries. */
function spread(rng: Rng, grid: Grid, o: Placing): Blob[] {
  const { width, height } = grid;
  const short = Math.min(width, height);
  const edge = (SEA_MARGIN + 0.04) * short;
  const blobs: Blob[] = [];
  for (let i = 0; i < o.count; i++) {
    const r = o.radius(i, o.count) * short;
    let best: Blob | null = null;
    let bestRoom = -Infinity;
    for (let tries = 0; tries < TRIES; tries++) {
      let x = rng.range(edge + r * 0.6, width - edge - r * 0.6);
      let y = rng.range(edge + r * 0.6, height - edge - r * 0.6);
      if (o.around) {
        const c = rng.pick(o.around);
        x = Math.min(width - edge, Math.max(edge, c.x + rng.gauss() * c.spread * short));
        y = Math.min(height - edge, Math.max(edge, c.y + rng.gauss() * c.spread * short));
      }
      const candidate = blob(x, y, r * rng.range(0.8, 1.3), r * rng.range(0.8, 1.3), rng.range(0, Math.PI));
      let room = Infinity;
      for (const other of blobs) room = Math.min(room, Math.hypot(other.cx - x, other.cy - y) - (other.rx + candidate.rx) * o.apart);
      if (room > bestRoom) {
        bestRoom = room;
        best = candidate;
      }
    }
    if (best && bestRoom >= o.minRoom) blobs.push(best);
  }
  return blobs;
}

function planBlobs(grid: Grid, kind: LandKind, rng: Rng): Blob[] {
  const { width, height } = grid;
  const short = Math.min(width, height);
  if (kind === 'islands') return spread(rng, grid, { count: rng.int(4, 6), radius: () => rng.range(0.13, 0.22), apart: 1, minRoom: -Infinity });
  if (kind === 'archipelago') {
    const around = Array.from({ length: rng.int(3, 4) }, () => ({ x: rng.range(0.2, 0.8) * width, y: rng.range(0.25, 0.75) * height, spread: 0.3 }));
    const tail = rng.range(0.5, 0.8);
    return spread(rng, grid, { count: rng.int(20, 28), radius: (i, count) => 0.085 - 0.06 * (i / count) ** tail, apart: 1.8, minRoom: 0, around });
  }
  const cx = width / 2 + rng.range(-0.05, 0.05) * width;
  const cy = height / 2 + rng.range(-0.05, 0.05) * height;
  const stretch = Math.min(1.6, width / height);
  const blobs = [blob(cx, cy, 0.15 * short, 0.15 * short, 0)];
  const arms = rng.int(4, 6);
  const phase = rng.range(0, Math.PI * 2);
  for (let i = 0; i < arms; i++) {
    const angle = phase + ((i + rng.range(-0.3, 0.3)) / arms) * Math.PI * 2;
    const length = rng.range(0.2, 0.32) * short;
    const dx = Math.cos(angle) * stretch;
    const dy = Math.sin(angle);
    const offset = length * rng.range(0.55, 0.85);
    blobs.push(blob(cx + dx * offset, cy + dy * offset, length, length * rng.range(0.34, 0.5), Math.atan2(dy, dx)));
  }
  const moons = rng.int(2, 3);
  for (let i = 0; i < moons; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const reach = rng.range(0.38, 0.45);
    const x = Math.min(width * 0.9, Math.max(width * 0.1, cx + Math.cos(angle) * reach * width));
    const y = Math.min(height * 0.9, Math.max(height * 0.1, cy + Math.sin(angle) * reach * height));
    blobs.push(blob(x, y, rng.range(0.05, 0.09) * short, rng.range(0.05, 0.09) * short, rng.range(0, Math.PI)));
  }
  return blobs;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** How much land there is at a point: above the threshold is land. */
function landField(grid: Grid, seed: number, kind: LandKind, blobs: readonly Blob[]): (x: number, y: number) => number {
  const { width, height } = grid;
  const short = Math.min(width, height);
  const warpX = noiseLayer(seed, 'warp-x');
  const warpY = noiseLayer(seed, 'warp-y');
  const coast = noiseLayer(seed, 'coast');
  const unit = 1 / (WARP_SCALE * short);
  const coastUnit = 1 / (0.9 * short);
  const coastNoise = COAST_NOISE[kind];
  const margin = SEA_MARGIN * short;
  const ramp = EDGE_RAMP * short;
  return (x, y) => {
    const wx = x + (fbm(warpX, x * unit, y * unit, WARP_OCTAVES, GAIN) - 0.5) * 2 * WARP_AMOUNT * short;
    const wy = y + (fbm(warpY, x * unit, y * unit, WARP_OCTAVES, GAIN) - 0.5) * 2 * WARP_AMOUNT * short;
    let rise = -1;
    for (const b of blobs) {
      const dx = wx - b.cx;
      const dy = wy - b.cy;
      const lx = (dx * b.cos + dy * b.sin) / b.rx;
      const ly = (-dx * b.sin + dy * b.cos) / b.ry;
      const v = 1 - Math.sqrt(lx * lx + ly * ly);
      if (v > rise) rise = v;
    }
    const n = fbm(coast, wx * coastUnit, wy * coastUnit, COAST_OCTAVES, GAIN);
    const field = rise + (n - 0.5) * coastNoise;
    const away = Math.min(x, y, width - x, height - y) - margin;
    if (away < 0) return -10;
    return field - (1 - smooth(0, ramp, away)) * EDGE_DROP;
  };
}

/**
 * The water map of a grid: `LAND`, `SEA` for water that reaches the edge of the map and `LAKE` for water inland
 * (lakes are made later; a bay that has been closed off by the clean-up counts as one).
 */
export function makeLandmass(grid: Grid, seed: number, kind: LandKind): Uint8Array {
  const { width, height, cols, rows, cell } = grid;
  const short = Math.min(width, height);
  const rng = createRng(combineSeed(seed, 'land', kind));
  const field = landField(grid, seed, kind, planBlobs(grid, kind, rng));

  const qRows = Math.max(1, Math.round((QUANTILE_COLS * height) / width));
  const samples = new Float32Array(QUANTILE_COLS * qRows);
  for (let j = 0; j < qRows; j++) {
    for (let i = 0; i < QUANTILE_COLS; i++) samples[j * QUANTILE_COLS + i] = field(((i + 0.5) / QUANTILE_COLS) * width, ((j + 0.5) / qRows) * height);
  }
  samples.sort();
  const quantile = samples[Math.min(samples.length - 1, Math.floor((1 - LAND_SHARE[kind]) * samples.length))]!;
  const threshold = Math.max(quantile, -MAX_GROWTH[kind]);

  const land = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) land[y * cols + x] = field((x + 0.5) * cell, (y + 0.5) * cell) >= threshold ? 1 : 0;
  }

  smoothMask(land, cols, rows);
  smoothMask(land, cols, rows);

  // Land is 1 and water 0 until here; the clean-up works on that and then the codes are set.
  const area = (share: number) => Math.max(2, (share * short * short) / (cell * cell));
  const minIslet = area(MIN_ISLET);
  const minPond = area(MIN_POND);
  absorbSmall(land, cols, rows, (v) => (v === 1 ? minIslet : minPond));

  const parts = labelComponents(land, cols, rows);
  const water = new Uint8Array(cols * rows);
  for (let i = 0; i < water.length; i++) {
    const c = parts.label[i]!;
    water[i] = land[i] === 1 ? LAND : parts.border[c] ? SEA : LAKE;
  }
  return water;
}

/** One pass of a majority filter over the 3 × 3 neighbourhood: rounds off corners and removes one-cell necks. */
function smoothMask(mask: Uint8Array, cols: number, rows: number): void {
  const source = mask.slice();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(rows - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) sum += source[yy * cols + Math.min(cols - 1, Math.max(0, x + dx))]!;
      }
      mask[y * cols + x] = sum >= 5 ? 1 : 0;
    }
  }
}
