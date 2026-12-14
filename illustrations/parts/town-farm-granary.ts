import { rgba } from '../kit/colors';
import { shape, softBlob } from '../kit/draw';
import { lerp2 } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { boxFootprint, tuft } from './settle-geom';
import type { Iso } from './settle-geom';
import { cornerBoards, eaveShade, louvre, openingAt, plankDoor } from './town-farm';
import type { WallStyle } from './town-farm';
import { barrel, beam, logEnds, sack } from './town-farm-props';
import { gableShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { staddle } from './town-farm-round';
import { boxShadow, centered, paintHall, softPoly } from './town-farm-shell';

/** A granary: a timber store raised on staddle stones, with a ladder up to the door in its gable end. */
export interface GranarySpec {
  a: number;
  b: number;
  h: number;
  rise: number;
  /** Height of the floor above the ground. */
  z0: number;
  left: WallStyle;
  right: WallStyle;
  roof: RoofStyle;
  trim: string;
  wood: string;
  stone: string;
  extra: 'sacks' | 'barrel' | 'logs' | 'none';
}

const OH = 3.2;

function stones(ctx: Ctx2D, iso: Iso, s: GranarySpec): void {
  const spots: Vec2[] = [];
  for (const u of [0, s.a / 2, s.a]) for (const v of [0, s.b / 3, (s.b * 2) / 3, s.b]) if (u === 0 || u === s.a || v === 0 || v === s.b) spots.push([u, v]);
  spots.sort((p, q) => q[0] + q[1] - (p[0] + p[1]));
  for (const [u, v] of spots) {
    const [x, y] = iso(u, v, 0);
    staddle(ctx, x, y, s.z0, 4.3, s.stone);
  }
}

function ladder(ctx: Ctx2D, iso: Iso, u: number, z0: number, wood: string): void {
  const rail = (du: number): [Vec2, Vec2] => [iso(u + du, -13, 0), iso(u + du, -0.8, z0 + 2.4)];
  const [lf, lt] = rail(-2.3);
  const [rf, rt] = rail(2.3);
  beam(ctx, lf, lt, wood, 1.3);
  beam(ctx, rf, rt, wood, 1.3);
  for (let k = 1; k < 8; k++) shape(ctx, [lerp2(lf, lt, k / 8), lerp2(rf, rt, k / 8)], { stroke: wood, width: 1.1, closed: false });
}

function sill(ctx: Ctx2D, len: number): void {
  ctx.fillStyle = rgba('#2a2015', 0.55);
  ctx.fillRect(0, 0, len, 1.7);
  ctx.fillStyle = rgba('#ffffff', 0.12);
  ctx.fillRect(0, 1.7, len, 0.6);
}

function extras(ctx: Ctx2D, iso: Iso, s: GranarySpec, rand: Rng): void {
  const [x, y] = iso(s.a / 2 + 6.5, -9.5, 0);
  if (s.extra === 'sacks') {
    sack(ctx, x, y, 9);
    sack(ctx, x + 8, y + 1.5, 9);
    sack(ctx, x + 3.5, y - 3.5, 8.4);
  } else if (s.extra === 'barrel') {
    barrel(ctx, x + 1, y, 5, 8.4);
    barrel(ctx, x + 10, y + 2, 4.4, 7.4);
  } else if (s.extra === 'logs') {
    logEnds(ctx, x + 4, y + 2, 4, 2, 2.6, rand);
  }
}

export function drawGranary(ctx: Ctx2D, w: number, h: number, rand: Rng, s: GranarySpec): void {
  const { a, b, z0 } = s;
  const iso = centered(w, h, a, b, (a / 2 + b + OH) / 2 + z0 + s.h + s.rise, { bottom: 12 });
  boxShadow(ctx, iso, 0, 0, a, b, z0 + s.h * 0.8, 0.26);
  const [gx, gy] = iso(a / 2, b / 2);
  softBlob(ctx, gx, gy + 3, a * 0.9, a * 0.4, '#7a5a30', 0.3);
  softPoly(ctx, boxFootprint(iso, 0.5, 0.5, a - 1, b - 1), 0.5);
  stones(ctx, iso, s);
  paintHall(ctx, iso, {
    u: 0,
    v: 0,
    a,
    b,
    h: s.h,
    z0,
    axis: 'v',
    roof: gableShape(a, s.h, s.rise, OH),
    roofStyle: s.roof,
    oh: OH,
    left: s.left,
    right: s.right,
    leftDetail: () => {
      cornerBoards(ctx, b, s.h, s.trim);
      eaveShade(ctx, b, s.h);
      sill(ctx, b);
      for (const f of [0.22, 0.5, 0.78]) louvre(ctx, b * f - 2.2, s.h * 0.46, 4.4, 6.4, s.trim);
    },
    rightDetail: () => {
      cornerBoards(ctx, a, s.h, s.trim);
      eaveShade(ctx, a, s.h);
      sill(ctx, a);
      ctx.fillStyle = s.trim;
      ctx.fillRect(a / 2 - 4.7, 0, 9.4, 14.2);
      plankDoor(ctx, a / 2 - 3.8, 0, 7.6, 13.2, s.wood);
      openingAt(ctx, a / 2 - 2.2, s.h + 2.4, 4.4, s.rise * 0.34, s.trim);
    },
  }, rand);
  ladder(ctx, iso, a / 2, z0, '#8a6a45');
  extras(ctx, iso, s, rand);
  for (const [u, v] of [[a + 4, -4], [-5, b * 0.85]] as const) {
    const [x, y] = iso(u, v);
    tuft(ctx, x, y, 4.4, '#6f8f45', rand);
  }
}
