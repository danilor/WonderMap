import { rgba } from '../kit/colors';
import { shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, K, boxFootprint, leftFace, makeIso, rightFace, shadowOf } from './settle-geom';
import type { Face, Iso } from './settle-geom';
import { paintWall, rectPoly } from './town-farm';
import type { WallStyle } from './town-farm';
import { paintRoof } from './town-farm-roof';
import type { RoofShape, RoofStyle } from './town-farm-roof';

/**
 * The shell of a rectangular farm building: ground shadow, two walls with their details, and a roof
 * extruded over them. The barn, granary, sheds and coops are all built from `paintHall`.
 */

/** Blurred-looking polygon without filters: the fill plus a few widening, fainter strokes around it. */
export function softPoly(ctx: Ctx2D, pts: readonly Vec2[], alpha = 0.3, color = '#1d160c'): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  for (const [w, k] of [[5, 0.12], [3.4, 0.2], [1.8, 0.35]] as const) {
    ctx.strokeStyle = rgba(color, alpha * k);
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.fillStyle = rgba(color, alpha * 0.85);
  ctx.fill();
  ctx.restore();
}

/** Shadow of a prism standing on a grid rectangle, thrown to the lower right. */
export function boxShadow(ctx: Ctx2D, iso: Iso, u: number, v: number, a: number, b: number, h: number, alpha = 0.3): void {
  softPoly(ctx, shadowOf(boxFootprint(iso, u, v, a, b), h, 0.55), alpha);
}

/** Origin of a grid that centres an a×b building in a w×h sprite; `top` is how far its highest point rises above the near corner. */
export function centered(w: number, h: number, a: number, b: number, top: number, o: { bottom?: number; shift?: number } = {}): Iso {
  return makeIso(w / 2 + ((b - a) * K) / 2 + (o.shift ?? 0), Math.min(h - (o.bottom ?? 8), (h + top) / 2));
}

/** Origin of a grid that centres the screen bounds of some (u, v, z) points in a w×h sprite. */
export function fitted(w: number, h: number, pts: readonly (readonly [number, number, number])[], o: { dx?: number; dy?: number } = {}): Iso {
  const probe = makeIso(0, 0);
  const xs = pts.map(([u, v, z]) => probe(u, v, z)[0]);
  const ys = pts.map(([u, v, z]) => probe(u, v, z)[1]);
  return makeIso(w / 2 - (Math.min(...xs) + Math.max(...xs)) / 2 + (o.dx ?? 0), h / 2 - (Math.min(...ys) + Math.max(...ys)) / 2 + (o.dy ?? 0));
}

export interface HallSpec {
  /** Ground corner nearest to the viewer, in grid units. */
  u: number;
  v: number;
  /** Size along u and v. */
  a: number;
  b: number;
  /** Wall height. */
  h: number;
  /** Elevation of the wall's foot. */
  z0?: number;
  /** Ridge direction: 'v' runs along the lit wall (the gable end is the shaded one), 'u' the other way. */
  axis: 'u' | 'v';
  roof: RoofShape;
  roofStyle: RoofStyle;
  /** Roof overhang past the walls. */
  oh: number;
  /** Lit wall (normal towards -u) and shaded wall (normal towards -v). */
  left: WallStyle;
  right: WallStyle;
  leftDetail?: () => void;
  rightDetail?: () => void;
  /** Painted between walls and roof, in screen space (porches, boxes behind the roof). */
  beforeRoof?: () => void;
}

const mirror = (poly: readonly Vec2[], span: number): Vec2[] => poly.map(([x, y]): Vec2 => [span - x, y]).reverse();

export interface HallFaces {
  left: Face;
  right: Face;
}

/** Paint a hall; the two faces are returned so that props can be placed on the walls with `facePt`. */
export function paintHall(ctx: Ctx2D, iso: Iso, s: HallSpec, rand: Rng): HallFaces {
  const z0 = s.z0 ?? 0;
  const left = leftFace(iso, s.u, s.v, s.b, z0);
  const right = rightFace(iso, s.u, s.v, z0);
  const along = s.axis === 'v';
  const span = along ? s.a : s.b;
  const gable = along ? s.roof.gable : mirror(s.roof.gable, span);
  paintWall(ctx, left, along ? rectPoly(s.b, s.h) : gable, s.left, true, rand, s.leftDetail);
  paintWall(ctx, right, along ? gable : rectPoly(s.a, s.h), s.right, false, rand, s.rightDetail);
  s.beforeRoof?.();
  paintRoof(ctx, iso, { axis: s.axis, u: s.u, v: s.v, len: along ? s.b : s.a, oh: s.oh, z0 }, s.roof, s.roofStyle, rand);
  return { left, right };
}

/** A thin vertical post, ink-outlined, with a lit edge. */
export function post(ctx: Ctx2D, x: number, y: number, h: number, w: number, color: string): void {
  shape(ctx, [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], { fill: color, stroke: INK, width: 0.8 });
  ctx.fillStyle = rgba('#ffffff', 0.22);
  ctx.fillRect(x - w / 2 + 0.4, y - h + 0.4, Math.max(0.5, w * 0.3), h - 0.8);
}
