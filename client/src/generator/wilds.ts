import { clamp } from '@wondermap/illustrations/kit';
import { BIOME, MOUNTAINS } from './biomes';
import type { BiomeId } from './biomes';
import { findBlobs } from './blobs';
import type { Blob } from './blobs';
import { coarseAt, landScale } from './coarse';
import { isLandAt } from './context';
import type { Context } from './context';
import type { Features } from './features';
import { estimateLabel, labelStyleOrThrow } from './labelExtent';
import { LAKE, cellIndex } from './landmass';
import { share } from './layout';
import type { NameKind } from './names';
import { writeName } from './writing';

/** The names of the ranges, woods, deserts, marshes, cold wastes and lakes, written where the towns left room. */

/** Spacing in px of the points that test what lies under a name. */
const STEP = 16;

/** A name may be written this share of the length of its feature wide, in sizes between these shares of the style's own (× unit). */
const FILL = 0.85;
const SMALLEST = 0.8;
const LARGEST = 1.6;
const SIZE_STEPS = [1, 0.86, 0.74];

/** A range that is at least this much longer than it is broad is named along its length, turned by at most `TILT` radians. */
const LONG = 1.8;
const TILT = 0.5;

/** Where the name is tried, as shares of the length of the feature along it and of its breadth across it. */
const ALONG = [0, 0.2, -0.2];
const ACROSS = [0, 0.25, -0.25];

/** Share of a name that must be over land, how much of its own ground it should have, and what the distance from the middle of the feature costs. */
const ON_LAND = 0.85;
const OFFSET_COST = 0.3;

/** A lake of at least this many planning cells is named, in these sizes (× unit); the name is written beside a lake it does not fit in. */
const MIN_LAKE = 6;
const LAKE_SIZES = [30, 24, 19];
const LAKE_NAME = 0.85;
const BESIDE = 10;

/** A wood is where the tree cover is this thick. */
const WOODED = 0.5;

type Ground = (x: number, y: number) => boolean;

interface Plan {
  name: NameKind;
  style: string;
  blobs: readonly Blob[];
  /** How many on a map with the reference land of `landScale`, and the shortest length in px (× unit) that is worth a name. */
  count: number;
  minLength: number;
  /** The ground the feature is made of. */
  ground: Ground;
  /** Named along its length when it is long and thin. */
  tilts: boolean;
}

function writeFeature(ctx: Context, plan: Plan, blob: Blob, text: string): boolean {
  const { unit, terrain } = ctx;
  const style = labelStyleOrThrow(plan.style);
  const wide = (FILL * blob.length) / estimateLabel(text, style, 1).width;
  const biggest = clamp(wide, SMALLEST * style.size * unit, LARGEST * style.size * unit);
  const rotation = plan.tilts && blob.length >= LONG * blob.breadth ? clamp(blob.angle, -TILT, TILT) : 0;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const spots = ALONG.flatMap((a) =>
    ACROSS.map((p): [number, number] => [blob.x + a * blob.length * cos - p * blob.breadth * sin, blob.y + a * blob.length * sin + p * blob.breadth * cos]),
  );
  return (
    writeName(ctx, {
      text,
      style: plan.style,
      sizes: SIZE_STEPS.map((f) => f * biggest),
      spots,
      rotation,
      crossLines: true,
      accept: (box) => share(box, STEP, (x, y) => isLandAt(terrain, x, y)) >= ON_LAND,
      score: (box) => share(box, STEP, plan.ground) - (OFFSET_COST * Math.hypot(box.cx - blob.x, box.cy - blob.y)) / blob.length,
    }) !== null
  );
}

function nameFeatures(ctx: Context, plan: Plan, scale: number): void {
  const limit = Math.round(plan.count * scale);
  let named = 0;
  let pending: string | null = null;
  for (const blob of plan.blobs) {
    if (named >= limit) return;
    if (blob.length < plan.minLength * ctx.unit) continue;
    pending ??= ctx.namer.name(plan.name);
    if (writeFeature(ctx, plan, blob, pending)) {
      named++;
      pending = null;
    }
  }
}

function nameLakes(ctx: Context, scale: number): void {
  const { coarse, terrain, unit, namer } = ctx;
  const style = labelStyleOrThrow('sea');
  const lakes = findBlobs(coarse, Uint8Array.from(coarse.water, (code) => (code === LAKE ? 1 : 0)), MIN_LAKE);
  const inLake = (x: number, y: number) => terrain.water[cellIndex(terrain.grid, x, y)] === LAKE;
  const limit = Math.round(3 * scale);
  let named = 0;
  let pending: string | null = null;
  for (const lake of lakes) {
    if (named >= limit) return;
    pending ??= namer.name('lake');
    for (const f of LAKE_SIZES) {
      const size = f * unit;
      const half = estimateLabel(pending, style, size).width / 2;
      const spots: Array<[number, number]> = [
        [lake.x, lake.y],
        [lake.x, lake.top - size],
        [lake.x, lake.bottom + size],
        [lake.right + half, lake.y],
        [lake.left - half, lake.y],
      ];
      const box = writeName(ctx, {
        text: pending,
        style: 'sea',
        sizes: [size],
        spots,
        crossLines: true,
        gap: BESIDE,
        accept: (b) => share(b, STEP, inLake) >= LAKE_NAME || share(b, STEP, (x, y) => isLandAt(terrain, x, y)) >= ON_LAND,
      });
      if (box) {
        named++;
        pending = null;
        break;
      }
    }
  }
}

export function nameWilds(ctx: Context, features: Features): void {
  const { terrain, coarse } = ctx;
  const { biome, relief, grid } = terrain;
  const ground = (...ids: BiomeId[]): Ground => (x, y) => ids.some((id) => biome[cellIndex(grid, x, y)] === BIOME[id]);
  const scale = landScale(coarse);
  const plans: Plan[] = [
    { name: 'mountains', style: 'mountain', blobs: features.ranges, count: 4, minLength: 110, ground: (x, y) => relief[cellIndex(grid, x, y)] === MOUNTAINS, tilts: true },
    { name: 'forest', style: 'wild', blobs: features.forests, count: 4, minLength: 190, ground: (x, y) => features.trees[coarseAt(coarse, x, y)]! >= WOODED, tilts: false },
    { name: 'desert', style: 'wild', blobs: features.deserts, count: 2, minLength: 220, ground: ground('desert', 'sand'), tilts: false },
    { name: 'swamp', style: 'wild', blobs: features.swamps, count: 2, minLength: 150, ground: ground('swamp'), tilts: false },
    { name: 'tundra', style: 'wild', blobs: features.wastes, count: 2, minLength: 240, ground: ground('tundra', 'ice', 'snow'), tilts: false },
  ];
  for (const plan of plans) nameFeatures(ctx, plan, scale);
  nameLakes(ctx, scale);
}
