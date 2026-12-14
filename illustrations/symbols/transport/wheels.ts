import { mix, rgba } from '../../kit/colors';
import { defineSymbol } from '../../kit/define';
import { dot, ellipse, line, shades, shape, softBlob, taper } from '../../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../../kit/types';
import { INK, IRON, TIMBER, beam, drawWheel } from '../../parts/town-cart';
import type { WheelLook } from '../../parts/town-cart';
import { flatWheel as flat, leaningWheel as leaning } from '../../parts/town-wheel-pose';

function moss(ctx: Ctx2D, rand: Rng, cx: number, cy: number, r: number): void {
  for (let i = 0; i < 5; i++) {
    const a = rand.range(Math.PI * 1.1, Math.PI * 1.9);
    ellipse(ctx, cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92, rand.range(0.9, 1.7), rand.range(0.5, 0.9), { fill: rgba('#6c9444', 0.6), rotation: a });
  }
}

interface Single extends WheelLook {
  squash: number;
  angle: number;
  /** Resting flat on the ground. */
  lying?: boolean;
  moss?: boolean;
  chock?: boolean;
}

const SINGLES: readonly Single[] = [
  { wood: TIMBER.oak, spokes: 8, squash: 1, angle: 0, chock: true },
  { wood: TIMBER.ash, tire: null, spokes: 10, squash: 0.72, angle: -0.12, turn: 0.2 },
  { wood: TIMBER.walnut, spokes: 8, squash: 0.5, angle: Math.PI / 2 + 0.28, lying: true, moss: true },
  { wood: TIMBER.pine, tire: null, spokes: 0, squash: 0.8, angle: 0.1 },
  { wood: TIMBER.grey, spokes: 8, gone: [1, 2, 5], turn: 0.4, squash: 0.9, angle: -0.2, moss: true },
  { wood: TIMBER.red, tire: '#33302e', spokes: 12, squash: 1, angle: 0, turn: 0.13 },
];

function drawSingle(ctx: Ctx2D, rand: Rng, w: number, h: number, v: Single): void {
  const r = 11.2;
  const cx = w / 2 - 1;
  const ground = h - 4;
  const look: WheelLook = { wood: v.wood, tire: v.tire, spokes: v.spokes, gone: v.gone, turn: v.turn };
  if (v.lying) {
    const cy = ground - 9;
    softBlob(ctx, cx + 2, cy + 7, r * 1.15, 4.2, '#1d160c', 0.34);
    drawWheel(ctx, cx, cy, r + 1.2, { ...look, squash: v.squash, angle: v.angle, thickness: [-0.6, 1], width: 3.6, tread: mix(shades(v.wood).shade, IRON, 0.35) });
    if (v.moss) moss(ctx, rand, cx, cy, r);
    return;
  }
  const cy = ground - r - 1;
  softBlob(ctx, cx + 3, ground + 0.5, r * 0.95, 3.2, '#1d160c', 0.34);
  if (v.chock) {
    shape(ctx, [[cx + 2.5, ground + 1], [cx + 10.5, ground + 1], [cx + 6, ground - 4.8]], { fill: '#a98456', stroke: INK, width: 0.9 });
    line(ctx, [[cx + 6, ground - 3.8], [cx + 4.4, ground + 0.4]], rgba('#f3d9a4', 0.7), 0.6);
  }
  if (v.squash === 1) drawWheel(ctx, cx - 1, cy, r, look);
  else {
    const s = Math.sqrt(1 - v.squash * v.squash);
    drawWheel(ctx, cx - 1, cy, r, { ...look, squash: v.squash, angle: v.angle, thickness: [s * 4.2, -s * 1.3], width: 1 });
  }
  if (v.moss) moss(ctx, rand, cx - 1, cy, r);
}

const PLAIN: WheelLook = { wood: TIMBER.oak, spokes: 8 };

function tyreRing(ctx: Ctx2D, cx: number, cy: number, r: number, squash: number): void {
  const ring = (rr: number, ccw: boolean): void => {
    ctx.moveTo(cx + rr * squash, cy);
    ctx.ellipse(cx, cy, rr * squash, rr, 0, 0, Math.PI * 2, ccw);
  };
  ctx.beginPath();
  ring(r, false);
  ring(r - 1.7, true);
  ctx.fillStyle = IRON;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  line(ctx, [[cx - r * squash * 0.6, cy - r * 0.8], [cx - r * squash * 0.2, cy - r * 0.97]], rgba('#e3dccb', 0.7), 0.7);
}

function spokeBundle(ctx: Ctx2D, x: number, y: number, wood: string): void {
  const t = shades(wood);
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.22;
    const tip: Vec2 = [x + Math.cos(a) * 11, y + Math.sin(a) * 11 - i * 0.2];
    taper(ctx, [[x, y + i * 0.15], tip], 3.2, 2.1, INK, false);
    taper(ctx, [[x, y + i * 0.15], tip], 2.1, 1.1, i % 2 ? t.base : t.light, false);
  }
  line(ctx, [[x + 5, y - 3], [x + 5, y + 1.5]], '#c7b27c', 1.4);
}

