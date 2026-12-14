import type { Rng, Vec2 } from '../kit/types';
import type { HouseSpec } from './town-houses';
import type { FaceSpec, WindowStyle } from './town-houses-details';
import { barrel, crate, dirt, dormer, plants, porch, shrub, woodpile } from './town-houses-extras';
import type { Extra } from './town-houses-extras';
import { faceAt } from './town-houses-geom';
import type { Side } from './town-houses-geom';
import { paintIvy } from './town-houses-props';
import type { RoofMat, RoofSpec } from './town-houses-roofs';
import type { ChimneySpec, VolumeSpec } from './town-houses-volume';
import type { WallStyle } from './town-houses-walls';

/**
 * A house with one long gable-roofed block, described from the point of view of its main wall.
 * `front` is the long wall (right face for a ridge along `u`, left face for a ridge along `v`), `gable` the end wall.
 * Positions are `x` along the front wall measured from its left end on screen and `o` for the distance out of a wall.
 */

export interface Lean {
  side: 'front' | 'gable';
  x: number;
  w: number;
  d: number;
  h: number;
  rise: number;
  wall?: WallStyle;
  roof?: RoofMat;
  /** Wall parallel to the house wall, and the short end wall. */
  outer?: FaceSpec;
  end?: FaceSpec;
}

export type Prop =
  | { k: 'barrel'; f: 'front' | 'gable'; x: number; o: number; wood?: string; size?: number }
  | { k: 'crate'; f: 'front' | 'gable'; x: number; o: number; wood?: string; size?: number }
  | { k: 'wood'; f: 'front' | 'gable'; x: number; o?: number; len?: number; rows?: number }
  | { k: 'plants'; f: 'front' | 'gable'; x: number; o: number; n?: number; spread?: number; colors?: readonly string[] }
  | { k: 'shrub'; f: 'front' | 'gable'; x: number; o: number; r?: number; color?: string };

export interface GableSpec {
  ridge: 'u' | 'v';
  len: number;
  span: number;
  h: number;
  rise: number;
  wall: WallStyle;
  roof: RoofMat;
  shape?: 'gable' | 'hip';
  eave?: number;
  rake?: number;
  sag?: number;
  front?: FaceSpec;
  gable?: FaceSpec;
  /** `x`, `y` locate a stack on the roof (`y` defaults to the ridge); `side: 'gable'` puts it against the end wall. */
  chimneys?: ReadonlyArray<Omit<ChimneySpec, 'u' | 'v'> & { x: number; y?: number; side?: 'roof' | 'gable'; top?: number }>;
  leans?: readonly Lean[];
  porch?: { x: number; w: number; d: number; h: number; rise?: number; roof: RoofMat; wood?: string };
  dormers?: ReadonlyArray<{ x: number; w?: number; dh?: number; dr?: number; t?: number; wall?: WallStyle; roof?: RoofMat; win?: WindowStyle }>;
  props?: readonly Prop[];
  /** Ground patch before the door. */
  yard?: { x: number; o: number; rx: number; ry: number; color?: string; alpha?: number };
  ivy?: { f: 'front' | 'gable'; from: number; to: number; reach?: number };
  cut?: { front?: readonly Vec2[]; gable?: readonly Vec2[] };
  /** Which face is painted over the roof (stepped gables). */
  over?: 'front' | 'gable';
  extras?: readonly Extra[];
  lean?: number;
}

