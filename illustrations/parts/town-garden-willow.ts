import { mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, shades, shape, taper, type Shades } from '../kit/draw';
import { TAU, clamp, lerp, smoothstep } from '../kit/math';
import { ribbon } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, litOffset, quadPts } from './nature-common';
import { crownFit, drift, fitInBox, footGrass, groundSnow, ovoid, paintCrown, profileLobes, treeShadow, type Fit, type Profile } from './town-garden';
import type { Variant } from './town-garden-species';
import { drawTrunk, knothole, paintLimbs, snowLimbs, type Limb } from './town-garden-trunk';

export interface WillowVariant extends Variant {
  /** Length of the curtain: 1 reaches the ground, less leaves the hem hanging higher. */
  skirt?: number;
}

interface Strand {
  pts: Vec2[];
  width: number;
  /** 0 on the lit left side of the tree, 1 in its shade. */
  dark: number;
}

/** A leafy twig: a ribbon that swells into beads of leaves and thins to a tip, with a few leaves breaking its edge near the end. */
function paintStrand(ctx: Ctx2D, rand: Rng, s: Strand, tones: Shades, inkAlpha: number): void {
  const n = s.pts.length;
  const phase = rand.range(0, TAU);
  const beads = rand.range(2.2, 2.9);
  const widths = s.pts.map((_, i) => {
    const t = i / (n - 1);
    const root = 0.5 + 0.5 * smoothstep(0, 0.2, t);
    return Math.max(0.7, s.width * root * (1 - 0.86 * t ** 1.5) * (1 + 0.2 * Math.sin(i * beads + phase)));
  });
  const top = s.pts[0]!;
  const tip = s.pts[n - 1]!;
  // The root fades in, so the strand seems to grow out of the foliage instead of being pinned on it.
  const ink = linearGradient(ctx, 0, top[1], 0, tip[1], [[0, rgba(INK, 0)], [0.2, rgba(INK, inkAlpha)], [1, rgba(INK, inkAlpha)]]);
  shape(ctx, ribbon(s.pts, widths.map((wd) => wd + 1.4)), { fill: ink, smooth: true });
  const root = mix(tones.base, tones.deep, s.dark);
  const body = linearGradient(ctx, 0, top[1], 0, tip[1], [
    [0, rgba(root, 0)],
    [0.2, root],
    [0.55, mix(tones.light, tones.shade, s.dark)],
    [1, mix(tones.highlight, tones.base, s.dark)],
  ]);
  shape(ctx, ribbon(s.pts, widths), { fill: body, smooth: true });
  if (s.dark < 0.65) taper(ctx, litOffset(s.pts, s.width * 0.22), s.width * 0.3, 0.3, rgba(tones.highlight, 0.7));

  for (let i = Math.ceil(n * 0.4); i < n - 1; i += 2) {
    const p = s.pts[i]!;
    const q = s.pts[i + 1]!;
    const dir = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const a = dir + (i % 4 === 0 ? 1 : -1) * rand.range(0.45, 0.8);
    const len = 3.4 + widths[i]! * 0.35;
    ellipse(ctx, p[0] + Math.cos(a) * len * 0.5, p[1] + Math.sin(a) * len * 0.5, len * 0.5, len * 0.2, {
      fill: mix(mix(tones.highlight, tones.light, rand.next()), tones.shade, s.dark * 0.8),
      stroke: rgba(INK, 0.32),
      width: 0.4,
      rotation: a,
    });
  }
}

/** A bare hanging twig. */
function whip(ctx: Ctx2D, pts: readonly Vec2[], width: number, color: string): void {
  taper(ctx, pts, width + 1.3, 0.9, rgba(INK, 0.6));
  taper(ctx, pts, width, 0.4, color);
}

/** A twig from `from` to `tip` that first bows sideways by `bow`, then hangs down under its own weight with a slight wave. */
function hang(rand: Rng, from: Vec2, tip: Vec2, bow: number): Vec2[] {
  const wave = rand.range(0.8, 1.8) * rand.sign();
  const phase = rand.range(0, 1);
  const mid: Vec2 = [from[0] + bow, from[1] + (tip[1] - from[1]) * 0.45];
  return quadPts(from, mid, tip, 12).map((p, i, all): Vec2 => {
    const t = i / (all.length - 1);
    return [p[0] + wave * Math.sin((t + phase) * TAU) * t, p[1]];
  });
}

