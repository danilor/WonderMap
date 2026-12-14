import { gradeColor, rgba } from '../kit/colors';
import { TAU, clamp, lerp } from '../kit/math';
import type { Ctx2D, MapTheme, Rng, Vec2 } from '../kit/types';

/**
 * Shared helpers for the ground of town maps: paved terrain tiles and the flat path styles (streets, lanes, quays…).
 * Paths are painted from a `Track` (arc length, normals, curvature of the smoothed line) with batched, dashed strokes, so a
 * 3000 px street costs a few thousand canvas calls and never loops over pixels.
 */

/* ------------------------------------------------------------------------------------ */
/* Colors                                                                               */
/* ------------------------------------------------------------------------------------ */

/** Paths are not graded by the engine, so every color of a path palette goes through the theme grade like terrain tiles do. */
export function toner(theme: MapTheme): (color: string) => string {
  return (color) => gradeColor(color, theme.grade);
}

/** The width a style paints with: the mean of the per-point widths (flat styles do not taper). */
export function pathWidth(widths: readonly number[], fallback: number): number {
  const good = widths.filter((w) => Number.isFinite(w) && w > 0);
  return good.length ? good.reduce((a, b) => a + b, 0) / good.length : fallback;
}

/** A stroke never gets thinner than about one device pixel, so outlines survive zoomed-out maps. */
export const hairline = (scale: number, px = 1): number => Math.max(px, 0.8 / Math.max(scale, 0.05));

/* ------------------------------------------------------------------------------------ */
/* Track: geometry of a smoothed path                                                   */
/* ------------------------------------------------------------------------------------ */

export interface Track {
  readonly pts: readonly Vec2[];
  /** Arc length at each point. */
  readonly s: readonly number[];
  readonly length: number;
  /** Unit normals. On screen (y down) they point to the RIGHT of the travel direction. */
  readonly nx: readonly number[];
  readonly ny: readonly number[];
  /** Signed turning (radians per px); positive bends toward the normal side. */
  readonly kappa: readonly number[];
}

export function track(points: readonly Vec2[]): Track {
  const n = points.length;
  const s: number[] = [0];
  const nx: number[] = [];
  const ny: number[] = [];
  const heading: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = points[i]!;
    if (i > 0) s.push(s[i - 1]! + Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]));
    const a = points[Math.max(0, i - 1)]!;
    const b = points[Math.min(n - 1, i + 1)]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    nx.push(-dy / len);
    ny.push(dx / len);
    heading.push(Math.atan2(dy, dx));
  }
  const kappa = heading.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const turn = heading[i + 1]! - heading[i - 1]!;
    return Math.atan2(Math.sin(turn), Math.cos(turn)) / Math.max(1e-3, s[i + 1]! - s[i - 1]!);
  });
  return { pts: points, s, length: s[n - 1] ?? 0, nx, ny, kappa };
}

/** Indices of the points worth keeping: spaced `minStep` apart on straight runs, denser where the line bends. */
export function thin(t: Track, minStep = 7, maxTurn = 0.16): number[] {
  const last = t.pts.length - 1;
  const keep = [0];
  let from = 0;
  let turn = 0;
  for (let i = 1; i < last; i++) {
    turn += Math.abs(t.kappa[i]!) * (t.s[i]! - t.s[i - 1]!);
    if (t.s[i]! - t.s[from]! >= minStep || turn >= maxTurn) {
      keep.push(i);
      from = i;
      turn = 0;
    }
  }
  if (last > 0) keep.push(last);
  return keep;
}

/** The thinned line every stroke of a style shares: its track, the index of each point and the line as a path. */
export interface Laid {
  t: Track;
  all: number[];
  path: Path2D;
  /** Length of the straight prolongation added at each end (the real line runs from `lead` to `t.length - lead`). */
  lead: number;
}

/**
 * Long segments are subdivided first (a straight two-point path has no points between), then redundant points are dropped.
 * `extend` prolongs the line straight past both ends, so stones laid along it can fill the rounded end of a surface.
 */
