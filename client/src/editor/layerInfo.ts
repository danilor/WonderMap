import { LAYER_IDS } from '../model/types';
import type { LayerId } from '../model/types';
import type { LayerBlock } from '../tools/layerGuard';

/** What the editor calls each layer of the map, and how it describes it. */
const INFO: Record<LayerId, { name: string; blurb: string }> = {
  terrain: { name: 'Land & sea', blurb: 'The land, the sea, the coasts and the shallows' },
  ground: { name: 'Ground details', blurb: 'Grass, flowers and other marks that lie flat on the ground' },
  paths: { name: 'Rivers & roads', blurb: 'Rivers, roads and borders' },
  objects: { name: 'Stamps', blurb: 'Mountains, trees, buildings, walls and fences' },
  landmarks: { name: 'Landmarks', blurb: 'Towns, castles and other places that stand out' },
  air: { name: 'Sky', blurb: 'Birds, clouds and other things that fly' },
  labels: { name: 'Names', blurb: 'Every name and label, also the ones that run along a river or road' },
};

export interface LayerRow {
  id: LayerId;
  name: string;
  blurb: string;
}

/** The rows of the Layers panel. The top of the picture comes first, so the list reads like the stack on the map. */
export const LAYER_ROWS: readonly LayerRow[] = [...LAYER_IDS].reverse().map((id) => ({ id, ...INFO[id] }));

export const layerName = (id: LayerId): string => INFO[id].name;

/** Why a tool does nothing, in words for the tool panel; `null` when nothing stands in its way. */
export function blockMessage(block: LayerBlock | null): string | null {
  if (!block) return null;
  const name = layerName(block.layer);
  return block.reason === 'hidden' ? `The “${name}” layer is hidden. Show it in the Layers panel to work on it.` : `The “${name}” layer is locked. Unlock it in the Layers panel to work on it.`;
}
