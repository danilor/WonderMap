import { shape, softBlob } from '../kit/draw';
import { mix } from '../kit/colors';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { paintOpenings } from './town-houses-details';
import type { FaceSpec } from './town-houses-details';
import { INK, makeWall } from './town-houses-geom';
import type { Iso, Rig, Wall } from './town-houses-geom';
import { paintRoof, roofHeight, roofReach } from './town-houses-roofs';
import type { Rect, RoofSpec } from './town-houses-roofs';
import { BRICKS, outlineWall, paintWall } from './town-houses-walls';
import type { WallStyle } from './town-houses-walls';

/** Blocks of a house: walls with openings, a roof on top, chimneys with smoke. */

export interface VolumeSpec extends Rect {
  z0?: number;
  /** Height of the walls. */
  h: number;
  wall: WallStyle;
  roof?: RoofSpec;
  left?: FaceSpec;
  right?: FaceSpec;
  /** Replaces the silhouette of a face (local coordinates), e.g. for a broken wall or a stepped gable. */
  cut?: { left?: readonly Vec2[]; right?: readonly Vec2[] };
  /** This face is painted over the roof, like a gable wall that rises above the slope. */
  front?: 'left' | 'right';
  /** Height of the ground shadow; defaults to the volume's own height when it stands on the ground. */
  shadow?: number | false;
  /** A storey above overhangs this one and shades its wall tops. */
  overhang?: boolean;
  /** Extra painting over the walls (ivy, stains, ...), before the roof. */
  overlay?: (ctx: Ctx2D, left: Wall, right: Wall, rand: Rng) => void;
  /** Paints the roof instead of the default one; `roof` still describes its shape for sizing and outlines. */
  roofPaint?: (ctx: Ctx2D, iso: Iso, rand: Rng) => void;
}

export interface VolumeRef {
  rect: Rect;
  zt: number;
  roof?: RoofSpec;
  top: number;
  height(u: number, v: number): number;
}

const rectOf = (len: number, h: number): Vec2[] => [[0, 0], [len, 0], [len, h], [0, h]];
const gableOf = (len: number, h: number, rise: number): Vec2[] => [[0, 0], [len, 0], [len, h], [len / 2, h + rise], [0, h]];

function outlines(s: VolumeSpec): { left: readonly Vec2[]; right: readonly Vec2[] } {
  const { a, b, h, roof } = s;
  let left: readonly Vec2[] = rectOf(b, h);
  let right: readonly Vec2[] = rectOf(a, h);
  if (roof?.shape === 'gable') {
    if (roof.ridge === 'u') left = gableOf(b, h, roof.rise);
    else right = gableOf(a, h, roof.rise);
  } else if (roof?.shape === 'shed') {
    if (roof.ridge === 'u') left = [[0, 0], [b, 0], [b, h], [0, h + roof.rise]];
    else right = [[0, 0], [a, 0], [a, h + roof.rise], [0, h]];
  }
  return { left: s.cut?.left ?? left, right: s.cut?.right ?? right };
}

function cellsOf(face: FaceSpec | undefined, len: number): number {
  if (face?.cells) return face.cells;
  const rows = (face?.bays ?? '').split('/').map((r) => r.length);
  return Math.max(2, Math.max(...rows, Math.round(len / 14)));
}

/** A block whose bottom edge may follow a slope (chimney stacks standing on a roof). */
export function paintPrism(ctx: Ctx2D, iso: Iso, r: Rect, bottom: (u: number, v: number) => number, ztop: number, style: WallStyle, rand: Rng, topColor?: string): void {
  const { u0, v0, a, b } = r;
  const n = 6;
  const lb = Array.from({ length: n + 1 }, (_, i) => bottom(u0, v0 + b - (b * i) / n));
  const rb = Array.from({ length: n + 1 }, (_, i) => bottom(u0 + (a * i) / n, v0));
  const zmin = Math.min(...lb, ...rb) - 0.4;
  const th = ztop - zmin;
  const lo: Vec2[] = [...lb.map((z, i): Vec2 => [(b * i) / n, z - zmin]), [b, th], [0, th]];
  const ro: Vec2[] = [...rb.map((z, i): Vec2 => [(a * i) / n, z - zmin]), [a, th], [0, th]];
  const left = makeWall(iso, 'left', u0, v0, a, b, zmin, th);
  const right = makeWall(iso, 'right', u0, v0, a, b, zmin, th);
  const cells = Math.max(1, Math.round(Math.max(a, b) / 9));
  paintWall(ctx, left, lo, style, rand.fork(1), { cells });
  paintWall(ctx, right, ro, style, rand.fork(2), { cells });
  outlineWall(ctx, left, lo);
  outlineWall(ctx, right, ro);
  const corner = (u: number, v: number) => iso(u, v, ztop);
  shape(ctx, [corner(u0, v0), corner(u0 + a, v0), corner(u0 + a, v0 + b), corner(u0, v0 + b)], {
    fill: topColor ?? mix(style.color, '#fff4d8', 0.3),
    stroke: INK,
    width: 1,
  });
}

