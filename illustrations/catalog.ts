import { categories as categoryList } from './categories';
import { collect } from './collect';
import type { Exports } from './collect';
import { fonts } from './fonts';
import type { BrushDef, CategoryDef, FontDef, LabelStyleDef, MapKind, PathStyleDef, SymbolDef, TerrainDef } from './kit/types';

/**
 * The catalog discovers every art file automatically (Vite `import.meta.glob`).
 * Drop a new `.ts` file in the right folder with a default export and it shows up in the app: no registration needed.
 *
 *   symbols/<category>/*.ts   default export: SymbolDef | SymbolDef[]
 *   terrain/*.ts              default export: TerrainDef
 *   brushes/*.ts              default export: BrushDef | BrushDef[]
 *   paths/*.ts                default export: PathStyleDef
 *   labels/*.ts               default export: LabelStyleDef[]
 *   themes/*.ts               default export: MapTheme       (found by themeCatalog.ts, re-exported below)
 *   frames/*.ts               default export: FrameDef       (found by themeCatalog.ts, re-exported below)
 */

const symbolModules = import.meta.glob<Exports<SymbolDef>>(['./symbols/**/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });
const terrainModules = import.meta.glob<Exports<TerrainDef>>(['./terrain/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });
const brushModules = import.meta.glob<Exports<BrushDef>>(['./brushes/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });
const pathModules = import.meta.glob<Exports<PathStyleDef>>(['./paths/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });
const labelModules = import.meta.glob<Exports<LabelStyleDef>>(['./labels/*.ts', '!./**/*.test.ts'], { eager: true, import: 'default' });

/* ------------------------------------------------------------------------------------ */
/* Resolved definitions (all optional fields filled in)                                 */
/* ------------------------------------------------------------------------------------ */

export type ResolvedSymbol = Required<SymbolDef>;
export type ResolvedTerrain = Required<TerrainDef>;
export type ResolvedBrush = Required<BrushDef>;
export type ResolvedPathStyle = Required<Omit<PathStyleDef, 'under'>> & Pick<PathStyleDef, 'under'>;
export type ResolvedLabelStyle = Required<LabelStyleDef>;
export type ResolvedCategory = Omit<CategoryDef, 'maps'> & { maps: readonly MapKind[] };

/** Every kind of map there is. Art that does not say `maps` is offered on all of them. */
export const MAP_KINDS: readonly MapKind[] = ['world', 'town'];

export const categories: readonly ResolvedCategory[] = [...categoryList]
  .map<ResolvedCategory>((c) => ({ ...c, maps: c.maps ?? MAP_KINDS }))
  .sort((a, b) => a.order - b.order);
export const categoryById: ReadonlyMap<string, ResolvedCategory> = new Map(categories.map((c) => [c.id, c]));

export const symbols: readonly ResolvedSymbol[] = collect<SymbolDef>(symbolModules, 'symbol')
  .map<ResolvedSymbol>((s) => {
    const category = categoryById.get(s.category);
    if (!category) throw new Error(`Symbol "${s.id}" uses unknown category "${s.category}" (declare it in categories.ts)`);
    if (!(s.size[0] > 0 && s.size[1] > 0)) throw new Error(`Symbol "${s.id}" needs a positive size`);
    return {
      ...s,
      anchor: s.anchor ?? [0.5, 0.92],
      variants: Math.max(1, Math.floor(s.variants ?? 6)),
      layer: s.layer ?? category.layer ?? 'object',
      order: s.order ?? 100,
      tags: s.tags ?? [],
      placement: s.placement ?? 'any',
      rotatable: s.rotatable ?? false,
    };
  })
  .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
export const symbolById: ReadonlyMap<string, ResolvedSymbol> = new Map(symbols.map((s) => [s.id, s]));

export const terrains: readonly ResolvedTerrain[] = collect<TerrainDef>(terrainModules, 'terrain')
  .map<ResolvedTerrain>((t) => {
    const group = t.group ?? 'land';
    return { ...t, tileSize: t.tileSize ?? 256, blurb: t.blurb ?? '', group, beach: t.beach ?? (group === 'land' || group === 'dry'), maps: t.maps ?? MAP_KINDS };
  })
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
// A map stores one byte per terrain cell: 0 is the sea and 1..250 index the map's own list of terrain ids.
if (terrains.length > 250) throw new Error('At most 250 terrains are supported');
export const terrainById: ReadonlyMap<string, ResolvedTerrain> = new Map(terrains.map((t) => [t.id, t]));

export { DEFAULT_THEME_ID, frameById, frames, getFrame, getTheme, themeById, themes } from './themeCatalog';

export const pathStyles: readonly ResolvedPathStyle[] = collect<PathStyleDef>(pathModules, 'path style')
  .map<ResolvedPathStyle>((p) => ({ ...p, taper: p.taper ?? false, straight: p.straight ?? false, order: p.order ?? 100, blurb: p.blurb ?? '', maps: p.maps ?? MAP_KINDS, piece: p.piece ?? 0, rise: p.rise ?? 0 }))
  .sort((a, b) => a.order - b.order);
export const pathStyleById: ReadonlyMap<string, ResolvedPathStyle> = new Map(pathStyles.map((p) => [p.id, p]));

export const labelStyles: readonly ResolvedLabelStyle[] = collect<LabelStyleDef>(labelModules, 'label style')
  .map<ResolvedLabelStyle>((l) => ({ ...l, weight: l.weight ?? 400, italic: l.italic ?? false, uppercase: l.uppercase ?? false, order: l.order ?? 100 }))
  .sort((a, b) => a.order - b.order);
export const labelStyleById: ReadonlyMap<string, ResolvedLabelStyle> = new Map(labelStyles.map((l) => [l.id, l]));

export const brushes: readonly ResolvedBrush[] = collect<BrushDef>(brushModules, 'brush')
  .map<ResolvedBrush>((b) => ({ ...b, jitter: b.jitter ?? 0.45, flip: b.flip ?? true, order: b.order ?? 100, blurb: b.blurb ?? '' }))
  .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
export const brushById: ReadonlyMap<string, ResolvedBrush> = new Map(brushes.map((b) => [b.id, b]));

export { fonts };
export const fontList: readonly FontDef[] = fonts;

/* ------------------------------------------------------------------------------------ */
/* Cross-reference validation (fails fast while developing art)                          */
/* ------------------------------------------------------------------------------------ */

for (const b of brushes) {
  if (!categoryById.has(b.category)) throw new Error(`Brush "${b.id}" uses unknown category "${b.category}"`);
  for (const item of b.items) {
    if (!symbolById.has(item.symbol)) throw new Error(`Brush "${b.id}" references unknown symbol "${item.symbol}"`);
  }
}

function checkMaps(what: string, id: string, maps: readonly MapKind[]): void {
  if (maps.length === 0) throw new Error(`${what} "${id}" lists no map kind in \`maps\``);
  for (const kind of maps) {
    if (!MAP_KINDS.includes(kind)) throw new Error(`${what} "${id}" lists unknown map kind "${kind}" (known: ${MAP_KINDS.join(', ')})`);
  }
}
for (const c of categories) checkMaps('Category', c.id, c.maps);
for (const t of terrains) checkMaps('Terrain', t.id, t.maps);
for (const p of pathStyles) {
  checkMaps('Path style', p.id, p.maps);
  if (p.piece < 0 || p.rise < 0) throw new Error(`Path style "${p.id}" needs a positive piece and rise (or none)`);
  if (p.piece > 0 && p.piece < 20) throw new Error(`Path style "${p.id}": pieces shorter than 20 px would make a path too slow to draw`);
}

/* ------------------------------------------------------------------------------------ */
/* Lookups                                                                              */
/* ------------------------------------------------------------------------------------ */

export function symbolsInCategory(categoryId: string): ResolvedSymbol[] {
  return symbols.filter((s) => s.category === categoryId);
}

export function brushesInCategory(categoryId: string): ResolvedBrush[] {
  return brushes.filter((b) => b.category === categoryId);
}

/* ------------------------------------------------------------------------------------ */
/* What each kind of map offers                                                         */
/* ------------------------------------------------------------------------------------ */

/** The art a kind of map offers in its palettes, in library order. The catalog above lists everything; the editor asks here. */
export interface KindCatalog {
  categories: readonly ResolvedCategory[];
  symbols: readonly ResolvedSymbol[];
  brushes: readonly ResolvedBrush[];
  terrains: readonly ResolvedTerrain[];
  pathStyles: readonly ResolvedPathStyle[];
}

function buildKindCatalog(kind: MapKind): KindCatalog {
  const offered = categories.filter((c) => c.maps.includes(kind));
  const ids = new Set(offered.map((c) => c.id));
  return {
    categories: offered,
    symbols: symbols.filter((s) => ids.has(s.category)),
    brushes: brushes.filter((b) => ids.has(b.category)),
    terrains: terrains.filter((t) => t.maps.includes(kind)),
    pathStyles: pathStyles.filter((p) => p.maps.includes(kind)),
  };
}

const kindCatalogs = new Map<MapKind, KindCatalog>(MAP_KINDS.map((kind) => [kind, buildKindCatalog(kind)]));

export function catalogFor(kind: MapKind): KindCatalog {
  return kindCatalogs.get(kind) ?? kindCatalogs.get('world')!;
}
