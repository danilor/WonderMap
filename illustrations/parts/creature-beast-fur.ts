import { ribbon } from '../kit/shapes';
import type { Rng, Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Marking, stroke } from './town-animals';

/** Long curved locks of hair along `path`, one per segment, growing along `lean` and trailing towards the tail; `spread` varies their lengths. Same use as `tufts`, for a softer edge. */
export function locks(path: readonly Vec2[], depth: number, lean: Vec2, rand: Rng, spread: readonly [number, number] = [0.5, 1.5]): Vec2[][] {
  const [lx, ly] = lean;
  // Of the two sideways directions, the one that points backwards.
  const side = ly > 0 ? 1 : -1;
  return path.slice(0, -1).map(([ax, ay], i) => {
    const [bx, by] = path[i + 1]!;
    const d = depth * rand.range(spread[0], spread[1]);
    const drift = d * rand.range(0.1, 0.45) * side;
    const base: Vec2 = [(ax + bx) / 2, (ay + by) / 2];
    const tip: Vec2 = [base[0] + lx * d - ly * drift, base[1] + ly * d + lx * drift];
    const bend: Vec2 = [base[0] + lx * d * 0.6, base[1] + ly * d * 0.6];
    const root: Vec2 = [base[0] - lx * depth * 0.8, base[1] - ly * depth * 0.8];
    const w = Math.hypot(bx - ax, by - ay) * 1.2;
    return ribbon([root, ...quadPts(base, bend, tip, 4)], [w, w, w * 0.82, w * 0.52, w * 0.24, 0]);
  });
}

/** Strokes of long hair running down the coat and trailing back, as markings. */
export function hairStrokes(color: string, count: number, len: number, alpha: number): Marking {
  return (p, a, salt) => {
    const rand = p.rand.fork(`hair-${salt}`);
    for (let i = 0; i < count; i++) {
      const x = rand.range(a.x0, a.x1);
      const y = rand.range(a.y0, a.y1);
      const l = len * rand.range(0.55, 1);
      const bow = rand.range(-0.2, 0.2) * l;
      stroke(p, [[x, y], [x - l * 0.1 + bow, y + l * 0.5], [x - l * 0.28, y + l]], color, 0.3, alpha);
    }
  };
}

/** Short creases across thick skin, as markings. */
export function creases(color: string, count: number, len: number, alpha: number): Marking {
  return (p, a, salt) => {
    const rand = p.rand.fork(`crease-${salt}`);
    for (let i = 0; i < count; i++) {
      const x = rand.range(a.x0, a.x1);
      const y = rand.range(a.y0, a.y1);
      const l = len * rand.range(0.6, 1.2);
      stroke(p, [[x, y], [x + l * 0.5, y + rand.range(0.1, 0.5)], [x + l, y]], color, 0.28, alpha);
    }
  };
}
