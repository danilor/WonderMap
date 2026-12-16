import { mix, rgba } from '../kit/colors';
import { line, linearGradient, shape } from '../kit/draw';
import { clamp, dist, lerp, lerp2 } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './nature-common';

/** Feathered wings: flight feathers fan out from the wrist and along the forearm, rows of coverts overlap their bases. */

/** Direction in radians (0 points right, positive turns clockwise on screen) and length of a feather. */
export type Aim = readonly [angle: number, length: number];

export interface FeatherWing {
  shoulder: Vec2;
  wrist: Vec2;
  /** Aim of the outermost primary, of the innermost primary and of the innermost secondary. */
  outer: Aim;
  mid: Aim;
  inner: Aim;
  /** How far the feathers arc towards the leading edge, as a share of their length. */
  bow?: number;
}

export interface FeatherPalette {
  /** Colours along a flight feather, from its base to its tip. */
  flight: readonly string[];
  /** The large coverts over the feather bases. */
  covert: string;
  /** The small feathers along the leading edge. */
  lead: string;
  /** How sharp the flight feather tips are: 0 is round, 1 is pointed. */
  point?: number;
  /** Colour of the outline; the usual ink when missing. */
  ink?: string;
}

interface FeatherStyle {
  /** How sharp the tip is: 0 is round, 1 is pointed. */
  point?: number;
  /** How far the shaft bulges towards the side clockwise from its direction on screen, as a share of its length. */
  bow?: number;
  ink?: string;
  lineWidth?: number;
}

interface Feather {
  base: Vec2;
  tip: Vec2;
  width: number;
}

/** One painted feather; `quill` adds a light shaft. */
interface Part extends Feather {
  fill: string | readonly string[];
  point: number;
  bow: number;
  quill: boolean;
}

/** Number of primaries, the outermost flight feathers. */
export const PRIMARIES = 7;
const SECONDARIES = 6;
const MIN_WIDTH = 6.5;
const MAX_WIDTH = 15;
/** Feather width relative to the gap between neighbouring tips. */
const OVERLAP = 1.4;
/** Share of the arm, counted from the wrist, where primaries sprout. */
const HAND = 0.07;
const FOREARM: Vec2 = [0.14, 0.94];
const COVERT_LENGTH: Vec2 = [0.36, 0.2];
const COVERT_LIGHTEN = 0.22;
const LEAD_LENGTH = 0.26;
const LEAD_SHIFT = 3;
const LEAD_WIDTH = 1.05;
/** Width of the leading-edge feathers at the wrist relative to those at the shoulder, so the arm thins towards the hand. */
const LEAD_TAPER = 0.5;
const FEATHER_INK = 1;
const SILHOUETTE_INK = 3.4;
/** How much of the ink colour goes into the thin lines between feathers. */
const EDGE_MIX = 0.55;
const QUILL = rgba('#ffffff', 0.3);

/** Outline of one feather from base to tip. */
function featherOutline(base: Vec2, tip: Vec2, width: number, point: number, bow: number): Vec2[] {
  const len = dist(base, tip) || 1;
  const ax = (tip[0] - base[0]) / len;
  const ay = (tip[1] - base[1]) / len;
  const at = (u: number, v: number): Vec2 => {
    const side = width * v + bow * len * Math.sin(Math.PI * u);
    return [base[0] + ax * len * u - ay * side, base[1] + ay * len * u + ax * side];
  };
  const shoulder = 0.36 * (1 - point * 0.85);
  return [at(0, -0.2), at(0.3, -0.5), at(0.72, -0.5), at(0.93, -shoulder), at(1, 0), at(0.93, shoulder), at(0.72, 0.5), at(0.3, 0.5), at(0, 0.2)];
}

/** One outlined feather lying from `base` to `tip`. */
export function paintFeather(ctx: Ctx2D, base: Vec2, tip: Vec2, width: number, fill: string | readonly string[], style: FeatherStyle = {}): void {
  const paint = typeof fill === 'string' ? fill : linearGradient(ctx, base[0], base[1], tip[0], tip[1], fill);
  shape(ctx, featherOutline(base, tip, width, style.point ?? 0, style.bow ?? 0), { fill: paint, stroke: style.ink ?? INK, width: style.lineWidth ?? FEATHER_INK, smooth: true });
}

