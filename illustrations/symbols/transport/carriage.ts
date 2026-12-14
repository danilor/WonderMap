import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng } from '../../kit/types';
import { TIMBER, oblique } from '../../parts/town-cart';
import type { WheelLook } from '../../parts/town-cart';
import { chassisBack, chassisFront } from '../../parts/town-chassis';
import type { Chassis } from '../../parts/town-chassis';
import { bootTrunk, coachBody, coachBox, coachLamp, roofTop, undercarriage } from '../../parts/town-carriage';
import type { Livery, Roof } from '../../parts/town-carriage';
import type { Bed } from '../../parts/town-wagon';

/** The coach of a noble house, unhitched: its pole rests on the ground and the coachman's box stands empty. */

interface Coach {
  livery: Livery;
  wheel: WheelLook;
  frame: string;
  roof: Roof;
}

const TIRE = '#3b3734';
const spoked = (wood: string, spokes = 12): WheelLook => ({ wood, spokes, tire: TIRE });

const COACHES: readonly Coach[] = [
  { livery: { body: '#2c2b34', trim: '#dcb450', cloth: '#9c2c3a', leather: '#5b3f28', crest: 'cross', lit: false }, wheel: spoked('#a63a30'), frame: TIMBER.walnut, roof: 'trunk' },
  { livery: { body: '#26385e', trim: '#e4c46a', cloth: '#d8c9a0', leather: '#6a4a30', crest: 'chevron', lit: true }, wheel: spoked('#e5d9b8', 14), frame: TIMBER.oak, roof: 'rail' },
  { livery: { body: '#5a1f2c', trim: '#d9b04a', cloth: '#e0b94a', leather: '#4a3322', crest: 'bend', lit: false }, wheel: spoked('#2f2b2b', 12), frame: TIMBER.black, roof: 'cases' },
  { livery: { body: '#1f4a3a', trim: '#dcb450', cloth: '#8e2f3a', leather: '#5b3f28', crest: 'plain', lit: false }, wheel: spoked('#d1a13e', 14), frame: TIMBER.walnut, roof: 'crown' },
  { livery: { body: '#46305e', trim: '#d4d8dc', cloth: '#6f8fb8', leather: '#4f3a2c', crest: 'cross', lit: false }, wheel: spoked('#ebe6dc', 12), frame: TIMBER.grey, roof: 'rail' },
  { livery: { body: '#4a3322', trim: '#b8893a', cloth: '#cdbb92', leather: '#7a5636', crest: 'bend', lit: false }, wheel: spoked('#6d4a2d', 12), frame: TIMBER.walnut, roof: 'trunk' },
];

function drawCarriage(ctx: Ctx2D, rand: Rng, v: Coach, h: number): void {
  const P = oblique(11, h - 5);
  const bed: Bed = { x0: 0, x1: 54, y0: 0, y1: 22, floor: 14, wall: 0, wood: v.livery.body, rand };
  const gear: Chassis = { bed, rear: { x: 9, r: 12.5 }, front: { x: 45, r: 10 }, wheel: v.wheel, frame: v.frame, pole: 14 };
  chassisBack(ctx, P, gear);
  undercarriage(ctx, rand, P, v.frame);
  bootTrunk(ctx, rand, P, v.livery);
  coachBody(ctx, P, v.livery);
  roofTop(ctx, rand, P, v.livery, v.roof);
  coachLamp(ctx, P(38.6, 23, 31), 9, v.livery);
  coachBox(ctx, P, v.livery);
  coachLamp(ctx, P(39.4, -0.8, 31), 9, v.livery);
  chassisFront(ctx, P, gear);
}

export default [
  defineSymbol({
    id: 'carriage',
    category: 'transport',
    name: 'Carriage',
    tags: ['carriage', 'coach', 'noble', 'lord', 'gilded', 'lacquered', 'lantern', 'wagon'],
    order: 90,
    size: [90, 64],
    anchor: [0.5, 0.9],
    variants: COACHES.length,
    rotatable: true,
    draw({ ctx, rand, h, variant }) {
      drawCarriage(ctx, rand, COACHES[variant]!, h);
    },
  }),
];
