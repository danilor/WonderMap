import { rgba } from '../kit/colors';
import { shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, ellipseFootprint, makeIso, shadowOf, tuft } from './settle-geom';
import { plankDoor, windowAt } from './town-farm';
import type { WallStyle } from './town-farm';
import { sack } from './town-farm-props';
import { monoShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { FLAT, archDoor, cap, drum, finial, ringPt, slit } from './town-farm-round';
import type { CapCover, Drum, Surface } from './town-farm-round';
import { paintHall, softPoly } from './town-farm-shell';

/** A grain silo: a round tower with a dome or cone, an arched door and optionally a lean-to shed. */
export interface SiloSpec {
  surface: Surface;
  color: string;
  /** Radius at the foot, height of the drum and how much narrower the top is (0 to 1). */
  r: number;
  h: number;
  taper: number;
  hoops?: readonly number[];
  cap: { cover: CapCover; color: string; dome: boolean; h: number; over: number };
  wood: string;
  frame: string;
  slits: number;
  extra: 'ladder' | 'chute' | 'sacks' | 'none';
  lean?: { a: number; b: number; h: number; wall: WallStyle; roof: RoofStyle };
}

function ladder(ctx: Ctx2D, x0: number, y0: number, x1: number, y1: number): void {
  for (const dx of [-1.9, 1.9]) {
    shape(ctx, [[x0 + dx, y0], [x1 + dx, y1]], { stroke: INK, width: 1.9, closed: false });
    shape(ctx, [[x0 + dx, y0], [x1 + dx, y1]], { stroke: '#7b7f84', width: 0.9, closed: false });
  }
  for (let i = 1; i < 14; i++) {
    const k = i / 14;
    const x = x0 + (x1 - x0) * k;
    const y = y0 + (y1 - y0) * k;
    shape(ctx, [[x - 1.9, y], [x + 1.9, y]], { stroke: '#4a4d52', width: 0.8, closed: false });
  }
}

/** A vertical wooden chute with a column of small hatches. */
function chute(ctx: Ctx2D, d: Drum, t: number, wood: string): void {
  const w = 4.6 * Math.sin(t * Math.PI);
  const top = d.h * 0.94;
  const [x, yb] = ringPt(d, 0, t);
  const yt = ringPt(d, top, t)[1];
  shape(ctx, [[x - w, yb], [x - w, yt], [x + w, yt], [x + w, yb]], { fill: rgba(wood, 0.8), stroke: INK, width: 0.8 });
  for (let z = 6; z < top - 2; z += 8.5) {
    const y = ringPt(d, z, t)[1];
    shape(ctx, [[x - w + 0.8, y], [x - w + 0.8, y - 6], [x + w - 0.8, y - 6], [x + w - 0.8, y]], { fill: rgba('#000000', 0.18), stroke: rgba(INK, 0.85), width: 0.5 });
  }
}

function paintLean(ctx: Ctx2D, cx: number, y0: number, R: number, s: NonNullable<SiloSpec['lean']>, wood: string, rand: Rng): void {
  const { a, b, h } = s;
  paintHall(ctx, makeIso(cx, y0), {
    u: -R - a,
    v: -b / 2,
    a,
    b,
    h,
    axis: 'v',
    roof: monoShape(a, h, 7, 2, true),
    roofStyle: s.roof,
    oh: 2,
    left: s.wall,
    right: s.wall,
    leftDetail: () => {
      plankDoor(ctx, b * 0.5 - 3.5, 0, 7, h * 0.8, wood);
      windowAt(ctx, b * 0.12, h * 0.4, 4.6, 5);
    },
  }, rand);
}

export function drawSilo(ctx: Ctx2D, w: number, h: number, rand: Rng, s: SiloSpec): void {
  const lean = s.lean;
  const cx = w / 2 + (lean ? 9 : 1);
  const y0 = h - (lean ? 26 : 14);
  const d: Drum = { x: cx, y: y0, r0: s.r, r1: s.r * (1 - s.taper), h: s.h, color: s.color, surface: s.surface, hoops: s.hoops };
  softPoly(ctx, shadowOf(ellipseFootprint(cx, y0, s.r * 1.04, s.r * FLAT * 1.05, 14), s.h * 0.85, 0.5), 0.3);
  softBlob(ctx, cx + 2, y0 + 3, s.r * 1.55, s.r * 0.62, '#7a5a30', 0.36);
  drum(ctx, d, rand);
  for (let i = 0; i < s.slits; i++) {
    const t = [0.3, 0.62, 0.4, 0.7][i % 4]!;
    const [x, y] = ringPt(d, s.h * (0.3 + (0.55 * i) / Math.max(1, s.slits)), t);
    slit(ctx, x, y, 2.4 * Math.sin(t * Math.PI), 6, s.frame);
  }
  if (s.extra === 'chute') chute(ctx, d, 0.7, s.wood);
  if (s.extra === 'ladder') {
    const [x0, ya] = ringPt(d, 0, 0.74);
    const [x1, yb] = ringPt(d, s.h * 0.95, 0.74);
    ladder(ctx, x0, ya, x1, yb);
  }
  if (lean) {
    paintLean(ctx, cx, y0, s.r / 1.2247, lean, s.wood, rand);
  } else {
    const [dx, dy] = ringPt(d, 0, 0.45);
    archDoor(ctx, dx, dy + 0.4, 8, 13, s.wood, s.frame);
  }
  if (s.extra === 'sacks') {
    const [x, y] = ringPt(d, 0, 0.7);
    sack(ctx, x + 3, y + 3, 8);
    sack(ctx, x + 10, y + 1.5, 7);
  }
  const c = s.cap;
  cap(ctx, { x: cx, y: y0 - s.h, r: d.r1 + c.over, h: c.h, color: c.color, cover: c.cover }, c.dome, rand);
  finial(ctx, cx, y0 - s.h - c.h + 1, c.dome ? 7 : 6, '#c9b27a');
  for (const [tx, ty] of [[cx - s.r - 5, y0 + 2], [cx + s.r + 3, y0 + 4], [cx + s.r * 0.6, y0 + s.r * 0.65]] as const) tuft(ctx, tx, ty, 4, '#6f8f45', rand);
}
