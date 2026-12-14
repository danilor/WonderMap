import { linearGradient } from '../kit/draw';
import { darken, inkEllipse, inkLine, inkPoly, litBall, rgba, shades, thin, disc, mix, lighten } from './town-people-ink';
import { CLOTH, GOLD, STEEL, STRAW } from './town-people-palette';
import type { Gfx, HatKind, HatSpec } from './town-people-types';

/** The part of a head the hats need to know about; coordinates are head-local (the face is an ellipse 3.9 x 3.6 around 0,0). */
export interface HeadInfo {
  view: 'front' | 'side' | 'back';
  /** Sideways shift of the face features: 0 facing the viewer, 1 looking right. */
  f: number;
  hair: string;
}

type HatFn = (g: Gfx, c: HeadInfo, color: string, accent: string) => void;

/** Hats that hide the hair completely. */
export const COVERS_HAIR: ReadonlySet<HatKind> = new Set<HatKind>(['hood', 'bonnet', 'scarf', 'turban', 'helm', 'plumed', 'greathelm', 'hennin', 'oilskin']);

const DEFAULTS: Record<HatKind, readonly [string, string]> = {
  straw: [STRAW, CLOTH.madder],
  cap: [CLOTH.russet, CLOTH.linen],
  beret: [CLOTH.madder, GOLD],
  hood: [CLOTH.brown, CLOTH.brown],
  bonnet: [CLOTH.cream, CLOTH.rose],
  scarf: [CLOTH.madder, CLOTH.cream],
  bandana: [CLOTH.madder, CLOTH.cream],
  headband: [CLOTH.madder, CLOTH.madder],
  helm: [STEEL, STEEL],
  kettle: [STEEL, STEEL],
  plumed: [STEEL, CLOTH.madder],
  greathelm: [STEEL, STEEL],
  pointed: [CLOTH.plum, GOLD],
  mitre: [CLOTH.cream, GOLD],
  hennin: [CLOTH.rose, CLOTH.cream],
  crown: [GOLD, CLOTH.madder],
  feathered: [CLOTH.teal, CLOTH.madder],
  oilskin: ['#e4b93a', '#7a5a2a'],
  turban: [CLOTH.cream, CLOTH.madder],
};

function sideGrad(g: Gfx, color: string, x0: number, x1: number): CanvasGradient {
  const t = shades(color);
  return linearGradient(g.ctx, x0, 0, x1, 0, [[0, t.light], [0.45, t.base], [1, t.shade]]);
}

/** A brim (flat ellipse) with a crown on top. */
function brimmed(g: Gfx, color: string, brimRx: number, brimY: number, crownRx: number, crownTop: number, band?: string): void {
  inkEllipse(g, 0.3, brimY, brimRx, 2.2, sideGrad(g, color, -brimRx, brimRx));
  thin(g, [[-brimRx + 1.2, brimY + 0.9], [-brimRx * 0.45, brimY + 1.6]], lighten(color, 0.4), 0.45, 0.8);
  inkPoly(g, [[-crownRx, brimY + 0.2], [-crownRx * 0.95, crownTop + 1.6], [-crownRx * 0.5, crownTop], [crownRx * 0.5, crownTop], [crownRx * 0.95, crownTop + 1.6], [crownRx, brimY + 0.2], [0, brimY + 1.1]], sideGrad(g, color, -crownRx, crownRx), 0.9);
  if (band) {
    inkPoly(g, [[-crownRx, brimY - 0.1], [crownRx, brimY - 0.1], [crownRx * 0.96, brimY - 1.0], [-crownRx * 0.96, brimY - 1.0]], band, 0.3, g.lw * 0.7);
  }
}

/** A close-fitting cap over the upper head. */
function skullCap(g: Gfx, c: HeadInfo, color: string, top: number, low: number): void {
  const f = c.f;
  inkPoly(g, [[-4.2, low + 1.4 * f], [-4.3, -1.8], [-2.8, top + 1.2], [0, top], [2.8, top + 1.2], [4.3, -1.8], [4.15, low]], sideGrad(g, color, -4.3, 4.3), 1.6);
}

const straw: HatFn = (g, _c, col, acc) => brimmed(g, col, 7.1, -2.7, 3.4, -6.6, acc);

const kettle: HatFn = (g, _c, col) => {
  brimmed(g, col, 6.4, -2.5, 3.5, -5.7);
  disc(g, 0, -5.2, 0.45, rgba(lighten(col, 0.5), 0.9));
};