export function lay(points: readonly Vec2[], extend = 0, step = 7): Laid | null {
  if (points.length < 2) return null;
  const dense: Vec2[] = [points[0]!];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 1; k <= n; k++) dense.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  if (dense.length < 2) return null;
  const line = extend > 0 ? prolong(dense, extend, step) : dense;
  const kept = thin(track(line), step).map((i) => line[i]!);
  const t = track(kept);
  return t.length < 0.5 ? null : { t, all: kept.map((_, i) => i), path: polyline(kept), lead: Math.max(0, extend) };
}

function prolong(pts: readonly Vec2[], by: number, step: number): Vec2[] {
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const head = unit(pts[1]!, first);
  const tail = unit(pts[pts.length - 2]!, last);
  const n = Math.ceil(by / step);
  const before: Vec2[] = [];
  const after: Vec2[] = [];
  for (let k = 1; k <= n; k++) {
    const d = (by * k) / n;
    before.unshift([first[0] + head[0] * d, first[1] + head[1] * d]);
    after.push([last[0] + tail[0] * d, last[1] + tail[1] * d]);
  }
  return [...before, ...pts, ...after];
}

function unit(from: Vec2, to: Vec2): Vec2 {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return [(to[0] - from[0]) / d, (to[1] - from[1]) / d];
}

/** The stretch of a laid line between two arc lengths, as a laid line of its own. */
export function slice(line: Laid, from: number, to: number): Laid | null {
  const pts = part(line.t, from, to);
  const t = track(pts);
  return t.length < 0.3 ? null : { t, all: pts.map((_, i) => i), path: polyline(pts), lead: 0 };
}

export type Half = number | ((s: number) => number);
const halfAt = (h: Half, s: number): number => (typeof h === 'number' ? h : h(s));

/** The line shifted sideways by `offset` (positive = right of travel). The inside of a tight bend is pinched instead of looping. */
export function offsetPoints(t: Track, offset: Half, idx: readonly number[]): Vec2[] {
  return idx.map((i) => {
    const p = t.pts[i]!;
    let o = halfAt(offset, t.s[i]!);
    const k = t.kappa[i]!;
    if (o * k > 0 && Math.abs(o) * Math.abs(k) > 0.8) o = (Math.sign(o) * 0.8) / Math.abs(k);
    return [p[0] + t.nx[i]! * o, p[1] + t.ny[i]! * o];
  });
}

function capArc(c: Vec2, a: Vec2, d: Vec2, r0: number, r1: number): Vec2[] {
  const steps = 8;
  const out: Vec2[] = [];
  for (let k = 1; k < steps; k++) {
    const phi = (k / steps) * Math.PI;
    const r = lerp(r0, r1, k / steps);
    const ca = Math.cos(phi) * r;
    const sa = Math.sin(phi) * r;
    out.push([c[0] + a[0] * ca + d[0] * sa, c[1] + a[1] * ca + d[1] * sa]);
  }
  return out;
}

/** Outline of a stroke with rounded ends: left edge, end cap, right edge back, start cap. `left`/`right` are half widths. */
export function ring(t: Track, idx: readonly number[], left: Half, right: Half = left): Vec2[] {
  const first = idx[0]!;
  const last = idx[idx.length - 1]!;
  const l = offsetPoints(t, typeof left === 'number' ? -left : (s) => -left(s), idx);
  const r = offsetPoints(t, right, idx);
  const cap = (i: number, atEnd: boolean): Vec2[] => {
    const c = t.pts[i]!;
    const n: Vec2 = [t.nx[i]!, t.ny[i]!];
    const tan: Vec2 = [n[1], -n[0]];
    const rl = halfAt(left, t.s[i]!);
    const rr = halfAt(right, t.s[i]!);
    return atEnd ? capArc(c, [-n[0], -n[1]], tan, rl, rr) : capArc(c, n, [-tan[0], -tan[1]], rr, rl);
  };
  return [...l, ...cap(last, true), ...r.reverse(), ...cap(first, false)];
}

/** Moves along the line at an arc length, interpolating position and normal. Cheap for sequential and repeated queries. */
export interface Spot {
  x: number;
  y: number;
  /** Unit tangent (direction of travel) and unit normal (right of travel). */
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  s: number;
}

