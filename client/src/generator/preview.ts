import { getTheme } from '@wondermap/illustrations/themes';
import { CELL } from '../model/types';
import { BIOME_COLOR, BIOME_IDS } from './biomes';
import { LAKE, LAND } from './landmass';
import type { Grid } from './landmass';
import type { WorldOptions } from './options';
import { seedOf } from './options';
import { makeTerrain } from './terrain';
import type { Terrain } from './terrain';

/**
 * The cheap first stage on its own, drawn in flat colours for the dialog: land, biomes, a hint of relief and the sea
 * in the colours of the theme. It needs no symbols, so the title screen can load it without loading the art.
 */

export interface WorldPreview {
  /** Size of the bitmap in px. */
  width: number;
  height: number;
  /** RGBA, row by row. */
  pixels: Uint8ClampedArray<ArrayBuffer>;
  /** The biome grid behind the picture, as the terrain layer of the full world will hold it at this resolution: 0 is water. */
  biomes: Uint8Array;
  /** Size in px of one bitmap pixel on the map. */
  cell: number;
  /** Share of the map that is land. */
  land: number;
}

/** The preview samples the map on about this many cells across and down. */
const PREVIEW_COLS = 200;
const PREVIEW_ROWS = 150;

/** How much darker flat land, hills and mountains are drawn (indexed by `FLAT`, `HILLS`, `MOUNTAINS`), so that the ranges show. */
const RELIEF_SHADE = [1, 0.93, 0.78];

/** Of the short side: how far the sea stays light at the coast and where it is deepest. */
const SHALLOWS = 0.02;
const DEEPS = 0.12;

type Rgb = readonly [number, number, number];

function parse(hex: string): Rgb {
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blend(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** The cells of the preview: the terrain layer's own when the map is small, coarser when it is big. */
export function previewGrid(width: number, height: number): Grid {
  const cell = Math.max(CELL, width / PREVIEW_COLS, height / PREVIEW_ROWS);
  return { width, height, cols: Math.round(width / cell), rows: Math.round(height / cell), cell };
}

export function previewWorld(options: WorldOptions): WorldPreview {
  const grid = previewGrid(options.width, options.height);
  const terrain = makeTerrain(grid, seedOf(options.seed), options.land ?? 'continent');
  return { ...paint(terrain, options.themeId), biomes: terrain.biome, cell: grid.cell, land: landShare(terrain) };
}

function landShare(terrain: Terrain): number {
  let land = 0;
  for (let i = 0; i < terrain.water.length; i++) if (terrain.water[i] === LAND) land++;
  return land / terrain.water.length;
}

function paint(terrain: Terrain, themeId: string): Pick<WorldPreview, 'width' | 'height' | 'pixels'> {
  const { cols, rows, width, height } = terrain.grid;
  const sea = getTheme(themeId).sea;
  const deep = parse(sea.deep);
  const mid = parse(sea.mid);
  const shallow = parse(sea.shallow);
  const lake = blend(mid, shallow, 0.5);
  const land = BIOME_IDS.map((id) => parse(BIOME_COLOR[id]));
  const short = Math.min(width, height);
  const pixels = new Uint8ClampedArray(cols * rows * 4);
  for (let i = 0; i < cols * rows; i++) {
    let color: Rgb;
    if (terrain.water[i] === LAND) {
      const shade = RELIEF_SHADE[terrain.relief[i]!]!;
      const base = land[terrain.biome[i]! - 1]!;
      color = [base[0] * shade, base[1] * shade, base[2] * shade];
    } else if (terrain.water[i] === LAKE) {
      color = lake;
    } else {
      const away = terrain.seaDistance[i]! / short;
      color = away < SHALLOWS ? blend(shallow, mid, away / SHALLOWS) : blend(mid, deep, Math.min(1, (away - SHALLOWS) / (DEEPS - SHALLOWS)));
    }
    pixels[i * 4] = color[0];
    pixels[i * 4 + 1] = color[1];
    pixels[i * 4 + 2] = color[2];
    pixels[i * 4 + 3] = 255;
  }
  return { width: cols, height: rows, pixels };
}
