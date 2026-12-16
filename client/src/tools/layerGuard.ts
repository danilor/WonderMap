import { brushById, symbolById } from '@wondermap/illustrations';
import { layerOfDef, layerOfPath } from '../engine/layers';
import { layerState } from '../model/layers';
import type { LayerId, MapDocument } from '../model/types';
import { useEditor } from '../store/editorStore';
import type { ToolId, ToolOptions } from '../store/editorStore';
import type { Tool } from './types';

/**
 * The tools that add to the map stand still while the layer their next piece would land on is hidden or locked: it
 * could not be seen or picked afterwards. The select and eraser tools need no guard, they only ever reach the layers
 * that can be worked on (see `editableRefs`).
 */

export interface LayerBlock {
  layer: LayerId;
  reason: 'hidden' | 'locked';
}

/** The layers a tool would put something on with its current options. */
export function layersAddedTo(tool: ToolId, options: ToolOptions): LayerId[] {
  switch (tool) {
    case 'terrain':
      return ['terrain'];
    case 'path':
      return [layerOfPath({ style: options.path.style })];
    case 'label':
      return ['labels'];
    case 'symbol': {
      const brush = options.symbol.brush ? brushById.get(options.symbol.brush) : undefined;
      const ids = brush ? brush.items.map((item) => item.symbol) : [options.symbol.id];
      const layers = new Set<LayerId>();
      for (const id of ids) {
        const def = symbolById.get(id);
        if (def) layers.add(layerOfDef(def));
      }
      return [...layers];
    }
    default:
      return [];
  }
}

/** What keeps the tool from working, or `null` when it is free to. */
export function blockFor(tool: ToolId, options: ToolOptions, doc: Pick<MapDocument, 'layers'>): LayerBlock | null {
  for (const layer of layersAddedTo(tool, options)) {
    const state = layerState(doc, layer);
    if (!state.visible) return { layer, reason: 'hidden' };
    if (state.locked) return { layer, reason: 'locked' };
  }
  return null;
}

/** Makes a tool that adds to the map refuse to work, and show it in its cursor, while its layer is hidden or locked. */
export function guarded(id: ToolId, tool: Tool): Tool {
  const blocked = (): boolean => {
    const s = useEditor.getState();
    return blockFor(id, s.options, s.doc) !== null;
  };
  return {
    ...tool,
    cursor: () => (blocked() ? 'not-allowed' : tool.cursor()),
    down(p) {
      if (!blocked()) tool.down?.(p);
    },
    overlay(ctx, o) {
      if (!blocked()) tool.overlay?.(ctx, o);
    },
  };
}
