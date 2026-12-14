import { gradeColor } from '../kit/colors';
import type { ColorGrade } from '../kit/types';
import type { Wood } from './town-fortify-wood';
import { railAt, railOf } from './upright';
import type { Ground, Run } from './upright';

/**
 * Rows of things that stand on a path: the logs of a palisade, the posts and rails of a fence, the clumps of a hedge.
 * Like everything on a path that is drawn in pieces, a row is aligned to the whole path: every `pitch` along it there
 * is one stand, whichever piece draws it, so neighbouring pieces agree.
 */

/** A periodic stand closer than this (a share of the pitch) to a corner is left out: the corner stands for both. */
const CORNER_GAP = 0.25;

/** One member of a row. */
export interface Stand {
  /** Distance along the piece. */
  u: number;
  /** Which of the periodic stands of the whole path it is, the same for every piece that draws it; -1 for a corner. */
  index: number;
  /** The end of the line or a sharp bend, where the row has a bigger member. */
  corner: boolean;
}

/**
 * The stands on a run: one every `pitch` and one at each bend and end of the line. A stand that is not on the piece but
 * reaches `reach` into it past an open end is included, to be drawn by both pieces.
 */
export function standsOn(g: Ground, run: Run, pitch: number, reach: number): Stand[] {
  const u0 = run.u[0]!;
  const u1 = run.u[run.u.length - 1]!;
  const lo = run.start === 'open' ? u0 - reach : u0;
  const hi = run.end === 'open' ? u1 + reach : u1;
  const corners: number[] = [];
  if (run.start !== 'open') corners.push(u0);
  if (run.end !== 'open') corners.push(u1);
  const out: Stand[] = corners.map((u) => ({ u, index: -1, corner: true }));
  const last = Math.floor((g.offset + hi) / pitch + 1e-9);
  for (let index = Math.ceil((g.offset + lo) / pitch - 1e-9); index <= last; index++) {
    const u = index * pitch - g.offset;
    if (corners.every((c) => Math.abs(c - u) >= pitch * CORNER_GAP)) out.push({ u, index, corner: false });
  }
  return out.sort((a, b) => a.u - b.u);
}

/** A stand with its place on the ground. */
export interface Placed extends Stand {
  run: Run;
  x: number;
  y: number;
}

/** The stretch of a run between two stands, or between a stand and the end of the piece. */
export interface Stretch {
  run: Run;
  a: number;
  b: number;
  /** Depth of the end of the stretch that is further away, and of the one that is nearer. */
  far: number;
  near: number;
}

export interface Row {
  /** Every stand of every run, once, the ones behind first. */
  stands: Placed[];
  /** The stretches between them, in no particular order. */
  stretches: Stretch[];
}

const MIN_STRETCH = 0.3;

/**
 * The stands of all the runs (a corner that two runs share is one stand) and the stretches between them. Stretches
 * keep to the run: whatever lies beyond the piece is drawn by the neighbouring piece.
 */
export function rowOf(g: Ground, runs: readonly Run[], pitch: number, reach: number): Row {
  const stands: Placed[] = [];
  const stretches: Stretch[] = [];
  const seen = new Set<string>();
  for (const run of runs) {
    const centre = railOf(run, 0);
    const u0 = run.u[0]!;
    const u1 = run.u[run.u.length - 1]!;
    const on = standsOn(g, run, pitch, reach);
    const knots: number[] = [];
    if (run.start === 'open') knots.push(u0);
    for (const s of on) {
      const [x, y] = railAt(centre, s.u);
      knots.push(Math.min(u1, Math.max(u0, s.u)));
      if (s.corner) {
        const key = `${Math.round(x * 4)},${Math.round(y * 4)}`;
        if (seen.has(key)) continue;
        seen.add(key);
      }
      stands.push({ ...s, run, x, y });
    }
    if (run.end === 'open') knots.push(u1);
    for (let i = 0; i + 1 < knots.length; i++) {
      const a = knots[i]!;
      const b = knots[i + 1]!;
      if (b - a <= MIN_STRETCH) continue;
      const ya = railAt(centre, a)[1];
      const yb = railAt(centre, b)[1];
      stretches.push({ run, a, b, far: Math.min(ya, yb), near: Math.max(ya, yb) });
    }
  }
  stands.sort((a, b) => a.y - b.y || a.x - b.x);
  return { stands, stretches };
}

/** The tones of a timber with the colour grade of the theme applied. */
export function gradedWood(w: Wood, grade: ColorGrade | undefined): Wood {
  return { light: gradeColor(w.light, grade), base: gradeColor(w.base, grade), dark: gradeColor(w.dark, grade) };
}