export function sampler(t: Track): (s: number) => Spot {
  let j = 0;
  const last = t.pts.length - 2;
  return (pos) => {
    const s = clamp(pos, 0, t.length);
    while (j > 0 && t.s[j]! > s) j--;
    while (j < last && t.s[j + 1]! < s) j++;
    const a = t.pts[j]!;
    const b = t.pts[Math.min(j + 1, t.pts.length - 1)]!;
    const span = Math.max(1e-6, (t.s[j + 1] ?? t.s[j]!) - t.s[j]!);
    const u = clamp((s - t.s[j]!) / span, 0, 1);
    const nx0 = lerp(t.nx[j]!, t.nx[j + 1] ?? t.nx[j]!, u);
    const ny0 = lerp(t.ny[j]!, t.ny[j + 1] ?? t.ny[j]!, u);
    const len = Math.hypot(nx0, ny0) || 1;
    const nx = nx0 / len;
    const ny = ny0 / len;
    return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), tx: ny, ty: -nx, nx, ny, s };
  };
}

/** Calls `visit` along the line every `step` px (a number, or a function that returns the next gap). */
export function walk(t: Track, step: number | (() => number), visit: (p: Spot) => void, from = 0, to = t.length): void {
  if (t.pts.length < 2) return;
  const at = sampler(t);
  for (let pos = from; pos <= to; pos += typeof step === 'number' ? step : step()) visit(at(pos));
}

/** Smooth random values along an arc length, in [-1, 1]. */
export function noise1(rand: Rng, length: number, cell = 14): (s: number) => number {
  const values = Array.from({ length: Math.ceil(length / cell) + 3 }, () => rand.range(-1, 1));
  return (s) => {
    const x = Math.max(0, s) / cell;
    const i = Math.min(Math.floor(x), values.length - 2);
    const f = Math.min(1, x - i);
    const k = f * f * (3 - 2 * f);
    return lerp(values[i]!, values[i + 1]!, k);
  };
}

/** Evenly spaced lateral offsets (centres of `n` lanes that share `width`) with their pitch. */
export function lanes(width: number, pitch: number): { offsets: number[]; pitch: number } {
  const n = Math.max(1, Math.round(width / pitch));
  const step = width / n;
  return { offsets: Array.from({ length: n }, (_, i) => -width / 2 + step * (i + 0.5)), pitch: step };
}

/** The stretch of the line between two arc lengths, as points. */
export function part(t: Track, from: number, to: number): Vec2[] {
  const at = sampler(t);
  const a = at(from);
  const out: Vec2[] = [[a.x, a.y]];
  t.pts.forEach((p, i) => {
    if (t.s[i]! > from + 0.01 && t.s[i]! < to - 0.01) out.push([p[0], p[1]]);
  });
  const b = at(to);
  out.push([b.x, b.y]);
  return out;
}

/** A line beside the centre line (positive offset = right of travel) that can tell where a spot of the centre line lies on it. */
export interface Edge {
  pts: Vec2[];
  path: Path2D;
  length: number;
  /** Arc length along this edge beside the centre line's arc length `s`. */
  at(s: number): number;
}

export function edge(t: Track, offset: Half, idx: readonly number[]): Edge {
  const pts = offsetPoints(t, offset, idx);
  const arc = [0];
  for (let i = 1; i < pts.length; i++) arc.push(arc[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const at = (s: number): number => {
    let lo = 0;
    let hi = idx.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (t.s[idx[mid]!]! <= s) lo = mid;
      else hi = mid;
    }
    const s0 = t.s[idx[lo]!]!;
    const s1 = t.s[idx[hi]!]!;
    return lerp(arc[lo]!, arc[hi]!, clamp((s - s0) / Math.max(1e-6, s1 - s0), 0, 1));
  };
  return { pts, path: polyline(pts), length: arc[arc.length - 1]!, at };
}

/* ------------------------------------------------------------------------------------ */
/* Strokes                                                                              */
/* ------------------------------------------------------------------------------------ */

export function polyline(pts: readonly Vec2[], close = false): Path2D {
  const path = new Path2D();
  pts.forEach((p, i) => (i === 0 ? path.moveTo(p[0], p[1]) : path.lineTo(p[0], p[1])));
  if (close) path.closePath();
  return path;
}

export const polyLength = (pts: readonly Vec2[]): number => pts.reduce((sum, p, i) => (i === 0 ? 0 : sum + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1])), 0);

