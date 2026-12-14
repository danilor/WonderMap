import { symbolById } from '@wondermap/illustrations';
import type { MapDocument, MapSymbol } from '../model/types';
import { archetypeInfo, archetypeOf } from './archetype';

/** Label styles that name a place a person could live in (the others name seas, mountains, kingdoms…). */
const PLACE_STYLES = new Set(['city', 'town', 'village', 'landmark', 'ancient', 'dungeon']);

/** The name written next to a settlement on a map: the closest place label within reach of the symbol, if there is one. */
export function nearbyPlaceName(doc: MapDocument, symbol: MapSymbol): string | null {
  const def = symbolById.get(symbol.asset);
  const reach = Math.max(110, (def ? Math.max(def.size[0], def.size[1]) : 100) * symbol.scale * 0.9);
  let best: { text: string; d: number } | null = null;
  for (const label of doc.labels) {
    const text = label.text.trim();
    if (!text || !PLACE_STYLES.has(label.style)) continue;
    const d = Math.hypot(label.x - symbol.x, label.y - symbol.y);
    if (d <= reach && (!best || d < best.d)) best = { text, d };
  }
  return best ? best.text.slice(0, 80) : null;
}

/** A starting name for the town map of `symbol`: the place label next to it, else e.g. "Village in Aldoria". */
export function suggestTownName(doc: MapDocument, symbol: MapSymbol): string {
  const named = nearbyPlaceName(doc, symbol);
  if (named) return named;
  const kind = archetypeOf(symbol);
  return `${kind ? archetypeInfo(kind).name : 'Town'} in ${doc.name}`.slice(0, 120);
}
