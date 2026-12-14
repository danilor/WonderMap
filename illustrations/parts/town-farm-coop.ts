import { ellipse, line, linearGradient, shape } from '../kit/draw';
import { lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, tuft } from './settle-geom';
import type { Iso } from './settle-geom';
import { cornerBoards, eaveShade, openingAt, windowAt } from './town-farm';
import type { WallStyle } from './town-farm';
import { hen } from './town-farm-critters';
import type { Plumage } from './town-farm-critters';
import { fencePen, penGround } from './town-farm-pen';
import type { FenceStyle, Pen } from './town-farm-pen';
import { bucket, hayHeap } from './town-farm-props';
import { gableShape, monoShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { boxShadow, fitted, paintHall, post } from './town-farm-shell';

/** A hen house on legs with a ramp and nesting boxes, standing at the back of a fenced run. */
export interface CoopSpec {
  a: number;
  b: number;
  h: number;
  rise: number;
  /** Height of the floor above the ground. */
  z0: number;
  wall: WallStyle;
  roof: RoofStyle;
  mono: boolean;
  trim: string;
  wood: string;
  fence: FenceStyle;
  ground: string;
  straw: boolean;
  nest: boolean;
  /** Grid position, plumage, direction, and optional pose. */
  hens: readonly (readonly [number, number, Plumage, 1 | -1, ('peck' | 'rooster')?])[];
  extra: 'bowl' | 'bucket' | 'hay' | 'none';
}

function legs(ctx: Ctx2D, iso: Iso, s: CoopSpec): void {
  const spots: Vec2[] = [[1.5, 1.5], [s.a - 1.5, 1.5], [1.5, s.b - 1.5], [s.a - 1.5, s.b - 1.5]];
  spots.sort((p, q) => q[0] + q[1] - (p[0] + p[1]));
  for (const [u, v] of spots) {
    const [x, y] = iso(u, v);
    post(ctx, x, y, s.z0 + 1, 2.3, s.wood);
  }
}

function ramp(ctx: Ctx2D, iso: Iso, s: CoopSpec): void {
  const mid = s.a / 2;
  const top = (du: number): Vec2 => iso(mid + du, 0.2, s.z0 + 0.9);
  const foot = (du: number): Vec2 => iso(mid + du, -14, 0.3);
  shape(ctx, [top(-2.6), top(2.6), foot(2.6), foot(-2.6)], { fill: linearGradient(ctx, top(-2.6)[0], 0, top(2.6)[0], 0, [s.wood, '#6b4a2b']), stroke: INK, width: 0.8 });
  for (let k = 1; k < 7; k++) line(ctx, [lerp2(top(-2.6), foot(-2.6), k / 7), lerp2(top(2.6), foot(2.6), k / 7)], '#3b2a1c', 0.8);
}

function nestBoxes(ctx: Ctx2D, iso: Iso, s: CoopSpec, rand: Rng): void {
  const wall: WallStyle = { kind: 'planks', color: s.wood };
  const len = s.b - 4.8;
  paintHall(ctx, iso, {
    u: -4.6,
    v: 2.4,
    a: 4.6,
    b: len,
    h: 5,
    z0: s.z0 + 1.2,
    axis: 'v',
    roof: monoShape(4.6, 5, 2.4, 1.2, true),
    roofStyle: { cover: 'plank', color: s.wood },
    oh: 1.2,
    left: wall,
    right: wall,
    leftDetail: () => {
      for (const f of [0.18, 0.5, 0.82]) openingAt(ctx, len * f - 1.3, 1.2, 2.6, 2.4, s.trim);
    },
    rightDetail: () => eaveShade(ctx, 4.6, 5, 3),
  }, rand);
}

function extra(ctx: Ctx2D, iso: Iso, s: CoopSpec, rand: Rng): void {
  const [x, y] = iso(s.a + 5, -13);
  if (s.extra === 'bowl') {
    ellipse(ctx, x, y, 4.4, 2.2, { fill: '#8a8f93', stroke: INK, width: 0.8 });
    ellipse(ctx, x, y - 0.3, 3.2, 1.5, { fill: '#5d7d8c' });
    ellipse(ctx, x - 0.8, y - 0.6, 1.5, 0.5, { fill: '#b9d0d8' });
  } else if (s.extra === 'bucket') {
    bucket(ctx, x, y, 6.4);
  } else if (s.extra === 'hay') {
    hayHeap(ctx, x, y, 5.4, rand);
  }
}

export function drawCoop(ctx: Ctx2D, w: number, h: number, rand: Rng, s: CoopSpec): void {
  const { a, b, z0 } = s;
  const pen: Pen = { u0: -3, v0: -17, u1: a + 10, v1: 0 };
  const top = z0 + s.h + s.rise + 3;
  const iso = fitted(w, h, [[pen.u0, pen.v0, 0], [pen.u1, pen.v0, 0], [pen.u1, 0, 0], [-5, b, 0], [a, b, top], [0, b, top], [a, 0, top]], { dy: 1 });
  penGround(ctx, iso, pen, s.ground, rand, { straw: s.straw });
  boxShadow(ctx, iso, 0, 0, a, b, z0 + s.h * 0.9, 0.34);
  fencePen(ctx, iso, pen, s.fence, 'far', [{ side: 'v1', from: 0, to: a }]);
  legs(ctx, iso, s);
  paintHall(ctx, iso, {
    u: 0,
    v: 0,
    a,
    b,
    h: s.h,
    z0,
    axis: 'v',
    roof: s.mono ? monoShape(a, s.h, s.rise, 2.2, true) : gableShape(a, s.h, s.rise, 2.2),
    roofStyle: s.roof,
    oh: 2.2,
    left: s.wall,
    right: s.wall,
    leftDetail: () => {
      cornerBoards(ctx, b, s.h, s.trim, 1.3);
      eaveShade(ctx, b, s.h, 4);
      if (!s.nest) windowAt(ctx, b * 0.55, s.h * 0.34, 3.6, 3.4, { trim: s.trim });
    },
    rightDetail: () => {
      cornerBoards(ctx, a, s.h, s.trim, 1.3);
      eaveShade(ctx, a, s.h, 4);
      openingAt(ctx, a / 2 - 2.2, 0.4, 4.4, 6, s.trim);
      if (!s.mono) openingAt(ctx, a / 2 - 1.2, s.h + 1.4, 2.4, 2.4, s.trim);
    },
  }, rand);
  if (s.nest) nestBoxes(ctx, iso, s, rand);
  ramp(ctx, iso, s);
  extra(ctx, iso, s, rand);
  const flock = [...s.hens].sort((p, q) => q[0] + q[1] - (p[0] + p[1]));
  for (const [u, v, plumage, dir, pose] of flock) {
    const [x, y] = iso(u, v);
    hen(ctx, x, y, 0.8, plumage, dir, { peck: pose === 'peck', rooster: pose === 'rooster' });
  }
  fencePen(ctx, iso, pen, s.fence, 'near');
  for (const [u, v] of [[a + 12, -4], [-5, -8], [a * 0.6, -19]] as const) {
    const [x, y] = iso(u, v);
    tuft(ctx, x, y, 3.8, '#6f8f45', rand);
  }
}
