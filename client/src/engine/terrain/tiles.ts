import { combineSeed, context2d, createCanvas, createRng, gradePixels, isIdentityGrade } from '@wondermap/illustrations/kit';
import type { MapTheme, ResolvedTerrain } from '@wondermap/illustrations';
import { boxDownscale } from './tileMips';

/**
 * Terrain tiles: each terrain paints one seamless tile, graded by the theme, then repeated as a pattern.
 * `res` is bitmap pixels per map pixel; it is clamped so a tile never gets huge.
 */

const cache = new Map<string, HTMLCanvasElement>();

/** The resolutions tiles are made at (bitmap px per map px), from far zoomed out to close up. */
const RESOLUTIONS = [0.0625, 0.125, 0.25, 0.5, 1, 2] as const;
/** The finest resolution that is shrunk by averaging for the coarser ones, instead of drawn again at low resolution. */
const MIP_SOURCE = 0.5;

/** The resolution of the tile to paint a view with `pixelScale` bitmap px per map px from: the first that is not finer than needed. */
export function tileResolution(pixelScale: number): number {
  return RESOLUTIONS.find((res) => pixelScale <= res) ?? RESOLUTIONS[RESOLUTIONS.length - 1];
}

export function getTerrainTile(def: ResolvedTerrain, theme: MapTheme, res: number): HTMLCanvasElement {
  const key = `${def.id}|${theme.id}|${res}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const px = Math.round(def.tileSize * res);
  const canvas = createCanvas(px, px);
  const grade = !isIdentityGrade(theme.grade);
  const ctx = context2d(canvas, grade);
  ctx.scale(px / def.tileSize, px / def.tileSize);
  const seed = combineSeed('terrain', def.id);
  def.texture({ ctx, size: def.tileSize, rand: createRng(seed), seed, colors: def.colors });
  if (grade) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const img = ctx.getImageData(0, 0, px, px);
    gradePixels(img.data, theme.grade);
    ctx.putImageData(img, 0, 0);
  }
  cache.set(key, canvas);
  return canvas;
}

export function clearTerrainTiles(): void {
  cache.clear();
  dataCache.clear();
}

export interface TileData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  /** Bitmap pixels per map pixel. */
  res: number;
}

const dataCache = new Map<string, TileData>();

/**
 * Pixel data of a terrain tile, for the CPU terrain painter. The painter samples one texel per bitmap pixel when the tile
 * has the resolution of the bitmap, so the tiles of the coarse levels are box-filtered copies of the 0.5 tile: sampling a
 * fine texture sparsely would alias into noise, an average does not.
 */
export function getTerrainTileData(def: ResolvedTerrain, theme: MapTheme, res: number): TileData {
  const key = `${def.id}|${theme.id}|${res}`;
  const hit = dataCache.get(key);
  if (hit) return hit;
  const tile = res < MIP_SOURCE ? shrunkTile(def, theme, res) : readTile(getTerrainTile(def, theme, res), res);
  dataCache.set(key, tile);
  return tile;
}

function readTile(canvas: HTMLCanvasElement, res: number): TileData {
  const ctx = context2d(canvas, true);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { data: img.data, width: canvas.width, height: canvas.height, res };
}

function shrunkTile(def: ResolvedTerrain, theme: MapTheme, res: number): TileData {
  const source = getTerrainTileData(def, theme, MIP_SOURCE);
  const factor = MIP_SOURCE / res;
  // A tile size that does not divide evenly is drawn again at the smaller size instead.
  if (!Number.isInteger(factor) || source.width % factor !== 0 || source.height % factor !== 0) return readTile(getTerrainTile(def, theme, res), res);
  return { ...boxDownscale(source, factor), res };
}
