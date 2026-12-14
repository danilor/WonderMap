import { rgba } from '../kit/colors';
import { lerp2 } from '../kit/math';
import { shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, tuft } from './settle-geom';
import type { Iso } from './settle-geom';
import { cornerBoards, eaveShade, plankDoor, windowAt } from './town-farm';
import type { WallStyle } from './town-farm';
import { barrel, beam, isoBlock, sack } from './town-farm-props';
import { gableShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { paintSails } from './town-farm-sails';
import type { SailSpec } from './town-farm-sails';
import { boxShadow, centered, paintHall } from './town-farm-shell';

/** A post mill: a timber body that turns on a post, with a trestle below, a tail pole behind and a ladder to the door. */
export interface PostSpec {
  wall: WallStyle;
  roof: RoofStyle;
  wood: string;
  stone: string;
  trim: string;
  sails: Omit<SailSpec, 'face'>;
  /** Width and length of the body, wall height and roof rise. */
  a: number;
  b: number;
  bh: number;
  rise: number;
  props: 'sacks' | 'barrels' | 'none';
}

interface Trestle {
  iso: Iso;
  /** Position of the post in the grid. */
  cu: number;
  cv: number;
  reach: number;
  /** Elevation of the body's floor. */
  z0: number;
  wood: string;
  stone: string;
}

/** One arm of the crosstree: its pier, the beam on top and the quarter bar that braces it against the post. */
function arm(ctx: Ctx2D, t: Trestle, du: number, dv: number): void {
  const eu = t.cu + du * t.reach;
  const ev = t.cv + dv * t.reach;
  const [x, y] = t.iso(eu - 2.5, ev - 2.5, 0);
  isoBlock(ctx, x, y, 5, 5, 3.6, t.stone);
  beam(ctx, t.iso(t.cu, t.cv, 4.4), t.iso(eu, ev, 4.4), t.wood, 2.2);
  beam(ctx, t.iso(eu, ev, 4.4), t.iso(t.cu, t.cv, t.z0 * 0.82), t.wood, 1.8);
}

function postShaft(ctx: Ctx2D, t: Trestle): void {
  const [x, y] = t.iso(t.cu, t.cv, 0);
  const top = t.iso(t.cu, t.cv, t.z0 + 2)[1];
  shape(ctx, [[x - 2.8, y], [x - 2.8, top], [x + 2.8, top], [x + 2.8, y]], { fill: t.wood, stroke: INK, width: 0.9 });
  shape(ctx, [[x - 1.7, y - 1], [x - 1.7, top + 1]], { stroke: rgba('#ffffff', 0.25), width: 0.9, closed: false });
}

function ladder(ctx: Ctx2D, iso: Iso, v: number, z0: number): void {
  const rail = (dv: number): [Vec2, Vec2] => [iso(-14, v + dv, 0), iso(-0.8, v + dv, z0 + 2)];
  const [lf, lt] = rail(-2.2);
  const [rf, rt] = rail(2.2);
  beam(ctx, lf, lt, '#8a6a45', 1.2);
  beam(ctx, rf, rt, '#8a6a45', 1.2);
  for (let k = 1; k < 8; k++) shape(ctx, [lerp2(lf, lt, k / 8), lerp2(rf, rt, k / 8)], { stroke: '#7a5a38', width: 1, closed: false });
}

export function drawPostMill(ctx: Ctx2D, w: number, h: number, rand: Rng, s: PostSpec): void {
  const { a, b, bh, rise } = s;
  const z0 = 19;
  const oh = 2.5;
  const top = (a / 2 + b + oh) / 2 + z0 + bh + rise;
  const iso = centered(w, h, a, b, top, { bottom: 14, shift: -((b - a) * K) / 2 });
  const t: Trestle = { iso, cu: a / 2, cv: b / 2, reach: 16, z0, wood: s.wood, stone: s.stone };
  const doorV = b * 0.7;
  boxShadow(ctx, iso, 0, 0, a, b, z0 + bh * 0.9, 0.28);
  const [gx, gy] = iso(t.cu, t.cv);
  softBlob(ctx, gx, gy, 32, 13, '#7a5a30', 0.34);
  beam(ctx, iso(t.cu, b, z0 + 6), iso(t.cu, b + 30, 0), s.wood, 2.2);
  beam(ctx, iso(t.cu - 3.4, b + 27, 4.6), iso(t.cu + 3.4, b + 27, 4.6), s.wood, 1.6);
  arm(ctx, t, 1, 0);
  arm(ctx, t, 0, 1);
  postShaft(ctx, t);
  arm(ctx, t, -1, 0);
  arm(ctx, t, 0, -1);
  const [sx, sy] = iso(-9, b * 0.36, 0);
  if (s.props === 'sacks') {
    sack(ctx, sx, sy, 8.6);
    sack(ctx, sx + 7, sy + 1.2, 8.6);
  } else if (s.props === 'barrels') {
    barrel(ctx, sx + 2, sy, 4.6, 7.6);
  }
  paintHall(ctx, iso, {
    u: 0,
    v: 0,
    a,
    b,
    h: bh,
    z0,
    axis: 'v',
    roof: gableShape(a, bh, rise, oh),
    roofStyle: s.roof,
    oh,
    left: s.wall,
    right: s.wall,
    leftDetail: () => {
      cornerBoards(ctx, b, bh, s.trim);
      eaveShade(ctx, b, bh);
      plankDoor(ctx, b - doorV - 3.6, 0, 7.2, 15, s.sails.wood);
      windowAt(ctx, b * 0.18, bh * 0.45, 5, 6, { trim: s.trim, glow: '#d8b062' });
    },
    rightDetail: () => {
      cornerBoards(ctx, a, bh, s.trim);
      eaveShade(ctx, a, bh);
    },
  }, rand);
  ladder(ctx, iso, doorV, z0);
  const hubZ = z0 + bh * 0.66;
  const hub = iso(a / 2, -4, hubZ);
  beam(ctx, iso(a / 2, 0.5, hubZ), hub, s.wood, 3);
  paintSails(ctx, hub, { ...s.sails, face: 'right' }, rand);
  for (const [u, v] of [[a + 4, -4], [-5, b * 0.9]] as const) {
    const [x, y] = iso(u, v);
    tuft(ctx, x, y, 4.4, '#6f8f45', rand);
  }
}
