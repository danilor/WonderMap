import { useEffect, useRef, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { DEFAULT_THEME_ID, themes } from '@wondermap/illustrations/themes';
import { saveMap } from '../../api/maps';
import { LAND_KINDS } from '../../generator/landmass';
import type { LandKind } from '../../generator/landmass';
import { previewWorld } from '../../generator/preview';
import { makeId } from '../../model/document';
import { MAP_PRESETS } from '../../model/types';
import { navigate } from '../../utils/router';

/** Canvases above this many pixels are not offered: a world that big takes several seconds to make. */
const MAX_AREA = 24_000_000;
const SIZES = MAP_PRESETS.filter((p) => p.width * p.height <= MAX_AREA);

/** The preview waits this long (ms) for the next change, so that typing a seed or clicking through the options stays smooth. */
const PREVIEW_DELAY = 120;

/** Time (ms) the busy state gets to paint before making the world blocks the thread. */
const PAINT_DELAY = 50;

const MAX_SEED = 2 ** 31 - 1;
/** Rolled seeds are short enough to read out to a friend. */
const ROLL_RANGE = 1_000_000;

const KINDS: Record<LandKind, { name: string; blurb: string }> = {
  continent: { name: 'Continent', blurb: 'One great land with a few isles around it.' },
  islands: { name: 'Islands', blurb: 'A handful of big islands.' },
  archipelago: { name: 'Archipelago', blurb: 'Many small islands scattered over the sea.' },
};

/** The seed is the only thing in the dialog that comes from chance, so it is rolled here and not in the generator. */
const rollSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]! % ROLL_RANGE;

function parseSeed(text: string): number | null {
  const seed = Number(text);
  return text.trim() !== '' && Number.isInteger(seed) && Math.abs(seed) <= MAX_SEED ? seed : null;
}

export function RandomWorldDialog({ show, onHide }: { show: boolean; onHide(): void }) {
  return (
    <Modal show={show} onHide={onHide} size="lg" centered data-testid="random-world-dialog">
      <RandomWorldForm onHide={onHide} />
    </Modal>
  );
}

