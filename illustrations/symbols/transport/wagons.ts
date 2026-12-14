import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng } from '../../kit/types';
import { fillBed } from '../../parts/town-bed-load';
import type { LoadKind } from '../../parts/town-bed-load';
import { TIMBER, drawBox, drawWheel, oblique } from '../../parts/town-cart';
import type { WheelLook } from '../../parts/town-cart';
import { chassisBack, chassisFront } from '../../parts/town-chassis';
import type { Chassis } from '../../parts/town-chassis';
import { canvasHood, stripedRoof } from '../../parts/town-cover';
import type { Hood } from '../../parts/town-cover';
import { hangings, shelf, tailGoods } from '../../parts/town-merchant';
import type { Stock } from '../../parts/town-merchant';
import { bucket, cask } from '../../parts/town-wagon-gear';
import { bedBack, bedFront } from '../../parts/town-wagon';
import type { Bed } from '../../parts/town-wagon';

/** Four-wheeled wagons: the market wagon of a travelling merchant, the covered wagon of settlers, a wreck by the road. */

const spoked = (wood: string, spokes = 12): WheelLook => ({ wood, spokes });

const CLAY = ['#b87a4f', '#a8643f', '#c99a62', '#8f5a3a', '#d2b27c'];
const IRONWARE = ['#6a6660', '#8a867e', '#55524e', '#7a7468'];
const GLASS = ['#6f9a8a', '#c9893a', '#8f5a7a', '#a8c0cf', '#7a9a5a'];
const CLOTH = ['#b8483a', '#3f6aa0', '#d8b04a', '#4a8a5c', '#7a4f8a', '#e8e0cc'];

/* ------------------------------------------------------------------------------------ */
/* Merchant wagon                                                                        */
/* ------------------------------------------------------------------------------------ */

interface Merchant {
  wood: string;
  frame: string;
  wheel: WheelLook;
  stripes: readonly [string, string];
  stock: Stock;
}

const MERCHANTS: readonly Merchant[] = [
  { wood: TIMBER.pine, frame: TIMBER.walnut, wheel: spoked(TIMBER.oak), stripes: ['#b8483a', '#eadfc4'], stock: { ware: 'pots', tones: CLAY, hang: 'herbs', tail: 'pots' } },
  { wood: TIMBER.blue, frame: TIMBER.oak, wheel: spoked(TIMBER.ash), stripes: ['#4c6f9b', '#ece6d6'], stock: { ware: 'cloth', tones: CLOTH, hang: 'lanterns', tail: 'chest' } },
  { wood: TIMBER.green, frame: TIMBER.walnut, wheel: spoked(TIMBER.oak, 10), stripes: ['#5e8a5a', '#eadfc4'], stock: { ware: 'pots', tones: ['#d8a24a', '#b7432f', '#c99a62', '#7a9a5a'], hang: 'strands', tail: 'sacks' } },
  { wood: TIMBER.grey, frame: TIMBER.walnut, wheel: spoked(TIMBER.walnut), stripes: ['#a58d62', '#c9b58a'], stock: { ware: 'pots', tones: IRONWARE, hang: 'pans', tail: 'crates' } },
  { wood: TIMBER.red, frame: TIMBER.oak, wheel: spoked(TIMBER.ash, 10), stripes: ['#7a5b8f', '#e8e0d0'], stock: { ware: 'bottles', tones: GLASS, hang: 'herbs', tail: 'chest' } },
  { wood: TIMBER.ochre, frame: TIMBER.walnut, wheel: spoked(TIMBER.oak), stripes: ['#d3873a', '#efe3c6'], stock: { ware: 'bottles', tones: ['#c9893a', '#6f9a8a', '#b7432f', '#a8c0cf'], hang: 'lanterns', tail: 'barrels' } },
];

function drawMerchant(ctx: Ctx2D, rand: Rng, v: Merchant, h: number): void {
  const P = oblique(14, h - 6);
  const bed: Bed = { x0: 0, x1: 52, y0: 0, y1: 22, floor: 15, wall: 25, wood: v.wood, rand };
  const gear: Chassis = { bed, rear: { x: 14, r: 12 }, front: { x: 43, r: 9.5 }, wheel: v.wheel, frame: v.frame, pole: 22 };
  const eave = bed.floor + bed.wall;
  chassisBack(ctx, P, gear);
  bedBack(ctx, P, bed);
  shelf(ctx, rand, P, bed, v.stock);
  tailGoods(ctx, rand, P, bed, v.stock);
  bedFront(ctx, P, { ...bed, wall: 6, head: bed.wall });
  for (const x of [0, 18, 34]) drawBox(ctx, P, { x0: x, x1: x + 2, y0: 0, y1: 2, z0: bed.floor + 6, z1: eave }, { wood: v.frame, rand, rows: 1, topRows: 1 });
  stripedRoof(ctx, P, { x0: -4, x1: bed.x1 + 4, y0: -4, y1: bed.y1 + 2, eave, ridge: eave + 8, stripes: v.stripes, count: 9, drop: 4 });
  hangings(ctx, rand, P, bed, v.stock, eave);
  chassisFront(ctx, P, gear);
}

