import { defineSymbol } from '../../kit/define';
import { ellipse, groundShadow, shades, shape } from '../../kit/draw';
import { mix, rgba } from '../../kit/colors';
import type { Ctx2D, Rng, Vec2 } from '../../kit/types';
import { INK, makeIso, tuft } from '../../parts/settle-geom';
import { LEAF, METALS, STONES, grassClump, mossPatch } from '../../parts/town-props';
import { cascade, jet, plume, rippleRings, waterPool } from '../../parts/town-props-fx';
import { dolphin, eagle, figure, orb, urn } from '../../parts/town-props-figures';
import type { FigureKind } from '../../parts/town-props-figures';
import { basin, column, cylinder, stoneBox } from '../../parts/town-props-stone';
import type { Disc } from '../../parts/town-props-stone';

const POOL = {
  clear: ['#1f4f6a', '#3f8aa8', '#a6dcea'],
  teal: ['#17525a', '#34969c', '#a9e8e2'],
  dark: ['#0f2230', '#1b3f52', '#3a7890'],
  green: ['#22443a', '#47775a', '#a6c58f'],
} as const satisfies Record<string, readonly [string, string, string]>;

type PoolName = keyof typeof POOL;

interface BowlOpts {
  cx: number;
  /** Ground contact of the bowl's foot. */
  cy: number;
  r: number;
  r0?: number;
  h: number;
  color: string;
  pool: PoolName;
  drop?: number;
  wall?: number;
  moss?: number;
  water?: boolean;
}

/** A flared stone bowl with water. Returns the rim height and the water disc. */
function bowl(ctx: Ctx2D, rand: Rng, o: BowlOpts): { rimY: number; water: Disc } {
  const water = basin(ctx, {
    cx: o.cx,
    cy: o.cy,
    r: o.r,
    r0: o.r0,
    h: o.h,
    color: o.color,
    rand,
    wall: o.wall ?? Math.max(1.8, o.r * 0.12),
    drop: o.drop ?? 2.4,
    water: o.water === false ? false : { tones: POOL[o.pool], ripples: o.r > 14 ? 2 : 0, glints: o.r > 14 ? 3 : 1 },
    moss: o.moss,
  });
  return { rimY: o.cy - o.h, water };
}

/** Sheets of water spilling over the front half of a rim of radius `r` down by `h`. */
function spill(ctx: Ctx2D, rand: Rng, cx: number, rimY: number, r: number, count: number, h: number, w = 2): void {
  for (let i = 0; i < count; i++) {
    const th = Math.PI * (0.14 + (0.72 * (i + rand.range(-0.2, 0.2))) / Math.max(1, count - 1));
    const lean = Math.cos(th) * Math.min(3, r * 0.1);
    cascade(ctx, rand, cx + Math.cos(th) * r, rimY + Math.sin(th) * r * 0.5, w * rand.range(0.85, 1.2), h * rand.range(0.92, 1.0), lean);
  }
}

/* ------------------------------------------------------------------------------------ */
/* prop.fountain                                                                         */
/* ------------------------------------------------------------------------------------ */

type SmallKind = 'column' | 'tiered' | 'dolphin' | 'square' | 'trough' | 'dry' | 'urn';

interface SmallSpec {
  kind: SmallKind;
  stone: string;
  pool: PoolName;
  moss: number;
}

const SMALL: readonly SmallSpec[] = [
  { kind: 'column', stone: STONES.gray, pool: 'clear', moss: 0.15 },
  { kind: 'tiered', stone: STONES.warm, pool: 'teal', moss: 0.3 },
  { kind: 'dolphin', stone: STONES.marble, pool: 'clear', moss: 0 },
  { kind: 'square', stone: STONES.cold, pool: 'dark', moss: 0.2 },
  { kind: 'trough', stone: STONES.gray, pool: 'clear', moss: 0.4 },
  { kind: 'urn', stone: '#7a7872', pool: 'green', moss: 0.5 },
  { kind: 'dry', stone: STONES.dark, pool: 'dark', moss: 0.9 },
];

