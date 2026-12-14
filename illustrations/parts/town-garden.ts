import { darken, lighten, mix, rgba } from '../kit/colors';
import { dot, ellipse, linearGradient, radialGradient, shades, shape, softBlob, traceSmooth, type Shades } from '../kit/draw';
import { TAU, clamp, smoothstep } from '../kit/math';
import { blob } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, drawTuft, leafBlob, type Lobe } from './nature-common';

/** Leaf colours of the town trees. Every lobe of a crown mixes the two tones, so the foliage is never one flat colour. */
export interface LeafPalette {
  base: string;
  alt: string;
}

export const LEAF = {
  spring: { base: '#8fb34a', alt: '#abca5e' },
  summer: { base: '#6b9a3a', alt: '#528638' },
  lush: { base: '#4f8a3c', alt: '#3d7438' },
  autumn: { base: '#cc7b2b', alt: '#b5552a' },
  red: { base: '#b4482e', alt: '#cf7a34' },
  gold: { base: '#d3a83c', alt: '#c4802c' },
  dry: { base: '#a7803c', alt: '#8c6836' },
  pink: { base: '#eba5c5', alt: '#f6c6da' },
  white: { base: '#f0e2e6', alt: '#fbf4f1' },
  magenta: { base: '#d96a9c', alt: '#ea8db5' },
  silver: { base: '#7c9c70', alt: '#9db98b' },
  willow: { base: '#86aa44', alt: '#a6c45c' },
  pine: { base: '#4f7b3c', alt: '#3f6a37' },
  spruce: { base: '#3c6a4a', alt: '#2f5a40' },
  blue: { base: '#5f8d8f', alt: '#4b7a80' },
  fresh: { base: '#86ae4c', alt: '#6c9843' },
  olive: { base: '#6c7d3b', alt: '#586a35' },
  larch: { base: '#cfa032', alt: '#b4802a' },
  cypress: { base: '#33603c', alt: '#264b33' },
} as const satisfies Record<string, LeafPalette>;

/* ------------------------------------------------------------------------------------ */
/* Ground                                                                               */
/* ------------------------------------------------------------------------------------ */

/** A tree's shadow: a wide soft pool leaning to the lower right and a darker patch at the foot. */
export function treeShadow(ctx: Ctx2D, x: number, baseY: number, rx: number, ry = Math.max(4, rx * 0.17)): void {
  softBlob(ctx, x + rx * 0.2, baseY + ry * 0.1, rx, ry, '#1d160c', 0.3);
  softBlob(ctx, x + rx * 0.04, baseY, rx * 0.42, ry * 0.55, '#1d160c', 0.3);
}

/** A patch of snow lying around a foot. */
export function groundSnow(ctx: Ctx2D, rand: Rng, x: number, y: number, rx: number, ry: number): void {
  const poly = blob(rand, x, y, rx, ry, { points: 14, jitter: 0.1, lobes: 5, lobeAmp: 0.07 });
  shape(ctx, poly, {
    fill: linearGradient(ctx, x - rx, y - ry, x + rx * 0.8, y + ry, ['#ffffff', '#eaf1f9', '#c6d5ea']),
    stroke: 'rgba(92,114,148,0.55)',
    width: 0.8,
    smooth: true,
  });
}

const GRASS = { dark: '#3e6a30', base: '#5f8c3a', light: '#8fb75a' };
const STRAW = { dark: '#7a6638', base: '#a8924f', light: '#d1bc78' };

