import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng, Vec2 } from '../../kit/types';
import { fillBed, hayLoad } from '../../parts/town-bed-load';
import type { LoadKind } from '../../parts/town-bed-load';
import { TIMBER, beam, oblique, tilted, vehicleShadow, wheelAt } from '../../parts/town-cart';
import type { Proj, WheelLook } from '../../parts/town-cart';
import { pitchfork } from '../../parts/town-cart-load';
import { drawHorse, drawOx } from '../../parts/town-draught';
import type { HorseLook, OxLook } from '../../parts/town-draught';
import { bedBack, bedFront, restPitch } from '../../parts/town-wagon';
import type { Bed } from '../../parts/town-wagon';

/** Two-wheeled carts: a hand cart, a hay cart parked on its shafts, and carts behind an ox or a horse. */

interface Rig {
  bed: Bed;
  /** Wheel radius and the x of the axle. */
  r: number;
  wx: number;
  wheel: WheelLook;
  frame: string;
  /** Shafts in front of the bed / handles behind it. */
  shaft?: number;
  handle?: number;
}

const shaftZ = (rig: Rig): number => rig.bed.floor - 3.3;

function bars(ctx: Ctx2D, P: Proj, rig: Rig, y: number): void {
  const { bed } = rig;
  beam(ctx, P(bed.x0 + 5 - (rig.handle ?? 0), y, shaftZ(rig)), P(bed.x1 + (rig.shaft ?? 0), y, shaftZ(rig)), 2.2, rig.frame);
}

/** Shadow, far wheel, far shaft, floor and the boards behind the load. */
function cartBack(ctx: Ctx2D, P: Proj, rig: Rig): void {
  const { bed } = rig;
  vehicleShadow(ctx, P, { x0: bed.x0 - (rig.handle ?? 0), x1: bed.x1 + (rig.shaft ?? 0), y0: bed.y0, y1: bed.y1 }, 0.3);
  wheelAt(ctx, P, rig.wx, bed.y1 + 2.4, rig.r, rig.wheel);
  bars(ctx, P, rig, bed.y1 + 0.3);
  bedBack(ctx, P, bed);
}

/** Near board, front board, near shaft and near wheel. */
function cartFront(ctx: Ctx2D, P: Proj, rig: Rig): void {
  const { bed } = rig;
  bedFront(ctx, P, bed);
  bars(ctx, P, rig, bed.y0 - 0.3);
  wheelAt(ctx, P, rig.wx, bed.y0 - 2.4, rig.r, rig.wheel);
}

/** The cart ends of the two shafts an animal is harnessed to. */
function hitch(P: Proj, rig: Rig): { near: Vec2; far: Vec2 } {
  const { bed } = rig;
  return { near: P(bed.x1, bed.y0 - 0.3, shaftZ(rig)), far: P(bed.x1, bed.y1 + 0.3, shaftZ(rig)) };
}

const iron = (wood: string, spokes = 10): WheelLook => ({ wood, spokes });
const plank = (wood: string): WheelLook => ({ wood, tire: null, spokes: 0 });

/* ------------------------------------------------------------------------------------ */
/* Horse cart                                                                            */
/* ------------------------------------------------------------------------------------ */

interface HorseCart {
  wood: string;
  frame: string;
  wheel: WheelLook;
  load: LoadKind;
  cargo?: string;
  canvas?: string;
  horse: HorseLook;
}

const HORSE_CARTS: readonly HorseCart[] = [
  { wood: TIMBER.pine, frame: TIMBER.walnut, wheel: iron(TIMBER.oak), load: 'sacks', horse: { coat: '#8a5330', dark: '#2a1c14' } },
  { wood: TIMBER.green, frame: TIMBER.oak, wheel: iron(TIMBER.ash), load: 'barrels', cargo: TIMBER.oak, horse: { coat: '#a85d2d', dark: '#d9b36a', blaze: true, step: true } },
  { wood: TIMBER.red, frame: TIMBER.walnut, wheel: iron(TIMBER.walnut), load: 'logs', horse: { coat: '#b3b3ad', dark: '#58585a', dapple: '#7c7c7a', step: true } },
  { wood: TIMBER.grey, frame: TIMBER.walnut, wheel: iron(TIMBER.grey, 8), load: 'planks', cargo: TIMBER.pine, horse: { coat: '#3e3835', dark: '#14110f', socks: '#e9e2d0', blaze: true } },
  { wood: TIMBER.blue, frame: TIMBER.ash, wheel: iron(TIMBER.oak, 12), load: 'crates', cargo: TIMBER.pine, horse: { coat: '#d9b36a', dark: '#f0e4c6', collar: '#5a3b24', step: true } },
  { wood: TIMBER.ochre, frame: TIMBER.oak, wheel: iron(TIMBER.walnut), load: 'tarp', canvas: '#cbb98f', horse: { coat: '#5e3b27', dark: '#1c1410', socks: '#efe8d8' } },
];

