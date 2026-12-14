import type { PathDrawContext, Vec2 } from '../kit/types';

/**
 * Geometry shared by the upright path styles (walls, fences, hedges). The map draws such a style one *piece* of the
 * path at a time (`PathStyleDef.piece`). Everything here works on the line of the piece and builds the shapes you see:
 * the projection is oblique, so everything vertical goes straight up the screen and depth on the ground is squashed.
 *
 * The line is split into *runs* without sharp bends, and a run is described by *rails*: polylines that run along it
 * on the side the viewer sees, at the far side, or lifted above the ground. Faces, tops and rows of stones are built
 * between rails, and a feature placed at a distance along the path (a merlon, a post) is found with `railAt`.
 */

/** Depth on the ground is drawn this much shorter than its length, so the top of a wall looks thinner than the wall is thick. */
export const SQUASH = 0.6;
/** A bend sharper than this (cosine of the angle) ends a run: the faces of the two runs no longer join smoothly. */
const BEND_COS = Math.cos((28 * Math.PI) / 180);
/** A segment this close to vertical (|tx|) says nothing about which side of the wall faces the viewer. */
const STEEP = 0.05;

/** A point of the line with its direction. The left of the line is `(-ty, tx)`. */
export interface Station {
  x: number;
  y: number;
  tx: number;
  ty: number;
}

/** How a run ends: `open` it goes on (into the next piece), `bend` it turns sharply into the next run, `cap` the wall ends here. */
export type RunEnd = 'open' | 'bend' | 'cap';

export interface Run {
  stations: readonly Station[];
  /** Distance along the piece of each station. */
  u: readonly number[];
  /** The side that faces the viewer: 1 is the left of the line, -1 its right. */
  side: 1 | -1;
  start: RunEnd;
  end: RunEnd;
}

export interface Ground {
  runs: readonly Run[];
  /** Distance along the whole path of the first point of the piece (0 when the style is drawn without pieces). */
  offset: number;
  length: number;
  /** The stretch of the piece that is its own (see `PathPieceInfo.start`), as distances along the piece. */
  own: readonly [number, number];
}

/** Stations closer than this to their neighbour only twist the rails of a run: they are dropped (the distances along the path stay true). */
const MIN_STEP = 1;

/** Indices of the points worth keeping: both ends, and every other point that is further than `MIN_STEP` from the last one kept. */
function distinct(points: readonly Vec2[]): number[] {
  const keep: number[] = [];
  const far = (i: number, j: number) => Math.hypot(points[i]![0] - points[j]![0], points[i]![1] - points[j]![1]);
  const last = points.length - 1;
  for (let i = 0; i <= last; i++) {
    const prev = keep[keep.length - 1];
    if (prev === undefined || far(i, prev) > MIN_STEP) keep.push(i);
    else if (i === last) {
      // The end of the line always stays: it takes the place of the point that is too close to it.
      if (keep.length > 1) keep[keep.length - 1] = i;
      else if (far(i, prev) > 1e-4) keep.push(i);
    }
  }
  return keep;
}

function splitRuns(pts: readonly Vec2[], cum: readonly number[], first: RunEnd, last: RunEnd): Run[] {
  const n = pts.length;
  if (n < 2) return [];
  const dir = (i: number): Vec2 => {
    const span = Math.hypot(pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1]) || 1;
    return [(pts[i + 1]![0] - pts[i]![0]) / span, (pts[i + 1]![1] - pts[i]![1]) / span];
  };
  const cuts: Array<{ at: number; bend: boolean }> = [];
  let sign = 0;
  for (let i = 0; i < n - 1; i++) {
    const d = dir(i);
    const prev = i > 0 ? dir(i - 1) : d;
    const bend = d[0] * prev[0] + d[1] * prev[1] < BEND_COS;
    const sgn = Math.abs(d[0]) >= STEEP ? Math.sign(d[0]) : 0;
    const flip = sgn !== 0 && sign !== 0 && sgn !== sign;
    if (bend || flip) {
      cuts.push({ at: i, bend });
      sign = sgn;
    } else if (sign === 0) {
      sign = sgn;
    }
  }
  const at = [0, ...cuts.map((c) => c.at), n - 1];
  const runs: Run[] = [];
  for (let r = 0; r + 1 < at.length; r++) {
    const i0 = at[r]!;
    const i1 = at[r + 1]!;
    const stations: Station[] = [];
    const u: number[] = [];
    let dx = 0;
    for (let i = i0; i <= i1; i++) {
      const a = pts[Math.max(i0, i - 1)]!;
      const b = pts[Math.min(i1, i + 1)]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      stations.push({ x: pts[i]![0], y: pts[i]![1], tx: (b[0] - a[0]) / len, ty: (b[1] - a[1]) / len });
      u.push(cum[i]!);
      if (i < i1) dx += pts[i + 1]![0] - pts[i]![0];
    }
    runs.push({
      stations,
      u,
      side: dx >= 0 ? 1 : -1,
      start: r === 0 ? first : cuts[r - 1]!.bend ? 'bend' : 'open',
      end: r === at.length - 2 ? last : cuts[r]!.bend ? 'bend' : 'open',
    });
  }
  return runs;
}

