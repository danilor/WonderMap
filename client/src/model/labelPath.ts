import type { MapLabel, MapPath, Point } from './types';

/** Helpers for names that follow a river or a road (`MapLabel.onPath`). */

/** The label without its path anchor. */
export function withoutPath(label: MapLabel): MapLabel {
  const { onPath: _onPath, ...rest } = label;
  return rest;
}

/** The middle of the letters sits this share of the font size above the baseline, which is where a name is anchored. */
export const TEXT_MIDDLE = 0.32;

/** Average width of a letter as a share of the font size, for code that cannot measure text. */
const LETTER_WIDTH = 0.55;

/** Where the middle of text `width` long is, as a distance along a line of `length`, after it travelled `t` (0..1) of the way. */
export function centreAlong(length: number, width: number, t: number): number {
  return width < length ? width / 2 + Math.min(1, Math.max(0, t)) * (length - width) : length / 2;
}

export interface PolylinePlace {
  x: number;
  y: number;
  /** Direction of travel in radians. */
  angle: number;
}

/**
 * The point where the middle of text `width` long is after it has travelled `t` (0..1) of the way along the polyline
 * through `points`, and the direction there. The engine lays names out along the smoothed curve; this is the plain
 * polyline through the control points, which is close enough to leave a name roughly where it was when its path
 * disappears.
 */
export function placeAlong(points: readonly Point[], t: number, width = 0): PolylinePlace {
  const first = points[0] ?? [0, 0];
  if (points.length < 2) return { x: first[0], y: first[1], angle: 0 };
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]);
  let left = centreAlong(total, width, t);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= len || i === points.length - 1) {
      const k = len > 0 ? Math.min(1, left / len) : 0;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    left -= len;
  }
  return { x: first[0], y: first[1], angle: 0 };
}

/** Within this much of straight up or down a direction counts as vertical, whatever rounding made of it. */
const VERTICAL = 1e-9;

/**
 * Does text laid along this direction read from left to right? Vertical text reads from the bottom to the top, so a
 * path that is exactly vertical gives the same answer whichever way it was drawn.
 */
export function isReadable(angle: number): boolean {
  const c = Math.cos(angle);
  return c > VERTICAL || (c >= -VERTICAL && Math.sin(angle) < 0);
}

/** Turns a direction so that text laid along it reads from left to right. */
export const readableAngle = (angle: number): number => {
  const a = Math.atan2(Math.sin(angle), Math.cos(angle));
  return isReadable(a) ? a : Math.atan2(Math.sin(a + Math.PI), Math.cos(a + Math.PI));
};

/** The label as a plain name standing where its text was on `path` (or where it was last put when the path is not known). */
export function detachFromPath(label: MapLabel, path: MapPath | undefined): MapLabel {
  const anchor = label.onPath;
  if (!anchor || !path || path.points.length < 2) return withoutPath(label);
  const width = Array.from(label.text).length * Math.max(4, label.size) * LETTER_WIDTH;
  const at = placeAlong(path.points, anchor.t, width);
  const angle = readableAngle(at.angle);
  // The offset runs from the line to the middle of the letters, positive on the side below the text; the name is anchored on its baseline.
  const down = anchor.offset + TEXT_MIDDLE * Math.max(4, label.size);
  return {
    ...withoutPath(label),
    x: at.x - Math.sin(angle) * down,
    y: at.y + Math.cos(angle) * down,
    rotation: angle,
    // The text ran straight along the path, so the plain name must not arch.
    curve: 0,
  };
}