export function gableHouse(g: GableSpec): HouseSpec {
  const alongU = g.ridge === 'u';
  const a = alongU ? g.len : g.span;
  const b = alongU ? g.span : g.len;
  const frontSide: Side = alongU ? 'right' : 'left';
  const gableSide: Side = alongU ? 'left' : 'right';
  const sideOf = (f: 'front' | 'gable'): Side => (f === 'front' ? frontSide : gableSide);
  const main = faceAt(frontSide, 0, 0, b);
  const roof: RoofSpec = { shape: g.shape ?? 'gable', ridge: g.ridge, rise: g.rise, mat: g.roof, eave: g.eave, rake: g.rake, sag: g.sag };
  const ivy = g.ivy;
  const volumes: VolumeSpec[] = [
    {
      u0: 0,
      v0: 0,
      a,
      b,
      h: g.h,
      wall: g.wall,
      roof,
      ...(alongU ? { right: g.front, left: g.gable } : { left: g.front, right: g.gable }),
      cut: g.cut ? (alongU ? { right: g.cut.front, left: g.cut.gable } : { left: g.cut.front, right: g.cut.gable }) : undefined,
      front: g.over ? sideOf(g.over) : undefined,
      overlay: ivy ? (ctx, left, right, rand: Rng) => paintIvy(ctx, sideOf(ivy.f) === 'left' ? left : right, ivy.from, ivy.to, ivy.reach ?? 0.8, rand) : undefined,
    },
  ];
  for (const l of g.leans ?? []) {
    const side = sideOf(l.side);
    const lroof: RoofMat = l.roof ?? g.roof;
    const wall = l.wall ?? g.wall;
    if (side === 'right') {
      volumes.push({ u0: l.x, v0: -l.d, a: l.w, b: l.d, h: l.h, wall, roof: { shape: 'shed', ridge: 'u', rise: l.rise, mat: lroof, eave: 2, rake: 1.5 }, right: l.outer, left: l.end });
    } else {
      volumes.push({ u0: -l.d, v0: b - l.x - l.w, a: l.d, b: l.w, h: l.h, wall, roof: { shape: 'shed', ridge: 'v', rise: l.rise, mat: lroof, eave: 2, rake: 1.5 }, left: l.outer, right: l.end });
    }
  }
  const chimneys: NonNullable<HouseSpec['chimneys']>[number][] = (g.chimneys ?? []).map((c) => {
    const { x, y, side, top, ...rest } = c;
    if (side === 'gable') {
      const out = (gableSide === 'left' ? (rest.a ?? 7) : (rest.b ?? 7)) / 2 + 0.6;
      const [u, v] = faceAt(gableSide, 0, 0, b)(x, 0, out);
      return { ...rest, u, v, on: 0, ground: { z: 0, top: top ?? g.h + g.rise + 3 } };
    }
    const [u, v] = main(x, 0, -(y ?? g.span / 2));
    return { ...rest, u, v, on: 0 };
  });
  const extras: Extra[] = [];
  if (g.yard) {
    const [u, v] = main(g.yard.x, 0, g.yard.o);
    extras.push(dirt(u, v, g.yard.rx, g.yard.ry, g.yard.color, g.yard.alpha));
  }
  if (g.porch) {
    const { x, ...pp } = g.porch;
    extras.push(porch({ side: frontSide, at: alongU ? x : b - x, ...pp }));
  }
  for (const d of g.dormers ?? []) {
    extras.push(dormer({ at: alongU ? d.x : b - d.x, w: d.w, dh: d.dh, dr: d.dr, t: d.t, wall: d.wall ?? g.wall, roof: d.roof ?? g.roof, win: d.win }));
  }
  for (const p of g.props ?? []) {
    const side = sideOf(p.f);
    const at = faceAt(side, 0, 0, b);
    if (p.k === 'wood') {
      if (side !== 'left') continue;
      const len = p.len ?? 12;
      const [u, v] = at(p.x, 0, (p.o ?? 1.5) + 6);
      extras.push(woodpile(u, v - len / 2, len, p.rows ?? 3));
      continue;
    }
    const [u, v] = at(p.x, 0, p.o);
    if (p.k === 'barrel') extras.push(barrel(u, v, p.wood, p.size));
    else if (p.k === 'crate') extras.push(crate(u, v, p.wood, p.size));
    else if (p.k === 'plants') extras.push(plants(u, v, p.n, p.spread, p.colors));
    else extras.push(shrub(u, v, p.r, p.color));
  }
  extras.push(...(g.extras ?? []));
  return { volumes, chimneys, extras, lean: g.lean };
}