function drawHorseCart(ctx: Ctx2D, rand: Rng, v: HorseCart, h: number): void {
  const P = oblique(3, h - 6);
  const bed: Bed = { x0: 0, x1: 42, y0: 0, y1: 24, floor: 14, wall: 9, wood: v.wood, rand };
  const rig: Rig = { bed, r: 12.5, wx: 21, wheel: v.wheel, frame: v.frame };
  cartBack(ctx, P, rig);
  fillBed(ctx, rand, P, bed, v.load, v.cargo, v.canvas);
  cartFront(ctx, P, rig);
  const ground = P(bed.x1 + 36, 12, 0);
  drawHorse(ctx, rand, { gx: ground[0], gy: ground[1], k: 0.92 }, v.horse, hitch(P, rig));
}

/* ------------------------------------------------------------------------------------ */
/* Ox cart                                                                               */
/* ------------------------------------------------------------------------------------ */

interface OxCart {
  wood: string;
  frame: string;
  wheel: WheelLook;
  load: LoadKind;
  cargo?: string;
  canvas?: string;
  ox: OxLook;
}

const OX_CARTS: readonly OxCart[] = [
  { wood: TIMBER.oak, frame: TIMBER.walnut, wheel: plank(TIMBER.pine), load: 'hay', ox: { coat: '#7b4a2c', horn: '#e6d9b8', wood: TIMBER.oak } },
  { wood: TIMBER.pine, frame: TIMBER.oak, wheel: plank(TIMBER.ash), load: 'logs', ox: { coat: '#d8cdb6', patch: '#85705a', horn: '#d4c49c', wood: TIMBER.walnut, step: true } },
  { wood: TIMBER.walnut, frame: TIMBER.oak, wheel: iron(TIMBER.oak, 12), load: 'barrels', cargo: TIMBER.pine, ox: { coat: '#9a4f2c', horn: '#eadfc4', wood: TIMBER.ash } },
  { wood: TIMBER.red, frame: TIMBER.walnut, wheel: plank(TIMBER.oak), load: 'sacks', ox: { coat: '#3b3430', horn: '#cbbf9c', wood: TIMBER.oak, step: true } },
  { wood: TIMBER.green, frame: TIMBER.oak, wheel: iron(TIMBER.ash, 8), load: 'veg', ox: { coat: '#e6e1d4', patch: '#2f2a28', horn: '#d9ccaa', wood: TIMBER.walnut } },
  { wood: TIMBER.grey, frame: TIMBER.walnut, wheel: plank(TIMBER.walnut), load: 'tarp', canvas: '#b9c0a0', ox: { coat: '#b98a56', horn: '#f0e6c8', wood: TIMBER.oak, step: true } },
];

function drawOxCart(ctx: Ctx2D, rand: Rng, v: OxCart, h: number): void {
  const P = oblique(3, h - 6);
  const bed: Bed = { x0: 0, x1: 50, y0: 0, y1: 26, floor: 16, wall: 10, wood: v.wood, rand };
  const rig: Rig = { bed, r: 14, wx: 24, wheel: v.wheel, frame: v.frame };
  cartBack(ctx, P, rig);
  fillBed(ctx, rand, P, bed, v.load, v.cargo, v.canvas);
  cartFront(ctx, P, rig);
  const ground = P(bed.x1 + 30, 13, 0);
  drawOx(ctx, rand, { gx: ground[0], gy: ground[1], k: 1 }, v.ox, hitch(P, rig));
}

/* ------------------------------------------------------------------------------------ */
/* Hay cart                                                                              */
/* ------------------------------------------------------------------------------------ */

interface HayCart {
  wood: string;
  frame: string;
  wheel: WheelLook;
  straw: string;
  tall: number;
  /** Where the fork stands, as a fraction of the pile width, and how it leans. */
  fork: readonly [at: number, lean: number];
}

const HAY_CARTS: readonly HayCart[] = [
  { wood: TIMBER.oak, frame: TIMBER.walnut, wheel: iron(TIMBER.oak), straw: '#d9b45a', tall: 17, fork: [0.3, -0.5] },
  { wood: TIMBER.green, frame: TIMBER.oak, wheel: iron(TIMBER.ash, 12), straw: '#e3cb78', tall: 19, fork: [0.64, 0.45] },
  { wood: TIMBER.red, frame: TIMBER.walnut, wheel: iron(TIMBER.walnut, 8), straw: '#b9a44f', tall: 15, fork: [0.4, -0.2] },
  { wood: TIMBER.grey, frame: TIMBER.oak, wheel: iron(TIMBER.grey), straw: '#cdb461', tall: 18, fork: [0.7, 0.7] },
  { wood: TIMBER.blue, frame: TIMBER.ash, wheel: iron(TIMBER.oak), straw: '#a9b25e', tall: 16, fork: [0.5, -0.65] },
  { wood: TIMBER.ochre, frame: TIMBER.walnut, wheel: iron(TIMBER.walnut, 12), straw: '#dcc17d', tall: 19, fork: [0.28, 0.2] },
];