function drawSmall(ctx: Ctx2D, rand: Rng, s: SmallSpec): void {
  const cx = 35;
  const cy = 54;
  const stone = s.stone;
  const tones = POOL[s.pool];
  if (s.kind === 'trough') {
    const iso = makeIso(cx - 2, cy - 1);
    const a = 19;
    const b = 7;
    const h = 9;
    const ph = 6.4;
    const wl = 3;
    groundShadow(ctx, cx + 4, cy + 1, 34, 14, 0.3);
    stoneBox(ctx, iso, { a, b, h, color: stone, rand, row: 3.2, block: 8, top: shades(stone).light });
    const inner = (u: number, v: number, z: number): Vec2 => iso(u, v, z);
    shape(ctx, [inner(a - wl, -b + wl, h), inner(a - wl, b - wl, h), inner(a - wl, b - wl, ph), inner(a - wl, -b + wl, ph)], { fill: shades(stone).base });
    shape(ctx, [inner(-a + wl, b - wl, h), inner(a - wl, b - wl, h), inner(a - wl, b - wl, ph), inner(-a + wl, b - wl, ph)], { fill: shades(stone).deep });
    ctx.save();
    ctx.beginPath();
    const pool: Vec2[] = [inner(-a + wl, -b + wl, ph), inner(a - wl, -b + wl, ph), inner(a - wl, b - wl, ph), inner(-a + wl, b - wl, ph)];
    pool.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.clip();
    const mid = inner(0, 0, ph);
    waterPool(ctx, rand, mid[0], mid[1], (a - wl) * 0.9, (a - wl) * 0.5, { tones, ripples: 2, glints: 4 });
    ctx.restore();
    shape(ctx, pool, { stroke: INK, width: 0.8 });
    stoneBox(ctx, iso, { a: 3.6, b: 4.2, h: 26, u: a + 5, color: stone, rand, row: 4, block: 5 });
    stoneBox(ctx, iso, { a: 1.3, b: 1.8, h: 2.6, u: a + 0.9, z0: 15, color: shades(stone).deep, rand, row: 2.6 });
    const sp = inner(a - 0.6, 0, 14.4);
    cascade(ctx, rand, sp[0] - 0.4, sp[1], 1.8, inner(a - 0.6, 0, ph)[1] - sp[1] + 0.6);
    rippleRings(ctx, inner(a - 0.8, 0, ph)[0], inner(a - 0.8, 0, ph)[1], 5, 3);
    for (let i = 0; i < Math.round(s.moss * 3); i++) mossPatch(ctx, rand, rand.range(10, 50), rand.range(cy - 2, cy + 8), rand.range(2, 4), rand.range(1, 1.8));
    return;
  }
  if (s.kind === 'square') {
    const iso = makeIso(cx, cy - 3);
    const a = 17;
    const h = 10;
    const ph = 6.8;
    const wl = 3.4;
    groundShadow(ctx, cx + 4, cy, 30, 15, 0.3);
    stoneBox(ctx, iso, { a, b: a, h, color: stone, rand, row: 3.3, block: 8, top: shades(stone).light });
    shape(ctx, [iso(a - wl, -a + wl, h), iso(a - wl, a - wl, h), iso(a - wl, a - wl, ph), iso(a - wl, -a + wl, ph)], { fill: shades(stone).base });
    shape(ctx, [iso(-a + wl, a - wl, h), iso(a - wl, a - wl, h), iso(a - wl, a - wl, ph), iso(-a + wl, a - wl, ph)], { fill: shades(stone).deep });
    const pool: Vec2[] = [iso(-a + wl, -a + wl, ph), iso(a - wl, -a + wl, ph), iso(a - wl, a - wl, ph), iso(-a + wl, a - wl, ph)];
    ctx.save();
    ctx.beginPath();
    pool.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.clip();
    const mid = iso(0, 0, ph);
    waterPool(ctx, rand, mid[0], mid[1], (a - wl) * 1.8, (a - wl) * 1.04, { tones, ripples: 3, glints: 4 });
    ctx.restore();
    shape(ctx, pool, { stroke: INK, width: 0.8 });
    rippleRings(ctx, mid[0], mid[1] + 1, 7, 3);
    const cap = column(ctx, { cx: mid[0], cy: mid[1], r: 3.2, h: 13, color: stone, rand, ends: true });
    const top = bowl(ctx, rand, { cx: cap.cx, cy: cap.cy + 0.5, r: 8.5, r0: 3.6, h: 4.5, color: stone, pool: s.pool, drop: 1.6 });
    plume(ctx, rand, cap.cx, top.water.cy, 9, 3);
    const rim = top.rimY;
    for (const dx of [-1, 1]) jet(ctx, rand, cap.cx + dx * 6, rim + 0.5, { h: 3, reach: dx * 8, w: 1.1, drop: mid[1] - rim + 2.5 + (dx > 0 ? 2 : 0) });
    return;
  }
  groundShadow(ctx, cx + 4, cy + 1, 36, 17, 0.3);
  const dry = s.kind === 'dry';
  const w = basin(ctx, { cx, cy, r: 27, h: 11, color: stone, rand, wall: 4, drop: 4, water: dry ? false : { tones, ripples: 2, glints: 3 }, moss: s.moss });
  if (dry) {
    for (let i = 0; i < 7; i++) {
      const a = rand.range(0, Math.PI * 2);
      const d = rand.range(0.2, 0.8);
      ellipse(ctx, w.cx + Math.cos(a) * w.rx * d, w.cy + Math.sin(a) * w.ry * d, rand.range(1.2, 2.4), rand.range(0.7, 1.3), { fill: rgba('#6b655a', 0.85), stroke: rgba(INK, 0.6), width: 0.4 });
    }
    const stump = column(ctx, { cx: w.cx, cy: w.cy + 1, r: 4, h: 9, color: stone, rand });
    shape(ctx, [[stump.cx - 4, stump.cy], [stump.cx - 2.2, stump.cy - 2.6], [stump.cx - 0.6, stump.cy - 0.6], [stump.cx + 1.6, stump.cy - 3.4], [stump.cx + 4, stump.cy]], { fill: shades(stone).light, stroke: INK, width: 0.8 });
    for (let i = 0; i < 5; i++) grassClump(ctx, rand, cx + rand.range(-22, 22), cy + rand.range(-2, 11), rand.range(3.5, 6), 4, true);
    for (let i = 0; i < 4; i++) tuft(ctx, cx + rand.range(-24, 24), cy + rand.range(2, 12), 3.2, LEAF.base, rand);
    return;
  }
  rippleRings(ctx, w.cx, w.cy + 1, 9, 3);
  if (s.kind === 'dolphin') {
    const ped = cylinder(ctx, { cx: w.cx, cy: w.cy + 1, r: 5.2, r1: 4.2, h: 7, color: stone, rand, courses: 2 });
    const mouth = dolphin(ctx, ped.cx + 1, ped.cy + 0.5, 22, mix(stone, '#ffffff', 0.1));
    jet(ctx, rand, mouth[0], mouth[1], { h: 2.5, reach: -11, w: 1.1, drop: w.cy + 5 - mouth[1] });
    return;
  }
  if (s.kind === 'urn') {
    const cap = column(ctx, { cx: w.cx, cy: w.cy, r: 3.6, h: 14, color: stone, rand, ends: true });
    urn(ctx, cap.cx, cap.cy + 0.5, 13, METALS.bronze);
    for (const dx of [-1, 1]) {
      jet(ctx, rand, cap.cx + dx * 3.4, cap.cy - 9, { h: 5, reach: dx * 11, w: 1.1, drop: w.cy + 3 - (cap.cy - 9) + (dx > 0 ? 3 : 0) });
      jet(ctx, rand, cap.cx + dx * 2, cap.cy - 9.5, { h: 7, reach: dx * 5, w: 1, drop: w.cy + 5 - (cap.cy - 9.5), splash: false });
    }
    return;
  }
  if (s.kind === 'tiered') {
    const c1 = column(ctx, { cx: w.cx, cy: w.cy, r: 4, h: 10, color: stone, rand });
    const b1 = bowl(ctx, rand, { cx: c1.cx, cy: c1.cy, r: 16, r0: 6, h: 6, color: stone, pool: s.pool, drop: 2.4 });
    spill(ctx, rand, c1.cx, b1.rimY, 16, 5, w.cy - b1.rimY, 1.7);
    const c2 = column(ctx, { cx: w.cx, cy: b1.water.cy, r: 2.6, h: 8, color: stone, rand });
    const b2 = bowl(ctx, rand, { cx: c2.cx, cy: c2.cy, r: 7.5, r0: 3, h: 4, color: stone, pool: s.pool, drop: 1.4 });
    plume(ctx, rand, c2.cx, b2.water.cy, 10, 3);
    spill(ctx, rand, c2.cx, b2.rimY, 7.5, 3, b1.water.cy - b2.rimY, 1.4);
    return;
  }
  const cap = column(ctx, { cx: w.cx, cy: w.cy, r: 3.8, h: 15, color: stone, rand, ends: true });
  const top = bowl(ctx, rand, { cx: cap.cx, cy: cap.cy + 0.5, r: 11, r0: 4.5, h: 5, color: stone, pool: s.pool, drop: 1.8 });
  plume(ctx, rand, cap.cx, top.water.cy, 12, 3.6);
  spill(ctx, rand, cap.cx, top.rimY, 11, 4, 8, 1.6);
}

