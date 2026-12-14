import { rgba } from '../kit/colors';
import { shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, ellipseFootprint, shadowOf, tuft } from './settle-geom';
import { barrel, beam, hayHeap, sack } from './town-farm-props';
import { FLAT, archDoor, cap, drum, finial, radiusAt, ringPt, slit } from './town-farm-round';
import type { CapCover, Drum, Surface } from './town-farm-round';
import { paintSails } from './town-farm-sails';
import type { SailSpec } from './town-farm-sails';
import { softPoly } from './town-farm-shell';

/** A tower windmill: a tapered tower on a plinth with a cap that turns, a door, windows and sails on the cap's shaft. */
export interface MillSpec {
  surface: Surface;
  color: string;
  plinth: string;
  /** Radius at the foot, height of the tower including the plinth, and how much narrower its top is (0 to 1). */
  r: number;
  h: number;
  taper: number;
  hoops?: readonly number[];
  cap: { cover: CapCover; color: string; h: number; dome: boolean; over: number };
  sails: SailSpec;
  gallery: boolean;
  windows: number;
  tail: boolean;
  props: 'sacks' | 'barrels' | 'hay' | 'none';
}

const rev = <T>(a: readonly T[]): T[] => [...a].reverse();

function ringPts(d: Drum, r: number, z: number, back: boolean): Vec2[] {
  return Array.from({ length: 15 }, (_, i): Vec2 => {
    const a = (i / 14) * Math.PI;
    return [d.x - Math.cos(a) * r, d.y - z + (back ? -1 : 1) * Math.sin(a) * r * FLAT];
  });
}

/** One half of the gallery: a plank ring around the tower with a railing. The far half is painted before the tower. */
function galleryHalf(ctx: Ctx2D, d: Drum, z: number, wood: string, back: boolean): void {
  const r = radiusAt(d, z);
  const t = shades(wood);
  const outer = ringPts(d, r + 7, z, back);
  const inner = ringPts(d, r, z, back);
  shape(ctx, [...outer, ...rev(outer.map((p): Vec2 => [p[0], p[1] + 2.4]))], { fill: t.deep, stroke: INK, width: 0.9 });
  shape(ctx, [...outer, ...rev(inner)], { fill: t.base, stroke: INK, width: 0.9 });
  for (let i = 1; i < 14; i += 2) shape(ctx, [inner[i]!, outer[i]!], { stroke: rgba(t.deep, 0.6), width: 0.5, closed: false });
  const foot = ringPts(d, r + 6.2, z, back);
  const rail = ringPts(d, r + 6.2, z + 6, back);
  for (let i = 0; i < foot.length; i += 2) shape(ctx, [foot[i]!, rail[i]!], { stroke: INK, width: 1.6, closed: false });
  shape(ctx, rail, { stroke: INK, width: 2.2, closed: false });
  shape(ctx, rail, { stroke: t.light, width: 1, closed: false });
}

const WINDOWS: readonly (readonly [number, number])[] = [[0.3, 0.3], [0.5, 0.72], [0.8, 0.34]];

function windows(ctx: Ctx2D, d: Drum, n: number): void {
  WINDOWS.slice(0, n).forEach(([f, t], i) => {
    const [x, y] = ringPt(d, d.h * f, t);
    slit(ctx, x, y, 3.8 * Math.sin(t * Math.PI), 7.6, '#e3d9bf', i === 1);
  });
}

function props(ctx: Ctx2D, base: Drum, kind: MillSpec['props'], rand: Rng): void {
  const [x, y] = ringPt(base, 0, 0.78);
  if (kind === 'sacks') {
    sack(ctx, x, y + 5, 9);
    sack(ctx, x + 8, y + 6.5, 9);
    sack(ctx, x + 4, y + 1.5, 8.4);
  } else if (kind === 'barrels') {
    barrel(ctx, x + 2, y + 5, 5, 8);
    barrel(ctx, x + 12, y + 7, 4.4, 7.4);
  } else if (kind === 'hay') {
    hayHeap(ctx, x + 6, y + 5, 9, rand);
  }
}

/** The tail pole that turns the cap into the wind, reaching back and down to a post on the ground. */
function tailPole(ctx: Ctx2D, from: Vec2, to: Vec2, wood: string): void {
  beam(ctx, to, [to[0], to[1] - 9], '#6b4f30', 2.4);
  beam(ctx, from, [to[0], to[1] - 8], wood, 2.1);
}

export function drawWindmill(ctx: Ctx2D, w: number, h: number, rand: Rng, s: MillSpec): void {
  const sgn = s.sails.face === 'left' ? -1 : 1;
  const cx = w / 2;
  const y0 = h - 16;
  const plinthH = 6;
  const top = y0 - s.h;
  const base: Drum = { x: cx, y: y0, r0: s.r + 1.8, r1: s.r + 1.3, h: plinthH, color: s.plinth, surface: 'stone' };
  const d: Drum = { x: cx, y: y0 - plinthH + 0.5, r0: s.r, r1: s.r * (1 - s.taper), h: s.h - plinthH + 0.5, color: s.color, surface: s.surface, hoops: s.hoops };
  const rc = d.r1 + s.cap.over;
  const reach = rc + 3;
  const hub: Vec2 = [cx + sgn * K * reach, top - s.cap.h * 0.3 + reach / 2];
  const galleryZ = d.h * 0.62;
  softPoly(ctx, shadowOf(ellipseFootprint(cx, y0, s.r * 1.06, s.r * FLAT * 1.06, 16), s.h * 0.8, 0.55), 0.3);
  softBlob(ctx, cx + 2, y0 + 3, s.r * 1.8, s.r * 0.8, '#7a5a30', 0.36);
  if (s.tail) tailPole(ctx, [cx - sgn * K * rc * 0.5, top - s.cap.h * 0.25], [cx - sgn * K * 40, y0 - 20], s.sails.wood);
  if (s.gallery) galleryHalf(ctx, d, galleryZ, s.sails.wood, true);
  drum(ctx, base, rand);
  drum(ctx, d, rand);
  windows(ctx, d, s.windows);
  const [dx, dy] = ringPt(base, 0, 0.5);
  archDoor(ctx, dx, dy + 0.4, 10, 17.5, s.sails.wood, '#d9cfb4');
  if (s.gallery) galleryHalf(ctx, d, galleryZ, s.sails.wood, false);
  cap(ctx, { x: cx, y: top, r: rc, h: s.cap.h, color: s.cap.color, cover: s.cap.cover }, s.cap.dome, rand);
  finial(ctx, cx, top - s.cap.h + 1, 7, '#c9b27a');
  beam(ctx, [cx + sgn * K * rc * 0.2, top - s.cap.h * 0.3 + rc * 0.1], hub, s.sails.wood, 3.4);
  paintSails(ctx, hub, s.sails, rand);
  props(ctx, base, s.props, rand);
  for (const [tx, ty] of [[cx - s.r - 7, y0 + 4], [cx + s.r + 5, y0 + 2]] as const) tuft(ctx, tx, ty, 4.5, '#6f8f45', rand);
}