function drawHayCart(ctx: Ctx2D, rand: Rng, v: HayCart, h: number): void {
  const bed: Bed = { x0: 0, x1: 44, y0: 0, y1: 24, floor: 14, wall: 7, wood: v.wood, rand };
  const rig: Rig = { bed, r: 13, wx: 22, wheel: v.wheel, frame: v.frame, shaft: 20 };
  const tip = bed.x1 + 20 - rig.wx;
  const pitch = restPitch(tip, shaftZ(rig) - rig.r, rig.r - 0.6);
  const P = tilted(oblique(6, h - 6), { pitch, at: [rig.wx, 12, rig.r] });
  cartBack(ctx, P, rig);
  hayLoad(ctx, rand, P, bed, v.tall, v.straw);
  const top = P(bed.x0 + (bed.x1 - bed.x0) * v.fork[0], 12, bed.floor + v.tall * 0.9);
  pitchfork(ctx, top, [top[0] + v.fork[1] * 14, top[1] - 24]);
  cartFront(ctx, P, rig);
}

/* ------------------------------------------------------------------------------------ */
/* Hand cart                                                                             */
/* ------------------------------------------------------------------------------------ */

interface HandCart {
  wood: string;
  frame: string;
  wheel: WheelLook;
  load: LoadKind;
  cargo?: string;
}

const HAND_CARTS: readonly HandCart[] = [
  { wood: TIMBER.oak, frame: TIMBER.walnut, wheel: { wood: TIMBER.ash, spokes: 8 }, load: 'sacks' },
  { wood: TIMBER.green, frame: TIMBER.oak, wheel: { wood: TIMBER.oak, spokes: 8 }, load: 'barrels', cargo: TIMBER.oak },
  { wood: TIMBER.red, frame: TIMBER.ash, wheel: { wood: TIMBER.walnut, spokes: 8 }, load: 'veg' },
  { wood: TIMBER.pine, frame: TIMBER.walnut, wheel: { wood: TIMBER.oak, spokes: 6 }, load: 'firewood' },
  { wood: TIMBER.blue, frame: TIMBER.oak, wheel: { wood: TIMBER.ash, spokes: 8 }, load: 'crates', cargo: TIMBER.pine },
  { wood: TIMBER.grey, frame: TIMBER.ash, wheel: { wood: TIMBER.grey, spokes: 8 }, load: 'hay' },
];

function drawHandCart(ctx: Ctx2D, rand: Rng, v: HandCart, h: number): void {
  const bed: Bed = { x0: 0, x1: 24, y0: 0, y1: 13, floor: 9, wall: 5.5, wood: v.wood, rand, th: 1.4 };
  const rig: Rig = { bed, r: 8.6, wx: 12, wheel: { ...v.wheel, width: 2.6 }, frame: v.frame, handle: 17 };
  const pitch = restPitch(-(rig.wx + 17 - 5), shaftZ(rig) - rig.r, rig.r - 0.5);
  const P = tilted(oblique(12, h - 3.5), { pitch, at: [rig.wx, 6.5, rig.r] });
  cartBack(ctx, P, rig);
  if (v.load === 'hay') hayLoad(ctx, rand, P, bed, 9, '#d9b45a');
  else fillBed(ctx, rand, P, bed, v.load, v.cargo);
  cartFront(ctx, P, rig);
  beam(ctx, P(-12, bed.y0 - 0.3, shaftZ(rig)), P(-12, bed.y1 + 0.3, shaftZ(rig)), 1.7, v.frame);
}

export default [
  defineSymbol({
    id: 'cart.hand',
    category: 'transport',
    name: 'Hand Cart',
    tags: ['cart', 'handcart', 'pushcart', 'market', 'barrow', 'two-wheeled'],
    order: 10,
    size: [46, 36],
    anchor: [0.5, 0.9],
    variants: HAND_CARTS.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawHandCart(ctx, rand, HAND_CARTS[variant]!, h);
    },
  }),
  defineSymbol({
    id: 'cart.hay',
    category: 'transport',
    name: 'Hay Cart',
    tags: ['cart', 'hay', 'farm', 'harvest', 'pitchfork', 'straw'],
    order: 20,
    size: [80, 64],
    anchor: [0.5, 0.9],
    variants: HAY_CARTS.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawHayCart(ctx, rand, HAY_CARTS[variant]!, h);
    },
  }),
  defineSymbol({
    id: 'cart.ox',
    category: 'transport',
    name: 'Ox Cart',
    tags: ['cart', 'ox', 'oxen', 'bullock', 'farm', 'draught'],
    order: 30,
    size: [130, 64],
    anchor: [0.5, 0.9],
    variants: OX_CARTS.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawOxCart(ctx, rand, OX_CARTS[variant]!, h);
    },
  }),
  defineSymbol({
    id: 'cart.horse',
    category: 'transport',
    name: 'Horse Cart',
    tags: ['cart', 'horse', 'harness', 'wagon', 'draught', 'farm'],
    order: 40,
    size: [120, 64],
    anchor: [0.5, 0.9],
    variants: HORSE_CARTS.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawHorseCart(ctx, rand, HORSE_CARTS[variant]!, h);
    },
  }),
];
