import { groundShadow, shades } from '../kit/draw';
import { catmullRom } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { neckPoly, strand, torsoPoly } from './creature-beast-rig';
import { FOOT, HOOF, UNICORN_BUILD, bulges } from './creature-beast-unicorn-build';
import { type NeckSpot, forelock, mane, tail, turn } from './creature-beast-unicorn-hair';
import { type UnicornColors, unicornHead } from './creature-beast-unicorn-head';
import { type Pen, child, fillPoly, paintMass, pt } from './town-animals';
import { anatomy, neckPoint } from './town-animals-rig';

/** How far the body is raised about the hips, in radians (negative lifts the chest). */
const RAISE = -0.95;
/** Where the hips are held, in the pen frame: the hind hooves stand on the ground at the origin. */
const HIPS: Vec2 = [3, -22.5];
/** The neck leaves the raised shoulders flatter than a standing one. */
const NECK_RISE = 0.3;
const HEAD_PITCH = 0.7;
const MANE_FLOW: Vec2 = [-1, 0.35];
const TAIL_FLOW: Vec2 = [-0.6, 0.9];

/** Joints of the hind leg from the hip to the ankle: the thigh swings forward, the hock back. */
const HIND_JOINTS: readonly Vec2[] = [[0.5, 1], [4.5, 6], [-3, 14.5], [-0.8, 20.4]];
/** Joints of the forelegs from the elbow to the ankle: the forearm is lifted and the cannon folds below the knee. */
const FORE_JOINTS: readonly Vec2[] = [[0, 0], [6, 2.4], [4.8, 8.4]];
const FAR_FORE_JOINTS: readonly Vec2[] = [[0, 0], [3.8, 4.8], [2.8, 11]];

interface Limb {
  parts: Vec2[][];
  hoof: Vec2[];
}

/** A leg through the joints in `path`, thick at the top and slim at the ankle (its last point), ending in a hoof. */
function limb(path: readonly Vec2[], top: number): Limb {
  const [ax, ay] = path[path.length - 1]!;
  const hoof = HOOF.map(([dx, dy]): Vec2 => [ax - FOOT[0] * 0.05 + FOOT[0] * dx, ay + FOOT[1] * 0.8 + FOOT[1] * dy]);
  return { parts: [strand(catmullRom(path, 4), top, 2.2, 0.7), hoof], hoof };
}

const shift = (path: readonly Vec2[], [dx, dy]: Vec2): Vec2[] => path.map(([x, y]): Vec2 => [x + dx, y + dy]);

/** A rearing unicorn: the body raised over bent hind legs, the forelegs folded, mane and tail streaming. */
export function rearing(p: Pen, c: UnicornColors): void {
  const a = anatomy(UNICORN_BUILD, NECK_RISE, false);
  const { foreX, hindX } = a.legs;
  const pivot: Vec2 = [hindX + 1, a.top(hindX) + 4.5];
  const [cos, sin] = [Math.cos(RAISE), Math.sin(RAISE)];
  const at = ([x, y]: Vec2): Vec2 => [HIPS[0] + (x - pivot[0]) * cos - (y - pivot[1]) * sin, HIPS[1] + (x - pivot[0]) * sin + (y - pivot[1]) * cos];
  const raised = (polys: readonly (readonly Vec2[])[]): Vec2[][] => polys.map((poly) => poly.map(at));
  const spot = (t: number): NeckSpot => {
    const q = neckPoint(a, t);
    return { c: at(q.c), dir: turn(q.dir, RAISE), up: turn(q.up, RAISE), w: q.w };
  };

  const elbow = at([foreX - 1.5, a.bot(foreX) - 4]);
  const hind = shift(HIND_JOINTS, HIPS);
  const legs = [limb(hind, 5.4), limb(shift(FORE_JOINTS, elbow), 4.4)];

  const [sx, sy] = pt(p, 3, 0);
  groundShadow(p.ctx, sx, sy - 0.6 * p.k, 11 * p.k, 3.6 * p.k, 0.34);
  tail(p, at(a.tailRoot), TAIL_FLOW, c.hair);

  const far = shades(c.coat).shade;
  for (const [path, top] of [[shift(hind, [3.3, 0]), 4.6], [shift(FAR_FORE_JOINTS, elbow), 3.8]] as const) {
    const l = limb(path, top);
    paintMass(p, l.parts, { base: far, relief: 0.6, belly: -1, detail: () => fillPoly(p, l.hoof, shades(c.hoof).shade) });
  }

  paintMass(p, [...raised([torsoPoly(a), neckPoly(a), ...bulges(a)]), ...legs.flatMap((l) => l.parts)], {
    base: c.coat,
    belly: -9,
    detail: () => {
      for (const l of legs) fillPoly(p, l.hoof, c.hoof);
    },
  });

  mane(p, spot, MANE_FLOW, c.hair, 1);
  const [nx, ny] = at(a.headBase);
  const hp = child(p, nx, ny, HEAD_PITCH);
  unicornHead(hp, c);
  forelock(hp, c.hair);
}
