import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, box, castShadow, drawBox, extent, fitCam, makeCam, shifted, strokeSegs, wallFace, type Wall } from './town-regional';
import { door, ladder, win } from './town-regional-parts';
import { barrel, basket, fence, fishNet, jar, lantern, mushroom, snowDrift } from './town-regional-props';
import { hipRoof } from './town-regional-hip';
import { gableRoof, type Roof } from './town-regional-roof';
import { canoe, reeds, ripple, waterPatch, type WaterOpts } from './town-regional-water';

type Prop = 'net' | 'basket' | 'jars' | 'reeds' | 'fish' | 'canoe' | 'barrel' | 'lantern' | 'herbs' | 'mush' | 'snow';

interface StiltSpec {
  /** Deck footprint and height above the water. */
  A: number;
  B: number;
  D: number;
  /** Hut: margins to the deck edge (front of u and v), size and wall height. */
  pu: number;
  pv: number;
  ha: number;
  hb: number;
  hh: number;
  rise: number;
  wall: Wall;
  deck: string;
  post: string;
  roof: Roof;
  hip?: boolean;
  ridge?: 'u' | 'v';
  sweep?: number;
  curl?: number;
  edge?: string;
  water: WaterOpts;
  door: string;
  trim: string;
  props: Prop[];
  glow?: boolean;
  moss?: boolean;
  /** Extra tall roof for reed huts. */
  over?: number;
}

const pond = (color: string, extra: Partial<WaterOpts> = {}): WaterOpts => ({ color, rx: 0, ry: 0, ...extra });

const STILT: StiltSpec[] = [
  { A: 40, B: 46, D: 18, pu: 11, pv: 6, ha: 26, hb: 32, hh: 20, rise: 24, wall: { kind: 'planks', color: '#8a7a5a' }, deck: '#a58a60', post: '#6e5a3a', roof: { kind: 'thatch', color: '#b7a35e' }, ridge: 'u', water: pond('#52663b', { weed: true }), door: '#5b4630', trim: '#6b5a3a', props: ['net', 'basket', 'jars', 'reeds'] },
  { A: 42, B: 42, D: 20, pu: 10, pv: 8, ha: 28, hb: 28, hh: 19, rise: 26, wall: { kind: 'bamboo', color: '#c8b65e' }, deck: '#c4a55a', post: '#a98f42', roof: { kind: 'thatch', color: '#a8b25a' }, hip: true, water: pond('#4fa6a3'), door: '#7a5a2e', trim: '#8a6a3a', props: ['fish', 'canoe', 'basket', 'reeds'] },
  { A: 42, B: 48, D: 16, pu: 12, pv: 6, ha: 28, hb: 34, hh: 20, rise: 22, wall: { kind: 'planks', color: '#527c9e' }, deck: '#9a7e58', post: '#5e4a30', roof: { kind: 'shingle', color: '#8a4a36' }, ridge: 'v', water: pond('#3d7aa6'), door: '#d8b24a', trim: '#e8dfc4', props: ['barrel', 'net', 'lantern', 'canoe'], glow: true },
  { A: 40, B: 44, D: 18, pu: 10, pv: 7, ha: 26, hb: 30, hh: 20, rise: 26, wall: { kind: 'planks', color: '#4d4a3c' }, deck: '#6f6048', post: '#4a3e2c', roof: { kind: 'slate', color: '#4f6258', moss: 0.9 }, ridge: 'u', water: pond('#34503a', { weed: true }), door: '#2f4a3a', trim: '#6b8a4a', props: ['jars', 'herbs', 'mush', 'lantern'], glow: true, moss: true },
  { A: 40, B: 40, D: 26, pu: 9, pv: 8, ha: 26, hb: 26, hh: 18, rise: 30, wall: { kind: 'adobe', color: '#b88a5c' }, deck: '#8a6a46', post: '#6a4a2a', roof: { kind: 'thatch', color: '#c9ab5e' }, hip: true, water: pond('#7a6246', { mud: true }), door: '#4a3220', trim: '#8a5a38', props: ['basket', 'jars', 'reeds'] },
  { A: 42, B: 44, D: 17, pu: 11, pv: 7, ha: 26, hb: 30, hh: 20, rise: 20, wall: { kind: 'planks', color: '#8a7a68' }, deck: '#a39078', post: '#6a5a46', roof: { kind: 'plank', color: '#7a6a58', snow: 0.92 }, ridge: 'u', water: pond('#bfd8ea', { ice: true }), door: '#4a3a2a', trim: '#3f5a73', props: ['snow', 'lantern', 'barrel', 'net'], glow: true },
  { A: 34, B: 38, D: 20, pu: 8, pv: 6, ha: 22, hb: 26, hh: 17, rise: 34, wall: { kind: 'bamboo', color: '#b7a24a' }, deck: '#a58a60', post: '#8a7438', roof: { kind: 'thatch', color: '#d6b866' }, hip: true, over: 7, water: pond('#5a8a6a', { weed: true }), door: '#6a4a28', trim: '#6a5a2a', props: ['net', 'fish', 'jars', 'reeds'] },
  { A: 44, B: 50, D: 19, pu: 12, pv: 8, ha: 30, hb: 34, hh: 21, rise: 24, wall: { kind: 'planks', color: '#a8453a' }, deck: '#9a7e58', post: '#6a3a2a', roof: { kind: 'tube', color: '#7e3a2c' }, hip: true, sweep: 1.35, curl: 3, edge: '#d8b24a', water: pond('#3f7fa8'), door: '#e8c25a', trim: '#e8c25a', props: ['lantern', 'jars', 'canoe'], glow: true },
];