export interface DashPass {
  dash: number[];
  offset: number;
}

export interface StrokeStyle {
  color: string;
  width: number;
  cap?: CanvasLineCap;
  dash?: DashPass | null;
  /** Shifts the whole stroke: the bevel of stones and planks is the same path stroked a little aside. */
  dx?: number;
  dy?: number;
}

export function strokePath(ctx: Ctx2D, path: Path2D, o: StrokeStyle): void {
  ctx.save();
  if (o.dx || o.dy) ctx.translate(o.dx ?? 0, o.dy ?? 0);
  ctx.strokeStyle = o.color;
  ctx.lineWidth = o.width;
  ctx.lineCap = o.cap ?? 'round';
  ctx.lineJoin = 'round';
  if (o.dash) {
    ctx.setLineDash(o.dash.dash);
    ctx.lineDashOffset = o.dash.offset;
  }
  ctx.stroke(path);
  ctx.restore();
}

/** A soft edge: the line stroked a few times, each wider and fainter than the one before it. */
export function halo(ctx: Ctx2D, path: Path2D, color: string, o: { width: number; spread: number; alpha: number; steps?: number; cap?: CanvasLineCap; dx?: number; dy?: number }): void {
  const steps = o.steps ?? 3;
  for (let i = steps; i >= 1; i--) {
    strokePath(ctx, path, { color: rgba(color, o.alpha / steps), width: o.width + (o.spread * 2 * i) / steps, cap: o.cap, dx: o.dx, dy: o.dy });
  }
}

/** Random dashes over `length`, for strokes that should not be even: grass along an edge, ruts, wear. */
export function scatter(rand: Rng, length: number, on: readonly [number, number], gap: readonly [number, number], from = 0, to = length): DashPass | null {
  const items: Dash[] = [];
  let pos = from + rand.range(0, gap[1]);
  while (pos < to) {
    const len = Math.min(rand.range(on[0], on[1]), to - pos);
    if (len > 0.005) items.push({ start: pos, on: len, cls: 0 });
    pos += len + rand.range(gap[0], gap[1]);
  }
  return dashFor(items, Math.max(pos, length) + 1);
}

export interface TuftStyle {
  /** Length along the line of one blade, and the gap between the blades of a tuft. */
  blade: readonly [number, number];
  within: readonly [number, number];
  /** Blades per tuft and the gap between tufts. */
  count: readonly [number, number];
  gap: readonly [number, number];
}

/** Clusters of very short dashes: stroked with a butt cap and a wide pen they become blades of grass standing along an edge. */
export function tufts(rand: Rng, length: number, o: TuftStyle): DashPass | null {
  const items: Dash[] = [];
  let pos = rand.range(0, o.gap[1]);
  while (pos < length) {
    for (let i = rand.int(o.count[0], o.count[1]); i > 0 && pos < length; i--) {
      const on = rand.range(o.blade[0], o.blade[1]);
      items.push({ start: pos, on, cls: 0 });
      pos += on + rand.range(o.within[0], o.within[1]);
    }
    pos += rand.range(o.gap[0], o.gap[1]);
  }
  return dashFor(items, Math.max(pos, length) + 1);
}

/* ------------------------------------------------------------------------------------ */
/* Stones and planks laid along a line                                                  */
/* ------------------------------------------------------------------------------------ */

/** One dash of a pattern: where it starts along the line, how long it is drawn and which colour class it belongs to. */
export interface Dash {
  start: number;
  on: number;
  cls: number;
}

/** A dash pattern that draws exactly the given dashes (an even-length array whose last gap runs to `coverage`). */
export function dashFor(items: readonly Dash[], coverage: number, phase = 0): DashPass | null {
  if (items.length === 0) return null;
  const dash: number[] = [];
  let end = 0;
  items.forEach((d, i) => {
    if (i > 0) dash.push(Math.max(0, d.start - end));
    dash.push(d.on);
    end = d.start + d.on;
  });
  const period = Math.max(coverage, end + 1);
  dash.push(period - end + items[0]!.start);
  return { dash, offset: (((phase - items[0]!.start) % period) + period) % period };
}

