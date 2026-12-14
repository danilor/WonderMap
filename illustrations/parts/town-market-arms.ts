import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient, radialGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, makeIso } from './settle-geom';
import { cyc, MID, STALL } from './town-market';
import type { StallTrade } from './town-market';
import { axe, axeLying, bowLying, helmet, laid, mace, maceLying, quiver, spear, STEEL, sword, swordLying } from './town-market-blades';
import type { HelmetStyle } from './town-market-blades';
import { contact, drawTub } from './town-market-items';

export interface Livery {
  a: string;
  b: string;
}

export const LIVERIES: readonly Livery[] = [
  { a: '#b8382e', b: '#efe2c3' },
  { a: '#2f5f9a', b: '#e0b03a' },
  { a: '#2f7a4f', b: '#efe5cc' },
  { a: '#3a3430', b: '#d9a63c' },
  { a: '#d9a63c', b: '#a7332d' },
  { a: '#6f4a8a', b: '#efe5cc' },
];

export type ShieldKind = 'round' | 'heater' | 'kite';
export type Blazon = 'quarters' | 'cross' | 'stripes' | 'chevron' | 'bend' | 'plain';

const BLAZONS: readonly Blazon[] = ['quarters', 'cross', 'stripes', 'chevron', 'bend', 'plain'];
export const blazonAt = (i: number): Blazon => cyc(BLAZONS, i);

/** Outline in shield space: `a` runs across (to the right), `b` up from the tip. */
function outline(kind: ShieldKind, R: number): Vec2[] {
  if (kind === 'round') return Array.from({ length: 24 }, (_, i): Vec2 => [R * Math.cos((i / 24) * Math.PI * 2), R + R * Math.sin((i / 24) * Math.PI * 2)]);
  const w = kind === 'kite' ? R * 0.85 : R;
  const ht = kind === 'kite' ? R * 2.9 : R * 2.1;
  const knee = ht * (kind === 'kite' ? 0.66 : 0.55);
  const side = [0.18, 0.4, 0.62, 0.82, 1].map((s): Vec2 => [w * (1 - s ** 1.9), knee * (1 - s)]);
  return [[-w, ht], [w, ht], [w, knee], ...side, ...[...side].reverse().map(([a, b]): Vec2 => [-a, b]), [-w, knee]];
}

export const shieldHeight = (kind: ShieldKind, R: number): number => (kind === 'round' ? 2 * R : kind === 'kite' ? R * 2.9 : R * 2.1);

/** A shield standing on `(x, y)`, facing the viewer. */
export function shield(ctx: Ctx2D, x: number, y: number, R: number, kind: ShieldKind, pattern: Blazon, l: Livery, boss = true): void {
  const q = makeIso(x, y);
  const P = (a: number, b: number): Vec2 => q(0, -a, b);
  const ht = shieldHeight(kind, R);
  const hc = ht / 2;
  const w = kind === 'kite' ? R * 0.85 : R;
  const pts = outline(kind, R).map(([a, b]) => P(a, b));
  contact(ctx, x, y, R * 0.9, 0.22);
  shape(ctx, pts, { fill: l.a, stroke: INK, width: 1.1, smooth: false });
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  const poly = (...c: Vec2[]) => shape(ctx, c.map(([a, b]) => P(a, b)), { fill: l.b, smooth: false });
  const bar = w * 0.24;
  if (pattern === 'quarters') {
    poly([0, hc], [w, hc], [w, ht], [0, ht]);
    poly([-w, 0], [0, 0], [0, hc], [-w, hc]);
  } else if (pattern === 'cross') {
    poly([-bar, 0], [bar, 0], [bar, ht], [-bar, ht]);
    poly([-w, hc - bar], [w, hc - bar], [w, hc + bar], [-w, hc + bar]);
  } else if (pattern === 'stripes') {
    poly([-w, 0], [-w * 0.5, 0], [-w * 0.5, ht], [-w, ht]);
    poly([w * 0.5, 0], [w, 0], [w, ht], [w * 0.5, ht]);
  } else if (pattern === 'chevron') {
    poly([-w, hc * 0.5], [0, hc * 1.35], [w, hc * 0.5], [w, hc * 0.5 + w * 0.5], [0, hc * 1.35 + w * 0.5], [-w, hc * 0.5 + w * 0.5]);
  } else if (pattern === 'bend') {
    poly([-w, ht], [-w, ht - w * 0.7], [w, hc * 0.15], [w, hc * 0.15 + w * 0.7]);
  }
  const t = shades(l.a);
  const xl = P(-w, hc)[0];
  const xr = P(w, hc)[0];
  shape(ctx, pts, { fill: linearGradient(ctx, xl, 0, xr, 0, [[0, rgba('#fff4d2', 0.34)], [0.5, rgba('#fff4d2', 0)], [1, rgba(t.deep, 0.5)]]) });
  shape(ctx, outline(kind, R).map(([a, b]) => P(a * 0.86, hc + (b - hc) * 0.86)), { stroke: rgba(INK, 0.55), width: 0.7, smooth: false });
  ctx.restore();
  shape(ctx, pts, { stroke: INK, width: 1.1, smooth: false });
  if (boss) {
    const c = P(0, kind === 'round' ? R : ht * 0.58);
    const rb = Math.max(1.4, R * 0.26);
    ellipse(ctx, c[0], c[1], rb * 1.1, rb * 0.95, { fill: radialGradient(ctx, c[0], c[1], 0, rb * 1.4, [[0, '#f4f1e8'], [0.5, STEEL], [1, '#69727c']], c[0] - rb * 0.4, c[1] - rb * 0.4), stroke: INK, width: 0.7 });
  }
}