const cap: HatFn = (g, c, col, acc) => {
  skullCap(g, c, col, -5.4, -1.0);
  inkPoly(g, [[-4.3, -1.2], [4.3, -1.2], [4.1, -2.3], [-4.1, -2.3]], acc, 0.3, g.lw * 0.7);
  inkEllipse(g, 1.4 + c.f, -0.9, 2.7, 0.9, darken(col, 0.18));
};

const beret: HatFn = (g, c, col, acc) => {
  inkEllipse(g, 0.9, -3.2, 4.9, 2.2, sideGrad(g, col, -4, 6), -0.18);
  disc(g, 1.7 + c.f * 0.3, -5.2, 0.55, darken(col, 0.3));
  thin(g, [[-2.8, -2.4], [-1.2, -1.6]], acc, 0.55, 0.9);
};

const headband: HatFn = (g, _c, col) => {
  inkPoly(g, [[-4.1, -1.2], [-2, -2.1], [2, -2.1], [4.1, -1.2], [4.0, -2.3], [2, -3.3], [-2, -3.3], [-4.0, -2.3]], col, 0.4, g.lw * 0.8);
  inkPoly(g, [[3.6, -2.2], [5.4, -0.2], [4.6, 0.1], [3.2, -1.2]], col, 0.3, g.lw * 0.7);
};

const hood: HatFn = (g, _c, col) => {
  const pts = [-1.1, -0.5, 0, 0.5, 1.1].map((a) => [Math.sin(a * 1.5) * 4.7, 0.4 - Math.cos(a * 1.5) * 4.2] as const);
  inkLine(g, [[-4.7, 0.9], ...pts, [4.7, 0.9]], 2.3, col, { shade: false });
  thin(g, [[-3.6, -2.6], [-1.6, -3.9]], lighten(col, 0.35), 0.6, 0.7);
};

const bonnet: HatFn = (g, _c, col, acc) => {
  inkPoly(g, [[-4.4, 1.8], [-4.5, -2.3], [-2.4, -5.1], [2.4, -5.1], [4.5, -2.3], [4.4, 1.8], [3.4, 0.4], [3.0, -1.9], [0, -2.9], [-3.0, -1.9], [-3.4, 0.4]], sideGrad(g, col, -4.5, 4.5), 1.4);
  thin(g, [[-3.8, 1.6], [-1.2, 4.3]], acc, 0.55);
  thin(g, [[3.8, 1.6], [1.2, 4.3]], acc, 0.55);
  thin(g, [[-3.0, -1.9], [0, -2.9], [3.0, -1.9]], acc, 0.5, 0.8);
};

const scarf: HatFn = (g, _c, col, acc) => {
  inkPoly(g, [[-4.4, 1.7], [-4.5, -2.4], [-2.6, -4.9], [2.6, -4.9], [4.5, -2.4], [4.4, 1.7], [3.5, -0.2], [3.0, -1.7], [0.4, -2.5], [-3.0, -1.7], [-3.5, -0.2]], sideGrad(g, col, -4.5, 4.5), 1.3);
  for (const [x, y] of [[-1.8, -3.9], [0.8, -4.2], [2.6, -3.3], [-3.2, -2.5]] as const) disc(g, x, y, 0.42, rgba(acc, 0.85));
  inkPoly(g, [[3.9, -1.8], [5.6, 0.6], [4.5, 1.2], [3.4, -0.2]], col, 0.3, g.lw * 0.8);
  disc(g, 3.9, -2.1, 0.9, darken(col, 0.15));
};

const bandana: HatFn = (g, c, col, acc) => {
  skullCap(g, c, col, -4.9, -1.3);
  for (const [x, y] of [[-2.2, -3.2], [0.6, -3.9], [2.5, -2.6], [-0.6, -2.2]] as const) disc(g, x, y, 0.4, rgba(acc, 0.9));
  inkPoly(g, [[3.9, -2.1], [5.9, -0.7], [5.2, 0.4], [3.6, -0.7]], col, 0.3, g.lw * 0.8);
  inkPoly(g, [[3.7, -2.2], [5.1, -3.4], [5.6, -2.3], [4.3, -1.2]], col, 0.3, g.lw * 0.8);
};