export interface StoneRowStyle {
  /** Stone width across the row. */
  width: number;
  /** Visible gap between neighbours. */
  joint: number;
  /** Visible stone length range. */
  length: readonly [number, number];
  /** Body colour of each class; stones pick a class at random. */
  tones: readonly string[];
  shade: string;
  light: string;
  bevel?: number;
}

/**
 * A row of rounded stones along `path` (about `length` px long): a dashed round-capped stroke drawn as a shaded rim, a
 * lit rim and the colored bodies on top, so each stone gets its own tone and a top-left bevel for a handful of strokes.
 */
export function stoneRow(ctx: Ctx2D, path: Path2D, length: number, rand: Rng, o: StoneRowStyle): void {
  const [lo, hi] = o.length;
  const phase = rand.range(0, hi);
  const coverage = length + phase + hi * 2;
  const items: Dash[] = [];
  for (let pos = 0; pos < coverage; ) {
    const len = Math.max(o.width + 0.2, rand.range(lo, hi));
    items.push({ start: pos, on: len - o.width, cls: rand.int(0, o.tones.length - 1) });
    pos += len + o.joint;
  }
  const b = o.bevel ?? 0.5;
  const all = dashFor(items, coverage, phase);
  strokePath(ctx, path, { color: o.shade, width: o.width, dash: all, dx: b, dy: b * 1.2 });
  strokePath(ctx, path, { color: o.light, width: o.width, dash: all, dx: -b * 0.8, dy: -b * 0.9 });
  o.tones.forEach((color, c) => {
    const dash = dashFor(
      items.filter((d) => d.cls === c),
      coverage,
      phase,
    );
    if (dash) strokePath(ctx, path, { color, width: o.width, dash });
  });
}

export interface PlankRowStyle {
  /** Extent across the row: a board of a deck spans the deck, a slab of a quay one row. */
  width: number;
  /** Gap between neighbouring boards. */
  gap: number;
  /** Board length range along the line. */
  length: readonly [number, number];
  tones: readonly string[];
  shade: string;
  light: string;
  bevel?: number;
  /** The first board is cut short, so neighbouring rows do not start together. Default true. */
  stagger?: boolean;
}

/** Where a board of a `plankRow` lies along its line. */
export interface Board {
  start: number;
  end: number;
}

/** Boards with square ends laid end to end along `path`, as dashed butt-capped strokes; returns where each board lies. */
export function plankRow(ctx: Ctx2D, path: Path2D, length: number, rand: Rng, o: PlankRowStyle): Board[] {
  const [lo, hi] = o.length;
  const items: Dash[] = [];
  const boards: Board[] = [];
  let cut = o.stagger === false ? 1 : rand.range(0.25, 1);
  let pos = 0;
  while (pos < length) {
    const len = Math.max(o.gap + 0.4, rand.range(lo, hi) * cut);
    cut = 1;
    items.push({ start: pos, on: len - o.gap, cls: rand.int(0, o.tones.length - 1) });
    boards.push({ start: pos, end: Math.min(length, pos + len - o.gap) });
    pos += len;
  }
  const b = o.bevel ?? 0.5;
  const all = dashFor(items, pos);
  strokePath(ctx, path, { color: o.shade, width: o.width, cap: 'butt', dash: all, dx: b, dy: b * 1.2 });
  strokePath(ctx, path, { color: o.light, width: o.width, cap: 'butt', dash: all, dx: -b * 0.8, dy: -b * 0.9 });
  o.tones.forEach((color, c) => {
    const dash = dashFor(
      items.filter((d) => d.cls === c),
      pos,
    );
    if (dash) strokePath(ctx, path, { color, width: o.width, cap: 'butt', dash });
  });
  return boards;
}

/* ------------------------------------------------------------------------------------ */
/* Seamless paving for terrain tiles                                                    */
/* ------------------------------------------------------------------------------------ */

export interface RowGrid {
  rows: number;
  /** y of the line above row `r` at `x` (`r === rows` is the bottom of the last row, one tile below the first line). */
  edge(r: number, x: number): number;
}

