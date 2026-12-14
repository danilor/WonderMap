import { shades, groundShadow, shape } from '../../kit/draw';
import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng } from '../../kit/types';
import { makeIso } from '../../parts/settle-geom';
import { INK, METALS, STONES, TIMBER, flowers, grassClump, post } from '../../parts/town-props';
import { glow, lantern } from '../../parts/town-props-fx';
import { angelMonument, blades, candle, gravelPath, headstone, ironFence, mound, tombChest, turf, wreath } from '../../parts/town-props-grave';
import type { StoneKind } from '../../parts/town-props-grave';

/* ------------------------------------------------------------------------------------ */
/* Single tombstone                                                                      */
/* ------------------------------------------------------------------------------------ */

type Extra = 'candle' | 'wreath' | 'tufts' | 'wild' | 'pebbles';

interface TombSpec {
  kind: StoneKind;
  color: string;
  s?: number;
  wear: number;
  moss: number;
  lean?: number;
  ivy?: boolean;
  soil: string;
  grass: number;
  kerb?: string;
  blooms?: readonly string[];
  nBlooms?: number;
  turf: [string, string];
  extras?: readonly Extra[];
}

const TOMBS: readonly TombSpec[] = [
  { kind: 'round', color: STONES.gray, wear: 0.3, moss: 0.1, soil: '#7c5c3b', grass: 0.4, kerb: STONES.pale, blooms: ['#f4e9d0', '#e7b8c8', '#f2d45c'], nBlooms: 5, turf: ['#6f9a45', '#8dba52'], extras: ['tufts'] },
  { kind: 'cross', color: STONES.pale, wear: 0.3, moss: 0.2, ivy: true, soil: '#85633f', grass: 0.8, blooms: ['#ffffff', '#d9e6f2'], nBlooms: 4, turf: ['#689340', '#86b44f'], extras: ['tufts'] },
  { kind: 'celtic', color: STONES.gray, s: 0.94, wear: 0.5, moss: 0.6, soil: '#6e5434', grass: 0.9, turf: ['#5f8a3c', '#7fae4b'], extras: ['tufts', 'wild'] },
  { kind: 'gothic', color: STONES.cold, wear: 0.35, moss: 0.15, soil: '#7a5a3a', grass: 0.3, kerb: STONES.cold, blooms: ['#c0392b', '#f4e9d0'], nBlooms: 4, turf: ['#6a9744', '#88b650'], extras: ['candle', 'wreath'] },
  { kind: 'plain', color: STONES.dark, lean: 0.13, wear: 0.7, moss: 0.9, ivy: true, soil: '#5f4a30', grass: 1, turf: ['#557f37', '#709d44'], extras: ['wild', 'tufts'] },
  { kind: 'broken', color: STONES.warm, wear: 0.9, moss: 0.4, soil: '#6d5232', grass: 0.7, turf: ['#6b8e3f', '#86aa4c'], extras: ['wild', 'pebbles'] },
  { kind: 'wood', color: TIMBER.gray, lean: -0.07, wear: 0.7, moss: 0, soil: '#7d5b38', grass: 0, blooms: ['#f2d45c', '#e7b8c8', '#ffffff'], nBlooms: 6, turf: ['#6f9843', '#8bb651'], extras: ['tufts', 'pebbles'] },
  { kind: 'urn', color: STONES.marble, s: 0.95, wear: 0.15, moss: 0, soil: '#7e5d3b', grass: 0.5, kerb: STONES.marble, blooms: ['#d9534f', '#f4e9d0'], nBlooms: 5, turf: ['#72a047', '#92c058'], extras: ['candle'] },
];

