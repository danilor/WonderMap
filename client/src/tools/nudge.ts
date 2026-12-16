import { getTheme } from '@wondermap/illustrations';
import { dragOnPath, followedPath } from '../engine/labelPaths';
import { labelBounds } from '../engine/labels';
import { moveItems } from '../model/ops';
import type { ItemRef, MapDocument } from '../model/types';

/** The document with `refs` moved by (dx, dy). A name on a river or road slides along it, unless its line moves with it. */
export function nudgeItems(doc: MapDocument, refs: readonly ItemRef[], dx: number, dy: number): MapDocument {
  let out = moveItems(doc, refs.map((r) => r.id), dx, dy);
  const lines = new Set(refs.filter((r) => r.kind === 'path').map((r) => r.id));
  const theme = getTheme(doc.themeId);
  for (const ref of refs) {
    const label = ref.kind === 'label' ? doc.labels.find((l) => l.id === ref.id) : undefined;
    const line = label && followedPath(label, doc.paths);
    if (!label || !line || lines.has(line.id)) continue;
    const b = labelBounds(label, theme, undefined, line);
    const from = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
    out = dragOnPath(out, label.id, from, { x: from.x + dx, y: from.y + dy });
  }
  return out;
}