/* ------------------------------------------------------------------------------------ */
/* prop.fountain.square                                                                  */
/* ------------------------------------------------------------------------------------ */

type TopKind = FigureKind | 'eagle' | 'urn' | 'orb';

interface BigSpec {
  stone: string;
  bowl: string;
  pool: PoolName;
  tiers: 2 | 3;
  top: TopKind;
  topColor: string;
  moss: number;
  lilies?: boolean;
}

const BIG: readonly BigSpec[] = [
  { stone: STONES.gray, bowl: STONES.pale, pool: 'clear', tiers: 2, top: 'maiden', topColor: '#cdc6b4', moss: 0.1 },
  { stone: '#d3cdbd', bowl: '#e9e4d8', pool: 'teal', tiers: 3, top: 'angel', topColor: '#e6e1d4', moss: 0 },
  { stone: STONES.warm, bowl: STONES.warm, pool: 'clear', tiers: 2, top: 'king', topColor: '#a8793f', moss: 0 },
  { stone: '#7a7872', bowl: '#8f8c84', pool: 'green', tiers: 2, top: 'urn', topColor: METALS.bronze, moss: 0.8, lilies: true },
  { stone: STONES.cold, bowl: STONES.pale, pool: 'dark', tiers: 3, top: 'eagle', topColor: '#b4a78e', moss: 0.2 },
  { stone: STONES.rose, bowl: '#e3d3c8', pool: 'teal', tiers: 2, top: 'hero', topColor: '#8e9396', moss: 0.1 },
  { stone: STONES.slate, bowl: STONES.gray, pool: 'clear', tiers: 3, top: 'orb', topColor: METALS.gold, moss: 0.3 },
];