function drawTomb(ctx: Ctx2D, rand: Rng, s: TombSpec): void {
  const x = 12;
  const y = 25;
  const iso = makeIso(x, y);
  turf(ctx, rand, x, y, { au: 4.8, av: 5.4, cv: -4.2, cu: 0.4, base: s.turf[0], light: s.turf[1], tufts: 12, wild: s.extras?.includes('wild') });
  headstone(ctx, rand, { kind: s.kind, x, y, s: s.s, color: s.color, wear: s.wear, moss: s.moss, lean: s.lean, ivy: s.ivy });
  mound(ctx, rand, x, y, { len: 7, wid: 2.6, soil: s.soil, grass: s.grass, kerb: s.kerb, blooms: s.blooms, nBlooms: s.nBlooms });
  const ex = s.extras ?? [];
  if (ex.includes('pebbles')) {
    for (const [u, v] of [[-4.6, -1.5], [3.9, -2.4], [-3.4, -7.8]] as const) {
      const p = iso(u, v);
      shape(ctx, [[p[0] - 1.4, p[1]], [p[0] - 0.8, p[1] - 1.2], [p[0] + 1, p[1] - 1.2], [p[0] + 1.6, p[1]], [p[0], p[1] + 0.7]], { fill: shades('#a49f94').base, stroke: INK, width: 0.6, smooth: true });
    }
  }
  if (ex.includes('candle')) {
    const p = iso(-4.2, -2.2);
    candle(ctx, p[0], p[1] + 0.8, 1);
  }
  if (ex.includes('wreath')) {
    const p = iso(2.2, -5.6, 2);
    wreath(ctx, p[0], p[1] - 0.4, 2.8, ['#f4e9d0', '#c0392b']);
  }
  if (ex.includes('tufts')) {
    grassClump(ctx, rand, 5.6, 27.6, 3.8, 4);
    grassClump(ctx, rand, 19.2, 31.4, 3.4, 4);
  }
  if (ex.includes('wild')) {
    grassClump(ctx, rand, 4.8, 28.2, 6.4, 7, true);
    grassClump(ctx, rand, 18.4, 31.6, 5.6, 6, true);
    blades(ctx, rand, 16, 24, 3.4, 4);
  }
}

/* ------------------------------------------------------------------------------------ */
/* Graveyard clusters                                                                    */
/* ------------------------------------------------------------------------------------ */

interface GraveSet {
  turf: [string, string];
  wild?: boolean;
  cols: readonly number[];
  rows: readonly number[];
  skip?: ReadonlyArray<readonly [number, number]>;
  monument?: { kind: 'angel' | 'tomb' | 'cross' | 'obelisk'; u: number; v: number; color: string };
  stones: readonly StoneKind[];
  colors: readonly string[];
  s: number;
  wear: number;
  moss: number;
  lean: number;
  ivy: number;
  soil: string;
  grass: number;
  kerb?: string;
  blooms?: readonly string[];
  bloomRate: number;
  candleRate: number;
  wreathRate: number;
  wildClumps: number;
  path?: boolean;
  fence?: boolean;
  lantern?: boolean;
}

