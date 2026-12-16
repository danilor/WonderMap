import { centreAlong, isReadable, TEXT_MIDDLE } from '../model/labelPath';
import { MAX_PATH_OFFSET } from '../model/types';
import type { LabelPathAnchor } from '../model/types';

/**
 * Text along a line: where each letter of a name goes when the name follows a river or a road.
 * Pure geometry on a polyline; the label engine measures the letters and draws them.
 *
 * Two conventions keep the numbers easy to reason about. The way a name has travelled (`t`) is 0 when its text starts at
 * the start of the path and 1 when it ends at the end of the path, whichever way the text reads. And the side offset is
 * measured in the reading frame: positive puts the text below the line as the reader sees it.
 */

type Pt = readonly [number, number];

export interface Track {
  readonly points: readonly Pt[];
  /** Distance along the line at each point. */
  readonly at: readonly number[];
  /** Unit direction of the segment that starts at each point (the last one repeats). */
  readonly dir: readonly Pt[];
  readonly length: number;
}

export interface TrackPlace {
  x: number;
  y: number;
  /** Unit direction of the line there. */
  dx: number;
  dy: number;
}

export interface PathGlyph {
  /** Baseline centre of the letter, in map px. */
  x: number;
  y: number;
  angle: number;
}

export interface PathLayout {
  glyphs: PathGlyph[];
  /** The text runs against the direction the path was drawn in, to keep reading from left to right. */
  reversed: boolean;
  width: number;
}

/** A letter is turned along the line over at least this many font sizes, which smooths it out around sharp corners. */
const GLYPH_REACH = 0.6;

const SAME_POINT = 1e-6;

/** The polyline as something to walk along; `null` when it has no length at all. */
export function makeTrack(source: readonly Pt[]): Track | null {
  const points: Pt[] = [];
  for (const p of source) {
    const last = points[points.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > SAME_POINT) points.push([p[0], p[1]]);
  }
  if (points.length < 2) return null;
  const at: number[] = [0];
  const dir: Pt[] = [];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i]![0] - points[i - 1]![0];
    const dy = points[i]![1] - points[i - 1]![1];
    const len = Math.hypot(dx, dy);
    at.push(at[i - 1]! + len);
    dir.push([dx / len, dy / len]);
  }
  dir.push(dir[dir.length - 1]!);
  return { points, at, dir, length: at[at.length - 1]! };
}

/** The point `s` px along the line. Before the start and past the end the first and last segment run on in a straight line. */
export function pointAt(track: Track, s: number): TrackPlace {
  let lo = 0;
  let hi = track.points.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (track.at[mid]! <= s) lo = mid;
    else hi = mid - 1;
  }
  const a = track.points[lo]!;
  const [dx, dy] = track.dir[lo]!;
  const d = s - track.at[lo]!;
  return { x: a[0] + dx * d, y: a[1] + dy * d, dx, dy };
}

const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

/** Length of a name made of letters with these advances, `spacing` px apart. */
export const textLength = (advances: readonly number[], spacing: number): number => sum(advances) + Math.max(0, advances.length - 1) * spacing;

/** Inverse of `centreAlong`: how far a name of `width` has travelled when its middle is `centre` px along a line of `length`. */
export function travelOf(length: number, width: number, centre: number): number {
  return width < length ? Math.min(1, Math.max(0, (centre - width / 2) / (length - width))) : 0.5;
}

/** Does text `width` long that has travelled `t` of the way run against the direction the path was drawn in? */
export function isReversed(track: Track, width: number, t: number): boolean {
  const start = centreAlong(track.length, width, t) - width / 2;
  const a = pointAt(track, start);
  const b = pointAt(track, start + width);
  return !isReadable(Math.atan2(b.y - a.y, b.x - a.x));
}

const turn = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

/**
 * Puts the letters of a name on the line. `advances` are the widths of the letters, `size` the font size, `offset` the
 * distance from the line to the middle of the letters.
 */
export function layoutOnPath(track: Track, advances: readonly number[], spacing: number, size: number, t: number, offset: number): PathLayout {
  const width = textLength(advances, spacing);
  const start = centreAlong(track.length, width, t) - width / 2;
  const reversed = isReversed(track, width, t);
  // Anchors sit on the baseline, a little below the middle of the letters.
  const lift = offset + TEXT_MIDDLE * size;
  const glyphs: PathGlyph[] = [];
  let cursor = 0;
  for (const advance of advances) {
    const s = reversed ? start + width - (cursor + advance / 2) : start + cursor + advance / 2;
    cursor += advance + spacing;
    const half = Math.max(advance, GLYPH_REACH * size) / 2;
    const before = pointAt(track, s - half);
    const after = pointAt(track, s + half);
    const angle = turn(Math.atan2(after.y - before.y, after.x - before.x) + (reversed ? Math.PI : 0));
    const on = pointAt(track, s);
    glyphs.push({ x: on.x - Math.sin(angle) * lift, y: on.y + Math.cos(angle) * lift, angle });
  }
  return { glyphs, reversed, width };
}

export interface TrackProjection {
  /** Distance along the line of the nearest point. */
  s: number;
  /** Distance from the line, positive on the right of the direction the path was drawn in (below a path drawn left to right). */
  side: number;
  distance: number;
}

/** The point of the line nearest to (x, y). */
export function projectOnTrack(track: Track, x: number, y: number): TrackProjection {
  let best: TrackProjection = { s: 0, side: 0, distance: Infinity };
  for (let i = 0; i < track.points.length - 1; i++) {
    const [ax, ay] = track.points[i]!;
    const [dx, dy] = track.dir[i]!;
    const along = Math.min(track.at[i + 1]! - track.at[i]!, Math.max(0, (x - ax) * dx + (y - ay) * dy));
    const px = ax + dx * along;
    const py = ay + dy * along;
    const distance = Math.hypot(x - px, y - py);
    if (distance < best.distance) best = { s: track.at[i]! + along, side: (x - px) * -dy + (y - py) * dx, distance };
  }
  return best;
}

const clampOffset = (offset: number): number => Math.min(MAX_PATH_OFFSET, Math.max(-MAX_PATH_OFFSET, offset));

/** The same distance seen from the other side of the line when the text runs against the path; it undoes itself, so it converts both ways. */
const mirrored = (side: number, reversed: boolean): number => (reversed ? -side : side);

/** The anchor that puts the middle of a name `width` long at (x, y), or as close to it as the line allows. */
export function anchorFor(track: Track, width: number, x: number, y: number): Omit<LabelPathAnchor, 'pathId'> {
  const hit = projectOnTrack(track, x, y);
  const t = travelOf(track.length, width, hit.s);
  return { t, offset: clampOffset(mirrored(hit.side, isReversed(track, width, t))) };
}

/**
 * Where a name goes when it is dragged from `from` to `to`: it keeps its place under the pointer, sliding along the line
 * and moving towards or away from it. The reading direction can flip on the way, so the offset flips with it.
 */
export function slide(
  track: Track,
  width: number,
  start: Omit<LabelPathAnchor, 'pathId'>,
  from: { x: number; y: number },
  to: { x: number; y: number },
): Omit<LabelPathAnchor, 'pathId'> {
  const a = projectOnTrack(track, from.x, from.y);
  const b = projectOnTrack(track, to.x, to.y);
  const t = travelOf(track.length, width, centreAlong(track.length, width, start.t) + b.s - a.s);
  const side = mirrored(start.offset, isReversed(track, width, start.t)) + b.side - a.side;
  return { t, offset: clampOffset(mirrored(side, isReversed(track, width, t))) };
}
