import type { ToolId } from '../store/editorStore';
import { createEraserTool } from './eraserTool';
import { createLabelTool } from './labelTool';
import { guarded } from './layerGuard';
import { createPathTool } from './pathTool';
import { createRulerTool } from './rulerTool';
import { createSelectTool } from './selectTool';
import { createSymbolTool } from './symbolTool';
import { createTerrainTool } from './terrainTool';
import type { Tool } from './types';

/**
 * One instance of every tool (tools keep their gesture state in a closure).
 * Panning is handled by the map view itself, so the pan tool only supplies the cursor.
 * The tools that add to the map are guarded: they refuse to work on a hidden or locked layer.
 */
export function createTools(): Record<ToolId, Tool> {
  return {
    select: createSelectTool(),
    pan: { cursor: () => 'grab' },
    ruler: createRulerTool(),
    terrain: guarded('terrain', createTerrainTool()),
    symbol: guarded('symbol', createSymbolTool()),
    path: guarded('path', createPathTool()),
    label: guarded('label', createLabelTool()),
    eraser: createEraserTool(),
  };
}

export type { Tool, PointerInfo, OverlayInfo } from './types';