/** One layer of hanging strands across the dome, left to right; `reach(e)` tells how far down a strand at `e` (-1..1) ends, from 0 to 1. */
function curtain(rand: Rng, fit: Fit, bottom: number, baseY: number, count: number, offset: number, reach: (e: number) => number, shade: number): Strand[] {
  const step = 2 / count;
  const waves = rand.range(0, TAU);
  const out: Strand[] = [];
  for (let k = 0; k < count; k++) {
    const e = -1 + (k + 0.5 + offset) * step;
    const side = Math.sign(e);
    const edge = Math.abs(e);
    const x0 = fit.x + e * fit.rx * 0.95;
    const y0 = fit.y - fit.ry * Math.sqrt(Math.max(0, 1 - e * e)) * 0.5;
    // Neighbouring strands hang in bundles of similar length, so the hem undulates.
    const bundle = 1 + 0.08 * Math.sin(e * 11 + waves) + 0.06 * Math.sin(e * 23 + waves * 2);
    const tipY = bottom + (baseY - 3 - bottom) * clamp(reach(e) * bundle + rand.range(-0.07, 0.03), 0.08, 1);
    const tip: Vec2 = [x0 + side * edge ** 1.4 * 7 + rand.range(-1.5, 1.5), Math.max(y0 + 12, tipY)];
    out.push({
      pts: hang(rand, [x0, y0], tip, side * edge * rand.range(4, 9)),
      width: fit.rx * 0.95 * step * rand.range(1.2, 1.6),
      dark: clamp(0.3 + 0.4 * smoothstep(-1, 1, e) + shade + rand.range(-0.08, 0.08), 0, 1),
    });
  }
  return out;
}

/** The dark mass behind the back curtain, so no light shows between the strands; its hem scallops between the strand tips. */
function backMass(ctx: Ctx2D, rand: Rng, fit: Fit, back: readonly Strand[], tones: Shades): void {
  const poly: Vec2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI - (i / 14) * Math.PI;
    poly.push([fit.x + Math.cos(a) * fit.rx * 0.88, fit.y - Math.sin(a) * fit.ry * 0.8]);
  }
  for (let k = back.length - 1; k >= 0; k--) {
    const tip = back[k]!.pts[back[k]!.pts.length - 1]!;
    poly.push(tip);
    const prev = back[k - 1];
    if (prev) {
      const next = prev.pts[prev.pts.length - 1]!;
      poly.push([(tip[0] + next[0]) / 2, Math.min(tip[1], next[1]) - rand.range(4, 8)]);
    }
  }
  const body = linearGradient(ctx, fit.x - fit.rx, fit.y - fit.ry, fit.x + fit.rx * 0.7, fit.y + fit.ry * 3, [tones.shade, tones.deep, mix(tones.deep, INK, 0.4)]);
  shape(ctx, poly, { fill: body, stroke: INK, width: 1.6, smooth: false });
}

/** Limbs that rise from the top of the trunk and arch outwards like the ribs of an umbrella; the twigs hang from them. */
function archLimbs(rand: Rng, spine: readonly Vec2[], fit: Fit, width: number): Limb[] {
  const from = spine[spine.length - 2]!;
  const out: Limb[] = [];
  const count = 6;
  for (let i = 0; i < count; i++) {
    const f = ((i + 0.5) / count) * 2 - 1;
    const side = Math.sign(f);
    const end: Vec2 = [fit.x + f * fit.rx * 0.85 + rand.range(-2, 2), fit.y + fit.ry * (0.45 * Math.abs(f) - 0.1)];
    const ctrl: Vec2 = [from[0] + (end[0] - from[0]) * 0.3, Math.min(from[1], end[1]) - fit.ry * rand.range(1, 1.3)];
    const pts = quadPts(from, ctrl, end, 8);
    out.push({ pts, w0: width, w1: width * 0.4, level: 0 });
    const start = pts[5]!;
    const twig: Vec2 = [start[0] + side * fit.rx * 0.22, start[1] + fit.ry * rand.range(0.2, 0.4)];
    out.push({ pts: quadPts(start, [start[0] + side * fit.rx * 0.12, start[1] - fit.ry * 0.15], twig, 4), w0: width * 0.5, w1: width * 0.25, level: 1 });
  }
  return out;
}

const TRUNK = '#5d4e3c';
const frontReach = (e: number): number => lerp(0.2, 0.92, Math.abs(e) ** 1.1);
const backReach = (e: number): number => lerp(0.8, 0.98, Math.abs(e));

