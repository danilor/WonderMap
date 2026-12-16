import { clamp } from '@wondermap/illustrations/kit';
import { MOUNTAINS } from './biomes';
import { findBlobs } from './blobs';
import type { Blob } from './blobs';
import { COARSE, centreOf } from './coarse';
import { isLandAt, waterAt } from './context';
import type { Context } from './context';
import type { Box } from './footprint';
import { estimateLabel, labelStyleOrThrow } from './labelExtent';
import { LAND, SEA, cellIndex } from './landmass';
import { share } from './layout';
import { writeName } from './writing';

/**
 * The names that are written over big areas, before the towns are placed so that they get the room they need: the
 * title, the main land and its isles, and the seas.
 */

/** Spacing in px of the points that test what lies under a name. */
const STEP = 16;

/** Title: where it is tried, as shares of the map's size (the bands from the top first, then from the bottom), and its sizes (× unit). */
const TITLE_BANDS = [0.085, 0.115, 0.06, 0.15];
const TITLE_COLUMNS = [0.5, 0.36, 0.64, 0.24, 0.76];
const TITLE_SIZES = [84, 72, 62, 52, 44];
/** Share of the title that must be over the sea: strictly at first, then when there is no other way. */
const TITLE_SEA = [0.97, 0.8];

/** A land at least this long (px × unit) is named in the big engraved style, a shorter one in the style of a kingdom. */
const GRAND_LAND = 900;
/** The name of the main land is this share of its length wide at most, and may be turned this much to follow it (the share of its own angle, up to the limit in radians). */
const LAND_NAME_WIDTH = 0.5;
const LAND_TILT = 0.8;
const TILT_LIMIT = 0.45;
/** Where the name is tried, as shares of the length of the land along it and of its breadth across it, and the shares of the size it is tried at. */
const ALONG = [0, 0.12, -0.12, 0.25, -0.25];
const ACROSS = [0, 0.15, -0.15, 0.3, -0.3];
const LAND_SIZES = [1, 0.88, 0.76, 0.66, 0.56];
/** Share of the name that must be over land, what each share of mountains under it costs, and what each share of the length of the land away from its middle costs. */
const LAND_NAME = 0.85;
const MOUNTAIN_COST = 0.8;
const OFFSET_COST = 0.4;

/** An isle is named from this many planning cells on, a long one in the style of a kingdom; at most this many isles are named. */
const MIN_ISLE_CELLS = 12;
const BIG_ISLE = 600;
const MAX_ISLES = 6;
const ISLE_SIZES = [1, 0.85, 0.72];
/** Share of an isle's name that is over the isle or over the sea around it. */
const ISLE_NAME = 0.85;
const ISLE_SEA = 0.995;
const BESIDE = 14;

/** Seas: one name for this much sea (px²), at most this many; a name goes where the open water is at least this wide (px), and these shares of the short side apart. */
const SEA_PER_NAME = 2_200_000;
const MAX_SEAS = 4;
const OPEN_SEA = 110;
const SEAS_APART = 0.3;
const SEA_EDGE = 140;
const SEA_SIZES = [46, 40, 34, 28];
/** Shifts in px, around the middle of the open water, where its name is tried. */
const SEA_SHIFTS_X = [0, 70, -70, 140, -140, 220, -220];
const SEA_SHIFTS_Y = [0, 50, -50];
const SEA_NAME = 0.995;

function writeTitle(ctx: Context, text: string): void {
  const { terrain, unit } = ctx;
  const { width, height } = terrain.grid;
  const inSea = (x: number, y: number) => waterAt(terrain, x, y) === SEA;
  const spots = [...TITLE_BANDS, ...TITLE_BANDS.map((band) => 1 - band)].flatMap((band) => TITLE_COLUMNS.map((column): [number, number] => [column * width, band * height]));
  for (const need of TITLE_SEA) {
    const accept = (box: Box) => share(box, STEP, inSea) >= need;
    if (writeName(ctx, { text, style: 'title', sizes: TITLE_SIZES.map((size) => size * unit), spots, accept })) return;
  }
}