/**
 * Horizontal rows whose boundaries sway; integer wave counts keep them periodic, so the tile repeats without seams.
 * `coherent` makes neighbouring boundaries follow one travelling wave, so the rows bend and fan out together instead of colliding.
 */
export function rowGrid(size: number, rows: number, rand: Rng, sway: number, coherent = false): RowGrid {
  const base = rand.range(0, TAU);
  const dir = rand.sign();
  const waves = Array.from({ length: rows }, (_, r) =>
    coherent
      ? { amp: sway * rand.range(0.9, 1.05), k: 1, phase: base + (dir * r * TAU) / rows, amp2: sway * rand.range(0.05, 0.2), k2: rand.int(2, 3), phase2: rand.range(0, TAU) }
      : { amp: rand.range(0.3, 1) * sway, k: rand.int(1, 3), phase: rand.range(0, TAU), amp2: 0, k2: 1, phase2: 0 },
  );
  return {
    rows,
    edge: (r, x) => {
      const w = waves[r % rows]!;
      const u = (x / size) * TAU;
      return (r * size) / rows + w.amp * Math.sin(u * w.k + w.phase) + w.amp2 * Math.sin(u * w.k2 + w.phase2);
    },
  };
}

/** Cut positions of one row: random widths in `range` that add up to exactly one tile, starting at a random x. */
export function cuts(size: number, rand: Rng, range: readonly [number, number]): number[] {
  const n = Math.max(2, Math.round((size * 2) / (range[0] + range[1])));
  const raw = Array.from({ length: n }, () => rand.range(range[0], range[1]));
  const total = raw.reduce((a, b) => a + b, 0);
  const out = [rand.range(0, size)];
  for (const r of raw) out.push(out[out.length - 1]! + (r / total) * size);
  return out;
}

export interface Paver {
  /** Centre, wrapped into the tile. */
  x: number;
  y: number;
  w: number;
  h: number;
  row: number;
  /** Outline relative to the centre. */
  pts: Vec2[];
}

export interface PaverOptions {
  rows: number;
  sway: number;
  width: readonly [number, number];
  /** Half the joint between neighbours. */
  gap: number;
  /** Random nudge of each outline point. */
  jitter: number;
  /** Adds the mid-points of the four sides so a smoothed outline turns into a round cobble. */
  mids?: boolean;
  /** Rows bend together (fans and waves) instead of swaying independently. */
  coherent?: boolean;
}

/** Lays rows of stones over a tile. Draw each at `x, y` with `wrapped()` so stones crossing the tile edge appear on both sides. */
export function layPavers(size: number, rand: Rng, o: PaverOptions): Paver[] {
  const grid = rowGrid(size, o.rows, rand, o.sway, o.coherent);
  const out: Paver[] = [];
  for (let r = 0; r < o.rows; r++) {
    const xs = cuts(size, rand, o.width);
    for (let k = 0; k < xs.length - 1; k++) {
      const x0 = xs[k]! + o.gap;
      const x1 = xs[k + 1]! - o.gap;
      const xm = (x0 + x1) / 2;
      const top = (x: number) => grid.edge(r, x) + o.gap;
      const bottom = (x: number) => grid.edge(r + 1, x) - o.gap;
      const mid = (x: number) => (top(x) + bottom(x)) / 2;
      const corners: Vec2[] = o.mids
        ? [[x0, top(x0)], [xm, top(xm)], [x1, top(x1)], [x1, mid(x1)], [x1, bottom(x1)], [xm, bottom(xm)], [x0, bottom(x0)], [x0, mid(x0)]]
        : [[x0, top(x0)], [x1, top(x1)], [x1, bottom(x1)], [x0, bottom(x0)]];
      const pts = corners.map((p): Vec2 => [p[0] + rand.range(-o.jitter, o.jitter), p[1] + rand.range(-o.jitter, o.jitter)]);
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
      const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      out.push({
        x: ((cx % size) + size) % size,
        y: ((cy % size) + size) % size,
        w: x1 - x0,
        h: bottom(xm) - top(xm),
        row: r,
        pts: pts.map((p): Vec2 => [p[0] - cx, p[1] - cy]),
      });
    }
  }
  return out;
}
