/**
 * The map document: everything that is saved in a `.wondermap.json` file and sent to the server.
 *
 * Documents are treated as immutable: every edit produces a new object (structural sharing keeps this cheap),
 * which gives undo/redo for free. The only deliberate exception is `TerrainLayer.data`, a large byte array that
 * painting tools mutate in place and announce by bumping `rev` (see `engine/terrain`).
 */

import type { MapKind } from '@wondermap/illustrations';

export type { MapKind };

/**
 * 2: `MapDocument.kind` may be `'town'` (with `parent`) and symbols may carry a `link`.
 * 3: `MapDocument.layers` (hide, lock and fade a layer), labels may follow a path (`onPath`), the grid can be hexagonal
 *    and carries a scale (`gridKind`, `gridScale`, `gridUnit`), and maps may be up to 16000 px on a side.
 * Older files load as they are: every new field is optional or has a default.
 */
export const SCHEMA_VERSION = 3;

/** Terrain is stored on a grid of this many map pixels per cell. All map sizes are multiples of it. */
export const CELL = 4;

export type Point = [x: number, y: number];

export interface TerrainLayer {
  cell: number;
  cols: number;
  rows: number;
  /** Terrain ids used by this layer. A cell value `v > 0` means `ids[v - 1]`; `0` is the sea. */
  ids: readonly string[];
  data: Uint8Array;
  /** Bumped by every in-place change of `data`. */
  rev: number;
}

export interface MapSymbol {
  id: string;
  /** Symbol id from the illustrations catalog. */
  asset: string;
  /** Position of the symbol's anchor point (map px). */
  x: number;
  y: number;
  scale: number;
  /** Radians. */
  rotation: number;
  flip: boolean;
  variant: number;
  /** World maps: id of the town map that opens when this settlement is zoomed into. */
  link?: string;
}

export interface MapPath {
  id: string;
  /** Path style id from the illustrations catalog (river, road…). */
  style: string;
  points: Point[];
  width: number;
}

/** A name that runs along a river or road instead of sitting on its own. */
export interface LabelPathAnchor {
  pathId: string;
  /** How far the text has travelled along the path: 0 puts its start where the path starts, 1 puts its end where the path ends. */
  t: number;
  /** Map px from the line to the middle of the letters as the reader sees them: positive puts the text below the line, negative above it. */
  offset: number;
}

/** How far the text of a name that follows a path may sit from the line. */
export const MAX_PATH_OFFSET = 600;

export interface MapLabel {
  id: string;
  text: string;
  /**
   * Position of the label. While it follows a path (`onPath`) the path decides where the text goes and this only
   * remembers where the label was last put, so detaching it (or deleting the path) leaves the text roughly in place.
   */
  x: number;
  y: number;
  /** Label style id from the illustrations catalog. */
  style: string;
  /** Font size in map px. */
  size: number;
  /** Radians. */
  rotation: number;
  /** -1..1: bends the text along a circular arc (0 = straight). */
  curve: number;
  /** Extra letter spacing in em, added to the style's own spacing. */
  spacing: number;
  /** `null` = use the style / theme color. */
  color: string | null;
  onPath?: LabelPathAnchor;
}

/** Square cells, or hexagons with a flat or a pointed top. */
export const GRID_KINDS = ['square', 'hex-flat', 'hex-pointy'] as const;
export type GridKind = (typeof GRID_KINDS)[number];

/** How far apart the centres of two neighbouring cells may be (map px), what one cell may stand for on the ruler, and how long the name of its unit may be. */
export const GRID_SIZE_RANGE = { min: 10, max: 1000 } as const;
export const GRID_SCALE_RANGE = { min: 0.001, max: 1_000_000 } as const;
export const MAX_GRID_UNIT = 24;

export interface MapSettings {
  /** Automatically paint a sand beach where land meets the sea. */
  beaches: boolean;
  /** Show the light-blue shallow water and ripples around coasts. */
  shallows: boolean;
  /** 0..1 how jagged the coastline is. */
  roughness: number;
  /** Editor-only helper grid (also drawn in exports when asked). */
  grid: boolean;
  gridKind: GridKind;
  /** Map px between the centres of two neighbouring cells (the side of a square, the width of a hexagon across its flats). */
  gridSize: number;
  /** What one cell stands for on the ruler, in `gridUnit`s. */
  gridScale: number;
  gridUnit: string;
}