export const STILT_VARIANTS = STILT.length;

function stiltPost(ctx: Ctx2D, base: Vec2, top: Vec2, r: number, color: string, wet: string): void {
  const [x, y0] = base;
  const y1 = top[1];
  line(ctx, [[x, y0], [x, y1]], INK, r * 2 + 1.4);
  line(ctx, [[x, y0], [x, y1]], color, r * 2);
  line(ctx, [[x - r * 0.45, y0 - 1], [x - r * 0.45, y1]], lighten(color, 0.28), r * 0.6);
  line(ctx, [[x + r * 0.55, y0], [x + r * 0.55, y1]], rgba(INK, 0.32), r * 0.7);
  line(ctx, [[x, y0], [x, y0 + (y1 - y0) * 0.26]], rgba(wet, 0.75), r * 2);
  ripple(ctx, x, y0 + 0.5, r);
}

function beam(ctx: Ctx2D, a: Vec2, b: Vec2, color: string, w = 1.8): void {
  line(ctx, [a, b], INK, w + 1.3);
  line(ctx, [a, b], color, w);
}

function fishLine(ctx: Ctx2D, a: Vec2, b: Vec2, n: number): void {
  const sag = (t: number): number => Math.sin(t * Math.PI) * 2.6;
  const pt = (t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag(t)];
  line(ctx, [pt(0), pt(0.5), pt(1)], rgba(INK, 0.8), 1.3, { smooth: true });
  line(ctx, [pt(0), pt(0.5), pt(1)], '#d8c9a0', 0.6, { smooth: true });
  for (let i = 0; i < n; i++) {
    const [x, y] = pt((i + 0.5) / n);
    line(ctx, [[x, y], [x, y + 2]], rgba(INK, 0.8), 0.6);
    ellipse(ctx, x, y + 5.2, 1.7, 3.6, { fill: i % 2 ? '#c9d3d6' : '#d9b48a', stroke: INK, width: 0.6 });
    shape(ctx, [[x, y + 8], [x - 1.8, y + 10.6], [x + 1.8, y + 10.6]], { fill: '#b8a78a', stroke: INK, width: 0.5 });
    dot(ctx, x, y + 3.2, 0.5, INK);
  }
}

function herbs(ctx: Ctx2D, a: Vec2, b: Vec2, n: number): void {
  line(ctx, [a, b], INK, 1.6);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    line(ctx, [[x, y], [x, y + 3]], rgba(INK, 0.8), 0.7);
    ellipse(ctx, x, y + 6, 2, 3.6, { fill: i % 2 ? '#6f8a3c' : '#a8884a', stroke: INK, width: 0.6 });
    strokeSegs(ctx, [[x - 1.4, y + 8, x - 2, y + 10.6], [x, y + 9, x, y + 11.4], [x + 1.4, y + 8, x + 2, y + 10.6]], '#5a6f2c', 0.7);
  }
}

