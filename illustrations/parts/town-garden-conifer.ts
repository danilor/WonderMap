import { mix, rgba } from '../kit/colors';
import { clipped, ellipse, line, linearGradient, shades, shape, type Shades } from '../kit/draw';
import { lerp } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, quadPts } from './nature-common';
import { footGrass, groundSnow, treeShadow, type LeafPalette } from './town-garden';
import { drawTrunk } from './town-garden-trunk';

export interface ConiferSpec {
  leaf: LeafPalette;
  /** Number of skirts of boughs, from the lowest to the top one. */
  tiers: number;
  wide?: number;
  tall?: number;
  /** Sideways displacement of the top in px (wind, a bent stem). */
  lean?: number;
  /** Length of the bough tips that hang from each hem; 1 is average. */
  droop?: number;
  /** Height of a skirt relative to the spacing between the skirts; below 1.5 the trunk shows between them. */
  lap?: number;
  /** How much of the boughs lies under snow: 0 none, 1 buried. */
  snow?: number;
  cones?: number;
}

interface Tier {
  x: number;
  top: number;
  hem: number;
  half: number;
}

interface Skirt {
  poly: Vec2[];
  /** Ends of the boughs along the hem, left to right, and the notches between them. */
  tips: Vec2[];
  notches: Vec2[];
}

const BARK = '#7a5538';

/** Skirts from the lowest to the top one; each is narrower than the one below and reaches up behind the next. */
function layout(rand: Rng, s: ConiferSpec, w: number, h: number): Tier[] {
  const n = s.tiers;
  const hemBottom = h * 0.77;
  const crownTop = hemBottom - h * 0.7 * (s.tall ?? 1);
  const step = (hemBottom - crownTop - h * 0.15) / (n - 1);
  const half = (w / 2 - 5) * (s.wide ?? 1);
  const lean = s.lean ?? 0;
  const lap = s.lap ?? 2.1;
  const reach = h * 0.94 - crownTop;
  const tiers: Tier[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const hem = hemBottom - step * i + (i > 0 && i < n - 1 ? rand.range(-1, 1) : 0);
    const x = w / 2 + lean * ((h * 0.94 - hem) / reach) + rand.range(-1.5, 1.5);
    const above = tiers[0];
    let top = above ? hem - step * lap : crownTop;
    if (above && lap >= 1.5) {
      // The apex of a skirt hides behind the skirt above it, so a sideways shift pushes it lower.
      const hidden = Math.min(0.95, 0.55 + (Math.abs(x - above.x) + 2) / (above.half + 1));
      top = Math.max(top, above.top + (above.hem - above.top) * hidden);
    }
    tiers.unshift({ x, top, hem, half: half * lerp(1, 0.2, (i / (n - 1)) ** 0.9) * rand.range(0.94, 1.06) });
  }
  return tiers;
}

/** The outline of one skirt: slanting sides with small bough tips on them and a hem of hanging tips. */
function skirt(rand: Rng, t: Tier, droop: number): Skirt {
  const height = t.hem - t.top;
  const rag = Math.min(2.6, 0.8 + t.half * 0.05);
  const steps = Math.max(2, Math.round(height / 8));
  // Points repeated twice make a sharp tip in the smoothed outline.
  const side = (dir: number): Vec2[] =>
    Array.from({ length: steps }, (_, k): Vec2[] => {
      const f = (k + 1) / steps;
      const tip = k === steps - 1 || k % 2 === 0;
      const poke = k === steps - 1 ? rag : tip ? rag * rand.range(0.7, 1.3) : -rag * 0.25;
      const p: Vec2 = [t.x + dir * (t.half * f ** 0.9 + poke * f), t.top + height * f + (tip ? 1.2 : 0)];
      return tip ? [p, p] : [p];
    }).flat();
  const n = Math.max(3, Math.round((t.half * 2) / 9));
  const sag = 1.5 + t.half * 0.14;
  const drop = droop * (2.6 + t.half * 0.1);
  const at = (u: number): number => t.x - t.half + 2 * t.half * u;
  const bow = (u: number): number => t.hem + sag * Math.sin(Math.PI * u);
  const tips: Vec2[] = [];
  const notches: Vec2[] = [];
  const hem: Vec2[] = [];
  for (let j = 0; j < n; j++) {
    if (j > 0) {
      const notch: Vec2 = [at(j / n) + rand.range(-0.8, 0.8), bow(j / n) - 0.8];
      notches.push(notch);
      hem.push(notch);
    }
    const u = (j + 0.5) / n;
    const tip: Vec2 = [at(u) + rand.range(-1, 1), bow(u) + drop * rand.range(0.7, 1.25)];
    tips.push(tip);
    hem.push(tip, tip);
  }
  const poly: Vec2[] = [[t.x, t.top], [t.x, t.top], ...side(-1), ...hem, ...side(1).reverse()];
  return { poly, tips, notches };
}

