import { darken, lighten, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, strokeSegs, tone } from './town-regional';

type Seg = [number, number, number, number];

/* Everything below is painted in the plane of a wall (see `onFace`): x runs along the wall, y runs up from the ground. */

function archPoly(x: number, w: number, h: number, r: number): Vec2[] {
  const pts: Vec2[] = [[x, 0], [x + w, 0]];
  if (r <= 0) return [...pts, [x + w, h], [x, h]];
  pts.push([x + w, h - r]);
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    pts.push([x + w / 2 + (Math.cos(a) * w) / 2, h - r + Math.sin(a) * r]);
  }
  pts.push([x, h - r]);
  return pts;
}

export interface DoorOpts {
  color: string;
  frame?: string;
  arch?: boolean;
  /** Colour of iron studs. */
  studs?: string;
  /** Colour of iron hinge straps. */
  strap?: string;
  knob?: string;
  /** An open, dark doorway instead of a door leaf. */
  dark?: boolean;
  /** Split into an upper and a lower leaf (stables). */
  dutch?: boolean;
  /** Colour of a threshold slab. */
  step?: string;
}

export function door(ctx: Ctx2D, x: number, w: number, h: number, o: DoorOpts): void {
  const r = o.arch ? w / 2 : 0;
  const m = 1.7;
  const fr = o.frame ?? darken(o.color, 0.42);
  if (o.step) rect(ctx, x - m - 1.5, -1, w + 2 * m + 3, 2.6, { fill: o.step, stroke: rgba(INK, 0.7), width: 0.7 });
  shape(ctx, archPoly(x - m, w + 2 * m, h + m, r + m), { fill: fr, stroke: INK, width: 1 });
  const body = archPoly(x, w, h, r);
  if (o.dark) {
    shape(ctx, body, { fill: linearGradient(ctx, x, h, x, 0, ['#3a2d20', '#0f0a06']) });
    return;
  }
  clipped(ctx, body, () => {
    const n = Math.max(2, Math.round(w / 3.6));
    const seams: Seg[] = [];
    for (let i = 0; i < n; i++) {
      const px = x + (i * w) / n;
      rect(ctx, px, 0, w / n + 0.3, h, { fill: tone(o.color, i % 2 ? 0.1 : -0.07) });
      seams.push([px, 0, px, h]);
    }
    strokeSegs(ctx, seams, rgba(INK, 0.5), 0.7);
    if (o.dutch) strokeSegs(ctx, [[x, h * 0.55, x + w, h * 0.55]], rgba(INK, 0.85), 1.2);
    if (o.strap) {
      for (const k of [0.2, 0.7]) rect(ctx, x, h * k, w, 1.9, { fill: o.strap, stroke: rgba(INK, 0.6), width: 0.5 });
    }
    if (o.studs) {
      const cols = Math.max(2, Math.round(w / 4.5));
      const rows = Math.max(2, Math.round(h / 5));
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) dot(ctx, x + ((i + 0.5) * w) / cols, ((j + 0.5) * h) / rows, 0.75, o.studs);
      }
    }
    rect(ctx, x, 0, w, h, { fill: linearGradient(ctx, x, 0, x + w, 0, [rgba('#000000', 0.2), rgba('#000000', 0)]) });
  });
  shape(ctx, body, { stroke: INK, width: 0.9 });
  if (o.knob) {
    dot(ctx, x + w * 0.78, h * 0.46, 1.5, INK);
    dot(ctx, x + w * 0.78, h * 0.46, 0.95, o.knob);
  }
}

export interface WinOpts {
  frame: string;
  glass?: string;
  /** Warm light behind the glass. */
  glow?: boolean;
  /** Shutter colour; the shutters stand open on both sides. */
  shutters?: string;
  cross?: boolean;
  bars?: boolean;
  sill?: string;
  curtain?: string;
}

