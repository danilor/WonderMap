import { getTheme } from '@wondermap/illustrations';
import type { MapTheme } from '@wondermap/illustrations';
import { layerState } from '../model/layers';
import { centreAlong, readableAngle, TEXT_MIDDLE } from '../model/labelPath';
import { setLabelPath } from '../model/ops';
import type { LabelPathAnchor, MapDocument, MapLabel, MapPath } from '../model/types';
import { labelGeometry, pathOfLabel } from './labels';
import { layerOfPath } from './layers';
import { pathGeometry, trackOf } from './paths';
import { anchorFor, pointAt, projectOnTrack, slide } from './pathText';

/** Choosing the river or road a name follows, and keeping the name where the user puts it along that line. */

/** The path a name follows, but only when there is a line to follow: a path without length leaves the name as plain text. */
export function followedPath(label: MapLabel, paths: readonly MapPath[]): MapPath | undefined {
  const path = pathOfLabel(label, paths);
  return path && trackOf(path) ? path : undefined;
}

/** The path whose centre line is nearest to (x, y) and within `reach` map px of it. `usable` can rule paths out. */
export function nearestPath(paths: readonly MapPath[], x: number, y: number, reach = Infinity, usable: (path: MapPath) => boolean = () => true): MapPath | null {
  let best: MapPath | null = null;
  let bestDistance = reach;
  for (const path of paths) {
    if (!usable(path)) continue;
    const b = pathGeometry(path).bounds;
    if (x < b.x0 - bestDistance || x > b.x1 + bestDistance || y < b.y0 - bestDistance || y > b.y1 + bestDistance) continue;
    const track = trackOf(path);
    if (!track) continue;
    const { distance } = projectOnTrack(track, x, y);
    if (distance <= bestDistance) {
      best = path;
      bestDistance = distance;
    }
  }
  return best;
}

/** The river or road a name put at (x, y) would follow: the nearest line within `reach` map px, among those that can be seen. */
export function pathToFollow(doc: MapDocument, x: number, y: number, reach = Infinity): MapPath | null {
  return nearestPath(doc.paths, x, y, reach, (path) => layerState(doc, layerOfPath(path)).visible);
}

/** The anchor that puts the middle of the name at (x, y), or as close to it as the path allows. */
export function anchorOnPath(label: MapLabel, path: MapPath, theme: MapTheme, x: number, y: number): LabelPathAnchor | null {
  const track = trackOf(path);
  if (!track) return null;
  const { width } = labelGeometry(label, theme);
  return { pathId: path.id, ...anchorFor(track, width, x, y) };
}

/** Where the middle of the letters of a plain name stands: a name is anchored on its baseline, a little below that. */
export function middleOf(label: MapLabel): { x: number; y: number } {
  const up = TEXT_MIDDLE * Math.max(4, label.size);
  return { x: label.x + Math.sin(label.rotation) * up, y: label.y - Math.cos(label.rotation) * up };
}

/** The document with the name running along the path, its text centred on (x, y) as near as the line allows. */
export function followPath(doc: MapDocument, labelId: string, pathId: string, x: number, y: number): MapDocument {
  const label = doc.labels.find((l) => l.id === labelId);
  const path = doc.paths.find((p) => p.id === pathId);
  const anchor = label && path ? anchorOnPath(label, path, getTheme(doc.themeId), x, y) : null;
  return anchor ? setLabelPath(doc, labelId, anchor) : doc;
}

/** The anchor of a name that was dragged from `from` to `to` along its path, starting from the anchor it has. */
export function slideOnPath(label: MapLabel, path: MapPath, theme: MapTheme, from: { x: number; y: number }, to: { x: number; y: number }): LabelPathAnchor | null {
  const track = trackOf(path);
  if (!track || !label.onPath) return null;
  const { width } = labelGeometry(label, theme, path);
  return { pathId: path.id, ...slide(track, width, label.onPath, from, to) };
}

/** The document with a name that runs along a path dragged from `from` to `to`. Any other name stays as it is. */
export function dragOnPath(doc: MapDocument, labelId: string, from: { x: number; y: number }, to: { x: number; y: number }): MapDocument {
  const label = doc.labels.find((l) => l.id === labelId);
  const path = label && followedPath(label, doc.paths);
  const anchor = label && path ? slideOnPath(label, path, getTheme(doc.themeId), from, to) : null;
  return anchor ? setLabelPath(doc, labelId, anchor) : doc;
}

export interface Place {
  x: number;
  y: number;
  rotation: number;
}

/** Where a plain name must stand to look just as it does on its path (straight along the middle of the text). */
export function placeOffPath(label: MapLabel, path: MapPath, theme: MapTheme): Place | null {
  const track = trackOf(path);
  const anchor = label.onPath;
  if (!track || !anchor) return null;
  const { width, size } = labelGeometry(label, theme, path);
  const middle = centreAlong(track.length, width, anchor.t);
  const from = pointAt(track, middle - width / 2);
  const to = pointAt(track, middle + width / 2);
  const rotation = readableAngle(Math.atan2(to.y - from.y, to.x - from.x));
  const on = pointAt(track, middle);
  // The offset runs from the line to the middle of the letters, and a name is anchored on its baseline a little below it.
  const down = anchor.offset + TEXT_MIDDLE * size;
  return { x: on.x - Math.sin(rotation) * down, y: on.y + Math.cos(rotation) * down, rotation };
}
