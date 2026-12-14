import { rgba } from '../kit/colors';
import { ellipse, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, K } from './settle-geom';

/** The sail cross of a windmill, drawn in the plane of a wall so that it shears with the view. */
export interface SailSpec {
  kind: 'cloth' | 'lattice' | 'shutter' | 'bare';
  cloth: string;
  wood: string;
  /** Length of an arm and rotation of the first one. */
  len: number;
  rot: number;
  /** The plane the sails turn in: the lit left wall or the shaded right wall. */
  face: 'left' | 'right';
}

type Quad = readonly [number, number];

const bar = (ctx: Ctx2D, a: Quad, b: Quad, wood: string, w = 1.3): void => {
  shape(ctx, [a, b], { stroke: INK, width: w, closed: false });
  shape(ctx, [a, b], { stroke: wood, width: w * 0.45, closed: false });
};

function frame(ctx: Ctx2D, x0: number, y0: number, x1: number, y1: number, wood: string): void {
  shape(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { stroke: INK, width: 2.3 });
  shape(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { stroke: wood, width: 1.1 });
}

function paintArm(ctx: Ctx2D, s: SailSpec, rand: Rng): void {
  const L = s.len;
  const x0 = L * 0.2;
  const y0 = 1.2;
  const y1 = y0 + L * 0.27;
  const cloth = shades(s.cloth);
  const wood = shades(s.wood);
  const box = [[x0, y0], [L, y0], [L, y1], [x0, y1]] as const;
  if (s.kind === 'cloth') {
    shape(ctx, box, { fill: linearGradient(ctx, 0, y0, 0, y1, [cloth.highlight, cloth.base, cloth.shade]), stroke: INK, width: 0.9 });
    for (let x = x0 + 3.6; x < L - 1; x += 3.6) shape(ctx, [[x, y0 + 0.6], [x + rand.range(-0.4, 0.4), y1 - 0.6]], { stroke: rgba(cloth.deep, 0.35), width: 0.5, closed: false });
    for (const f of [0.34, 0.68]) shape(ctx, [[x0, y0 + (y1 - y0) * f], [L, y0 + (y1 - y0) * f]], { stroke: rgba(wood.base, 0.8), width: 0.7, closed: false });
    shape(ctx, [[L - 0.5, y0], [L - 0.5, y1]], { stroke: INK, width: 1.4, closed: false });
  } else if (s.kind === 'shutter') {
    ctx.fillStyle = rgba(wood.deep, 0.5);
    ctx.fillRect(x0, y0, L - x0, y1 - y0);
    for (let x = x0 + 0.8; x < L - 2.6; x += 3.4) {
      shape(ctx, [[x, y0 + 0.6], [x + 2.5, y0 + 0.6], [x + 2.5, y1 - 0.6], [x, y1 - 0.6]], { fill: cloth.base, stroke: rgba(INK, 0.7), width: 0.4 });
      shape(ctx, [[x + 0.4, y0 + 0.9], [x + 0.4, y1 - 0.9]], { stroke: rgba(cloth.highlight, 0.8), width: 0.5, closed: false });
    }
    frame(ctx, x0, y0, L, y1, s.wood);
  } else {
    for (let x = x0 + 4.6; x < L - 1; x += 4.6) bar(ctx, [x, y0], [x, y1], s.wood, 1.1);
    for (const f of [0.25, 0.5, 0.75]) bar(ctx, [x0, y0 + (y1 - y0) * f], [L, y0 + (y1 - y0) * f], s.wood, 1.1);
    frame(ctx, x0, y0, L, y1, s.wood);
    if (s.kind === 'bare') shape(ctx, [[x0 + 1, y0 + 0.8], [x0 + 12, y0 + 0.8], [x0 + 9, y1 - 6], [x0 + 1, y1 - 1]], { fill: cloth.base, stroke: INK, width: 0.6, alpha: 0.9 });
  }
}

function paintStock(ctx: Ctx2D, s: SailSpec): void {
  shape(ctx, [[-s.len * 0.04, 0], [s.len * 1.02, 0]], { stroke: INK, width: 3.3, closed: false });
  shape(ctx, [[-s.len * 0.04, 0], [s.len * 1.02, 0]], { stroke: s.wood, width: 1.9, closed: false });
  shape(ctx, [[2, -0.4], [s.len, -0.4]], { stroke: rgba('#ffffff', 0.25), width: 0.5, closed: false });
}

export function paintSails(ctx: Ctx2D, hub: readonly [number, number], s: SailSpec, rand: Rng): void {
  ctx.save();
  ctx.translate(hub[0], hub[1]);
  ctx.transform(K, s.face === 'left' ? 0.5 : -0.5, 0, -1, 0, 0);
  ctx.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.rotate(s.rot + (k * Math.PI) / 2);
    paintArm(ctx, s, rand);
    paintStock(ctx, s);
    ctx.restore();
  }
  ctx.restore();
  ellipse(ctx, hub[0], hub[1], 3.6, 3.6, { fill: s.wood, stroke: INK, width: 1 });
  ellipse(ctx, hub[0] - 0.8, hub[1] - 0.8, 1.3, 1.1, { fill: rgba('#ffffff', 0.35) });
}
