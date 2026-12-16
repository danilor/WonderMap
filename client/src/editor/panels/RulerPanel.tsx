import { describeDistance, measure } from '../../model/ruler';
import { useEditor } from '../../store/editorStore';
import { Tips } from './TipPanels';
import type { Tip } from './TipPanels';

const RULER_TIPS: readonly Tip[] = [
  ['Click', 'Add a corner. The line is measured along its straight legs.'],
  ['Double-click', 'Finish the line. Enter does the same.'],
  ['Backspace', 'Take back the last corner.'],
  ['Esc', 'Clear the line.'],
];

/** How many legs are listed before the rest are folded into one line. */
const MAX_LEGS_LISTED = 6;

/** The distance measured so far, and the scale it is told in. */
export function RulerPanel() {
  const ruler = useEditor((s) => s.ruler);
  const settings = useEditor((s) => s.doc.settings);
  const setRuler = useEditor((s) => s.setRuler);

  const { legs, total } = measure(ruler?.points ?? []);
  const whole = describeDistance(total, settings);
  const cell = describeDistance(settings.gridSize, settings);
  const defaultScale = settings.gridScale === 1 && settings.gridUnit === 'cells';

  return (
    <div className="panel-body" data-testid="ruler-panel">
      <section className="panel-section">
        <h3 className="panel-title">Distance</h3>
        {legs.length === 0 ? (
          <p className="wm-hint mb-0">Click on the map to start a line.</p>
        ) : (
          <>
            <div className="ruler-total" data-testid="ruler-total">
              {whole.main}
            </div>
            <div className="wm-hint" data-testid="ruler-detail">
              {whole.detail}
            </div>
            {legs.length > 1 && (
              <ol className="ruler-legs" data-testid="ruler-legs">
                {legs.slice(0, MAX_LEGS_LISTED).map((leg, i) => (
                  <li key={i}>{describeDistance(leg, settings).main}</li>
                ))}
                {legs.length > MAX_LEGS_LISTED && <li className="more">and {legs.length - MAX_LEGS_LISTED} more</li>}
              </ol>
            )}
            <button type="button" className="btn btn-sm btn-outline-light mt-2" data-testid="ruler-clear" onClick={() => setRuler(null)}>
              <i className="bi bi-x-lg me-1" />
              Clear
            </button>
          </>
        )}
      </section>
      <section className="panel-section">
        <h3 className="panel-title">Scale</h3>
        <p className="small mb-1" data-testid="ruler-scale">
          {defaultScale ? `One cell is ${settings.gridSize} px.` : `One cell is ${cell.main} (${settings.gridSize} px).`}
        </p>
        <p className="wm-hint mb-0">Set what a cell stands for in the Style dialog, under Grid.</p>
      </section>
      <Tips title="Measuring" tips={RULER_TIPS} />
    </div>
  );
}
