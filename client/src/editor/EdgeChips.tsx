import type { Rect } from '../model/types';
import { useEditor } from '../store/editorStore';
import { layoutChips } from './chipLayout';
import type { Side } from './chipLayout';

const LABELS: Record<Side, string> = {
  top: 'Add canvas above',
  right: 'Add canvas to the right',
  bottom: 'Add canvas below',
  left: 'Add canvas to the left',
};

/**
 * The round "+" buttons next to each edge of the map that open the Add Canvas dialog.
 * `avoid` lists the cards floating over the map (the Inspector, the Layers panel): the chips keep out from under them.
 */
export function EdgeChips({ onExpand, avoid }: { onExpand(side: Side): void; avoid: readonly Rect[] }) {
  const camera = useEditor((s) => s.camera);
  const viewport = useEditor((s) => s.viewport);
  const mapWidth = useEditor((s) => s.doc.width);
  const mapHeight = useEditor((s) => s.doc.height);

  const chips = layoutChips(camera, viewport, { width: mapWidth, height: mapHeight }, avoid);

  return (
    <>
      {chips.map((chip) => (
        <button
          key={chip.side}
          type="button"
          data-map-chrome
          data-side={chip.side}
          className="edge-chip"
          title={LABELS[chip.side]}
          aria-label={LABELS[chip.side]}
          style={{ left: chip.x, top: chip.y }}
          onClick={() => onExpand(chip.side)}
        >
          <i className="bi bi-plus-lg" />
        </button>
      ))}
    </>
  );
}