const helm: HatFn = (g, _c, col) => {
  const t = shades(col);
  inkPoly(g, [[-4.4, -0.2], [-4.4, -2.5], [-2.4, -5.1], [0, -6.4], [2.4, -5.1], [4.4, -2.5], [4.4, -0.2], [0, -1.3]], linearGradient(g.ctx, -4.4, -4, 4.4, -1, [[0, t.highlight], [0.45, t.light], [1, t.shade]]), 1.2);
  inkPoly(g, [[-4.5, -1.1], [4.5, -1.1], [4.4, -2.1], [-4.4, -2.1]], t.shade, 0.3, g.lw * 0.7);
  inkPoly(g, [[-0.5, -1.4], [0.5, -1.4], [0.65, 1.9], [-0.65, 1.9]], t.base, 0.3, g.lw * 0.7);
  for (const x of [-3.2, -1.6, 1.6, 3.2]) disc(g, x, -1.6, 0.28, t.highlight);
};

const plumed: HatFn = (g, c, col, acc) => {
  helm(g, c, col, acc);
  inkPoly(g, [[-0.4, -5.9], [-2.6, -8.7], [-5.3, -8.2], [-4.4, -6.5], [-5.5, -5.3], [-3.2, -4.8], [-1.6, -4.1]], linearGradient(g.ctx, -5, -9, 0, -4, [[0, lighten(acc, 0.3)], [1, darken(acc, 0.15)]]), 1);
  thin(g, [[-1.0, -5.4], [-3.4, -7.5]], lighten(acc, 0.5), 0.45, 0.8);
};

const greathelm: HatFn = (g, _c, col) => {
  const t = shades(col);
  inkPoly(g, [[-4.3, 4.3], [-4.5, -3.3], [-3.0, -5.2], [3.0, -5.2], [4.5, -3.3], [4.3, 4.3]], linearGradient(g.ctx, -4.5, 0, 4.5, 0, [[0, t.highlight], [0.3, t.light], [0.7, t.base], [1, t.shade]]), 1.2);
  inkPoly(g, [[-3.4, -0.9], [3.4, -0.9], [3.2, 0.3], [-3.2, 0.3]], '#1e1814', 0.3, g.lw * 0.7);
  inkPoly(g, [[-0.5, -5.1], [0.5, -5.1], [0.5, 4.2], [-0.5, 4.2]], t.base, 0.2, g.lw * 0.6);
  for (const y of [1.6, 2.6, 3.5]) disc(g, 2.4, y, 0.3, '#1e1814');
};

const pointed: HatFn = (g, _c, col, acc) => {
  inkEllipse(g, 0.3, -2.4, 6.6, 2.1, sideGrad(g, col, -6.4, 6.4));
  inkPoly(g, [[-3.7, -2.3], [-2.0, -7.0], [0.6, -11.0], [3.0, -13.4], [3.2, -9.8], [2.2, -6.6], [3.7, -2.3], [0, -1.3]], sideGrad(g, col, -3.7, 3.7), 0.8);
  inkPoly(g, [[-3.7, -2.3], [3.7, -2.3], [3.4, -3.6], [-3.4, -3.6]], darken(col, 0.3), 0.3, g.lw * 0.7);
  disc(g, 0, -2.95, 0.65, acc);
  for (const [x, y] of [[-0.5, -6.2], [1.2, -9.2], [0.5, -4.8]] as const) disc(g, x, y, 0.38, rgba(acc, 0.95));
};

const mitre: HatFn = (g, _c, col, acc) => {
  for (const s of [-1, 1]) inkPoly(g, [[s * 3.9, -2.4], [s * 6.0, 0.8], [s * 5.2, 3.0], [s * 3.5, 0.2]], darken(col, 0.12), 0.3, g.lw * 0.7);
  inkPoly(g, [[-4.3, -1.8], [-4.1, -5.2], [-2.8, -8.8], [-0.9, -11.6], [0, -12.8], [0.9, -11.6], [2.8, -8.8], [4.1, -5.2], [4.3, -1.8], [0, -0.8]], sideGrad(g, col, -4.3, 4.3), 0.9);
  inkPoly(g, [[-4.3, -1.8], [4.3, -1.8], [4.2, -3.3], [-4.2, -3.3]], acc, 0.3, g.lw * 0.7);
  inkPoly(g, [[-0.6, -3.3], [0.6, -3.3], [0.35, -11.7], [-0.35, -11.7]], acc, 0.2, g.lw * 0.6);
  disc(g, 0, -2.6, 0.6, CLOTH.madder);
};