/**
 * The drawing layers, bottom to top. Each is drawn as a whole, so it can be hidden, locked against editing and faded.
 * Symbols belong to the layer of their kind; rivers and roads to `paths`; walls and fences stand among the objects.
 */
export const LAYER_IDS = ['terrain', 'ground', 'paths', 'objects', 'landmarks', 'air', 'labels'] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export interface LayerState {
  visible: boolean;
  /** A locked layer is still drawn but cannot be selected, painted on, erased or added to. */
  locked: boolean;
  /** 0..1 */
  opacity: number;
}

export const DEFAULT_LAYER: Readonly<LayerState> = { visible: true, locked: false, opacity: 1 };

/** Only layers that differ from the default are stored, so most maps carry no layer data at all. */
export type LayerSettings = Partial<Record<LayerId, LayerState>>;

/** Where a town map came from: the world map and the settlement symbol on it that was zoomed into. */
export interface MapParent {
  mapId: string;
  symbolId: string;
}

export interface MapDocument {
  schema: typeof SCHEMA_VERSION;
  id: string;
  name: string;
  /** `world` maps are painted with the world art, `town` maps with the town art (houses, streets, walls…). */
  kind: MapKind;
  /** Town maps made from a settlement of a world map point back to it. Standalone town maps have none. */
  parent?: MapParent;
  width: number;
  height: number;
  themeId: string;
  frameId: string;
  /** Drives the coastline noise so the same map always renders the same. */
  seed: number;
  settings: MapSettings;
  /** Missing layers are visible, unlocked and opaque (see `layerState`). */
  layers?: LayerSettings;
  terrain: TerrainLayer;
  paths: MapPath[];
  symbols: MapSymbol[];
  labels: MapLabel[];
  createdAt: string;
  updatedAt: string;
}

export type ItemKind = 'symbol' | 'path' | 'label';

export interface ItemRef {
  kind: ItemKind;
  id: string;
}

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const DEFAULT_SETTINGS: MapSettings = {
  beaches: true,
  shallows: true,
  roughness: 0.5,
  grid: false,
  gridKind: 'square',
  gridSize: 100,
  gridScale: 1,
  gridUnit: 'cells',
};

export const LIMITS = {
  minSize: 400,
  /** Largest side of a map in px. */
  maxSize: 16000,
  /** Largest map area in px²: the terrain is drawn tile by tile, so memory stays flat however big the map is. */
  maxArea: 160_000_000,
  maxExportPixels: 64_000_000,
  historyDepth: 100,
  /** Soft cap for the memory held by undo snapshots of the terrain. */
  historyBytes: 160_000_000,
} as const;

export const MAP_PRESETS: readonly { id: string; name: string; width: number; height: number }[] = [
  { id: 'region', name: 'Region (2400 × 1600)', width: 2400, height: 1600 },
  { id: 'world', name: 'World (3200 × 2000)', width: 3200, height: 2000 },
  { id: 'continent', name: 'Continent (4800 × 3200)', width: 4800, height: 3200 },
  { id: 'square', name: 'Square (2800 × 2800)', width: 2800, height: 2800 },
  { id: 'huge', name: 'Huge (8000 × 5000)', width: 8000, height: 5000 },
  { id: 'giant', name: 'Giant (12000 × 8000)', width: 12000, height: 8000 },
];

/** Sizes offered for town maps (a house is about 100 px wide, so a small map holds a village and a large one a city). */
export const TOWN_PRESETS: readonly { id: string; name: string; width: number; height: number }[] = [
  { id: 'small', name: 'Small (1600 × 1100)', width: 1600, height: 1100 },
  { id: 'town', name: 'Medium (2400 × 1600)', width: 2400, height: 1600 },
  { id: 'city', name: 'Large (3200 × 2200)', width: 3200, height: 2200 },
  { id: 'square', name: 'Square (2400 × 2400)', width: 2400, height: 2400 },
];
