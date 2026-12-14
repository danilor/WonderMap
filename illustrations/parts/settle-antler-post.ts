import { ellipse, line, shape, softBlob } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { INK, WOOD } from './settle-geom';
import type { Stage } from './settle-geom';

/** A trophy post: a stag skull with antlers on a pole. */

const BONE = '#ede2c6';
const BONE_SHADE = '#c8b998';
const EARTH_SHADOW = '#1d160c';
const SKULL_RX = 2.1;
const SKULL_RY = 1.7;
const MUZZLE_HALF = 0.85;
const MUZZLE_LEN = 3.2;
const EYE_SPREAD = 1;
const ANTLER_INK = 2.1;
const ANTLER_BONE = 1;

// Antler points in skull space: x outwards from the skull, y up. They are mirrored for the other side.
const BEAM: readonly Vec2[] = [[1, 0.8], [2.4, 2.1], [3.8, 3.9], [4.4, 6.3], [4, 8.9]];
const TINES: readonly (readonly Vec2[])[] = [
  [[2.4, 2.1], [1.4, 4.3]],
  [[3.8, 3.9], [5.9, 5]],
  [[4.4, 6.3], [3, 7.7]],
  [[4, 8.9], [5.4, 9.8]],
];

/** A pole with a deer skull and a pair of branching antlers on top. */
export function addAntlerPost(st: Stage, u: number, v: number, h = 7): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  scene.add(u + v, () => {
    softBlob(ctx, x + 1, y + 0.5, 2.6, 1.1, EARTH_SHADOW, 0.3);
    line(ctx, [[x, y], [x, y - h]], INK, 2.6);
    line(ctx, [[x, y], [x, y - h]], WOOD.base, 1.4);
    const cy = y - h - 0.6;
    for (const side of [-1, 1]) {
      const at = ([ax, ay]: Vec2): Vec2 => [x + side * ax, cy - SKULL_RY * 0.5 - ay];
      for (const [col, w] of [[INK, ANTLER_INK], [BONE, ANTLER_BONE]] as const) {
        line(ctx, BEAM.map(at), col, w);
        for (const tine of TINES) line(ctx, tine.map(at), col, w * 0.85);
      }
    }
    shape(ctx, [[x - MUZZLE_HALF, cy + 0.6], [x - MUZZLE_HALF * 0.8, cy + MUZZLE_LEN], [x + MUZZLE_HALF * 0.8, cy + MUZZLE_LEN], [x + MUZZLE_HALF, cy + 0.6]], { fill: BONE, stroke: INK, width: 0.8, smooth: true });
    ellipse(ctx, x, cy, SKULL_RX, SKULL_RY, { fill: BONE, stroke: INK, width: 0.9 });
    ellipse(ctx, x + 0.7, cy + 0.5, SKULL_RX * 0.7, SKULL_RY * 0.6, { fill: BONE_SHADE, alpha: 0.5 });
    for (const side of [-1, 1]) ellipse(ctx, x + side * EYE_SPREAD, cy + 0.2, 0.5, 0.6, { fill: INK });
    ellipse(ctx, x, cy + MUZZLE_LEN - 0.4, 0.55, 0.35, { fill: INK });
  });
}