/** Where each flight feather starts and ends, from the outermost primary to the innermost secondary. */
export function flightFeathers(w: FeatherWing): Feather[] {
  const bases: Vec2[] = [];
  const tips: Vec2[] = [];
  for (let k = 0; k < PRIMARIES + SECONDARIES; k++) {
    const primary = k < PRIMARIES;
    const f = primary ? k / (PRIMARIES - 1) : (k - PRIMARIES + 1) / SECONDARIES;
    const [from, to]: readonly [Aim, Aim] = primary ? [w.outer, w.mid] : [w.mid, w.inner];
    const angle = lerp(from[0], to[0], f);
    const length = lerp(from[1], to[1], f);
    const base = lerp2(w.wrist, w.shoulder, primary ? HAND * f : lerp(FOREARM[0], FOREARM[1], f));
    bases.push(base);
    tips.push([base[0] + Math.cos(angle) * length, base[1] + Math.sin(angle) * length]);
  }
  return tips.map((tip, k) => {
    const gaps = [tips[k - 1], tips[k + 1]].filter((t): t is Vec2 => t !== undefined).map((t) => dist(t, tip));
    const gap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    return { base: bases[k]!, tip, width: clamp(gap * OVERLAP, MIN_WIDTH, MAX_WIDTH) };
  });
}

/** Every feather of the wing in painting order: the flight feathers, two rows of coverts, then the leading edge. */
function parts(w: FeatherWing, p: FeatherPalette): Part[] {
  const feathers = flightFeathers(w);
  const point = p.point ?? 0;
  const dx = w.wrist[0] - w.shoulder[0];
  const dy = w.wrist[1] - w.shoulder[1];
  const mid = lerp2(w.shoulder, w.wrist, 0.5);
  // The leading edge is the side of the arm away from the feathers.
  const side = feathers.reduce((s, f) => s + dx * (f.tip[1] - mid[1]) - dy * (f.tip[0] - mid[0]), 0) > 0 ? 1 : -1;
  const norm = Math.hypot(dx, dy) || 1;
  const lead: Vec2 = [(dy / norm) * side, (-dx / norm) * side];
  const bowOf = (f: Feather): number => (w.bow ?? 0) * Math.sign((f.tip[0] - f.base[0]) * lead[1] - (f.tip[1] - f.base[1]) * lead[0]);

  const out: Part[] = [];
  for (let k = feathers.length - 1; k >= 0; k--) out.push({ ...feathers[k]!, fill: p.flight, point, bow: bowOf(feathers[k]!), quill: true });
  COVERT_LENGTH.forEach((share, row) => {
    const fill = row === 0 ? p.covert : mix(p.covert, '#ffffff', COVERT_LIGHTEN);
    for (let k = feathers.length - 1; k >= 0; k--) {
      const f = feathers[k]!;
      out.push({ base: f.base, tip: lerp2(f.base, f.tip, share), width: f.width * 0.86, fill, point: 0, bow: bowOf(f), quill: false });
    }
  });
  for (let k = feathers.length - 1; k >= 0; k--) {
    const f = feathers[k]!;
    const base: Vec2 = [f.base[0] + lead[0] * LEAD_SHIFT, f.base[1] + lead[1] * LEAD_SHIFT];
    const width = f.width * LEAD_WIDTH * lerp(LEAD_TAPER, 1, k / (feathers.length - 1));
    out.push({ base, tip: lerp2(base, f.tip, LEAD_LENGTH), width, fill: p.lead, point: 0, bow: bowOf(f), quill: false });
  }
  return out;
}

/** Draws a wing: one heavy ink silhouette, then the feathers over it separated by thin lines. */
export function paintFeatherWing(ctx: Ctx2D, w: FeatherWing, p: FeatherPalette): void {
  const all = parts(w, p);
  const ink = p.ink ?? INK;
  for (const f of all) shape(ctx, featherOutline(f.base, f.tip, f.width, f.point, f.bow), { fill: ink, stroke: ink, width: SILHOUETTE_INK, smooth: true });
  const edge = rgba(mix(p.covert, ink, EDGE_MIX), 0.8);
  for (const f of all) {
    paintFeather(ctx, f.base, f.tip, f.width, f.fill, { point: f.point, bow: f.bow, ink: edge });
    if (f.quill) line(ctx, [lerp2(f.base, f.tip, 0.14), lerp2(f.base, f.tip, 0.86)], QUILL, 0.8);
  }
}
