import type { Context } from './context';
import { labelAnchor, labelBox } from './footprint';
import type { Box } from './footprint';
import { labelStyleOrThrow } from './labelExtent';

/** Writing a name on the map where there is room for it: the biggest size that fits, at the best spot. */

/** How close to the edge of the map a name may come, and how close to other names and symbols. */
const EDGE = 40;
const GAP = 6;

export interface Writing {
  text: string;
  style: string;
  /** Sizes in px to try, the biggest first: a smaller size is tried only when the bigger one fits nowhere. */
  sizes: readonly number[];
  /** Where the middle of the name may go, in the order of preference when there is no `score`. */
  spots: ReadonlyArray<readonly [number, number]>;
  rotation?: number;
  spacing?: number;
  /** Is the ground under the name right for it (all sea, mostly forest…)? */
  accept?: (box: Box) => boolean;
  /** Among the spots where it fits, the one with the highest score gets the name. */
  score?: (box: Box) => number;
  /** Written across rivers and roads, as the names of ranges and seas are. */
  crossLines?: boolean;
  gap?: number;
}

/** Puts the name on the map (and into the layout) and returns the room it takes, or returns null when it fits nowhere. */
export function writeName(ctx: Context, w: Writing): Box | null {
  const { builder, layout } = ctx;
  const style = labelStyleOrThrow(w.style);
  const rotation = w.rotation ?? 0;
  const spacing = w.spacing ?? 0;
  for (const size of w.sizes) {
    let best: { box: Box; anchor: [number, number]; score: number } | null = null;
    for (const [cx, cy] of w.spots) {
      const anchor = labelAnchor(w.text, style, size, cx, cy, rotation, spacing);
      const box = labelBox(w.text, style, size, anchor[0], anchor[1], rotation, spacing);
      if (!layout.holds(box, EDGE) || layout.hits(box, w.gap ?? GAP, w.crossLines) || (w.accept && !w.accept(box))) continue;
      const score = w.score ? w.score(box) : 0;
      if (!best || score > best.score) best = { box, anchor, score };
      if (!w.score) break;
    }
    if (!best) continue;
    builder.label(w.text, best.anchor[0], best.anchor[1], { style: w.style, size, rotation, spacing });
    layout.add(best.box);
    return best.box;
  }
  return null;
}