function writeLand(ctx: Context, land: Blob): void {
  const { namer, unit, terrain } = ctx;
  const text = namer.name('land');
  const styleId = land.length >= GRAND_LAND * unit ? 'continent' : 'region';
  const style = labelStyleOrThrow(styleId);
  const widest = Math.min(style.size * unit, (land.length * LAND_NAME_WIDTH) / estimateLabel(text, style, 1).width);
  const rotation = Math.abs(land.angle) <= TILT_LIMIT ? land.angle * LAND_TILT : 0;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const spots = ALONG.flatMap((a) =>
    ACROSS.map((p): [number, number] => [land.x + a * land.length * cos - p * land.breadth * sin, land.y + a * land.length * sin + p * land.breadth * cos]),
  );
  const onLand = (x: number, y: number) => isLandAt(terrain, x, y);
  const onMountain = (x: number, y: number) => terrain.relief[cellIndex(terrain.grid, x, y)] === MOUNTAINS;
  writeName(ctx, {
    text,
    style: styleId,
    sizes: LAND_SIZES.map((f) => f * widest),
    spots,
    rotation,
    crossLines: true,
    accept: (box) => share(box, STEP, onLand) >= LAND_NAME,
    score: (box) => share(box, STEP, onLand) - MOUNTAIN_COST * share(box, STEP, onMountain) - (OFFSET_COST * Math.hypot(box.cx - land.x, box.cy - land.y)) / land.length,
  });
}

function writeIsle(ctx: Context, isle: Blob): void {
  const { namer, unit, terrain } = ctx;
  const text = namer.name('isle');
  const styleId = isle.length >= BIG_ISLE * unit ? 'region' : 'city';
  const style = labelStyleOrThrow(styleId);
  const onLand = (x: number, y: number) => isLandAt(terrain, x, y);
  const inSea = (x: number, y: number) => waterAt(terrain, x, y) === SEA;
  for (const f of ISLE_SIZES) {
    const size = style.size * unit * f;
    const half = estimateLabel(text, style, size).width / 2;
    const spots: Array<[number, number]> = [
      [isle.x, isle.y],
      [isle.x, isle.top - size - BESIDE],
      [isle.x, isle.bottom + size + BESIDE],
      [isle.right + half + BESIDE, isle.y],
      [isle.left - half - BESIDE, isle.y],
    ];
    const accept = (box: Box) => share(box, STEP, onLand) >= ISLE_NAME || share(box, STEP, inSea) >= ISLE_SEA;
    if (writeName(ctx, { text, style: styleId, sizes: [size], spots, accept })) return;
  }
}

function writeSeas(ctx: Context): void {
  const { coarse, terrain, unit, namer } = ctx;
  const { width, height } = terrain.grid;
  const inSea = (x: number, y: number) => waterAt(terrain, x, y) === SEA;
  let seaCells = 0;
  const open: number[] = [];
  for (let c = 0; c < coarse.water.length; c++) {
    if (coarse.water[c] !== SEA) continue;
    seaCells++;
    const x = centreOf(c % coarse.cols);
    const y = centreOf(Math.floor(c / coarse.cols));
    if (coarse.offshore[c]! >= OPEN_SEA && x >= SEA_EDGE && y >= SEA_EDGE && x <= width - SEA_EDGE && y <= height - SEA_EDGE) open.push(c);
  }
  open.sort((a, b) => coarse.offshore[b]! - coarse.offshore[a]! || a - b);
  const wanted = clamp(Math.round((seaCells * COARSE * COARSE) / SEA_PER_NAME), 1, MAX_SEAS);
  const apart = SEAS_APART * Math.min(width, height);
  const named: Array<[number, number]> = [];
  for (const c of open) {
    if (named.length >= wanted) break;
    const x = centreOf(c % coarse.cols);
    const y = centreOf(Math.floor(c / coarse.cols));
    if (named.some(([nx, ny]) => Math.hypot(nx - x, ny - y) < apart)) continue;
    const spots = SEA_SHIFTS_Y.flatMap((dy) => SEA_SHIFTS_X.map((dx): [number, number] => [x + dx, y + dy]));
    const written = writeName(ctx, {
      text: namer.name('sea'),
      style: 'sea',
      sizes: SEA_SIZES.map((size) => size * unit),
      spots,
      crossLines: true,
      accept: (box) => share(box, STEP, inSea) >= SEA_NAME,
    });
    if (written) named.push([x, y]);
  }
}

/** The title and the names of the lands and seas, which the rest of the map is arranged around. */
export function nameLands(ctx: Context, title: string): void {
  const { coarse } = ctx;
  writeTitle(ctx, title);
  const lands = findBlobs(coarse, Uint8Array.from(coarse.water, (w) => (w === LAND ? 1 : 0)), MIN_ISLE_CELLS);
  const [main, ...isles] = lands;
  if (main) writeLand(ctx, main);
  for (const isle of isles.slice(0, MAX_ISLES)) writeIsle(ctx, isle);
  writeSeas(ctx);
}