const SETS: readonly GraveSet[] = [
  // Neat churchyard: pale stones, kerbs, a gravel path, an iron fence and a lantern.
  {
    turf: ['#6a9a44', '#8abc52'], cols: [-27, -9, 9, 27], rows: [16, -7], stones: ['round', 'cross', 'gothic', 'plain'], colors: [STONES.gray, STONES.pale, STONES.cold],
    s: 0.92, wear: 0.25, moss: 0.1, lean: 0, ivy: 0, soil: '#7c5c3b', grass: 0.45, kerb: STONES.pale, blooms: ['#f4e9d0', '#e7b8c8', '#f2d45c', '#d9534f'], bloomRate: 0.55,
    candleRate: 0.2, wreathRate: 0.15, wildClumps: 0, path: true, fence: true, lantern: true,
  },
  // Overgrown: leaning, mossy stones, ivy and tall grass, no kerbs.
  {
    turf: ['#587f38', '#729d45'], wild: true, cols: [-27, -9, 9, 27], rows: [16, -7], stones: ['plain', 'round', 'broken', 'cross', 'gothic'], colors: [STONES.dark, STONES.gray, STONES.warm],
    s: 0.92, wear: 0.8, moss: 0.9, lean: 0.17, ivy: 0.5, soil: '#5f4a30', grass: 1, blooms: ['#ffffff', '#c9b6e8'], bloomRate: 0.15,
    candleRate: 0, wreathRate: 0, wildClumps: 9, skip: [[2, 0]],
  },
  // Angel: a statue among the graves, wreaths and candles.
  {
    turf: ['#6c9a46', '#8cbc54'], cols: [-27, -9, 9, 27], rows: [16, -7], skip: [[1, 0], [2, 0]], monument: { kind: 'angel', u: 0, v: 13, color: STONES.marble },
    stones: ['round', 'cross', 'celtic', 'gothic'], colors: [STONES.pale, STONES.gray, STONES.marble], s: 0.9, wear: 0.25, moss: 0.15, lean: 0.02, ivy: 0, soil: '#7a5a3a', grass: 0.5, kerb: STONES.pale,
    blooms: ['#f4e9d0', '#e7b8c8', '#9ab8e8'], bloomRate: 0.5, candleRate: 0.3, wreathRate: 0.3, wildClumps: 0, lantern: true,
  },
  // Poor churchyard: wooden crosses and bare mounds with fieldstones.
  {
    turf: ['#7a9a45', '#9cb85a'], wild: true, cols: [-27, -9, 9, 27], rows: [16, -7], stones: ['wood', 'wood', 'plank', 'wood'], colors: [TIMBER.gray, TIMBER.pine, TIMBER.dark],
    s: 0.95, wear: 0.7, moss: 0, lean: 0.12, ivy: 0, soil: '#7d5b38', grass: 0.1, blooms: ['#f2d45c', '#ffffff', '#e7b8c8'], bloomRate: 0.45,
    candleRate: 0, wreathRate: 0, wildClumps: 6, skip: [[0, 1]],
  },
  // Old crypt ground: a tomb chest and an obelisk in a cold graveyard.
  {
    turf: ['#5d8458', '#7aa06c'], cols: [-27, -9, 9, 27], rows: [16, -7], skip: [[1, 0], [2, 0]], monument: { kind: 'tomb', u: 0, v: 11, color: STONES.cold },
    stones: ['gothic', 'celtic', 'obelisk', 'round'], colors: [STONES.cold, STONES.slate, STONES.gray], s: 0.9, wear: 0.55, moss: 0.5, lean: 0.06, ivy: 0.3, soil: '#6a5338', grass: 0.8,
    blooms: ['#b7a6d9'], bloomRate: 0.2, candleRate: 0.15, wreathRate: 0, wildClumps: 4, fence: true, lantern: true,
  },
  // Memorial day: white stones with wreaths, flowers and many candles.
  {
    turf: ['#74a24a', '#94c45a'], cols: [-27, -9, 9, 27], rows: [16, -7], stones: ['round', 'cross', 'urn', 'plain'], colors: [STONES.marble, STONES.pale],
    s: 0.92, wear: 0.15, moss: 0, lean: 0, ivy: 0, soil: '#80603c', grass: 0.5, kerb: STONES.marble, blooms: ['#d9534f', '#f4e9d0', '#f2d45c', '#e7b8c8'], bloomRate: 1,
    candleRate: 0.85, wreathRate: 0.5, wildClumps: 0, path: true,
  },
  // Soldiers' rest: identical stones in strict rows around a great cross.
  {
    turf: ['#6f9d48', '#8fbf56'], cols: [-27, -9, 9, 27], rows: [16, -7], skip: [[1, 0], [2, 0]], monument: { kind: 'cross', u: 0, v: 14, color: STONES.pale },
    stones: ['plain', 'plain'], colors: [STONES.marble], s: 0.9, wear: 0.1, moss: 0, lean: 0, ivy: 0, soil: '#7a5a3a', grass: 0.7, kerb: STONES.warm, blooms: ['#c0392b'], bloomRate: 0.3,
    candleRate: 0, wreathRate: 0.1, wildClumps: 0, path: true, fence: true,
  },
];