export function win(ctx: Ctx2D, x: number, y: number, w: number, h: number, o: WinOpts): void {
  const m = 1.4;
  if (o.shutters) {
    const sw = Math.max(2, w * 0.46);
    for (const sx of [x - sw - m, x + w + m]) {
      rect(ctx, sx, y - 0.4, sw, h + 0.8, { fill: o.shutters, stroke: INK, width: 0.8 });
      const slats: Seg[] = [];
      for (let yy = y + 1.6; yy < y + h; yy += 2.1) slats.push([sx + 0.4, yy, sx + sw - 0.4, yy]);
      strokeSegs(ctx, slats, rgba(INK, 0.4), 0.5);
    }
  }
  rect(ctx, x - m, y - m, w + 2 * m, h + 2 * m, { fill: o.frame, stroke: INK, width: 0.9 });
  const dusk: [string, string] = o.glow ? ['#ffeaa8', '#e6a24a'] : [o.glass ?? '#7f95a8', darken(o.glass ?? '#7f95a8', 0.5)];
  rect(ctx, x, y, w, h, { fill: linearGradient(ctx, x, y + h, x + w, y, dusk) });
  if (!o.glow) strokeSegs(ctx, [[x + 1, y + h - 1, x + w * 0.5, y + 1]], rgba('#ffffff', 0.35), 0.7);
  if (o.curtain) {
    shape(ctx, [[x, y + h], [x, y + h * 0.38], [x + w * 0.4, y + h]], { fill: o.curtain, alpha: 0.9 });
    shape(ctx, [[x + w, y + h], [x + w, y + h * 0.38], [x + w * 0.6, y + h]], { fill: o.curtain, alpha: 0.9 });
  }
  if (o.cross) strokeSegs(ctx, [[x + w / 2, y, x + w / 2, y + h], [x, y + h / 2, x + w, y + h / 2]], o.frame, 1);
  if (o.bars) {
    const bars: Seg[] = [];
    const n = Math.max(2, Math.round(w / 2.6));
    for (let i = 1; i < n; i++) bars.push([x + (i * w) / n, y, x + (i * w) / n, y + h]);
    strokeSegs(ctx, bars, '#2a2d33', 1.1);
    strokeSegs(ctx, bars.map(([a, b, c, d]): Seg => [a - 0.3, b, c - 0.3, d]), '#6a7078', 0.4);
  }
  rect(ctx, x - m - 1, y - m - 1.5, w + 2 * m + 2, 1.7, { fill: o.sill ?? lighten(o.frame, 0.25), stroke: rgba(INK, 0.65), width: 0.6 });
}

/** A narrow arrow-slit in a stone or timber wall. */
export function slit(ctx: Ctx2D, x: number, y: number, w: number, h: number, frame = '#8d8374'): void {
  rect(ctx, x - 1.1, y - 1, w + 2.2, h + 2, { fill: frame, stroke: INK, width: 0.8 });
  rect(ctx, x, y, w, h, { fill: '#17110b' });
  strokeSegs(ctx, [[x + w * 0.3, y + 1, x + w * 0.3, y + h * 0.4]], rgba('#ffffff', 0.18), 0.5);
}

/** A round porthole or hobbit-style round window. */
export function roundWin(ctx: Ctx2D, cx: number, cy: number, r: number, frame: string, glow = false): void {
  ellipse(ctx, cx, cy, r + 1.6, r + 1.6, { fill: frame, stroke: INK, width: 0.9 });
  ellipse(ctx, cx, cy, r, r, { fill: linearGradient(ctx, cx - r, cy + r, cx + r, cy - r, glow ? ['#ffeaa8', '#e6a24a'] : ['#8fa6b8', '#33485b']), stroke: rgba(INK, 0.7), width: 0.6 });
  strokeSegs(ctx, [[cx - r, cy, cx + r, cy], [cx, cy - r, cx, cy + r]], frame, 0.9);
}

/** A hatch in the loft with hay poking out. */
export function hatch(ctx: Ctx2D, x: number, y: number, w: number, h: number, color: string, hay: string, rand: Rng): void {
  rect(ctx, x - 1.3, y - 1.3, w + 2.6, h + 2.6, { fill: darken(color, 0.3), stroke: INK, width: 0.9 });
  rect(ctx, x, y, w, h, { fill: '#1d150e' });
  const straw: Seg[] = [];
  for (let i = 0; i < 12; i++) {
    const sx = x + rand.range(0.5, w - 0.5);
    straw.push([sx, y + rand.range(0, 2), sx + rand.range(-2.5, 2.5), y - rand.range(2, 5)]);
  }
  rect(ctx, x, y, w, h * 0.55, { fill: hay });
  strokeSegs(ctx, straw, hay, 0.9);
  strokeSegs(ctx, [[x + 1, y + h * 0.55, x + w - 1, y + h * 0.55]], rgba(INK, 0.5), 0.7);
  const slat: Seg[] = [[x, y + h, x + w, y + h]];
  strokeSegs(ctx, slat, darken(color, 0.1), 1.6);
}

