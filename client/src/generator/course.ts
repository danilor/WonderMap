import { resample } from '@wondermap/illustrations/kit';
import type { Vec2 } from '@wondermap/illustrations/kit';
import { lengthOf, meander } from './geometry';

/** Turning the line a search found, a string of cell centres, into the course of a river or a road. */

/** Rounds off the steps of a line of cell centres by averaging every point with its neighbours; the ends stay. */
export function smooth(line: Vec2[], passes: number): Vec2[] {
  let out = line;
  for (let pass = 0; pass < passes; pass++) {
    const prev = out;
    out = prev.map((p, i): Vec2 => {
      if (i === 0 || i === prev.length - 1) return p;
      const a = prev[i - 1]!;
      const b = prev[i + 1]!;
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  }
  return out;
}

export interface CourseOptions {
  /** Averaging passes that round off the steps of the line. */
  passes: number;
  /** Distance in px between the control points the line is rebuilt from. */
  gap: number;
  /** Largest sideways wander in px, and how long one wander is. The course falls back to less wander when it would leave the land. */
  wander: number;
  bend: number;
  seed: number;
  onLand: (p: Vec2) => boolean;
  /** Whether the last point has to be on land too (a line that ends on another one) instead of in the water it runs into. */
  endsOnLand?: boolean;
}

/**
 * The line rounded off, spaced out and given its bends. Every point (but the last when it runs into water) must be on
 * land: the wander is halved and then dropped when it does not hold, and the plain line is used as a last resort.
 * Returns null when even that is not on land.
 */
export function shapeCourse(line: Vec2[], o: CourseOptions): Vec2[] | null {
  const smoothed = smooth(line, o.passes);
  const controls = resample(smoothed, o.gap);
  const last = smoothed[smoothed.length - 1]!;
  const tail = controls[controls.length - 1]!;
  if (Math.hypot(tail[0] - last[0], tail[1] - last[1]) > 1) controls.push(last);
  const valid = (points: Vec2[]) => lengthOf(points) > 0 && points.slice(0, o.endsOnLand ? points.length : -1).every(o.onLand);
  for (const amplitude of [o.wander, o.wander / 2, 0]) {
    const course = meander(controls, amplitude, o.bend, o.seed);
    if (valid(course)) return course;
  }
  return valid(line) ? line : null;
}