/** A shield hanging from `(x, y)` on two cords. */
export function hungShield(ctx: Ctx2D, x: number, y: number, drop: number, R: number, kind: ShieldKind, pattern: Blazon, l: Livery): void {
  const w = kind === 'kite' ? R * 0.85 : R;
  for (const s of [-0.6, 0.6]) line(ctx, [[x, y], [x + s * w * 0.866, y + drop + s * w * 0.5]], '#7a5a36', 0.8);
  shield(ctx, x, y + drop + shieldHeight(kind, R), R, kind, pattern, l);
}

/** A barrel with weapons sticking out of it. */
export function weaponBarrel(ctx: Ctx2D, x: number, y: number, put: (cx: number, cy: number) => void): void {
  drawTub(ctx, x, y, { w: 11, h: 10, taper: 0.88, color: '#8f6a43', style: 'staves', hoop: '#4f4a44', inner: '#2f2418', contents: put });
}

/** Weapons lying side by side on the counter; `make` draws weapon `i` of `n`. */
function fan(ctx: Ctx2D, x: number, y: number, n: number, len: number, make: (pt: ReturnType<typeof laid>, i: number) => void): void {
  const q = makeIso(x, y);
  contact(ctx, x, y, len * 0.45, 0.2);
  for (let i = 0; i < n; i++) {
    const m = (n - 1) / 2;
    make(laid(q, (m - i) * 2.8, -len / 2 - (m - i) * 0.6, (i - m) * 0.1), i);
  }
}

export const armsStall: StallTrade = {
  shift: 7,
  fill(k) {
    const { ctx, variant } = k;
    const live = (i: number) => cyc(LIVERIES, variant * 2 + i);
    const layout = variant % 4;
    const kinds: readonly ShieldKind[] = ['round', 'heater', 'kite'];
    const kind = (i: number) => cyc(kinds, variant + i);
    const front = (v: number, R: number, i: number, u = -3) => k.front(u, v, (x, y) => shield(ctx, x, y, R, kind(i), blazonAt(variant + i * 2), live(i)));
    const grips = ['#5a3a25', '#7a2a2a', '#2f2620', '#3f5a3a'];
    const swords = (v: number, n: number, len: number) => k.top(MID, v, (x, y) => fan(ctx, x, y, n, len, (pt, i) => swordLying(ctx, pt, len, cyc(grips, i + variant))));
    const helm = (v: number, r: number, style: HelmetStyle, i: number) => k.top(MID, v, (x, y) => helmet(ctx, x, y, r, style, live(i).a));

    if (layout === 0) {
      swords(9, 3, 15);
      helm(20, 4.4, 'plume', 0);
      k.top(MID, 27, (x, y) => fan(ctx, x, y, 2, 13, (pt, i) => axeLying(ctx, pt, 13, i === 0)));
      helm(35, 4, 'crest', 1);
      front(10, 6.5, 0);
      front(27, 6, 1);
    } else if (layout === 1) {
      k.top(MID, 6.5, (x, y) => fan(ctx, x, y, 4, 9, (pt, i) => swordLying(ctx, pt, 9, cyc(grips, i))));
      k.top(MID, 17, (x, y) => fan(ctx, x, y, 2, 13, (pt, i) => (i ? maceLying(ctx, pt, 11) : axeLying(ctx, pt, 13))));
      helm(26, 4.4, 'horns', 2);
      k.top(MID, 34, (x, y) => quiver(ctx, x, y, 9));
      front(9, 5.5, 1, -4);
      front(21, 5.5, 2, -4);
      front(32, 5.5, 0, -4);
    } else if (layout === 2) {
      [5, 14, 23, 32].forEach((v, i) => helm(v, 3.8 + (i % 2) * 0.9, cyc<HelmetStyle>(['cap', 'plume', 'crest', 'horns'], i + variant), i));
      k.hang(1.4, 3.5, STALL.HF - 3, (x, y) => hungShield(ctx, x, y, 3, 5.5, kind(0), blazonAt(variant), live(0)));
      k.hang(1.4, STALL.A - 3.5, STALL.HF - 3, (x, y) => hungShield(ctx, x, y, 3, 5.5, kind(1), blazonAt(variant + 2), live(1)));
      front(19, 7, 2, -4.5);
    } else {
      swords(10, 4, 16);
      k.top(MID, 25, (x, y) => fan(ctx, x, y, 1, 17, (pt) => bowLying(ctx, pt, 17, 3.2)));
      helm(35, 4, 'cap', 3);
      front(9, 6, 2);
      front(28, 6.5, 0);
    }
    const sticks = (cx: number, cy: number) => {
      sword(ctx, cx - 2, cy + 3, 13, -0.2);
      spear(ctx, cx + 1, cy + 3, 16, 0.12);
      spear(ctx, cx + 3, cy + 3, 14, 0.3);
    };
    const handles = (cx: number, cy: number) => {
      axe(ctx, cx - 2.4, cy + 3, 15, -0.12, true);
      mace(ctx, cx + 1, cy + 3, 13, 0.1);
      axe(ctx, cx + 3.4, cy + 3, 12, 0.25);
    };
    k.back(STALL.B - 3, 3.5, (x, y) => weaponBarrel(ctx, x, y, sticks));
    k.back(STALL.B - 3, STALL.A - 4.5, (x, y) => weaponBarrel(ctx, x, y, handles));
  },
};