/** Adds a block of a house to the rig and returns what attachments need to know about its roof. */
export function addVolume(rig: Rig, spec: VolumeSpec, rand: Rng): VolumeRef {
  const { u0, v0, a, b, h, roof } = spec;
  const z0 = spec.z0 ?? 0;
  const zt = z0 + h;
  const rect: Rect = { u0, v0, a, b };
  const top = zt + (roof?.rise ?? 0);
  const out = outlines(spec);
  const gable = roof?.shape === 'gable' ? (roof.ridge === 'u' ? 'left' : 'right') : undefined;
  const foot = { u0, u1: u0 + a, v0, v1: v0 + b, z0, z1: top };
  rig.add({
    box: foot,
    reach: roof ? (iso) => roofReach(rect, zt, roof).map((p) => iso(p[0], p[1], p[2])) : undefined,
    paint(ctx, iso) {
      const left = makeWall(iso, 'left', u0, v0, a, b, z0, h);
      const right = makeWall(iso, 'right', u0, v0, a, b, z0, h);
      const faces = [[left, spec.left, out.left], [right, spec.right, out.right]] as const;
      const paintFaceOf = ([wall, face, outline]: (typeof faces)[number]): void => {
        const rnd = rand.fork(wall.side);
        const isGable = wall.side === gable;
        paintWall(ctx, wall, outline, spec.wall, rnd, {
          cells: cellsOf(face, wall.len),
          eave: spec.overhang ? 6 : roof && !isGable ? 4 : 0,
          rake: isGable && wall.side !== spec.front,
        });
        if (face) paintOpenings(ctx, wall, face, rnd.fork('open'), isGable && roof ? roof.rise : 0);
        outlineWall(ctx, wall, outline);
      };
      for (const f of faces) if (f[0].side !== spec.front) paintFaceOf(f);
      spec.overlay?.(ctx, left, right, rand.fork('overlay'));
      if (roof) (spec.roofPaint ?? ((c, i, r) => paintRoof(c, i, rect, zt, roof, r)))(ctx, iso, rand.fork('roof'));
      for (const f of faces) if (f[0].side === spec.front) paintFaceOf(f);
    },
  });
  const cast = spec.shadow ?? (z0 === 0 ? h + (roof?.rise ?? 0) * 0.55 : false);
  if (cast !== false) rig.shadow({ ...foot, z0: 0, z1: 0 }, cast);
  return { rect, zt, roof, top, height: roof ? roofHeight(rect, zt, roof) : () => zt };
}

/** Soft rising smoke that leans to the right. */
export function paintSmoke(ctx: Ctx2D, x: number, y: number, rand: Rng, puffs = 5, size = 3.6): void {
  for (let i = 0; i < puffs; i++) {
    const t = i / Math.max(1, puffs - 1);
    const r = size * (0.55 + 0.9 * t);
    const px = x + t * size * 3.1 + Math.sin(i * 1.7) * 1.1 + rand.range(-0.5, 0.5);
    const py = y - t * size * 4.9 - 1;
    softBlob(ctx, px, py, r * 1.15, r, mix('#fbf8f0', '#a9a6a4', t * 0.6), 0.7 - 0.36 * t);
  }
}

export interface ChimneySpec {
  /** Centre of the stack. */
  u: number;
  v: number;
  a?: number;
  b?: number;
  /** Height over the highest roof point under the stack. */
  above?: number;
  /** A stack that stands on the ground against a wall: its base height and absolute top. */
  ground?: { z: number; top: number };
  style?: WallStyle;
  smoke?: number;
}

/** A chimney stack with a cap, a dark flue and a wisp of smoke. */
export function addChimney(rig: Rig, vol: VolumeRef, spec: ChimneySpec, rand: Rng): void {
  const ca = spec.a ?? 7;
  const cb = spec.b ?? 7;
  const r: Rect = { u0: spec.u - ca / 2, v0: spec.v - cb / 2, a: ca, b: cb };
  const bottom = spec.ground ? () => spec.ground!.z : vol.height;
  const lows = [bottom(r.u0, r.v0), bottom(r.u0 + ca, r.v0), bottom(r.u0, r.v0 + cb), bottom(r.u0 + ca, r.v0 + cb)];
  const ztop = spec.ground ? spec.ground.top : Math.max(...lows) + (spec.above ?? 7);
  const style = spec.style ?? { kind: 'brick', color: BRICKS.red };
  const puffs = spec.smoke ?? 0;
  rig.add({
    box: { u0: r.u0 - 1, u1: r.u0 + ca + 1, v0: r.v0 - 1, v1: r.v0 + cb + 1, z0: Math.min(...lows), z1: ztop + 3 },
    reach: puffs ? (iso) => [[iso(spec.u, spec.v, ztop)[0] + 12, iso(spec.u, spec.v, ztop)[1] - 19]] : undefined,
    paint(ctx, iso) {
      const rnd = rand.fork('chimney');
      paintPrism(ctx, iso, r, bottom, ztop, style, rnd);
      const capRect: Rect = { u0: r.u0 - 0.9, v0: r.v0 - 0.9, a: ca + 1.8, b: cb + 1.8 };
      paintPrism(ctx, iso, capRect, () => ztop, ztop + 2.4, { kind: 'plaster', color: '#a8a296', wear: 0 }, rnd.fork('cap'), '#bdb6a6');
      const flue = (u: number, v: number) => iso(u, v, ztop + 2.4);
      shape(ctx, [flue(r.u0 + 1.2, r.v0 + 1.2), flue(r.u0 + ca - 1.2, r.v0 + 1.2), flue(r.u0 + ca - 1.2, r.v0 + cb - 1.2), flue(r.u0 + 1.2, r.v0 + cb - 1.2)], { fill: '#1b130c' });
      if (puffs) {
        const p = flue(spec.u, spec.v);
        paintSmoke(ctx, p[0], p[1], rnd.fork('smoke'), puffs);
      }
    },
  });
}