function drawGraves(ctx: Ctx2D, rand: Rng, g: GraveSet): void {
  const ox = 57;
  const oy = 40;
  const iso = makeIso(ox, oy);
  const au = 36;
  const av = 22;
  turf(ctx, rand, ox, oy, { au, av, cv: 0, base: g.turf[0], light: g.turf[1], tufts: 34, wild: g.wild });
  if (g.path) gravelPath(ctx, rand, iso, -au + 3, au - 3, (g.rows[0]! - 12 + g.rows[1]!) / 2 + 3, 4.4, '#cbbf9f');
  if (g.fence) {
    ironFence(ctx, iso(-au + 4, av - 1.5), iso(au - 4, av - 1.5), 7);
    ironFence(ctx, iso(au - 1.5, av - 4), iso(au - 1.5, -av + 6), 7);
  }

  interface Item {
    depth: number;
    draw: () => void;
  }
  const items: Item[] = [];
  let n = 0;
  g.rows.forEach((v, j) => {
    g.cols.forEach((u, i) => {
      if (g.skip?.some(([a, b]) => a === i && b === j)) return;
      const k = n++;
      const jitter = rand.range(-1.2, 1.2);
      const kind = g.stones[(k + (j % 2)) % g.stones.length]!;
      const color = g.colors[(k + j) % g.colors.length]!;
      const lean = g.lean * rand.range(-1, 1);
      const withIvy = rand.chance(g.ivy);
      const wearK = g.wear * rand.range(0.7, 1.2);
      const mossK = g.moss * rand.range(0.5, 1.2);
      const bloomOn = g.blooms && rand.chance(g.bloomRate);
      const candleOn = rand.chance(g.candleRate);
      const wreathOn = rand.chance(g.wreathRate);
      items.push({
        depth: u + v,
        draw: () => {
          const [px, py] = iso(u, v + jitter);
          headstone(ctx, rand, { kind, x: px, y: py, s: g.s * (kind === 'cross' || kind === 'celtic' ? 0.95 : 1), color, wear: wearK, moss: mossK, lean, ivy: withIvy });
          mound(ctx, rand, px, py, { len: 11, wid: 3.1, soil: g.soil, grass: g.grass, kerb: g.kerb, blooms: bloomOn ? g.blooms : undefined, nBlooms: bloomOn ? 5 : 0 });
          if (candleOn) {
            const c = makeIso(px, py)(-4.6, -3.4);
            candle(ctx, c[0], c[1], 1);
          }
          if (wreathOn) {
            const c = makeIso(px, py)(0, -6.4, 2.4);
            wreath(ctx, c[0], c[1] - 0.4, 2.8, ['#f4e9d0', '#c0392b']);
          }
        },
      });
    });
  });
  const m = g.monument;
  if (m) {
    items.push({
      depth: m.u + m.v,
      draw: () => {
        const [px, py] = iso(m.u, m.v);
        if (m.kind === 'angel') angelMonument(ctx, rand, px, py, { color: m.color, h: 17, moss: g.moss });
        else if (m.kind === 'tomb') tombChest(ctx, rand, px, py, { color: m.color, moss: g.moss, a: 8.2, b: 4.4, h: 6 });
        else headstone(ctx, rand, { kind: m.kind, x: px, y: py, s: 1.65, color: m.color, wear: g.wear, moss: g.moss });
        if (m.kind === 'cross' || m.kind === 'obelisk') {
          const q = makeIso(px, py);
          flowers(ctx, rand, q(0, -6)[0], q(0, -6)[1], 6, 1.6, 4, g.blooms ?? ['#c0392b'], 0.8);
        }
      },
    });
  }
  if (g.lantern) {
    const [lx, ly] = iso(au - 7, -av + 9);
    items.push({
      depth: au - 7 - av + 9,
      draw: () => {
        groundShadow(ctx, lx + 1.5, ly + 0.6, 4, 1.4, 0.3);
        glow(ctx, lx, ly - 10, 12, 8, 0.9);
        post(ctx, lx, ly, ly - 9, 1.7, METALS.dark, { inkW: 0.8 });
        lantern(ctx, lx, ly - 8.6, 0.95, { frame: METALS.dark, kind: 'box' });
      },
    });
  }
  for (let i = 0; i < g.wildClumps; i++) {
    const u = rand.range(-au + 6, au - 6);
    const v = rand.range(-av + 6, av - 6);
    const [wx, wy] = iso(u, v);
    items.push({ depth: u + v - 0.5, draw: () => grassClump(ctx, rand, wx, wy, rand.range(5, 8), 6, true) });
  }
  items.sort((a, b) => b.depth - a.depth);
  for (const it of items) it.draw();
}

export default [
  defineSymbol({
    id: 'prop.tombstone',
    name: 'Tombstone',
    category: 'props',
    size: [24, 34],
    anchor: [0.5, 25 / 34],
    variants: TOMBS.length,
    layer: 'object',
    order: 40,
    tags: ['grave', 'headstone', 'cemetery', 'cross', 'graveyard'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawTomb(ctx, rand, TOMBS[variant % TOMBS.length]!),
  }),
  defineSymbol({
    id: 'prop.graves',
    name: 'Graves',
    category: 'props',
    size: [110, 70],
    anchor: [0.5, 42 / 70],
    variants: SETS.length,
    layer: 'object',
    order: 41,
    tags: ['graveyard', 'cemetery', 'graves', 'churchyard', 'angel', 'headstones'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawGraves(ctx, rand, SETS[variant % SETS.length]!),
  }),
];