/* ------------------------------------------------------------------------------------ */
/* Covered wagon                                                                         */
/* ------------------------------------------------------------------------------------ */

type Side = 'cask' | 'bucket' | 'spare' | 'none';

interface Covered {
  wood: string;
  frame: string;
  wheel: WheelLook;
  canvas: string;
  patch?: string;
  trim?: string;
  tear?: boolean;
  rise: number;
  ribs: number;
  side: Side;
  cargo: LoadKind;
}

const COVERED: readonly Covered[] = [
  { wood: TIMBER.pine, frame: TIMBER.walnut, wheel: spoked(TIMBER.oak, 14), canvas: '#eee6d0', rise: 27, ribs: 5, side: 'cask', cargo: 'sacks' },
  { wood: TIMBER.red, frame: TIMBER.oak, wheel: spoked(TIMBER.ash, 12), canvas: '#d9c9a0', patch: '#b59c74', rise: 24, ribs: 4, side: 'bucket', cargo: 'barrels' },
  { wood: TIMBER.grey, frame: TIMBER.walnut, wheel: spoked(TIMBER.grey, 14), canvas: '#b8bfa4', rise: 29, ribs: 6, side: 'none', cargo: 'crates' },
  { wood: TIMBER.blue, frame: TIMBER.oak, wheel: spoked(TIMBER.ochre, 12), canvas: '#f1ebdc', trim: '#b8483a', rise: 26, ribs: 5, side: 'spare', cargo: 'sacks' },
  { wood: TIMBER.walnut, frame: TIMBER.oak, wheel: spoked(TIMBER.walnut, 14), canvas: '#cfc8b8', tear: true, patch: '#a79a82', rise: 28, ribs: 5, side: 'cask', cargo: 'crates' },
  { wood: TIMBER.green, frame: TIMBER.walnut, wheel: spoked(TIMBER.oak, 12), canvas: '#e9e0c4', trim: '#4c6f9b', rise: 25, ribs: 4, side: 'bucket', cargo: 'barrels' },
];

function drawCovered(ctx: Ctx2D, rand: Rng, v: Covered, h: number): void {
  const P = oblique(7, h - 6);
  const bed: Bed = { x0: 0, x1: 62, y0: 0, y1: 26, floor: 16, wall: 8, wood: v.wood, rand };
  const gear: Chassis = { bed, rear: { x: 14, r: 14 }, front: { x: 47, r: 11 }, wheel: v.wheel, frame: v.frame, pole: 28 };
  chassisBack(ctx, P, gear);
  bedBack(ctx, P, bed);
  bedFront(ctx, P, bed);
  const hood: Hood = {
    x0: -3,
    x1: bed.x1 + 3,
    y0: -2.5,
    y1: bed.y1 + 2.5,
    base: bed.floor + bed.wall - 1,
    height: v.rise,
    canvas: v.canvas,
    ribs: v.ribs,
    rand,
    patch: v.patch,
    trim: v.trim,
    tear: v.tear,
    inside: () => fillBed(ctx, rand, P, { ...bed, x0: 42, x1: 62 }, v.cargo, TIMBER.pine),
  };
  canvasHood(ctx, P, hood);
  chassisFront(ctx, P, gear);
  const wall = bed.floor + bed.wall;
  if (v.side === 'cask') cask(ctx, P, 29, 41, -6.5, wall - 4, 4.6, TIMBER.oak);
  else if (v.side === 'bucket') bucket(ctx, P(32, -2.5, wall - 1), 3.2, TIMBER.oak);
  else if (v.side === 'spare') {
    const c = P(32, -5, wall - 4);
    drawWheel(ctx, c[0], c[1], 7.5, v.wheel);
  }
}

export default [
  defineSymbol({
    id: 'wagon.merchant',
    category: 'transport',
    name: 'Merchant Wagon',
    tags: ['wagon', 'merchant', 'market', 'trader', 'stall', 'awning', 'caravan'],
    order: 60,
    size: [96, 64],
    anchor: [0.5, 0.9],
    variants: MERCHANTS.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawMerchant(ctx, rand, MERCHANTS[variant]!, h);
    },
  }),
  defineSymbol({
    id: 'wagon.covered',
    category: 'transport',
    name: 'Covered Wagon',
    tags: ['wagon', 'covered', 'canvas', 'settlers', 'prairie', 'caravan', 'hooped'],
    order: 70,
    size: [110, 70],
    anchor: [0.5, 0.9],
    variants: COVERED.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawCovered(ctx, rand, COVERED[variant]!, h);
    },
  }),
];
