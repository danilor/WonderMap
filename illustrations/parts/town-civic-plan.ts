import { darken } from '../kit/colors';
import { shape } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, leftFace, rightFace } from './settle-geom';
import type { Face, Iso } from './settle-geom';
import { faceCtx, paintFace, paintSlope, slope } from './town-civic';
import type { Box, ChimneySpec, FaceSpec, RoofGeo, RoofSpec, Volume, WallSpec } from './town-civic';
import { windowAt } from './town-civic-parts';
import type { WinOpts } from './town-civic-parts';

/**
 * Plans in facade coordinates: `x` runs along the street front to the right, `y` goes back from it.
 * The same plan can face the lit left side or the shaded right side of the dimetric grid.
 */

export type Orient = 'left' | 'right';

export interface PlanVolume {
  x: readonly [number, number];
  y: readonly [number, number];
  h: number;
  z?: number;
  wall: WallSpec;
  /** Ridge direction in plan terms: 'x' keeps the eaves toward the street, 'y' turns a gable toward it. */
  roof?: Omit<RoofSpec, 'ridge'> & { ridge?: 'x' | 'y' };
  /** The wall toward the viewer along the street and the wall at the visible end of the block. */
  front?: FaceSpec;
  end?: FaceSpec;
  chimneys?: ReadonlyArray<Omit<ChimneySpec, 'u' | 'v'> & { x: number; y: number }>;
  extras?: Volume['extras'];
  noShadow?: boolean;
}

export interface Frame {
  readonly orient: Orient;
  /** Ground point (u, v) of a plan point. */
  at(x: number, y: number): [number, number];
  box(x0: number, x1: number, y0: number, y1: number): Box;
  /** The grid axis a plan direction runs along. */
  axis(dir: 'x' | 'y'): 'u' | 'v';
  volume(p: PlanVolume): Volume;
  /** Wall plane parallel to the street front, seen from outside. */
  front(iso: Iso, x0: number, x1: number, y: number, z: number): Face;
  /** Wall plane at `x` facing the viewer's end; `lam(y)` converts a depth to the local coordinate. */
  end(iso: Iso, x: number, y0: number, y1: number, z: number): { face: Face; lam: (y: number) => number };
  /** The end of the block that shows its wall (`x0` when facing right, `x1` when facing left). */
  readonly visibleEnd: 0 | 1;
}

/** `width` is the facade length of the main block; it anchors the mirrored layout. */
export function frame(orient: Orient, width: number): Frame {
  const right = orient === 'right';
  const at = (x: number, y: number): [number, number] => (right ? [x, y] : [y, width - x]);
  const box = (x0: number, x1: number, y0: number, y1: number): Box => (right ? { u: x0, v: y0, a: x1 - x0, b: y1 - y0 } : { u: y0, v: width - x1, a: y1 - y0, b: x1 - x0 });
  const axis = (dir: 'x' | 'y'): 'u' | 'v' => ((dir === 'x') === right ? 'u' : 'v');
  const ridgeOf = (p: PlanVolume): 'u' | 'v' => axis(p.roof?.ridge ?? (p.x[1] - p.x[0] >= p.y[1] - p.y[0] ? 'x' : 'y'));
  return {
    orient,
    at,
    box,
    axis,
    visibleEnd: right ? 0 : 1,
    volume(p) {
      const vol: Volume = {
        ...box(p.x[0], p.x[1], p.y[0], p.y[1]),
        h: p.h,
        wall: p.wall,
        ...(p.z !== undefined && { z: p.z }),
        ...(p.roof && { roof: { ...p.roof, ridge: ridgeOf(p) } }),
        ...(p.front && (right ? { right: p.front } : { left: p.front })),
        ...(p.end && (right ? { left: p.end } : { right: p.end })),
        ...(p.chimneys && {
          chimneys: p.chimneys.map((c) => {
            const b = box(c.x, c.x + (c.w ?? 5), c.y, c.y + (c.d ?? 5));
            return { ...c, u: b.u, v: b.v, w: b.a, d: b.b };
          }),
        }),
        ...(p.extras && { extras: p.extras }),
        ...(p.noShadow && { noShadow: true }),
      };
      return vol;
    },
    front(iso, x0, x1, y, z) {
      return right ? rightFace(iso, x0, y, z) : leftFace(iso, y, width - x1, x1 - x0, z);
    },
    end(iso, x, y0, y1, z) {
      return right
        ? { face: leftFace(iso, x, y0, y1 - y0, z), lam: (y) => y1 - y }
        : { face: rightFace(iso, y0, width - x, z), lam: (y) => y - y0 };
    },
  };
}

