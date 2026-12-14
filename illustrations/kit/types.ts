/**
 * Core types shared by every illustration.
 *
 * COORDINATE SYSTEM: a symbol is drawn in its own "design box" `[0, w] x [0, h]` (y grows downward).
 * `size` is the box in map pixels at scale 1. The engine rasterizes it at the resolution it needs,
 * so always draw in design units and never assume a pixel density.
 *
 * LIGHT: comes from the TOP-LEFT. Lit faces face left/up, shaded faces face right/down.
 */

export type Vec2 = readonly [x: number, y: number];

/**
 * The kinds of map the editor knows. A world map is painted from far above; a town map zooms into one settlement
 * (houses, streets, markets…). Categories, terrains and path styles say which kinds offer them (`maps`).
 */
export type MapKind = 'world' | 'town';

/** Canvas context every illustration draws with. */
export type Ctx2D = CanvasRenderingContext2D;

/** Small seeded random generator. Use it for ALL randomness inside art code (never Math.random). */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Float in [min, max). */
  range(min: number, max: number): number;
  /** Integer in [min, max] (inclusive). */
  int(min: number, max: number): number;
  /** True with probability p. */
  chance(p: number): boolean;
  /** Random element. */
  pick<T>(items: readonly T[]): T;
  /** -1 or 1. */
  sign(): 1 | -1;
  /** Approximately normal distributed number (mean 0, sd ~0.5). */
  gauss(): number;
  /** Independent child generator derived from this one's seed (stable for the same salt). */
  fork(salt: number | string): Rng;
  /** The seed this generator was created with. */
  readonly seed: number;
}

export interface DrawContext {
  ctx: Ctx2D;
  /** Design box width / height (the same numbers as `SymbolDef.size`). */
  w: number;
  h: number;
  /** Seeded generator: identical for the same (symbol id, variant). */
  rand: Rng;
  /** Variant index in `[0, variants)`. */
  variant: number;
  seed: number;
}

/**
 * Drawing order bucket: ground decals first, then upright objects (y-sorted), then landmarks such as settlements
 * (y-sorted, always above plain objects so a forest can not hide a town) and finally things in the air.
 */
export type SymbolLayer = 'ground' | 'object' | 'landmark' | 'air';

export interface SymbolDef {
  /** Stable unique id, e.g. `mountain.brown`. Saved in map files: NEVER rename a published id. */
  id: string;
  name: string;
  /** Id of a category declared in `categories.ts`. */
  category: string;
  /** Design box in map pixels at scale 1 (include room for outlines and shadows). */
  size: readonly [number, number];
  /** Normalized ground-contact point inside the box. Default `[0.5, 0.92]`. Used for placement + depth sorting. */
  anchor?: readonly [number, number];
  /** Number of distinct looks (seeds). Default 6. More variants = more memory. */
  variants?: number;
  layer?: SymbolLayer;
  /** Sort position in the library (lower first, default 100). */
  order?: number;
  /** Extra search keywords. */
  tags?: readonly string[];
  /** Hint for the UI/tools: where this normally goes. */
  placement?: 'land' | 'sea' | 'any';
  /** Allow free rotation in the inspector (ships, serpents, …). Default false. */
  rotatable?: boolean;
  /** Paint the art. Keep it inside `[0,w] x [0,h]`; only a small margin (see `overdraw` in `kit/bounds.ts`) is tolerated. */
  draw(d: DrawContext): void;
}

export interface CategoryDef {
  id: string;
  name: string;
  /** Bootstrap-icons class name without the `bi-` prefix. */
  icon: string;
  order: number;
  blurb?: string;
  /** Layer used by the symbols of this category that do not name one. Default `'object'`. */
  layer?: SymbolLayer;
  /** The kinds of map whose library offers this category (its brushes follow). Default: every kind. */
  maps?: readonly MapKind[];
}

/** Context passed to a terrain texture painter: draw ONE seamless tile covering `[0,size]^2`. */
export interface TextureContext {
  ctx: Ctx2D;
  size: number;
  rand: Rng;
  seed: number;
  colors: TerrainColors;
}

export interface TerrainColors {
  base: string;
  light: string;
  dark: string;
}

export interface TerrainDef {
  /** Stable unique id, saved in map files (e.g. `grass`). Never rename a published id. */
  id: string;
  name: string;
  /** Color shown in the UI and on the minimap. */
  swatch: string;
  /** Sort position in the palette (lower first). */
  order: number;
  colors: TerrainColors;
  /** Tile edge in map px. Default 256. */
  tileSize?: number;
  /** Paint a seamless tile. The context is already scaled so you draw in `[0,size]^2`; use `kit/texture.ts` helpers so edges wrap around. */
  texture(t: TextureContext): void;
  /** Short description for the palette tooltip. */
  blurb?: string;
  /** Rough family of the terrain. Decides the default for `beach`. */
  group?: 'land' | 'cold' | 'dry' | 'wet';
  /** Gets a sandy beach rim where it meets the sea (when the map has beaches on). Default: groups `land` and `dry`. */
  beach?: boolean;
  /** The kinds of map whose palette offers this terrain. Default: every kind. */
  maps?: readonly MapKind[];
}

export interface ColorGrade {
  saturation?: number;
  brightness?: number;
  contrast?: number;
  /** 0..1 amount of sepia toning. */
  sepia?: number;
  /** Tint color blended over the result. */
  tint?: string;
  tintAmount?: number;
}