/** A band of carved triangles below the eaves. */
export function frieze(ctx: Ctx2D, w: number, y: number, size: number, color: string): void {
  const n = Math.max(2, Math.round(w / size));
  const step = w / n;
  rect(ctx, 0, y, w, 1.1, { fill: darken(color, 0.15), stroke: rgba(INK, 0.5), width: 0.5 });
  for (let i = 0; i < n; i++) {
    shape(ctx, [[i * step + 0.4, y], [(i + 1) * step - 0.4, y], [(i + 0.5) * step, y - size * 0.9]], { fill: color, stroke: rgba(INK, 0.6), width: 0.6 });
  }
}

/** Upright timber posts along a wall. */
export function posts(ctx: Ctx2D, w: number, h: number, step: number, color: string, from = 0): void {
  for (let x = from; x <= w - 1; x += step) {
    rect(ctx, x, 0, 3.4, h, { fill: linearGradient(ctx, x, 0, x + 3.4, 0, [lighten(color, 0.2), color, darken(color, 0.28)]), stroke: rgba(INK, 0.7), width: 0.7 });
  }
}

/** Horizontal board along the wall, e.g. a sill or a tie beam. */
export function band(ctx: Ctx2D, w: number, y: number, bh: number, color: string): void {
  rect(ctx, 0, y, w, bh, { fill: linearGradient(ctx, 0, y + bh, 0, y, [darken(color, 0.15), lighten(color, 0.15)]), stroke: rgba(INK, 0.65), width: 0.7 });
}

/** A dark stone plinth under a timber wall. */
export function plinth(ctx: Ctx2D, w: number, hgt: number, color: string, rand: Rng): void {
  rect(ctx, 0, 0, w, hgt, { fill: darken(color, 0.25) });
  for (let x = -rand.range(0, 5); x < w; ) {
    const bw = rand.range(6, 12);
    const x0 = Math.max(0, x + 0.4);
    const x1 = Math.min(w, x + bw - 0.4);
    if (x1 - x0 > 1) rect(ctx, x0, 0.4, x1 - x0, hgt - 0.8, { fill: tone(color, rand.range(-0.1, 0.1)), stroke: rgba(INK, 0.45), width: 0.5 });
    x += bw;
  }
}

/** A ladder leaning between two screen points. */
export function ladder(ctx: Ctx2D, a: Vec2, b: Vec2, width: number, color: string): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 2) return;
  const nx = (-(b[1] - a[1]) / len) * (width / 2);
  const ny = ((b[0] - a[0]) / len) * (width / 2);
  const rungs: Seg[] = [];
  const n = Math.max(3, Math.round(len / 5.5));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    rungs.push([x - nx, y - ny, x + nx, y + ny]);
  }
  for (const s of [-1, 1]) {
    const p: Vec2 = [a[0] + nx * s, a[1] + ny * s];
    const q: Vec2 = [b[0] + nx * s, b[1] + ny * s];
    line(ctx, [p, q], INK, 2.5);
    line(ctx, [p, q], s < 0 ? lighten(color, 0.15) : darken(color, 0.12), 1.4);
  }
  strokeSegs(ctx, rungs, INK, 2);
  strokeSegs(ctx, rungs, lighten(color, 0.05), 1);
}

/** A cloth awning stretched on a slanted frame; `a0 → a1` is the high edge, `b0 → b1` the low edge. */
export function awning(ctx: Ctx2D, a0: Vec2, a1: Vec2, b0: Vec2, b1: Vec2, colors: readonly [string, string], stripes = 6): void {
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    const lerp = (p: Vec2, q: Vec2, t: number): Vec2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    shape(ctx, [lerp(a0, a1, t0), lerp(a0, a1, t1), lerp(b0, b1, t1), lerp(b0, b1, t0)], { fill: colors[i % 2]!, stroke: rgba(INK, 0.5), width: 0.5 });
  }
  const scallops: Vec2[] = [];
  for (let i = 0; i < stripes; i++) {
    const p: Vec2 = [b0[0] + ((b1[0] - b0[0]) * (i + 0.5)) / stripes, b0[1] + ((b1[1] - b0[1]) * (i + 0.5)) / stripes + 1.6];
    scallops.push(p);
  }
  for (let i = 0; i < stripes; i++) {
    const p0: Vec2 = [b0[0] + ((b1[0] - b0[0]) * i) / stripes, b0[1] + ((b1[1] - b0[1]) * i) / stripes];
    const p1: Vec2 = [b0[0] + ((b1[0] - b0[0]) * (i + 1)) / stripes, b0[1] + ((b1[1] - b0[1]) * (i + 1)) / stripes];
    shape(ctx, [p0, p1, scallops[i]!], { fill: colors[i % 2]!, stroke: rgba(INK, 0.55), width: 0.5 });
  }
  line(ctx, [a0, a1], INK, 1);
}
