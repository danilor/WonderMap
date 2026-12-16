import { useCallback, useRef, useState } from 'react';
import { WORKSPACE_COLOR } from '../engine/MapRenderer';
import type { Rect } from '../model/types';
import { useEditor } from '../store/editorStore';
import { createTools } from '../tools';
import { EdgeChips } from './EdgeChips';
import type { Side } from './chipLayout';
import { LabelEditor } from './LabelEditor';
import { createViewState } from './viewState';
import { useMapInput } from './useMapInput';
import { useRenderLoop } from './useRenderLoop';

/**
 * The canvas area of the editor: the map, the tool overlay, the "+" edge buttons and the label text box.
 * `avoid` lists the cards floating over the map (the Inspector, the Layers panel), which the "+" buttons keep clear of.
 */
export function MapView({ onExpand, avoid }: { onExpand(side: Side): void; avoid: readonly Rect[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [tools] = useState(createTools);
  const [view] = useState(createViewState);
  const fitOnFirstMeasure = useCallback(() => useEditor.getState().fit(), []);

  useRenderLoop(containerRef, mapRef, overlayRef, tools, view, fitOnFirstMeasure);
  useMapInput(containerRef, tools, view);

  return (
    <div ref={containerRef} className="map-view" data-testid="map-view" style={{ background: WORKSPACE_COLOR }}>
      <canvas ref={mapRef} className="map-canvas" data-testid="map-canvas" />
      <canvas ref={overlayRef} className="map-overlay" />
      <EdgeChips onExpand={onExpand} avoid={avoid} />
      <LabelEditor />
    </div>
  );
}