const hennin: HatFn = (g, _c, col, acc) => {
  const veil = rgba('#ffffff', 0.62);
  inkPoly(g, [[-3.2, -3.0], [1.6, -13.2], [3.1, -3.0], [3.4, -1.0], [-3.4, -1.0]], sideGrad(g, col, -3.4, 3.4), 0.7);
  inkPoly(g, [[1.4, -12.6], [6.5, -4.4], [7.2, 3.6], [4.0, 1.2], [3.2, -5.0]], veil, 1.2, g.lw * 0.7);
  inkPoly(g, [[-3.5, -1.0], [3.5, -1.0], [3.3, -2.6], [-3.3, -2.6]], acc, 0.3, g.lw * 0.7);
  disc(g, 0, -1.8, 0.6, GOLD);
};

const crown: HatFn = (g, _c, col, acc) => {
  inkPoly(g, [[-3.6, -2.7], [-3.7, -5.6], [-2.0, -4.0], [0, -6.5], [2.0, -4.0], [3.7, -5.6], [3.6, -2.7]], linearGradient(g.ctx, -3.7, 0, 3.7, 0, [[0, lighten(col, 0.4)], [0.5, col], [1, darken(col, 0.25)]]), 0.5);
  disc(g, 0, -3.3, 0.7, acc);
  disc(g, -2.2, -3.3, 0.45, CLOTH.sky);
  disc(g, 2.2, -3.3, 0.45, CLOTH.sky);
};

const feathered: HatFn = (g, c, col, acc) => {
  cap(g, c, col, mix(col, '#ffffff', 0.55));
  inkPoly(g, [[1.8, -4.9], [3.6, -9.0], [6.8, -9.8], [5.6, -7.2], [4.8, -5.2], [3.6, -3.9]], linearGradient(g.ctx, 2, -10, 6, -4, [[0, lighten(acc, 0.35)], [1, darken(acc, 0.12)]]), 0.9);
  thin(g, [[2.6, -4.9], [5.9, -9.1]], lighten(acc, 0.6), 0.4, 0.9);
};

const oilskin: HatFn = (g, c, col, acc) => {
  skullCap(g, c, col, -5.2, -0.9);
  inkPoly(g, [[-4.9, -0.8], [4.9, -0.8], [4.4, -2.1], [-4.4, -2.1]], darken(col, 0.12), 0.3, g.lw * 0.8);
  inkEllipse(g, 0.9 + c.f * 0.6, -0.8, 3.2, 0.9, darken(col, 0.2));
  thin(g, [[-4.0, 0.2], [-1.4, 4.1]], acc, 0.5, 0.9);
  thin(g, [[4.0, 0.2], [1.4, 4.1]], acc, 0.5, 0.9);
};

const turban: HatFn = (g, c, col, acc) => {
  litBall(g, 0, -2.7, 5.0, 3.5, col);
  for (let i = -2; i <= 2; i++) thin(g, [[i * 1.8 - 1.5, -5.7], [i * 1.8 + 1.2, -0.6]], darken(col, 0.3), 0.5, 0.55);
  thin(g, [[-4.6, -2.1], [4.6, -2.1]], darken(col, 0.3), 0.5, 0.4);
  disc(g, 0.2 + c.f * 0.4, -3.3, 0.85, acc);
  disc(g, 0.2 + c.f * 0.4, -3.3, 0.4, lighten(acc, 0.55));
};

export const HATS: Record<HatKind, HatFn> = {
  straw,
  cap,
  beret,
  hood,
  bonnet,
  scarf,
  bandana,
  headband,
  helm,
  kettle,
  plumed,
  greathelm,
  pointed,
  mitre,
  hennin,
  crown,
  feathered,
  oilskin,
  turban,
};

export function paintHat(g: Gfx, c: HeadInfo, hat: HatSpec): void {
  const [col, acc] = DEFAULTS[hat.kind];
  HATS[hat.kind](g, c, hat.color ?? col, hat.accent ?? acc);
}

/** What lies behind the head: the hood's cowl, the back of a sou'wester. */
export function paintHatBack(g: Gfx, hat: HatSpec): void {
  const [col] = DEFAULTS[hat.kind];
  const color = hat.color ?? col;
  if (hat.kind === 'hood') {
    inkPoly(g, [[-4.9, 0.5], [-5.1, -2.4], [-3.0, -5.3], [0, -6.1], [3.0, -5.3], [5.1, -2.4], [4.9, 0.5], [5.8, 5.0], [0, 6.4], [-5.8, 5.0]], sideGrad(g, color, -5.8, 5.8), 1.6);
  } else if (hat.kind === 'oilskin') {
    inkPoly(g, [[-4.5, -1.5], [-5.5, 3.6], [0, 4.6], [5.5, 3.6], [4.5, -1.5]], darken(color, 0.1), 1);
  }
}