function drawBig(ctx: Ctx2D, rand: Rng, s: BigSpec): void {
  const cx = 75;
  const cy = 85;
  groundShadow(ctx, cx + 6, cy + 2, 66, 30, 0.3);
  cylinder(ctx, { cx, cy, r: 64, h: 3, color: s.stone, rand, courses: 1, cap: shades(s.stone).light });
  const rim = bowl(ctx, rand, { cx, cy: cy - 3, r: 57, h: 12, color: s.stone, pool: s.pool, drop: 5, wall: 5, moss: s.moss });
  const lvl = rim.water.cy;
  if (s.lilies) {
    for (let i = 0; i < 7; i++) {
      const px = cx + rand.range(-0.75, 0.75) * 53;
      const py = lvl + rand.range(0.25, 0.8) * 24;
      if (((px - cx) / 47) ** 2 + ((py - lvl) / 22) ** 2 > 1) continue;
      ellipse(ctx, px, py, rand.range(2.4, 3.4), rand.range(1.1, 1.6), { fill: LEAF.base, stroke: rgba(INK, 0.7), width: 0.4 });
      ellipse(ctx, px - 0.4, py - 0.2, 1.1, 0.5, { fill: LEAF.light });
      if (rand.chance(0.4)) ellipse(ctx, px + 0.6, py - 0.6, 0.9, 0.7, { fill: '#f4b6c8' });
    }
  }
  rippleRings(ctx, cx, lvl + 1, 17, 3);
  const c1 = column(ctx, { cx, cy: lvl, r: 9, h: 14, color: s.stone, rand, ends: true });
  const b1 = bowl(ctx, rand, { cx, cy: c1.cy + 0.5, r: 30, r0: 11, h: 9, color: s.bowl, pool: s.pool, drop: 3.5, wall: 3.4 });
  spill(ctx, rand, cx, b1.rimY, 30, 7, lvl - b1.rimY, 2.4);
  const c2 = column(ctx, { cx, cy: b1.water.cy, r: 5, h: 12, color: s.bowl, rand });
  const b2 = bowl(ctx, rand, { cx, cy: c2.cy, r: 16, r0: 6, h: 7, color: s.bowl, pool: s.pool, drop: 3, wall: 2.4 });
  spill(ctx, rand, cx, b2.rimY, 16, 5, b1.water.cy - b2.rimY, 2);
  let topY = b2.water.cy;
  if (s.tiers === 3) {
    const c3 = column(ctx, { cx, cy: b2.water.cy, r: 3.4, h: 9, color: s.bowl, rand });
    const b3 = bowl(ctx, rand, { cx, cy: c3.cy, r: 9.5, r0: 4, h: 5, color: s.bowl, pool: s.pool, drop: 2, wall: 1.8 });
    spill(ctx, rand, cx, b3.rimY, 9.5, 4, b2.water.cy - b3.rimY, 1.6);
    topY = b3.water.cy;
  }
  const ped = cylinder(ctx, { cx, cy: topY, r: 3.4, r1: 3, h: 5, color: s.bowl, rand, courses: 1 });
  const feet = ped.cy + 0.5;
  const room = feet - 5;
  switch (s.top) {
    case 'eagle':
      eagle(ctx, cx, feet, 24, s.topColor);
      break;
    case 'urn':
      urn(ctx, cx, feet, 18, s.topColor);
      plume(ctx, rand, cx, feet - 15, Math.min(12, room - 18), 3.4);
      break;
    case 'orb':
      orb(ctx, cx, feet - 5, 5.5, s.topColor);
      plume(ctx, rand, cx, feet - 10, Math.min(14, room - 12), 3.8);
      break;
    default:
      figure(ctx, { kind: s.top, x: cx, y: feet, h: Math.min(26, room / 1.18), color: s.topColor, rand, moss: s.moss, patina: s.top === 'king' ? 0.7 : 0 });
  }
  if (s.top === 'maiden') jet(ctx, rand, cx + 3.2, feet - 26, { h: 2, reach: -9, w: 1.1, drop: topY - (feet - 26) + 1 });
  // Arching jets from the front of the rim into the pool.
  const rimTop = cy - 3 - 12;
  for (const deg of [28, 58, 122, 152]) {
    const th = (deg * Math.PI) / 180;
    const nx = cx + Math.cos(th) * 51;
    const ny = rimTop + Math.sin(th) * 25.5;
    const lx = cx + Math.cos(th) * 34;
    const ly = lvl + Math.sin(th) * 17;
    jet(ctx, rand, nx, ny, { h: 7, reach: lx - nx, drop: ly - ny, w: 1.5 });
  }
}

export default [
  defineSymbol({
    id: 'prop.fountain',
    name: 'Fountain',
    category: 'props',
    size: [70, 70],
    anchor: [0.5, 54 / 70],
    variants: SMALL.length,
    layer: 'object',
    order: 30,
    tags: ['fountain', 'water', 'basin', 'square', 'village'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawSmall(ctx, rand, SMALL[variant % SMALL.length]!),
  }),
  defineSymbol({
    id: 'prop.fountain.square',
    name: 'Plaza Fountain',
    category: 'props',
    size: [150, 120],
    anchor: [0.5, 85 / 120],
    variants: BIG.length,
    layer: 'object',
    order: 31,
    tags: ['fountain', 'plaza', 'centrepiece', 'statue', 'water', 'square', 'town'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawBig(ctx, rand, BIG[variant % BIG.length]!),
  }),
];
