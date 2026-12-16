import { useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { frames, themes } from '@wondermap/illustrations';
import { Segmented } from '../../components/Segmented';
import { Slider } from '../../components/Slider';
import { setLook, updateSettings } from '../../model/ops';
import { GRID_SCALE_RANGE, MAX_GRID_UNIT } from '../../model/types';
import type { GridKind, MapSettings } from '../../model/types';
import { useEditor } from '../../store/editorStore';
import { burstEdit, flushBurst } from '../burst';

interface DialogProps {
  show: boolean;
  onHide(): void;
}

const GRID_SHAPES: readonly { value: GridKind; label: string; title: string }[] = [
  { value: 'square', label: 'Square', title: 'Square cells' },
  { value: 'hex-flat', label: 'Hex, flat top', title: 'Hexagons with a flat top' },
  { value: 'hex-pointy', label: 'Hex, pointed top', title: 'Hexagons with a pointed top' },
];

/** Look and coastline options of the map. Every change applies at once, so the map behind the dialog shows the result. */
export function SettingsDialog({ show, onHide }: DialogProps) {
  return (
    <Modal
      show={show}
      onHide={() => {
        flushBurst();
        onHide();
      }}
      centered
      scrollable
      backdropClassName="backdrop-soft"
      data-testid="settings-dialog"
    >
      <SettingsForm onHide={onHide} />
    </Modal>
  );
}

function SettingsForm({ onHide }: { onHide(): void }) {
  const doc = useEditor((s) => s.doc);
  const commit = useEditor((s) => s.commit);
  const { settings } = doc;

  const toggle = (key: 'beaches' | 'shallows' | 'grid') => {
    flushBurst();
    commit(updateSettings(doc, { [key]: !settings[key] }));
  };
  const slide = (patch: Partial<MapSettings>) => burstEdit((d) => updateSettings(d, patch));

  return (
    <>
      <Modal.Header closeButton>
        <Modal.Title>Map settings</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="panel-title">Style</div>
        <div className="d-grid gap-2 mb-3">
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-card${t.id === doc.themeId ? ' active' : ''}`}
              data-testid={`theme-${t.id}`}
              onClick={() => {
                flushBurst();
                commit(setLook(doc, { themeId: t.id, frameId: t.frame }));
              }}
            >
              <span className="swatch" style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)` }} />
              <span>
                <strong className="d-block">{t.name}</strong>
                <small className="text-secondary">{t.blurb}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="wm-field">
          <label htmlFor="settings-frame" className="wm-field-label">
            Border
          </label>
          <select
            id="settings-frame"
            className="form-select form-select-sm"
            value={doc.frameId}
            onChange={(e) => {
              flushBurst();
              commit(setLook(doc, { frameId: e.target.value }));
            }}
          >
            {frames.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="panel-title mt-4">Coastline</div>
        <div className="toggle-chips mb-3">
          <button type="button" className={`chip${settings.beaches ? ' active' : ''}`} onClick={() => toggle('beaches')} data-testid="setting-beaches">
            <i className="bi bi-sun" /> Beaches
          </button>
          <button type="button" className={`chip${settings.shallows ? ' active' : ''}`} onClick={() => toggle('shallows')} data-testid="setting-shallows">
            <i className="bi bi-water" /> Shallow water
          </button>
        </div>
        <Slider
          label="Coast roughness"
          value={settings.roughness}
          min={0}
          max={1}
          step={0.05}
          format={(v) => `${Math.round(v * 100)}%`}
          hint="How ragged the shorelines are."
          onChange={(roughness) => slide({ roughness })}
        />

        <div className="panel-title mt-4">Grid</div>
        <div className="toggle-chips mb-3">
          <button type="button" className={`chip${settings.grid ? ' active' : ''}`} onClick={() => toggle('grid')} data-testid="setting-grid">
            <i className="bi bi-grid-3x3" /> Show grid
          </button>
        </div>
        <div className="wm-field">
          <div className="wm-field-label mb-1">Cells</div>
          <Segmented
            label="Grid cells"
            value={settings.gridKind}
            options={GRID_SHAPES}
            onChange={(gridKind) => {
              flushBurst();
              commit(updateSettings(doc, { gridKind }));
            }}
          />
        </div>
        <Slider
          label="Cell size"
          value={settings.gridSize}
          min={20}
          max={500}
          step={10}
          format={(v) => `${v} px`}
          hint="The distance between the centres of two neighbouring cells."
          onChange={(gridSize) => slide({ gridSize })}
        />
        <GridScale scale={settings.gridScale} unit={settings.gridUnit} onChange={slide} />
      </Modal.Body>
      <Modal.Footer>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            flushBurst();
            onHide();
          }}
        >
          Done
        </button>
      </Modal.Footer>
    </>
  );
}

/** The distance typed into the scale box, or `null` while it does not mean anything yet. */
function sensibleAmount(text: string): number | null {
  const n = Number(text);
  return text.trim() !== '' && n >= GRID_SCALE_RANGE.min && n <= GRID_SCALE_RANGE.max ? n : null;
}

/**
 * "1 cell = [6] [miles]": what the ruler reports. Typing passes through texts that mean nothing yet ("0.", an empty
 * unit), so only a sensible value is stored. A box shows what is typed while it has focus, and what is stored otherwise.
 */
function GridScale({ scale, unit, onChange }: { scale: number; unit: string; onChange(patch: Partial<MapSettings>): void }) {
  const [typedAmount, setTypedAmount] = useState<string | null>(null);
  const [typedName, setTypedName] = useState<string | null>(null);
  const amount = typedAmount ?? String(scale);
  const name = typedName ?? unit;

  return (
    <div className="wm-field">
      <div className="wm-field-label mb-1">Scale</div>
      <div className="input-group input-group-sm">
        <span className="input-group-text">1 cell =</span>
        <input
          type="number"
          className={`form-control${sensibleAmount(amount) === null ? ' is-invalid' : ''}`}
          style={{ maxWidth: '40%' }}
          aria-label="Distance one cell stands for"
          min={GRID_SCALE_RANGE.min}
          max={GRID_SCALE_RANGE.max}
          step="any"
          value={amount}
          data-testid="setting-grid-scale"
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setTypedAmount(e.target.value);
            const n = sensibleAmount(e.target.value);
            if (n !== null) onChange({ gridScale: n });
          }}
          onBlur={() => setTypedAmount(null)}
        />
        <input
          type="text"
          className={`form-control${name.trim() ? '' : ' is-invalid'}`}
          aria-label="Unit of distance"
          placeholder="miles"
          maxLength={MAX_GRID_UNIT}
          value={name}
          data-testid="setting-grid-unit"
          onChange={(e) => {
            setTypedName(e.target.value);
            if (e.target.value.trim()) onChange({ gridUnit: e.target.value.trim() });
          }}
          onBlur={() => setTypedName(null)}
        />
      </div>
      <div className="wm-hint">What the Ruler tool tells you, for example 1 cell = 6 miles.</div>
    </div>
  );
}