/** The runs of the piece being drawn. Without piece info (a plain draw call) the whole line counts as one piece. */
export function groundOf({ points, piece }: Pick<PathDrawContext, 'points' | 'piece'>): Ground {
  const every: number[] = [0];
  for (let i = 1; i < points.length; i++) every.push(every[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  const length = every[every.length - 1] ?? 0;
  const keep = distinct(points);
  return {
    runs: splitRuns(
      keep.map((i) => points[i]!),
      keep.map((i) => every[i]!),
      piece && !piece.first ? 'open' : 'cap',
      piece && !piece.last ? 'open' : 'cap',
    ),
    offset: piece?.offset ?? 0,
    length,
    own: piece ? [piece.start - piece.offset, piece.end - piece.offset] : [0, length],
  };
}

/** A polyline along a run with the distance along the piece of each point, and the direction of the run at its two ends. */
export interface Rail {
  pts: Vec2[];
  u: readonly number[];
  t0: Vec2;
  t1: Vec2;
}

/** The line `h` to the side of the run that faces the viewer (negative: to the far side), `lift` above the ground. */
export function railOf(run: Run, h: number, lift = 0): Rail {
  const k = run.side * h;
  const first = run.stations[0]!;
  const last = run.stations[run.stations.length - 1]!;
  return {
    u: run.u,
    pts: run.stations.map((s): Vec2 => [s.x - s.ty * k, s.y + s.tx * k * SQUASH - lift]),
    t0: [first.tx, first.ty],
    t1: [last.tx, last.ty],
  };
}

/** The straight rail between two points, for the parts of a drawing that are not along a run (the cut end of a wall). */
export function lineRail(a: Vec2, b: Vec2): Rail {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const t: Vec2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  return { pts: [a, b], u: [0, len], t0: t, t1: t };
}

/** The point of the rail at distance `u` along the piece, `lift` above it. Past the ends the rail carries on along the direction of the run. */
export function railAt(rail: Rail, u: number, lift = 0): Vec2 {
  const { pts, u: us } = rail;
  const last = us.length - 1;
  if (u <= us[0]!) return [pts[0]![0] + rail.t0[0] * (u - us[0]!), pts[0]![1] + rail.t0[1] * (u - us[0]!) - lift];
  if (u >= us[last]!) return [pts[last]![0] + rail.t1[0] * (u - us[last]!), pts[last]![1] + rail.t1[1] * (u - us[last]!) - lift];
  let i = 0;
  while (i < last - 1 && u > us[i + 1]!) i++;
  const span = us[i + 1]! - us[i]!;
  const t = span > 0 ? (u - us[i]!) / span : 0;
  const a = pts[i]!;
  const b = pts[i + 1]!;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - lift];
}

/** The rail between two distances, bends included. */
export function railBetween(rail: Rail, a: number, b: number, lift = 0): Vec2[] {
  const out: Vec2[] = [railAt(rail, a, lift)];
  rail.u.forEach((u, i) => {
    if (u > a + 1e-6 && u < b - 1e-6) out.push([rail.pts[i]![0], rail.pts[i]![1] - lift]);
  });
  out.push(railAt(rail, b, lift));
  return out;
}

/** Polygon between two lines (the second is walked backwards). */
export function between(a: readonly Vec2[], b: readonly Vec2[]): Vec2[] {
  return [...a, ...[...b].reverse()];
}

/** One feature of a pattern laid along the whole path: `index` counts the features of the path, `a`..`b` is where it stands on the piece. */
export interface Span {
  index: number;
  a: number;
  b: number;
}

/**
 * The features of a pattern that are `width` long and repeat every `period` (the first starts at `phase` on the path)
 * that stand on a run. The pattern is aligned to the whole path, so neighbouring pieces agree on where each one is; a
 * feature on the end of the piece is returned whole, to be drawn by both pieces. At a bend or an end of the path it is
 * cut off.
 */
export function spansOn(g: Ground, run: Run, period: number, width: number, phase = 0): Span[] {
  const u0 = run.u[0]!;
  const u1 = run.u[run.u.length - 1]!;
  const out: Span[] = [];
  const from = Math.ceil((g.offset + u0 - width - phase) / period - 1e-9);
  const to = Math.floor((g.offset + u1 - phase) / period + 1e-9);
  for (let index = from; index <= to; index++) {
    const start = index * period + phase - g.offset;
    const a = run.start === 'open' ? start : Math.max(start, u0);
    const b = run.end === 'open' ? start + width : Math.min(start + width, u1);
    if (b - a > 0.4) out.push({ index, a, b });
  }
  return out;
}

export interface Facing {
  /** Unit direction of the run, and the unit normal of the side that faces the viewer. */
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  /** How much of a vertical face the run shows: the foreshortening, 0 for a line that runs straight up the screen. */
  shown: number;
}

export function facingOf(run: Run): Facing {
  let tx = 0;
  let ty = 0;
  for (const s of run.stations) {
    tx += s.tx;
    ty += s.ty;
  }
  const len = Math.hypot(tx, ty) || 1;
  tx /= len;
  ty /= len;
  return { tx, ty, nx: -ty * run.side, ny: tx * run.side, shown: Math.abs(tx) };
}

/** Mean depth of the run, to draw the ones behind first. */
export function depthOf(run: Run): number {
  let y = 0;
  for (const s of run.stations) y += s.y;
  return y / run.stations.length;
}

/** The runs of a piece that are worth drawing (a sliver is left to its neighbours), the ones behind first. */
export function runsOf(g: Ground): Run[] {
  return g.runs.filter((r) => r.u[r.u.length - 1]! - r.u[0]! >= 0.5).sort((a, b) => depthOf(a) - depthOf(b));
}

/** The thickness of the line on the ground: the mean of its widths. */
export function thicknessOf({ widths }: Pick<PathDrawContext, 'widths'>): number {
  return widths.reduce((sum, w) => sum + w, 0) / Math.max(1, widths.length);
}