function mallet(ctx: Ctx2D, x: number, y: number): void {
  line(ctx, [[x, y], [x + 9, y - 2.6]], INK, 2.4);
  line(ctx, [[x, y], [x + 9, y - 2.6]], '#a87b4a', 1.3);
  shape(ctx, [[x + 7.6, y - 6.2], [x + 12.6, y - 4.8], [x + 11.6, y - 0.8], [x + 6.6, y - 2.2]], { fill: '#8d6a44', stroke: INK, width: 0.9 });
  line(ctx, [[x + 8, y - 5.3], [x + 12, y - 4.2]], rgba('#f3d9a4', 0.7), 0.6);
}

function drawStack(ctx: Ctx2D, v: number): void {
  const g = 31;
  const shadow = (cx: number, rx: number): void => softBlob(ctx, cx, g - 0.5, rx, 4.2, '#1d160c', 0.34);
  switch (v) {
    case 0: {
      shadow(18, 17);
      const radii = [13.5, 12.6, 12, 11.2];
      let cy = g - radii[0]! * 0.42 - 3.4;
      radii.forEach((r, i) => {
        flat(ctx, 16 + (i % 2 ? 0.8 : -0.5), cy, r, PLAIN);
        cy -= 3.3;
      });
      beam(ctx, [36.5, g - 0.5], [27, 12], 3.2, TIMBER.walnut);
      dot(ctx, 36.5, g - 0.5, 1.7, IRON);
      break;
    }
    case 1: {
      shadow(19, 18);
      const set: WheelLook = { wood: TIMBER.ash, spokes: 10, turn: 0.2 };
      drawWheel(ctx, 18.6, 14.6, 10.5, set);
      beam(ctx, [18.6, 14.6], [12, 18.4], 3, TIMBER.walnut);
      drawWheel(ctx, 12, 18.4, 10.5, set);
      mallet(ctx, 27, g - 2);
      shape(ctx, [[33, g], [38.5, g], [35, g - 4]], { fill: '#a98456', stroke: INK, width: 0.9 });
      break;
    }
    case 2: {
      shadow(18, 18);
      const set: WheelLook = { wood: TIMBER.walnut, spokes: 8 };
      for (let i = 2; i >= 0; i--) leaning(ctx, 10.5 + i * 7, g - 11.5 - i * 2.4, 10.5, { ...set, turn: i * 0.35 }, 0.9);
      beam(ctx, [14, g - 0.8], [32, g - 3.6], 3, TIMBER.oak);
      break;
    }
    case 3: {
      shadow(17, 17);
      const plank: WheelLook = { wood: TIMBER.pine, tire: null, spokes: 0 };
      tyreRing(ctx, 28, 13.6, 10.2, 0.34);
      [12.4, 11.8, 11].forEach((r, i) => flat(ctx, 15 + (i - 1) * 0.7, g - 9.5 - i * 3.2, r, plank));
      mallet(ctx, 27, g - 1.5);
      break;
    }
    case 4: {
      shadow(18, 18);
      flat(ctx, 17, g - 8, 13, { wood: TIMBER.oak, spokes: 8 });
      leaning(ctx, 17, g - 20.5, 10, { wood: TIMBER.grey, spokes: 8, turn: 0.3 }, 0.82);
      spokeBundle(ctx, 27, g - 2.5, TIMBER.ash);
      break;
    }
    default: {
      shadow(17, 17);
      const red: WheelLook = { wood: TIMBER.red, tire: '#33302e', spokes: 12, turn: 0.1 };
      [12.8, 12.2, 11.6].forEach((r, i) => flat(ctx, 15 + (i % 2) * 0.8, g - 9.2 - i * 3.3, r, red));
      const hub = shades(TIMBER.walnut);
      ellipse(ctx, 33, g - 2, 3.2, 1.7, { fill: INK });
      shape(ctx, [[29.8, g - 7], [36.2, g - 7], [36.2, g - 2], [29.8, g - 2]], { fill: hub.base, stroke: INK, width: 0.9 });
      ellipse(ctx, 33, g - 7, 3.2, 1.6, { fill: hub.highlight, stroke: INK, width: 0.9 });
      ellipse(ctx, 33, g - 2, 3.2, 1.6, { fill: hub.shade, stroke: INK, width: 0.9 });
      line(ctx, [[30.2, g - 5.2], [35.8, g - 5.2]], rgba(mix(hub.deep, '#000', 0.2), 0.6), 0.7);
      break;
    }
  }
}

export default [
  defineSymbol({
    id: 'wheel.cart',
    category: 'transport',
    name: 'Cart Wheel',
    tags: ['wheel', 'spokes', 'cartwheel', 'wagon wheel', 'spare'],
    order: 110,
    size: [26, 28],
    anchor: [0.5, 0.9],
    variants: SINGLES.length,
    rotatable: true,
    draw({ ctx, w, h, rand, variant }) {
      drawSingle(ctx, rand, w, h, SINGLES[variant]!);
    },
  }),
  defineSymbol({
    id: 'wheels.stack',
    category: 'transport',
    name: 'Spare Wheels',
    tags: ['wheels', 'stack', 'pile', 'axle', 'spare', 'wheelwright'],
    order: 120,
    size: [40, 34],
    anchor: [0.5, 0.92],
    variants: 6,
    rotatable: true,
    draw({ ctx, variant }) {
      drawStack(ctx, variant);
    },
  }),
];
