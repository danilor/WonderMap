import { ellipse, linearGradient } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { tuft } from './settle-geom';
import type { Iso } from './settle-geom';
import { cornerBoards, eaveShade, plankDoor } from './town-farm';
import type { WallStyle } from './town-farm';
import { pig } from './town-farm-critters';
import type { Coat } from './town-farm-critters';
import { fencePen, penGround } from './town-farm-pen';
import type { FenceStyle, Pen } from './town-farm-pen';
import { bucket, isoBlock } from './town-farm-props';
import { gableShape, monoShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { boxShadow, fitted, paintHall } from './town-farm-shell';

/** A low pig shed with a muddy pen in front of its doorway. */
export interface StySpec {
  a: number;
  b: number;
  h: number;
  rise: number;
  wall: WallStyle;
  roof: RoofStyle;
  mono: boolean;
  trim: string;
  wood: string;
  fence: FenceStyle;
  mud: string;
  puddles: number;
  straw: boolean;
  /** Arched stone doorway instead of a plank half door. */
  arch: boolean;
  /** Grid position, coat, direction, and whether it lies down. */
  pigs: readonly (readonly [number, number, Coat, 1 | -1, number, boolean?])[];
  extra: 'trough' | 'bucket';
}

function doorway(ctx: Ctx2D, s: StySpec, a: number): void {
  const w = 8.4;
  const x = a / 2 - w / 2;
  const dh = Math.min(s.h - 1.5, 7.6);
  ctx.fillStyle = s.trim;
  ctx.fillRect(x - 1.1, 0, w + 2.2, dh + 1.1);
  ctx.fillStyle = linearGradient(ctx, 0, dh, 0, 0, ['#1b130d', '#3e2d1f']);
  if (s.arch) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, dh - 2.4);
    ctx.quadraticCurveTo(x + w / 2, dh + 1.6, x + w, dh - 2.4);
    ctx.lineTo(x + w, 0);
    ctx.fill();
  } else {
    ctx.fillRect(x, 0, w, dh);
    plankDoor(ctx, x, 0, w, dh * 0.42, s.wood);
  }
}

function trough(ctx: Ctx2D, iso: Iso, u: number, v: number, wood: string): void {
  const [x, y] = iso(u, v);
  isoBlock(ctx, x, y, 11, 4.6, 3.6, wood, { top: '#4e4033' });
  const [wx, wy] = iso(u + 5.5, v + 2.3, 3.6);
  ellipse(ctx, wx, wy, 4.2, 1.5, { fill: '#6d6f5c' });
  ellipse(ctx, wx - 1, wy - 0.2, 1.6, 0.5, { fill: '#c9b98a' });
}

function extra(ctx: Ctx2D, iso: Iso, s: StySpec): void {
  if (s.extra === 'trough') {
    trough(ctx, iso, s.a * 0.6 + 9, -19, s.wood);
    return;
  }
  const [x, y] = iso(s.a * 0.6 + 14, -18);
  bucket(ctx, x, y, 7);
}

export function drawSty(ctx: Ctx2D, w: number, h: number, rand: Rng, s: StySpec): void {
  const { a, b } = s;
  const pen: Pen = { u0: -3, v0: -22, u1: a + 17, v1: 0 };
  const top = s.h + s.rise + 3;
  const iso = fitted(w, h, [[pen.u0, pen.v0, 0], [pen.u1, pen.v0, 0], [pen.u1, 0, 0], [0, b, top], [a, b, top], [a, 0, top]], { dy: 1 });
  penGround(ctx, iso, pen, s.mud, rand, { puddles: s.puddles, straw: s.straw });
  boxShadow(ctx, iso, 0, 0, a, b, s.h + s.rise * 0.5, 0.3);
  fencePen(ctx, iso, pen, s.fence, 'far', [{ side: 'v1', from: 0, to: a }]);
  paintHall(ctx, iso, {
    u: 0,
    v: 0,
    a,
    b,
    h: s.h,
    axis: 'v',
    roof: s.mono ? monoShape(a, s.h, s.rise, 2.4, true) : gableShape(a, s.h, s.rise, 2.4),
    roofStyle: s.roof,
    oh: 2.4,
    left: s.wall,
    right: s.wall,
    leftDetail: () => {
      cornerBoards(ctx, b, s.h, s.trim, 1.4);
      eaveShade(ctx, b, s.h, 4);
    },
    rightDetail: () => {
      cornerBoards(ctx, a, s.h, s.trim, 1.4);
      eaveShade(ctx, a, s.h, 4);
      doorway(ctx, s, a);
    },
  }, rand);
  extra(ctx, iso, s);
  const herd = [...s.pigs].sort((p, q) => q[0] + q[1] - (p[0] + p[1]));
  for (const [u, v, coat, dir, scale, lying] of herd) {
    const [x, y] = iso(u, v);
    pig(ctx, x, y, scale, coat, dir, lying ?? false);
  }
  fencePen(ctx, iso, pen, s.fence, 'near');
  for (const [u, v] of [[a + 19, -5], [-5, -9], [a * 0.5, -24]] as const) {
    const [x, y] = iso(u, v);
    tuft(ctx, x, y, 4, '#6f8f45', rand);
  }
}
