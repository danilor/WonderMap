import { layerState } from '../../model/layers';
import { resetLayers, setLayer } from '../../model/ops';
import type { LayerId, LayerState, Rect } from '../../model/types';
import { useEditor } from '../../store/editorStore';
import { burstEdit, flushBurst } from '../burst';
import { LAYER_ROWS } from '../layerInfo';
import type { LayerRow } from '../layerInfo';
import { useBoxReport } from '../useBoxReport';

const percent = (opacity: number) => Math.round(opacity * 100);

/**
 * Floating card in the top-left corner of the map with one row per layer: show or hide it, lock it, and fade it.
 * Every change is an undo step of its own, except dragging a fade slider, which counts as one. `onBox` hears where the card sits.
 */
export function LayersPanel({ onBox }: { onBox(box: Rect | null): void }) {
  const open = useEditor((s) => s.layersOpen);
  const layers = useEditor((s) => s.doc.layers);
  const reportBox = useBoxReport(onBox);
  if (!open) return null;

  const change = (id: LayerId, patch: Partial<LayerState>) => {
    flushBurst();
    const s = useEditor.getState();
    s.commit(setLayer(s.doc, id, patch));
  };
  const fade = (id: LayerId, opacity: number) => burstEdit((doc) => setLayer(doc, id, { opacity }));
  const reset = () => {
    flushBurst();
    const s = useEditor.getState();
    s.commit(resetLayers(s.doc));
  };

  return (
    <aside ref={reportBox} className="layers-panel" data-map-chrome data-testid="layers-panel" aria-label="Layers">
      <div className="inspector-head">
        <i className="bi bi-layers" />
        <h3>Layers</h3>
        <button type="button" className="icon-btn" title="Close (L)" aria-label="Close the layers panel" data-testid="layers-close" onClick={() => useEditor.getState().setLayersOpen(false)}>
          <i className="bi bi-x-lg" />
        </button>
      </div>
      <ul className="layer-list">
        {LAYER_ROWS.map((row) => (
          <LayerLine key={row.id} row={row} state={layerState({ layers }, row.id)} onChange={(patch) => change(row.id, patch)} onFade={(opacity) => fade(row.id, opacity)} />
        ))}
      </ul>
      <div className="inspector-actions">
        <span className="wm-hint flex-fill m-0">Hidden layers are also left out of exported pictures. A locked layer stays in view but cannot be selected or changed.</span>
        <button type="button" className="btn btn-sm btn-outline-light" disabled={!layers} data-testid="layers-reset" onClick={reset}>
          <i className="bi bi-arrow-counterclockwise me-1" />
          Reset
        </button>
      </div>
    </aside>
  );
}

interface LayerLineProps {
  row: LayerRow;
  state: Readonly<LayerState>;
  onChange(patch: Partial<LayerState>): void;
  onFade(opacity: number): void;
}

function LayerLine({ row, state, onChange, onFade }: LayerLineProps) {
  const { id, name, blurb } = row;
  return (
    <li className={`layer-row${state.visible ? '' : ' is-hidden'}${state.locked ? ' is-locked' : ''}`} data-testid={`layer-${id}`} data-visible={state.visible} data-locked={state.locked}>
      <button
        type="button"
        className="icon-btn layer-toggle"
        aria-pressed={state.visible}
        aria-label={`${state.visible ? 'Hide' : 'Show'} ${name}`}
        title={state.visible ? `Hide ${name}` : `Show ${name}`}
        data-testid={`layer-visible-${id}`}
        onClick={() => onChange({ visible: !state.visible })}
      >
        <i className={`bi bi-eye${state.visible ? '' : '-slash'}`} />
      </button>
      <button
        type="button"
        className="icon-btn layer-toggle"
        aria-pressed={state.locked}
        aria-label={`${state.locked ? 'Unlock' : 'Lock'} ${name}`}
        title={state.locked ? `Unlock ${name}` : `Lock ${name}: it stays in view but cannot be selected or changed`}
        data-testid={`layer-lock-${id}`}
        onClick={() => onChange({ locked: !state.locked })}
      >
        <i className={`bi bi-${state.locked ? 'lock-fill' : 'unlock'}`} />
      </button>
      <div className="layer-main">
        <div className="layer-name" title={blurb}>
          {name}
        </div>
        <div className="layer-fade">
          <input
            type="range"
            className="form-range wm-range"
            min={0}
            max={100}
            step={5}
            value={percent(state.opacity)}
            aria-label={`${name} opacity`}
            data-testid={`layer-opacity-${id}`}
            onChange={(e) => onFade(Number(e.target.value) / 100)}
          />
          <span className="wm-field-value layer-percent">{percent(state.opacity)}%</span>
        </div>
      </div>
    </li>
  );
}