/** A weeping willow: gnarled trunk, a dome of leaves and curtains of long hanging twigs; thin and bare crowns show their limbs and twigs. */
export function drawWillowTree(ctx: Ctx2D, rand: Rng, v: WillowVariant, w: number, h: number): void {
  const x = w / 2;
  const baseY = h * 0.94;
  const lean = v.lean ?? 0;
  const leafy = v.leaves > 0;
  const thin = leafy && v.leaves < 0.8;
  const tones = shades(mix(v.leaf.base, v.leaf.alt, 0.5));

  const top = h * 0.06;
  const bottom = top + h * 0.4 * (v.tall ?? 1);
  const half = ovoid(0.58, 1.1);
  const reach = w * 0.38 * (v.wide ?? 1);
  const [p1, p2] = [rand.range(0, TAU), rand.range(0, TAU)];
  const profile: Profile = {
    top,
    bottom,
    half: (t) => reach * half(t) * (1 + 0.07 * Math.sin(t * 7 + p1)),
    shift: (t) => lean * (1 - 0.4 * t) + 3 * Math.sin(t * 4 + p2),
  };
  const lobes = fitInBox(profileLobes(rand, profile, { cx: x, size: 10.5, squash: 0.9, skip: 0.02 }), w, 5);
  const fit = crownFit(lobes);
  const skirt = v.skirt ?? 1;
  const shortened = (r: (e: number) => number) => (e: number) => r(e) * skirt;
  const count = Math.round((2 * fit.rx * 0.95) / 4.3);

  treeShadow(ctx, x, baseY, w * 0.42);
  if (v.snow) groundSnow(ctx, rand, x + 1, baseY + 1, w * 0.36, 5);
  if (v.litter) drift(ctx, rand, { x, y: baseY + 2.5, rx: w * 0.36, ry: 4.5 }, v.litter.count, v.litter.colors, 1.9);

  const dense = leafy && !thin;
  const back = dense ? curtain(rand, fit, bottom, baseY, count, 0, shortened(backReach), 0.28) : [];
  if (dense) {
    backMass(ctx, rand, fit, back, tones);
    for (const s of back) paintStrand(ctx, rand, s, tones, 0.55);
  }

  const spine = drawTrunk(ctx, {
    rand,
    x,
    baseY,
    topY: h * 0.42,
    w0: 14,
    w1: 10,
    lean: lean * 0.5,
    sway: 4,
    color: TRUNK,
    bark: 'furrow',
    gnarl: 0.8,
    flare: 0.55,
    roots: 3,
    inkW: 1.5,
  });
  if (v.knot) {
    const p = spine[Math.round((spine.length - 1) * 0.2)]!;
    knothole(ctx, p[0] + 1, p[1], 2.6, 4, TRUNK);
  }

  if (dense) {
    paintCrown(ctx, lobes, { leaf: v.leaf, rand, inkW: 1.5 });
    for (const s of curtain(rand, fit, bottom, baseY, count, 0.5, shortened(frontReach), 0)) paintStrand(ctx, rand, s, tones, 0.7);
  } else {
    const limbs = archLimbs(rand, spine, fit, 6);
    paintLimbs(ctx, limbs, TRUNK, 1.5);
    if (v.snow) snowLimbs(ctx, rand, limbs);
    const twigColor = v.snow ? '#9a9578' : '#a69d55';
    for (const l of limbs) {
      for (let i = 2; i < l.pts.length; i += 2) {
        const from = l.pts[i]!;
        const side = Math.sign(from[0] - fit.x);
        const tip: Vec2 = [from[0] + side * rand.range(0, 6), from[1] + (baseY - 3 - from[1]) * rand.range(0.45, 0.95) * skirt];
        const twig = hang(rand, from, tip, side * 3);
        if (thin && rand.chance(v.leaves)) paintStrand(ctx, rand, { pts: twig, width: 3.4, dark: rand.range(0.1, 0.6) }, tones, 0.65);
        else whip(ctx, twig, 1.3, twigColor);
      }
    }
  }
  if (v.fall) drift(ctx, rand, { x: fit.x, y: bottom + (baseY - bottom) * 0.5, rx: fit.rx, ry: (baseY - bottom) * 0.45 }, v.fall.count, v.fall.colors, 1.8);
  if (!v.snow) footGrass(ctx, rand, x, baseY, 12);
}