function RandomWorldForm({ onHide }: { onHide(): void }) {
  const [name, setName] = useState('');
  const [sizeId, setSizeId] = useState((SIZES[1] ?? SIZES[0])!.id);
  const [land, setLand] = useState<LandKind>('continent');
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);
  const [seedText, setSeedText] = useState(() => String(rollSeed()));
  const [shown, setShown] = useState<{ seed: number; land: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const { width, height } = SIZES.find((p) => p.id === sizeId) ?? SIZES[0]!;
  const seed = parseSeed(seedText);

  // The generator carries the whole art, so it loads while the options are being chosen and not when "Create" is pressed.
  useEffect(() => {
    void import('../../generator').catch(() => undefined);
  }, []);

  useEffect(() => {
    if (seed === null) return;
    const timer = setTimeout(() => {
      const preview = previewWorld({ seed, width, height, themeId, land });
      const target = canvas.current;
      const context = target?.getContext('2d');
      if (!target || !context) return;
      target.width = preview.width;
      target.height = preview.height;
      context.putImageData(new ImageData(preview.pixels, preview.width, preview.height), 0, 0);
      setShown({ seed, land: preview.land });
    }, PREVIEW_DELAY);
    return () => clearTimeout(timer);
  }, [seed, width, height, themeId, land]);

  async function create() {
    if (seed === null) return;
    setBusy(true);
    setError(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, PAINT_DELAY));
      const { generateWorld } = await import('../../generator');
      const doc = { ...generateWorld({ seed, width, height, themeId, name, land }), id: makeId() };
      // The renderer brings all the art with it, so it is only fetched when there is a picture to draw.
      const thumbnail = await import('../../engine/exportMap').then((m) => m.renderThumbnail(doc)).catch(() => undefined);
      await saveMap(doc, thumbnail);
      navigate(`/editor/${doc.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The world could not be created.');
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (seed !== null && !busy) void create();
      }}
    >
      <Modal.Header closeButton>
        <Modal.Title>Random world</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="row g-4">
          <div className="col-md-5 order-md-2">
            <canvas
              ref={canvas}
              className="random-preview"
              style={{ aspectRatio: `${width} / ${height}` }}
              role="img"
              aria-label="Preview of the world"
              data-seed={shown?.seed}
              data-testid="random-preview"
            />
            <div className="wm-hint" aria-live="polite">
              {shown ? `${Math.round(shown.land * 100)} % land · ${width} × ${height} px` : 'Drawing the preview…'}
            </div>

            <div className="wm-field mt-3 mb-0">
              <label htmlFor="random-seed" className="wm-field-label">
                Seed
              </label>
              <div className="input-group">
                <input
                  id="random-seed"
                  type="number"
                  className="form-control"
                  min={-MAX_SEED}
                  max={MAX_SEED}
                  step={1}
                  value={seedText}
                  data-testid="random-seed"
                  onChange={(e) => setSeedText(e.target.value)}
                />
                <button type="button" className="btn btn-outline-light" title="Roll the dice for another world" data-testid="random-roll" onClick={() => setSeedText(String(rollSeed()))}>
                  <i className="bi bi-dice-5 me-2" />
                  Roll the dice
                </button>
              </div>
              <div className="wm-hint">The same seed and settings always make the same world.</div>
              {seed === null && (
                <div className="text-danger small mt-1" role="alert">
                  The seed is a whole number.
                </div>
              )}
            </div>
          </div>

          <div className="col-md-7 order-md-1">
            <div className="wm-field">
              <label htmlFor="random-name" className="wm-field-label">
                Name
              </label>
              <input
                id="random-name"
                type="text"
                className="form-control"
                placeholder="A name will be made up"
                maxLength={80}
                autoFocus
                value={name}
                data-testid="random-name"
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="wm-field">
              <div className="wm-field-label mb-1" id="random-size-label">
                Canvas size
              </div>
              <div className="scale-grid" role="group" aria-labelledby="random-size-label">
                {SIZES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`scale-option${sizeId === p.id ? ' active' : ''}`}
                    aria-pressed={sizeId === p.id}
                    data-testid={`random-preset-${p.id}`}
                    onClick={() => setSizeId(p.id)}
                  >
                    {p.name.split(' (')[0]}
                    <small>
                      {p.width} × {p.height}
                    </small>
                  </button>
                ))}
              </div>
            </div>

            <div className="wm-field">
              <div className="wm-field-label mb-1" id="random-kind-label">
                Kind of world
              </div>
              <div className="toggle-chips" role="group" aria-labelledby="random-kind-label">
                {LAND_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className={`chip${land === kind ? ' active' : ''}`}
                    aria-pressed={land === kind}
                    data-testid={`random-kind-${kind}`}
                    onClick={() => setLand(kind)}
                  >
                    {KINDS[kind].name}
                  </button>
                ))}
              </div>
              <div className="wm-hint">{KINDS[land].blurb}</div>
            </div>

            <div className="wm-field mb-0">
              <div className="wm-field-label mb-1" id="random-style-label">
                Map style
              </div>
              <div className="d-grid gap-2" role="group" aria-labelledby="random-style-label">
                {themes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-card${t.id === themeId ? ' active' : ''}`}
                    aria-pressed={t.id === themeId}
                    data-testid={`random-theme-${t.id}`}
                    onClick={() => setThemeId(t.id)}
                  >
                    <span className="swatch" style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)` }} />
                    <span>
                      <strong className="d-block">{t.name}</strong>
                      <small className="text-secondary">{t.blurb}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger mt-3 mb-0" role="alert">
            {error}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <button type="button" className="btn btn-outline-light" onClick={onHide}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy || seed === null} data-testid="random-create">
          <i className="bi bi-dice-5 me-2" />
          {busy ? 'Generating…' : 'Create world'}
        </button>
      </Modal.Footer>
    </form>
  );
}