export interface DormerSpec {
  x: number;
  w?: number;
  /** Wall height and rise of the little gable. */
  h?: number;
  rise?: number;
  /** Distance of the front wall behind the eaves. */
  inset?: number;
  wall: WallSpec;
  roof: RoofSpec;
  win?: WinOpts;
}

const OVER = 1.4;

function paintDormer(ctx: Ctx2D, iso: Iso, rand: Rng, fr: Frame, vol: PlanVolume, geo: RoofGeo, d: DormerSpec): void {
  const w = d.w ?? 12;
  const yF = vol.y[0] + (vol.roof?.over ?? 3) + (d.inset ?? 5);
  const x0 = d.x - w / 2;
  const x1 = d.x + w / 2;
  const facadeLit = fr.orient === 'left';
  const near = fr.visibleEnd === 0 ? x0 : x1;
  const outward = fr.visibleEnd === 0 ? -1 : 1;
  const zAt = (x: number, y: number): number => geo.zAt(...fr.at(x, y));
  const zb = zAt(d.x, yF) - 0.8;
  const zMax = Math.max(...Array.from({ length: 40 }, (_v, i) => zAt(d.x, yF + i * 3)));
  const fit = Math.min(1, (zMax - 1.5 - zb) / ((d.h ?? 9) + (d.rise ?? 6)));
  if (fit < 0.45) return;
  const hw = (d.h ?? 9) * fit;
  const rise = (d.rise ?? 6) * fit;
  const ze = zb + hw;
  const yHit = (z: number): number => {
    let y = yF;
    while (y < yF + 90 && zAt(d.x, y) < z) y += 0.5;
    return y;
  };
  const zE = ze - (OVER * rise) / (w / 2);
  const yB = yHit(ze);
  const p3 = (x: number, y: number, z: number): readonly [number, number, number] => [...fr.at(x, y), z];
  const win = d.win ?? {};

  const cheek = fr.end(iso, near, yF, yB, zb);
  paintFace(faceCtx(ctx, cheek.face, yB - yF, hw, !facadeLit, rand), [[cheek.lam(yF), 0], [cheek.lam(yF), hw], [cheek.lam(yB), hw]], d.wall, undefined);

  const eaveX = near + outward * OVER;
  const e0 = p3(eaveX, yF - OVER, zE);
  const slopeFace = slope(iso, e0, p3(eaveX, yHit(zE), zE), p3(d.x, yF - OVER, ze + rise), [e0, p3(eaveX, yHit(zE), zE), p3(d.x, yHit(ze + rise), ze + rise), p3(d.x, yF - OVER, ze + rise)], !facadeLit);
  paintSlope(ctx, rand, slopeFace, d.roof);

  const front = faceCtx(ctx, fr.front(iso, x0, x1, yF, zb), w, hw, facadeLit, rand);
  const gable: Array<[number, number]> = [[0, 0], [w, 0], [w, hw], [w / 2, hw + rise], [0, hw]];
  paintFace(front, gable, d.wall, { paint: (f) => windowAt(f, w * 0.22, hw * 0.16, w * 0.56, hw * 0.64, { sill: false, ...win }) });

  const board = [p3(x0 - OVER, yF - OVER, zE), p3(d.x, yF - OVER, ze + rise), p3(x1 + OVER, yF - OVER, zE)].map((p) => iso(...p));
  const trim = d.roof.trim ?? darken(d.roof.color, 0.4);
  shape(ctx, board, { stroke: INK, width: 2.4, closed: false, join: 'round' });
  shape(ctx, board, { stroke: trim, width: 1.3, closed: false, join: 'round' });
  const cap = [iso(...p3(d.x, yF - OVER, ze + rise)), iso(...p3(d.x, yHit(ze + rise), ze + rise))];
  shape(ctx, cap, { stroke: INK, width: 1.8, closed: false });
  shape(ctx, cap, { stroke: darken(d.roof.color, 0.25), width: 0.9, closed: false });
}

/** Gabled dormers on the front slope of a block whose ridge runs along the street. */
export function dormers(rand: Rng, fr: Frame, vol: PlanVolume, list: readonly DormerSpec[]): NonNullable<Volume['extras']>[number] {
  return (ctx, iso, geo) => {
    if (geo) for (const d of list) paintDormer(ctx, iso, rand, fr, vol, geo, d);
  };
}
