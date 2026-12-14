import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng } from '../../kit/types';
import { fillBed } from '../../parts/town-bed-load';
import type { LoadKind } from '../../parts/town-bed-load';
import { TIMBER, oblique, tilted } from '../../parts/town-cart';
import type { WheelLook } from '../../parts/town-cart';
import { chassisBack, chassisFront } from '../../parts/town-chassis';
import type { Chassis } from '../../parts/town-chassis';
import { bedBack, bedFront } from '../../parts/town-wagon';
import type { Bed } from '../../parts/town-wagon';
import { axleStub, lostWheel, spill, torn } from '../../parts/town-wreck';
import type { Lost, Spill, Zone } from '../../parts/town-wreck';

/** A farm wagon that has lost a rear wheel: the bed sags towards the ground and the load is strewn about. */

interface Wreck {
  wood: string;
  frame: string;
  wheel: WheelLook;
  load: LoadKind;
  spilt: Spill;
  /** Where the lost wheel lies; the goods go to the other spot. */
  lost: Lost;
  roll: number;
  /** Position of a torn-away side board, as a fraction of the side. */
  hole?: number;
  tailless?: boolean;
}

const WRECKS: readonly Wreck[] = [
  { wood: TIMBER.pine, frame: TIMBER.walnut, wheel: { wood: TIMBER.oak, spokes: 12 }, load: 'crates', spilt: 'crates', lost: 'flat', roll: 0.3, hole: 0.5 },
  { wood: TIMBER.grey, frame: TIMBER.oak, wheel: { wood: TIMBER.ash, spokes: 10 }, load: 'sacks', spilt: 'sacks', lost: 'leaning', roll: 0.26, tailless: true },
  { wood: TIMBER.red, frame: TIMBER.walnut, wheel: { wood: TIMBER.walnut, spokes: 12 }, load: 'barrels', spilt: 'barrels', lost: 'flat', roll: 0.32, hole: 0.18 },
  { wood: TIMBER.walnut, frame: TIMBER.oak, wheel: { wood: TIMBER.grey, spokes: 12 }, load: 'logs', spilt: 'logs', lost: 'leaning', roll: 0.28 },
  { wood: TIMBER.green, frame: TIMBER.walnut, wheel: { wood: TIMBER.oak, spokes: 10 }, load: 'veg', spilt: 'produce', lost: 'flat', roll: 0.27, hole: 0.62, tailless: true },
  { wood: TIMBER.ochre, frame: TIMBER.walnut, wheel: { wood: TIMBER.ash, spokes: 12 }, load: 'hay', spilt: 'hay', lost: 'leaning', roll: 0.3 },
];

function drawWreck(ctx: Ctx2D, rand: Rng, v: Wreck, h: number): void {
  const P = oblique(24, h - 14);
  const bed: Bed = { x0: 0, x1: 44, y0: 0, y1: 20, floor: 14, wall: 7, wood: v.wood, rand, noTail: v.tailless };
  const gear: Chassis = { bed, rear: { x: 12, r: 11.5 }, front: { x: 35, r: 9.5 }, wheel: v.wheel, frame: v.frame, pole: 9, without: ['rn'] };
  // The bed rolls about the far wheel's contact line; the front axle stays on the ground.
  const T = tilted(P, { roll: v.roll, at: [0, bed.y1 + 2.6, 0] });
  chassisBack(ctx, P, gear);
  bedBack(ctx, T, bed);
  fillBed(ctx, rand, T, bed, v.load, v.wood);
  bedFront(ctx, T, bed);
  if (v.hole !== undefined) torn(ctx, T, bed, v.hole, 0.26);
  axleStub(ctx, T, P, gear.rear.x, gear.rear.r, v.frame);
  chassisFront(ctx, P, gear);
  const zone: Zone = v.lost === 'flat' ? 'tail' : 'front';
  spill(ctx, rand, P, v.spilt, zone, v.wood);
  lostWheel(ctx, P, v.lost, gear.rear.r, { ...v.wheel, gone: [1, 5, 6] });
}

export default [
  defineSymbol({
    id: 'wagon.broken',
    category: 'transport',
    name: 'Broken Wagon',
    tags: ['wagon', 'broken', 'wreck', 'wheel', 'accident', 'spilled', 'ruin'],
    order: 80,
    size: [86, 56],
    anchor: [0.5, 0.9],
    variants: WRECKS.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawWreck(ctx, rand, WRECKS[variant]!, h);
    },
  }),
];