/** Short needle strokes pointing down and outwards, light on the sunny side and dark in the shade. */
function needles(ctx: Ctx2D, rand: Rng, t: Tier, tones: Shades): void {
  const height = t.hem - t.top;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.8;
  for (let i = 0, count = Math.round(t.half * 1.6 + 4); i < count; i++) {
    const f = rand.range(0.3, 1);
    const reach = t.half * f ** 0.9;
    const u = rand.range(-1, 1);
    const x = t.x + u * reach;
    const y = t.top + height * f;
    const len = rand.range(2, 3.2);
    const dx = u * 0.6 + rand.range(-0.3, 0.3);
    ctx.strokeStyle = u < -0.15 ? rgba(tones.highlight, 0.65) : rgba(tones.deep, 0.5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx * len, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Snow lying on the boughs of a skirt: a white mass whose lower edge follows the bough tips and leaves them green. */
function snowLayer(ctx: Ctx2D, rand: Rng, t: Tier, sk: Skirt, amount: number, span: number): void {
  const reveal = (1 - amount) * span * 0.85 + 1.2;
  const edge: Vec2[] = [];
  sk.tips.forEach((tip, j) => {
    const notch = sk.notches[j - 1];
    if (notch) edge.push([notch[0], notch[1] - reveal * rand.range(1.1, 1.7) - 1]);
    edge.push([tip[0], tip[1] - reveal * rand.range(0.6, 1.3)]);
  });
  const reachX = t.half + 8;
  const poly: Vec2[] = [[t.x, t.top - 4], [t.x - reachX, t.top + (t.hem - t.top) * 0.3], [t.x - reachX, edge[0]![1]], ...edge, [t.x + reachX, edge[edge.length - 1]![1]], [t.x + reachX, t.top + (t.hem - t.top) * 0.3]];
  shape(ctx, poly.map(([x, y]): Vec2 => [x + 0.6, y + 1.9]), { fill: rgba('#7d93b6', 0.85), smooth: true });
  shape(ctx, poly, { fill: linearGradient(ctx, t.x - t.half, t.top, t.x + t.half, t.hem, ['#ffffff', '#f3f7fc', '#cddaec']), smooth: true });
}

function paintSkirt(ctx: Ctx2D, rand: Rng, t: Tier, sk: Skirt, lower: Vec2[] | undefined, tones: Shades, snow: number, span: number): void {
  const height = t.hem - t.top;
  const { poly, tips, notches } = sk;
  if (lower) clipped(ctx, lower, () => shape(ctx, poly.map(([x, y]): Vec2 => [x + 2, y + 4.5]), { fill: rgba(tones.deep, 0.55), smooth: true }), true);
  shape(ctx, poly, { fill: INK, stroke: INK, width: 3, smooth: true });
  shape(ctx, poly, { fill: linearGradient(ctx, t.x - t.half, 0, t.x + t.half, 0, [tones.light, tones.base, tones.shade]), smooth: true });
  clipped(
    ctx,
    poly,
    () => {
      ctx.fillStyle = linearGradient(ctx, 0, t.hem - height * 0.5, 0, t.hem + 6, [rgba(tones.deep, 0), rgba(tones.deep, 0.5)]);
      ctx.fillRect(t.x - t.half - 6, t.top, t.half * 2 + 12, height + 12);
      for (const tip of tips) {
        const from: Vec2 = [lerp(t.x, tip[0], 0.6), tip[1] - span * rand.range(0.7, 1.05)];
        const ridge = quadPts(from, [lerp(from[0], tip[0], 0.5), lerp(from[1], tip[1], 0.35) - 1.5], tip, 4);
        line(ctx, ridge, tip[0] < t.x ? rgba(tones.highlight, 0.55) : rgba(tones.deep, 0.45), 1, { smooth: true });
      }
      for (const n of notches) line(ctx, [n, [lerp(n[0], t.x, 0.12), n[1] - span * rand.range(0.4, 0.7)]], rgba(tones.deep, 0.65), 1.2);
      needles(ctx, rand, t, tones);
      if (snow > 0) snowLayer(ctx, rand, t, sk, snow, span);
    },
    true,
  );
}

/** A cone hanging from a bough. */
export function cone(ctx: Ctx2D, x: number, y: number, len: number): void {
  const r = len * 0.34;
  ellipse(ctx, x, y + len / 2, r + 0.9, len / 2 + 0.9, { fill: INK });
  ellipse(ctx, x, y + len / 2, r, len / 2, { fill: linearGradient(ctx, x - r, y, x + r, y + len, ['#b88a56', '#7d5532', '#4e3019']) });
  for (let k = 1; k <= 3; k++) {
    const yy = y + (len * k) / 4;
    line(ctx, [[x - r * 0.85, yy], [x, yy + 1.2], [x + r * 0.85, yy]], 'rgba(36,20,10,0.7)', 0.7, { smooth: true });
  }
}

/** A conifer built from skirts of drooping boughs, the lowest and widest first; they may carry snow and cones. */
export function drawConifer(ctx: Ctx2D, rand: Rng, s: ConiferSpec, w: number, h: number): void {
  const x = w / 2;
  const baseY = h * 0.94;
  const snow = s.snow ?? 0;
  const tiers = layout(rand, s, w, h);
  const crown = tiers[tiers.length - 1]!;
  const step = tiers[0]!.hem - tiers[1]!.hem;

  treeShadow(ctx, x, baseY, w * 0.4);
  if (snow > 0) groundSnow(ctx, rand, x + 1, baseY + 1, w * 0.34, 5);
  drawTrunk(ctx, { rand, x, baseY, topY: crown.top + 10, w0: 10, w1: 4.5, lean: crown.x - x, sway: 1.5, color: BARK, bark: 'plate', gnarl: 0.3, flare: 0.5, roots: 3, inkW: 1.5 });

  let lower: Vec2[] | undefined;
  tiers.forEach((t, i) => {
    const tones = shades(mix(s.leaf.base, s.leaf.alt, rand.next()));
    const sk = skirt(rand, t, s.droop ?? 1);
    paintSkirt(ctx, rand, t, sk, lower, tones, snow, i === tiers.length - 1 ? t.hem - t.top : step);
    const count = Math.round(((s.cones ?? 0) * (tiers.length - i)) / ((tiers.length * (tiers.length + 1)) / 2));
    for (let k = 0; k < count; k++) {
      const tip = rand.pick(sk.tips.filter((p) => Math.abs(p[0] - t.x) > t.half * 0.3));
      cone(ctx, tip[0], tip[1] - 1, rand.range(6, 8));
    }
    lower = sk.poly;
  });

  if (snow === 0) footGrass(ctx, rand, x, baseY, 12);
}