export interface MapTheme {
  id: string;
  name: string;
  blurb: string;
  /** [land, sea] swatch colors for the UI preview. */
  swatch: readonly [string, string];
  sea: {
    deep: string;
    mid: string;
    shallow: string;
    /** Ripple line color (drawn with alpha around the coast). */
    ripple: string;
    /** 0..1 strength of large-scale mottling on the water. */
    mottle: number;
  };
  coast: {
    ink: string;
    /** Outline width in map px. */
    inkWidth: number;
    /** Shadow color cast on the water by the land. */
    shadow: string;
    /** 0..1 darkening of land near the coast. */
    innerShade: number;
  };
  paper: {
    color: string;
    /** 0..1 strength of the paper texture multiplied over the whole map. */
    strength: number;
    /** 0..1 edge darkening. */
    vignette: number;
  };
  /** Applied to terrain textures and to every symbol sprite. */
  grade: ColorGrade;
  label: { color: string; halo: string };
  /** Default frame id for new maps. */
  frame: string;
  /** Generic ink color for lines (rivers outline, roads…). */
  ink: string;
}

/** A path style (river / road / trail / border). */
export interface PathStyleDef {
  id: string;
  name: string;
  icon: string;
  /** Default and allowed width (map px). */
  width: number;
  minWidth: number;
  maxWidth: number;
  /** Width grows from source to mouth (rivers). */
  taper?: boolean;
  /** Keep the corners the user drew instead of smoothing them into curves (walls, fences). */
  straight?: boolean;
  order?: number;
  blurb?: string;
  /** The kinds of map whose path tool offers this style. Default: every kind. */
  maps?: readonly MapKind[];
  /**
   * Makes the style *upright* (walls, fences, hedges): something that stands on the ground and rises above the line.
   * The map cuts the path into pieces about this long (map px) and draws every piece in depth order together with the
   * symbols, so a house behind a wall is hidden by it and a house in front of it covers it. `draw` is then called once
   * per piece, with `piece` set. Flat styles (rivers, roads, streets) leave this out and are drawn whole, under the symbols.
   */
  piece?: number;
  /** How far an upright style reaches above its line (map px), so the map can tell which pieces are in view. */
  rise?: number;
  /**
   * Optional first pass. The map calls it for every path before it draws any path with `draw`, so streets that cross or
   * join merge into one junction: paint edges, kerbs and shadows here and only the surface in `draw`.
   * Upright styles (`piece`) do not use it.
   */
  under?(p: PathDrawContext): void;
  /**
   * Draw the already-smoothed polyline. `widths[i]` is the half-resolved width at `points[i]`.
   * The context is in map space (1 unit = 1 map px, times the render scale already applied).
   */
  draw(p: PathDrawContext): void;
}

/** Where one piece of an upright path style sits on its path. Distances are along the line, in map px. */
export interface PathPieceInfo {
  /**
   * Distance along the whole path of the piece's first point. Add the distance walked along the piece to it to keep
   * patterns (stones, posts, merlons) continuous across pieces.
   */
  offset: number;
  /** Length of the piece's points. Neighbouring pieces overlap by a pixel or two so no seam shows between them. */
  length: number;
  /**
   * The stretch of the path that belongs to this piece, as distances along the whole path (`offset <= start < end`).
   * Pieces overlap at their ends, but their stretches do not: draw each separate feature (merlon, post, stone) in
   * the piece whose stretch holds its start, and it is drawn exactly once.
   */
  start: number;
  end: number;
  /** Length of the whole path. */
  total: number;
  /** Draw the end of the wall/fence only on the first and last piece. */
  first: boolean;
  last: boolean;
}

export interface PathDrawContext {
  ctx: Ctx2D;
  points: readonly Vec2[];
  widths: readonly number[];
  theme: MapTheme;
  /**
   * Seeded generator. For an upright style every piece gets the same one, so draw each feature (stone, post, merlon)
   * with `rand.fork(n)`, where `n` comes from its distance along the path: the look then does not depend on where the
   * path was cut.
   */
  rand: Rng;
  /** Render scale (map px → bitmap px). Use it to keep hairlines visible when zoomed out. */
  scale: number;
  /** Set when the style is upright: `points` and `widths` then hold just this piece of the path. */
  piece?: PathPieceInfo;
}

export interface BrushItem {
  /** Symbol id. */
  symbol: string;
  weight: number;
}

/** A scatter preset: dragging paints many symbols at once. */
export interface BrushDef {
  id: string;
  name: string;
  category: string;
  items: readonly BrushItem[];
  /** Average spacing between symbols in map px at scale 1. */
  spacing: number;
  /** Random scale range around 1. */
  scale: readonly [number, number];
  /** Random positional jitter as a fraction of spacing. */
  jitter?: number;
  /** Mirror randomly. Default true. */
  flip?: boolean;
  order?: number;
  blurb?: string;
}

export interface LabelStyleDef {
  id: string;
  name: string;
  /** Font id from `fonts/index.ts`. */
  font: string;
  /** Font size in map px. */
  size: number;
  weight?: number;
  italic?: boolean;
  /** Letter spacing in em. */
  spacing: number;
  uppercase?: boolean;
  /** `null` = use the theme label color. */
  color: string | null;
  /** `null` = use the theme halo color. */
  halo: string | null;
  haloWidth: number;
  order?: number;
}

export interface FrameDef {
  id: string;
  name: string;
  /** Pixels reserved on each side (the frame is drawn inside the map bounds). */
  inset: number;
  draw(d: { ctx: Ctx2D; width: number; height: number; theme: MapTheme; rand: Rng }): void;
}

export interface FontDef {
  id: string;
  name: string;
  /** CSS family name as registered by the @fontsource import. */
  family: string;
  weights: readonly number[];
  styles: readonly ('normal' | 'italic')[];
}
