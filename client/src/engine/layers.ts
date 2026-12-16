import type { MapTheme, ResolvedSymbol } from '@wondermap/illustrations';
import { isLayerEditable } from '../model/layers';
import { LAYER_IDS } from '../model/types';
import type { ItemRef, LayerId, MapDocument, MapPath, MapSymbol } from '../model/types';
import { isUpright, styleOf } from './paths';
import { defOf } from './symbols';

/**
 * Which layer an item lives on. The layers are fixed strata of the picture (see `LayerId`), so an item never chooses
 * one: a symbol belongs to the stratum its art is drawn in, a path to the paths or, for walls and fences that stand
 * among the symbols, to the objects, and every name to the labels.
 */

const SYMBOL_LAYER: Record<ResolvedSymbol['layer'], LayerId> = {
  ground: 'ground',
  object: 'objects',
  landmark: 'landmarks',
  air: 'air',
};

export function layerOfDef(def: ResolvedSymbol): LayerId {
  return SYMBOL_LAYER[def.layer];
}

export function layerOfSymbol(symbol: MapSymbol): LayerId {
  const def = defOf(symbol);
  return def ? layerOfDef(def) : 'objects';
}

/** A path style is what decides the layer, so a tool can tell where a path it has not drawn yet would land. */
export function layerOfPath(path: Pick<MapPath, 'style'>): LayerId {
  return isUpright(styleOf(path)) ? 'objects' : 'paths';
}

/**
 * Fades the terrain that was just drawn by painting the sea back over it with the missing opacity. The terrain is made of
 * opaque tiles laid on the sea, so this equals drawing it at that opacity, with no scratch canvas as big as the map.
 */
export function fadeTerrain(ctx: CanvasRenderingContext2D, theme: MapTheme, width: number, height: number, opacity: number): void {
  if (opacity >= 1) return;
  ctx.save();
  ctx.globalAlpha *= 1 - opacity;
  ctx.fillStyle = theme.sea.mid;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/** The layers that cannot be worked on, as hidden or locked. Empty for a map that never used layers. */
export function blockedLayers(doc: Pick<MapDocument, 'layers'>): ReadonlySet<LayerId> {
  const blocked = new Set<LayerId>();
  if (doc.layers) for (const id of LAYER_IDS) if (!isLayerEditable(doc, id)) blocked.add(id);
  return blocked;
}

/** Keeps the items that can be worked on, in order. The same array comes back when nothing is lost. */
export function editableRefs(doc: MapDocument, refs: ItemRef[]): ItemRef[] {
  const blocked = blockedLayers(doc);
  if (!blocked.size || !refs.length) return refs;
  const wanted = new Set(refs.map((r) => r.id));
  const layers = new Map<string, LayerId>();
  for (const s of doc.symbols) if (wanted.has(s.id)) layers.set(s.id, layerOfSymbol(s));
  for (const p of doc.paths) if (wanted.has(p.id)) layers.set(p.id, layerOfPath(p));
  const layerOf = (ref: ItemRef): LayerId | undefined => (ref.kind === 'label' ? 'labels' : layers.get(ref.id));
  const kept = refs.filter((ref) => {
    const layer = layerOf(ref);
    return !layer || !blocked.has(layer);
  });
  return kept.length === refs.length ? refs : kept;
}
