import { useEditor } from '../../store/editorStore';
import type { ToolId } from '../../store/editorStore';
import { blockFor } from '../../tools/layerGuard';
import { blockMessage } from '../layerInfo';
import { toolInfo } from '../toolInfo';
import { EraserPanel } from './EraserPanel';
import { LabelPanel } from './LabelPanel';
import { PathPanel } from './PathPanel';
import { RulerPanel } from './RulerPanel';
import { SymbolPanel } from './SymbolPanel';
import { PanPanel, SelectPanel } from './TipPanels';
import { TerrainPanel } from './TerrainPanel';

function PanelBody({ tool }: { tool: ToolId }) {
  switch (tool) {
    case 'terrain':
      return <TerrainPanel />;
    case 'symbol':
      return <SymbolPanel />;
    case 'path':
      return <PathPanel />;
    case 'label':
      return <LabelPanel />;
    case 'eraser':
      return <EraserPanel />;
    case 'pan':
      return <PanPanel />;
    case 'ruler':
      return <RulerPanel />;
    case 'select':
      return <SelectPanel />;
  }
}

/** Says why a tool that adds to the map does nothing: the layer it would add to is hidden or locked. */
function LayerNotice({ tool }: { tool: ToolId }) {
  const options = useEditor((s) => s.options);
  const layers = useEditor((s) => s.doc.layers);
  const panelOpen = useEditor((s) => s.layersOpen);
  const block = blockFor(tool, options, { layers });
  const message = blockMessage(block);
  if (!block || !message) return null;
  return (
    <div className="layer-notice" role="status" data-testid="layer-notice" data-reason={block.reason}>
      <i className={`bi bi-${block.reason === 'hidden' ? 'eye-slash' : 'lock-fill'}`} />
      <span>{message}</span>
      {!panelOpen && (
        <button type="button" className="btn btn-sm btn-outline-light" onClick={() => useEditor.getState().setLayersOpen(true)}>
          Layers
        </button>
      )}
    </div>
  );
}

/** The left-hand panel: shows the options of whichever tool is active. */
export function ToolPanel() {
  const tool = useEditor((s) => s.tool);
  const info = toolInfo(tool);
  return (
    <aside className="side-panel" data-testid="tool-panel" aria-label={`${info.name} options`}>
      <header className="panel-head">
        <h2>{info.name}</h2>
        <p>{info.blurb}</p>
      </header>
      <LayerNotice tool={tool} />
      <PanelBody tool={tool} />
    </aside>
  );
}
