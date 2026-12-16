import { DEFAULT_LAYER, type LayerId, type LayerSettings, type LayerState, type MapDocument } from './types';

/** Pure helpers for the layer settings of a map (hide, lock and fade a layer). */

export const isDefaultLayer = (s: LayerState): boolean =>
  s.visible === DEFAULT_LAYER.visible && s.locked === DEFAULT_LAYER.locked && s.opacity === DEFAULT_LAYER.opacity;

export function layerState(doc: Pick<MapDocument, 'layers'>, id: LayerId): Readonly<LayerState> {
  return doc.layers?.[id] ?? DEFAULT_LAYER;
}

/** Hidden layers cannot be edited either: you cannot work on what you cannot see. */
export function isLayerEditable(doc: Pick<MapDocument, 'layers'>, id: LayerId): boolean {
  const s = layerState(doc, id);
  return s.visible && !s.locked;
}

/**
 * The layer settings after changing one layer. Layers back at their default are dropped, and `undefined` comes back
 * when none is left, so a map that never used layers keeps no layer data. The same object is returned when nothing changed.
 */
export function patchLayers(layers: LayerSettings | undefined, id: LayerId, patch: Partial<LayerState>): LayerSettings | undefined {
  const before = layers?.[id] ?? DEFAULT_LAYER;
  const after: LayerState = { ...before, ...patch };
  after.opacity = Math.min(1, Math.max(0, Number.isFinite(after.opacity) ? after.opacity : DEFAULT_LAYER.opacity));
  if (after.visible === before.visible && after.locked === before.locked && after.opacity === before.opacity) return layers;
  const next: LayerSettings = { ...layers };
  if (isDefaultLayer(after)) delete next[id];
  else next[id] = after;
  return Object.keys(next).length ? next : undefined;
}
