import { DEG } from '../kit/math';
import type { Vec2 } from '../kit/types';

export type Place = (p: Vec2) => Vec2;

/** Maps a figure's own units onto the picture: a scale (a negative one mirrors), a turn in degrees and a move. */
export function placer(x: number, y: number, sx: number, sy = sx, rot = 0, flip = false): Place {
  const c = Math.cos(rot * DEG);
  const s = Math.sin(rot * DEG);
  return ([px, py]) => {
    const fx = (flip ? -px : px) * sx;
    const fy = py * sy;
    return [x + fx * c - fy * s, y + fx * s + fy * c];
  };
}