function hutPaint(ctx: Ctx2D, rand: Rng, s: StiltSpec, role: 'front' | 'side', w: number, h: number): void {
  const frame = darken(s.wall.color, 0.5);
  if (role === 'front') {
    door(ctx, w * 0.5 - 5, 10, Math.min(h - 2, 17), { color: s.door, strap: '#3a3f46', knob: '#d8b24a', step: '#b09a70' });
    win(ctx, w * 0.15 - 3, h * 0.42, 6, 7, { frame, shutters: s.trim, glow: s.glow, cross: true });
    if (w > 28) win(ctx, w * 0.85 - 3, h * 0.42, 6, 7, { frame, shutters: s.trim, glow: s.glow, cross: true });
  } else {
    win(ctx, w * 0.5 - 3.5, h * 0.4, 7, 8, { frame, shutters: s.trim, glow: s.glow, cross: true, sill: lighten(frame, 0.25) });
  }
  if (s.moss) {
    for (let i = 0; i < w / 4; i++) ellipse(ctx, rand.range(0, w), rand.range(0, h * 0.55), rand.range(2, 6), rand.range(1, 2.4), { fill: rgba(rand.chance(0.5) ? '#6f9a3c' : '#4f7a2a', 0.5) });
  }
}

export function drawStilt(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = STILT[variant % STILT.length]!;
  const { A, B, D } = s;
  const hut = box(s.pu, s.pv, s.ha, s.hb, s.hh, D);
  const deck = box(0, 0, A, B, 3, D - 3);
  const over = s.over ?? 5;
  const c = fitCam(makeCam(30, 'u'), [...extent(hut, s.rise + 8, over, [[-14, -14, 0], [A + 14, -12, 0], [-12, B + 14, 0], [0, 0, 0], [A, 0, 0], [0, B, 0]]), [A * 0.6, B * 0.6, D + s.hh + s.rise + 6]], w, h, 6);

  const mid = at(c, A / 2, B / 2, 0);
  const rx = (A + B) * 0.4 + 8;
  waterPatch(ctx, rand, mid[0], mid[1] + 1, { ...s.water, rx, ry: rx * 0.46 });
  const back = at(c, A + 6, B + 2, 0);
  if (s.props.includes('reeds')) reeds(ctx, rand, back[0] - 4, back[1] + 3, 5, 15);
  castShadow(ctx, c, box(0, 0, A, B, 2), 4, 0.28);

  const ins = 2.4;
  const us = [ins, A / 2, A - ins];
  const vs = [ins, B / 2, B - ins];
  const list: Array<[number, number]> = [];
  for (const u of us) for (const v of vs) if (!(u === us[1] && v === vs[1])) list.push([u, v]);
  list.sort((p, q) => q[0] + q[1] - (p[0] + p[1]));
  const wet = s.water.ice ? '#8eaecb' : darken(s.water.color, 0.35);
  const pr = D > 22 ? 2.5 : 2.1;
  for (const [u, v] of list) stiltPost(ctx, at(c, u, v, 0), at(c, u, v, D - 3), pr, s.post, wet);
  const brace = (u0: number, v0: number, u1: number, v1: number): void => {
    beam(ctx, at(c, u0, v0, D * 0.42), at(c, u1, v1, D * 0.42), darken(s.post, 0.1), 1.6);
    beam(ctx, at(c, u0, v0, D * 0.14), at(c, u1, v1, D * 0.72), darken(s.post, 0.15), 1.3);
  };
  brace(ins, ins, ins, B / 2);
  brace(ins, B / 2, ins, B - ins);
  brace(ins, ins, A / 2, ins);
  brace(A / 2, ins, A - ins, ins);

  const planks = { kind: 'planks', color: s.deck } as const;
  drawBox(ctx, c, deck, rand, { left: { wall: planks }, right: { wall: planks }, top: s.deck });
  const seams: Array<[number, number, number, number]> = [];
  for (let v = 4.6; v < B; v += 4.6) {
    const p = at(c, 0, v, D);
    const q = at(c, A, v, D);
    seams.push([p[0], p[1], q[0], q[1]]);
  }
  strokeSegs(ctx, seams, rgba(INK, 0.28), 0.7);

  const gable = s.hip ? 0 : s.rise;
  const alongV = s.ridge === 'v';
  const gL = !s.hip && !alongV ? gable : 0;
  const gR = !s.hip && alongV ? gable : 0;
  wallFace(ctx, c, hut, 'R', rand, { wall: s.wall, gable: gR, eave: gR ? 0 : 5, paint: (ww, hh) => hutPaint(ctx, rand, s, 'side', ww, hh) });
  wallFace(ctx, c, hut, 'L', rand, { wall: s.wall, gable: gL, eave: gL ? 0 : 5, paint: (ww, hh) => hutPaint(ctx, rand, s, 'front', ww, hh) });
  if (s.hip) hipRoof(ctx, c, hut, { roof: s.roof, rise: s.rise, over, th: 3.4, sweep: s.sweep, curl: s.curl, edge: s.edge }, rand);
  else gableRoof(ctx, c, hut, { roof: s.roof, ridge: s.ridge ?? 'u', rise: s.rise, over, th: 3.2, barge: lighten(s.trim, 0.1) }, rand);

  const eaveY = (u: number, v: number): Vec2 => at(c, u, v, D + s.hh - 3);
  if (s.props.includes('lantern')) {
    const p = eaveY(s.pu - 1, s.pv + s.hb * 0.25);
    lantern(ctx, p[0], p[1], 3.4, s.water.ice ? '#f0b85a' : '#c8372d', 5);
  }
  if (s.props.includes('herbs')) {
    const a = eaveY(s.pu - 2, s.pv + 3);
    const b = eaveY(s.pu - 2, s.pv + s.hb - 3);
    herbs(ctx, [a[0], a[1] + 1], [b[0], b[1] + 1], 5);
  }
  if (s.props.includes('fish')) {
    const a = eaveY(s.pu - 3, s.pv + 2);
    const b = eaveY(s.pu - 3, s.pv + s.hb - 2);
    fishLine(ctx, [a[0], a[1] + 1], [b[0], b[1] + 1], 4);
  }

  const cd = shifted(c, 0, 0, D);
  const ladderV = s.pv + s.hb * 0.5;
  const rail = (u0: number, v0: number, u1: number, v1: number): void => fence(ctx, cd, rand, u0, v0, u1, v1, 7, lighten(s.deck, 0.08), false);
  rail(0.5, 0.5, 0.5, ladderV - 4.5);
  rail(0.5, ladderV + 4.5, 0.5, B - 0.5);
  rail(0.5, 0.5, A - 0.5, 0.5);

  const spots: Record<string, Vec2> = {
    basket: at(c, 4.5, B - 9, D),
    jars: at(c, A - 8, 3.5, D),
    barrel: at(c, 4.5, 6, D),
  };
  if (s.props.includes('barrel')) barrel(ctx, spots.barrel![0], spots.barrel![1], 10, '#8a6234');
  if (s.props.includes('basket')) basket(ctx, spots.basket![0], spots.basket![1], 8, '#b98a4a');
  if (s.props.includes('jars')) {
    const p = spots.jars!;
    jar(ctx, p[0], p[1], 7, '#a8603a', '#e8d9a8');
    jar(ctx, p[0] + 7, p[1] - 1.5, 6, '#7a8a5a');
  }
  if (s.props.includes('mush')) {
    const p = at(c, 4, B * 0.8, D);
    mushroom(ctx, p[0], p[1], 5);
    mushroom(ctx, p[0] + 6, p[1] + 1.5, 3.4, '#d9a441');
  }

  ladder(ctx, at(c, 0.5, ladderV, D + 6), at(c, -9, ladderV, 0), 6.4, '#a98a58');
  if (s.props.includes('net')) {
    const o = at(c, A * 0.3, 0.2, D + 2);
    ctx.save();
    ctx.translate(o[0], o[1] + 3);
    ctx.transform(c.eu[0], c.eu[1], 0, 1, 0, 0);
    fishNet(ctx, 0, 0, A * 0.34, 13, '#d8c9a0', rand);
    ctx.restore();
  }
  if (s.props.includes('canoe')) {
    const p = at(c, -13, B * 0.42, 0);
    canoe(ctx, p[0] - 6, p[1] + 5, 34, variant % 2 ? '#9a6a3c' : '#6f8a8a');
  }
  if (s.props.includes('reeds')) {
    const p = at(c, -8, -9, 0);
    reeds(ctx, rand, p[0] + 6, p[1] + 2, 4, 12);
    const q = at(c, A + 8, -6, 0);
    reeds(ctx, rand, q[0], q[1] + 2, 4, 11);
  }
  if (s.props.includes('snow')) {
    snowDrift(ctx, rand, at(c, 2, B - 4, D), at(c, 2, 4, D), 3);
    snowDrift(ctx, rand, at(c, 5, 2, D), at(c, A - 4, 2, D), 3);
  }
}
