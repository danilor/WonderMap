import { shades, shape } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { paintOpenings } from './town-houses-details';
import type { WindowStyle } from './town-houses-details';
import { INK, makeWall } from './town-houses-geom';
import type { V3, Wall } from './town-houses-geom';
import type { HouseKit } from './town-houses';
import { addProp, addWoodpile, paintBarrel, paintBush, paintCrate, paintIvy, paintPlants } from './town-houses-props';
import { paintFace } from './town-houses-roofs';
import type { RoofMat } from './town-houses-roofs';
import { groundPatch } from './settle-geom';
import { paintPrism } from './town-houses-volume';
import { outlineWall, paintWall } from './town-houses-walls';
import type { WallStyle } from './town-houses-walls';

/** Things that are added to a house: porches, dormers, low walls and hedges, props and ground patches. */

export type Extra = (kit: HouseKit) => void;

export interface BlockSpec {
  u0: number;
  v0: number;
  a: number;
  b: number;
  z0?: number;
  h: number;
  wall: WallStyle;
  /** Colour of the flat top. */
  top?: string;
  /** Scatter leaves on the top (hedges). */
  leaves?: readonly string[];
  /** Cast a ground shadow. */
  shadow?: boolean;
}

/** A plain low block: garden wall, hedge, step, well curb. */
export function block(spec: BlockSpec): Extra {
  return ({ rig, rand }) => {
    const z0 = spec.z0 ?? 0;
    const zt = z0 + spec.h;
    const r = { u0: spec.u0, v0: spec.v0, a: spec.a, b: spec.b };
    rig.add({
      box: { u0: r.u0, u1: r.u0 + r.a, v0: r.v0, v1: r.v0 + r.b, z0, z1: zt },
      paint(ctx, iso) {
        const rnd = rand.fork(`block${r.u0}${r.v0}`);
        paintPrism(ctx, iso, r, () => z0, zt, spec.wall, rnd, spec.top);
        const leaves = spec.leaves;
        if (leaves) {
          for (let i = 0; i < Math.round((r.a * r.b) / 5); i++) {
            const p = iso(r.u0 + rnd.range(1, r.a - 1), r.v0 + rnd.range(1, r.b - 1), zt);
            ctx.fillStyle = rnd.pick(leaves);
            ctx.beginPath();
            ctx.ellipse(p[0], p[1], rnd.range(1.1, 1.9), rnd.range(0.7, 1.2), 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
    });
    if (spec.shadow !== false && z0 === 0) rig.shadow({ u0: r.u0, u1: r.u0 + r.a, v0: r.v0, v1: r.v0 + r.b, z0: 0, z1: 0 }, spec.h);
  };
}

export interface PorchSpec {
  side: 'left' | 'right';
  /** Centre along the wall: world `u` on the right face, world `v` on the left face. */
  at: number;
  w: number;
  /** How far the porch reaches out of the wall. */
  d: number;
  /** Height of the front eave. */
  h: number;
  /** How much the roof climbs towards the wall. */
  rise?: number;
  roof: RoofMat;
  wood?: string;
  /** Block (volume) index the porch is attached to. */
  on?: number;
}

/** A small roofed entrance on posts. */
export function porch(spec: PorchSpec): Extra {
  return ({ rig, rand, vols }) => {
    const { u0, v0 } = vols[spec.on ?? 0]!.rect;
    const right = spec.side === 'right';
    const rise = spec.rise ?? 6;
    const { w, d, h } = spec;
    const sl = spec.at - w / 2;
    const sr = spec.at + w / 2;
    const P = (s: number, dep: number, z: number): V3 => (right ? [s, v0 - dep, z] : [u0 - dep, s, z]);
    const rectAt = (s0: number, s1: number, d0: number, d1: number) =>
      right ? { u0: s0, v0: v0 - d1, a: s1 - s0, b: d1 - d0 } : { u0: u0 - d1, v0: s0, a: d1 - d0, b: s1 - s0 };
    const wood: WallStyle = { kind: 'planks', color: spec.wood ?? '#7a5a3a', wear: 0.1 };
    const floor: WallStyle = { kind: 'stone', color: '#b7ae9c', wear: 0 };
    rig.add({
      box: right
        ? { u0: sl - 2, u1: sr + 2, v0: v0 - d - 2, v1: v0, z0: 0, z1: h + rise }
        : { u0: u0 - d - 2, u1: u0, v0: sl - 2, v1: sr + 2, z0: 0, z1: h + rise },
      paint(ctx, iso) {
        const rnd = rand.fork('porch');
        paintPrism(ctx, iso, rectAt(sl - 1, sr + 1, 0, d + 1.5), () => 0, 1.8, floor, rnd.fork(1), '#c9c0ac');
        for (const [i, s] of [sl + 0.4, sr - 2.4].entries()) paintPrism(ctx, iso, rectAt(s, s + 2, d - 2.4, d - 0.4), () => 1.8, h, wood, rnd.fork(2 + i));
        paintPrism(ctx, iso, rectAt(sl, sr, d - 2.4, d - 0.4), () => h - 2.4, h, wood, rnd.fork(5));
        paintFace(ctx, iso, [P(sl - 2, d + 2, h), P(sr + 2, d + 2, h), P(sr + 2, 0, h + rise), P(sl - 2, 0, h + rise)], spec.roof, rnd.fork(6), { lit: !right });
      },
    });
    rig.shadow(right ? { u0: sl, u1: sr, v0: v0 - d, v1: v0, z0: 0, z1: 0 } : { u0: u0 - d, u1: u0, v0: sl, v1: sr, z0: 0, z1: 0 }, h * 0.5);
  };
}

export interface DormerSpec {
  /** Centre along the ridge: world `u` for a ridge along `u`, world `v` otherwise. */
  at: number;
  w?: number;
  /** Height of the dormer's wall. */
  dh?: number;
  /** Rise of the dormer's own gable. */
  dr?: number;
  /** Distance of the dormer's front from the near eave, measured across the plan. */
  t?: number;
  wall: WallStyle;
  roof: RoofMat;
  win?: WindowStyle;
  on?: number;
}

/** A gabled dormer window on the near slope of a gable roof. */
export function dormer(spec: DormerSpec): Extra {
  return ({ rig, rand, vols }) => {
    const vol = vols[spec.on ?? 0]!;
    const roof = vol.roof;
    if (!roof) return;
    const alongU = roof.ridge === 'u';
    const { rect } = vol;
    const half = (alongU ? rect.b : rect.a) / 2;
    const m = roof.rise / half;
    const w = spec.w ?? 13;
    const dh = spec.dh ?? 10;
    const dr = spec.dr ?? w * 0.55;
    const tf = (alongU ? rect.v0 : rect.u0) + (spec.t ?? 4);
    const zb = vol.zt + m * (spec.t ?? 4);
    const sc = spec.at;
    const ze = zb + dh - 0.8;
    const zr = zb + dh + dr;
    const W = (s: number, t: number, z: number): V3 => (alongU ? [s, t, z] : [t, s, z]);
    const reach = (zr - zb) / m;
    rig.add({
      box: alongU
        ? { u0: sc - w / 2 - 2, u1: sc + w / 2 + 2, v0: tf - 2, v1: tf + reach + 1, z0: zb, z1: zr + 1 }
        : { u0: tf - 2, u1: tf + reach + 1, v0: sc - w / 2 - 2, v1: sc + w / 2 + 2, z0: zb, z1: zr + 1 },
      paint(ctx, iso) {
        const rnd = rand.fork(`dormer${sc}`);
        const tone = shades(spec.wall.color);
        const P = (s: number, t: number, z: number) => iso(...W(s, t, z));
        shape(ctx, [P(sc - w / 2, tf, zb), P(sc - w / 2, tf, zb + dh), P(sc - w / 2, tf + dh / m, zb + dh)], { fill: alongU ? tone.light : tone.shade, stroke: INK, width: 1 });
        const wall = alongU ? makeWall(iso, 'right', sc - w / 2, tf, w, 1, zb, dh) : makeWall(iso, 'left', tf, sc - w / 2, 1, w, zb, dh);
        const outline: [number, number][] = [[0, 0], [w, 0], [w, dh], [w / 2, dh + dr], [0, dh]];
        paintWall(ctx, wall, outline, spec.wall, rnd.fork(1), { cells: 2 });
        paintOpenings(ctx, wall, { bays: 'w', win: { h: 6, ...spec.win } }, rnd.fork(2), 0);
        outlineWall(ctx, wall, outline);
        const pts = [W(sc - w / 2 - 1.3, tf - 1.6, ze), W(sc - w / 2 - 1.3, tf + (ze - zb) / m, ze), W(sc, tf + reach, zr), W(sc, tf - 1.6, zr)];
        paintFace(ctx, iso, pts, spec.roof, rnd.fork(3), { lit: alongU });
      },
    });
  };
}

/** Ground patch under the doorstep or the yard (painted under everything). */
export function dirt(u: number, v: number, rx: number, ry: number, color = '#7c5d34', alpha = 0.34): Extra {
  return ({ rig, rand }) => {
    const rnd = rand.fork(`dirt${u}${v}`);
    rig.under(
      (ctx, iso) => {
        const p = iso(u, v, 0);
        groundPatch(ctx, p[0], p[1], rx, ry, rnd.fork(1), color, alpha);
      },
      (iso) => {
        const p = iso(u, v, 0);
        return [[p[0] - rx, p[1] - ry], [p[0] + rx, p[1] + ry]];
      },
    );
  };
}

export const barrel = (u: number, v: number, wood?: string, size = 1): Extra => ({ rig, rand }) =>
  addProp(rig, u, v, 3.2 * size, 10 * size, rand.fork(`barrel${u}${v}`), (ctx, x, y, rnd) => paintBarrel(ctx, x, y, rnd, wood, size));

export const crate = (u: number, v: number, wood?: string, size = 1): Extra => ({ rig, rand }) =>
  addProp(rig, u, v, 3.4 * size, 9 * size, rand.fork(`crate${u}${v}`), (ctx, x, y, rnd) => paintCrate(ctx, x, y, rnd, wood, size));

export const woodpile = (u: number, v: number, len = 12, rows = 3): Extra => ({ rig, rand }) => addWoodpile(rig, u, v, len, rand, rows);

export const plants = (u: number, v: number, n = 4, spread = 6, colors?: readonly string[]): Extra => ({ rig, rand }) =>
  addProp(rig, u, v, spread * 0.5, 7, rand.fork(`plants${u}${v}`), (ctx, x, y, rnd) => paintPlants(ctx, x, y, rnd, n, spread, colors));

export const shrub = (u: number, v: number, r = 6, color = '#4f7d3a'): Extra => ({ rig, rand }) =>
  addProp(rig, u, v, r * 0.7, r * 1.4, rand.fork(`shrub${u}${v}`), (ctx, x, y, rnd) => paintBush(ctx, x, y, rnd, color, r));

/** Overlay for `VolumeSpec.overlay`: ivy that climbs a face. */
export function ivy(side: 'left' | 'right', from: number, to: number, reach = 0.8): (ctx: Ctx2D, left: Wall, right: Wall, rand: Rng) => void {
  return (ctx, left, right, rand) => paintIvy(ctx, side === 'left' ? left : right, from, to, reach, rand);
}