/** Short grass tufts around a foot so the object sits on the lawn; `dry` makes them straw for sand and ruins. */
export function footGrass(ctx: Ctx2D, rand: Rng, x: number, y: number, spread: number, dry = false): void {
  for (const side of [-1, 1] as const) {
    drawTuft(ctx, rand, {
      x: x + side * spread * rand.range(0.8, 1.05),
      y: y + rand.range(0, 1.2),
      h: rand.range(4, 5.6),
      spread: 3.8,
      count: 4,
      ...(dry ? STRAW : GRASS),
      ink: INK,
      inkW: 0.7,
      bladeW: 1.7,
      lean: side * 1.2,
    });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Crown layout                                                                         */
/* ------------------------------------------------------------------------------------ */

export interface Profile {
  top: number;
  bottom: number;
  /** Half width of the silhouette at `t`, which runs from the top (0) to the bottom (1). */
  half(t: number): number;
  /** Sideways drift of the crown's axis at `t` (lean, wind). */
  shift?(t: number): number;
}

export interface LobeOptions {
  cx: number;
  /** Typical lobe radius. */
  size: number;
  /** Height of a lobe relative to its width. */
  squash?: number;
  /** Chance that an inner lobe is left out, which makes a crown airy. */
  skip?: number;
}

/** Fills a silhouette with rows of overlapping leaf lobes; the edge lobes make its scalloped outline. */
export function profileLobes(rand: Rng, p: Profile, o: LobeOptions): Lobe[] {
  const squash = o.squash ?? 0.92;
  const height = p.bottom - p.top;
  const ry0 = o.size * squash;
  const rows = Math.max(2, Math.round((height - 2 * ry0) / (o.size * 1.05)) + 1);
  const out: Lobe[] = [];
  const at = (t: number): number => o.cx + (p.shift?.(t) ?? 0);

  for (let k = 0; k < rows; k++) {
    const y = p.top + ry0 + ((height - 2 * ry0) * k) / (rows - 1);
    const t = (y - p.top) / height;
    const half = p.half(t);
    const rx = Math.min(o.size * rand.range(0.9, 1.12), Math.max(half, o.size * 0.5));
    const ry = rx * squash;
    const reach = half - rx;
    if (reach < rx * 0.3) {
      out.push({ x: at(t) + rand.range(-0.12, 0.12) * rx, y, rx: Math.max(half, rx * 0.8), ry });
      continue;
    }
    const count = Math.max(2, Math.round((2 * reach) / (rx * 1.35)) + 1);
    for (let i = 0; i < count; i++) {
      const edge = i === 0 || i === count - 1;
      if (rand.chance((o.skip ?? 0) * (edge ? 0.5 : 1))) continue;
      out.push({
        x: at(t) - reach + (2 * reach * i) / (count - 1) + rand.range(-0.18, 0.18) * rx,
        y: y + rand.range(-0.16, 0.16) * ry,
        rx: rx * rand.range(0.92, 1.08),
        ry: ry * rand.range(0.92, 1.08),
      });
    }
  }

  // A few bumps on the rim keep the outline from looking like a stack of rows.
  for (let i = 0; i < Math.round(rows * 0.7); i++) {
    const t = rand.range(0.12, 0.88);
    const rx = o.size * rand.range(0.62, 0.84);
    const side = rand.sign();
    if (rand.chance(o.skip ?? 0)) continue;
    out.push({ x: at(t) + side * (p.half(t) - rx * 0.8), y: p.top + t * height, rx, ry: rx * squash });
  }
  return out;
}

/** Fraction of the half width at `t` (0 = top, 1 = bottom) for a crown that is widest at `widest`; `round` above 1 sharpens the ends. */
export const ovoid =
  (widest: number, round: number) =>
  (t: number): number => {
    const u = t < widest ? (widest - t) / widest : (t - widest) / (1 - widest);
    return Math.max(0, 1 - u * u) ** (0.5 * round);
  };

/** Squeezes and shifts the lobes so that the crown, with its ink line, stays inside a box of width `w`. */
export function fitInBox(lobes: readonly Lobe[], w: number, pad: number): Lobe[] {
  const f = crownFit(lobes);
  const sx = Math.min(1, (w - 2 * pad) / (2 * f.rx));
  const cx = clamp(f.x, pad + f.rx * sx, w - pad - f.rx * sx);
  const foot = f.y + f.ry;
  const top = f.y - f.ry;
  const sy = top < pad ? (foot - pad) / (foot - top) : 1;
  return lobes.map((l) => ({ ...l, x: cx + (l.x - f.x) * sx, rx: l.rx * sx, y: foot - (foot - l.y) * sy, ry: l.ry * sy }));
}

/* ------------------------------------------------------------------------------------ */
/* Crown painting                                                                       */
/* ------------------------------------------------------------------------------------ */

export interface CrownStyle {
  leaf: LeafPalette;
  rand: Rng;
  /** Width of the ink line around the crown. */
  inkW?: number;
  /** Small clumps painted inside every lobe. */
  tufts?: number;
  /** Short leaf strokes painted inside every lobe. */
  flecks?: number;
  /** Extra painting on top of a finished lobe: needles, snow. */
  detail?: (ctx: Ctx2D, rand: Rng, lobe: Lobe, tones: Shades) => void;
}

export interface Fit {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** Centre and radii of the box around a crown. */
export function crownFit(lobes: readonly Lobe[]): Fit {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const l of lobes) {
    x0 = Math.min(x0, l.x - l.rx);
    x1 = Math.max(x1, l.x + l.rx);
    y0 = Math.min(y0, l.y - l.ry);
    y1 = Math.max(y1, l.y + l.ry);
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 };
}

/** 0 on the lit upper left of the crown, 1 in its shaded lower right. */
const shadeOf = (l: Lobe, f: Fit): number => smoothstep(-0.9, 0.9, ((l.x - f.x) / f.rx + (l.y - f.y) / f.ry) / 2);

/** A small leafy clump raised from the lobe; `k` runs from 0 (sunlit) to 1 (in shadow). */
function tuft(ctx: Ctx2D, rand: Rng, x: number, y: number, r: number, tones: Shades, k: number): void {
  const lit = mix(tones.highlight, tones.base, k);
  const dark = mix(tones.light, tones.deep, k);
  const poly = leafBlob(rand, x, y, r, r * 0.84, 6, 0.1);
  shape(ctx, poly.map((p): Vec2 => [p[0] + r * 0.14, p[1] + r * 0.2]), { fill: rgba(tones.deep, 0.32), smooth: true });
  const body = radialGradient(ctx, x, y + r * 0.1, r * 0.1, r * 1.25, [[0, lit], [0.55, mix(lit, dark, 0.45)], [1, dark]], x - r * 0.3, y - r * 0.35);
  shape(ctx, poly, { fill: body, smooth: true });
}

/** Short leaf strokes over a lobe: light ones on its lit side, dark ones in its shade. */
function flecks(ctx: Ctx2D, rand: Rng, l: Lobe, tones: Shades, count: number): void {
  const big = Math.max(l.rx, l.ry);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const lit = i % 2 === 0;
    const a = lit ? rand.range(Math.PI * 0.95, Math.PI * 1.8) : rand.range(-0.2, Math.PI * 0.75);
    const d = rand.range(0.2, 0.86);
    const x = l.x + Math.cos(a) * l.rx * d;
    const y = l.y + Math.sin(a) * l.ry * d;
    const dir = a + Math.PI / 2 + rand.range(-0.5, 0.5);
    const half = big * rand.range(0.05, 0.1);
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(dir) * half, y - Math.sin(dir) * half);
    ctx.lineTo(x + Math.cos(dir) * half, y + Math.sin(dir) * half);
    ctx.strokeStyle = lit ? rgba(tones.highlight, 0.75) : rgba(tones.deep, 0.5);
    ctx.lineWidth = Math.max(0.7, big * 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

function paintLobe(ctx: Ctx2D, rand: Rng, l: Lobe, poly: readonly Vec2[], tones: Shades, g: number, st: CrownStyle): void {
  const big = Math.max(l.rx, l.ry);
  const body = radialGradient(
    ctx,
    l.x + l.rx * 0.2,
    l.y + l.ry * 0.3,
    big * 0.1,
    big * 1.3,
    [[0, mix(tones.highlight, tones.light, g)], [0.3, mix(tones.light, tones.base, g)], [0.62, mix(tones.base, tones.shade, g)], [1, tones.deep]],
    l.x - l.rx * 0.34,
    l.y - l.ry * 0.42,
  );
  shape(ctx, poly, { fill: body, stroke: rgba(tones.deep, 0.4), width: 0.8, smooth: true });
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(l.x, l.y, l.rx * 0.93, l.ry * 0.93, 0, -0.15, Math.PI * 0.85);
  ctx.strokeStyle = rgba(tones.deep, 0.5);
  ctx.lineWidth = Math.max(0.8, (st.inkW ?? 1.5) * 0.8);
  ctx.stroke();
  ctx.restore();

  const count = st.tufts ?? 3;
  for (let i = 0; i < count; i++) {
    const lit = i < count - 1 || count === 1;
    const a = lit ? rand.range(Math.PI * 0.95, Math.PI * 1.8) : rand.range(0.1, Math.PI * 0.6);
    const d = rand.range(0.25, 0.7);
    const r = big * rand.range(0.16, 0.3);
    tuft(ctx, rand, l.x + Math.cos(a) * l.rx * d, l.y + Math.sin(a) * l.ry * d, r, tones, lit ? g * 0.5 : 0.5 + g * 0.5);
  }
  flecks(ctx, rand, l, tones, st.flecks ?? 6);
  st.detail?.(ctx, rand, l, tones);
}

/** Paints a crown of leaf lobes: one ink outline around the union, each lobe lit from the top-left, tufts and flecks inside. */
export function paintCrown(ctx: Ctx2D, lobes: readonly Lobe[], st: CrownStyle): void {
  if (lobes.length === 0) return;
  const { rand } = st;
  const inkW = st.inkW ?? 1.5;
  const list = lobes.slice().sort((a, b) => a.y - b.y);
  const fit = crownFit(list);
  const polys = list.map((l) => leafBlob(rand, l.x, l.y, l.rx, l.ry, rand.int(6, 8), 0.09));
  for (const p of polys) shape(ctx, p, { fill: INK, stroke: INK, width: inkW * 2, smooth: true });
  list.forEach((l, i) => {
    const tones = shades(l.color ?? mix(st.leaf.base, st.leaf.alt, rand.next()));
    paintLobe(ctx, rand, l, polys[i]!, tones, shadeOf(l, fit), st);
  });
  glaze(ctx, polys, fit, shades(mix(st.leaf.base, st.leaf.alt, 0.5)));
}

/** One light wash over the whole crown so the lobes read as parts of a single sunlit volume. */
function glaze(ctx: Ctx2D, polys: readonly (readonly Vec2[])[], fit: Fit, tones: Shades): void {
  ctx.save();
  ctx.beginPath();
  for (const p of polys) traceSmooth(ctx, p, true);
  ctx.clip();
  const reach = Math.hypot(fit.rx, fit.ry) * 1.25;
  const wash = radialGradient(
    ctx,
    fit.x + fit.rx * 0.1,
    fit.y + fit.ry * 0.15,
    reach * 0.1,
    reach,
    [[0, rgba('#fff0c0', 0)], [0.5, rgba('#fff0c0', 0)], [1, rgba(tones.deep, 0.32)]],
    fit.x - fit.rx * 0.35,
    fit.y - fit.ry * 0.4,
  );
  ctx.fillStyle = wash;
  ctx.fillRect(fit.x - fit.rx - 4, fit.y - fit.ry - 4, fit.rx * 2 + 8, fit.ry * 2 + 8);
  ctx.restore();
  softBlob(ctx, fit.x - fit.rx * 0.3, fit.y - fit.ry * 0.38, fit.rx * 0.5, fit.ry * 0.34, '#fff4d2', 0.18);
}


/** A random spot on the crown, biased to the middle of a random lobe. */
export function pointOn(rand: Rng, lobes: readonly Lobe[], reach = 0.78): Vec2 {
  const l = rand.pick(lobes);
  const a = rand.range(0, TAU);
  const d = Math.sqrt(rand.next()) * reach;
  return [l.x + Math.cos(a) * l.rx * d, l.y + Math.sin(a) * l.ry * d];
}

/* ------------------------------------------------------------------------------------ */
/* Blossom, fruit, falling leaves, snow                                                 */
/* ------------------------------------------------------------------------------------ */

/** A five-petal flower seen from the front. */
export function blossom(ctx: Ctx2D, x: number, y: number, r: number, petal: string, centre = '#f1c94e'): void {
  const turn = x * 1.7 + y * 0.9;
  for (let k = 0; k < 5; k++) {
    const a = turn + (k * TAU) / 5;
    dot(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.58, rgba(INK, 0.55));
  }
  for (let k = 0; k < 5; k++) {
    const a = turn + (k * TAU) / 5;
    dot(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, k < 2 ? lighten(petal, 0.35) : petal);
  }
  dot(ctx, x, y, r * 0.3, centre);
}

/** A round fruit with an ink outline and a glint. */
export function fruit(ctx: Ctx2D, x: number, y: number, r: number, color: string): void {
  dot(ctx, x, y, r + 0.8, INK);
  dot(ctx, x, y, r, radialGradient(ctx, x, y, r * 0.1, r * 1.2, [[0, lighten(color, 0.45)], [0.45, color], [1, darken(color, 0.35)]], x - r * 0.35, y - r * 0.4));
  dot(ctx, x - r * 0.38, y - r * 0.42, r * 0.26, 'rgba(255,255,255,0.75)');
}

export interface DriftArea {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** Petals or leaves drifting down: small tilted ovals spread over an area. */
export function drift(ctx: Ctx2D, rand: Rng, area: DriftArea, count: number, colors: readonly string[], size = 1.7): void {
  for (let i = 0; i < count; i++) {
    const a = rand.range(0, TAU);
    const d = Math.sqrt(rand.next());
    ellipse(ctx, area.x + Math.cos(a) * area.rx * d, area.y + Math.sin(a) * area.ry * d, size, size * 0.55, {
      fill: rand.pick(colors),
      stroke: rgba(INK, 0.5),
      width: 0.45,
      rotation: rand.range(0, Math.PI),
    });
  }
}

/** Snow resting on the upper half of a leaf lobe, bough or pad; `bumps` is the number of lumps along its lower edge. */
export function snowCap(ctx: Ctx2D, rand: Rng, l: Lobe, depth = 0.5, bumps = 4): void {
  const pts: Vec2[] = [];
  const arc = 8;
  for (let i = 0; i <= arc; i++) {
    const a = Math.PI + (i / arc) * Math.PI;
    pts.push([l.x + Math.cos(a) * l.rx * 0.97, l.y + Math.sin(a) * l.ry * 0.97]);
  }
  for (let i = 1; i < bumps; i++) {
    const t = i / bumps;
    pts.push([l.x + l.rx * 0.9 * (1 - 2 * t), l.y + l.ry * depth * (0.25 + (i % 2 ? 0.75 : 0.35)) * rand.range(0.85, 1.1) * Math.sin(Math.PI * (0.15 + 0.7 * t))]);
  }
  const x0 = l.x - l.rx;
  const x1 = l.x + l.rx;
  shape(ctx, pts, {
    fill: linearGradient(ctx, x0, l.y - l.ry, x1, l.y + l.ry * depth, ['#ffffff', '#eef4fa', '#c3d2e4']),
    stroke: 'rgba(86,108,140,0.6)',
    width: 0.7,
    smooth: true,
  });
}
