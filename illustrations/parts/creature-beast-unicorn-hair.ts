import { shades } from '../kit/draw';
import { catmullRom, normals, ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import type { UnicornColors } from './creature-beast-unicorn-head';
import { type Pen, paintMass, stroke } from './town-animals';
import type { neckPoint } from './town-animals-rig';

/** A spot along the neck, as `neckPoint` returns it. */
export type NeckSpot = ReturnType<typeof neckPoint>;

type Hair = UnicornColors['hair'];

/** Width of a lock along its length: it swells near the root and runs out to a point. */
const swell = (u: number): number => (u < 0.25 ? 0.7 + (0.3 * u) / 0.25 : Math.pow(1 - (u - 0.25) / 0.75, 0.85));

/** Where a lock is at 0, 30, 60 and 100% of its length: how far along, how far to the side (an S that settles) and how far above its line. */
const WAVE = [
  { reach: 0, sway: 0, rise: 0 },
  { reach: 0.3, sway: 0.7, rise: 1 },
  { reach: 0.62, sway: -0.6, rise: 0.5 },
  { reach: 1, sway: 0.35, rise: 0 },
] as const;

/** Turns a vector by `angle` radians. */
export function turn([x, y]: Vec2, angle: number): Vec2 {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [x * c - y * s, x * s + y * c];
}

/** A wavy path of `len` units from `root` along `dir`, swinging up to `sway` to either side and bulging by `rise` towards `away` first. */
function flowing(root: Vec2, dir: Vec2, len: number, sway: number, away: Vec2 = [0, 0]): Vec2[] {
  const [nx, ny] = [-dir[1], dir[0]];
  return WAVE.map((w): Vec2 => [root[0] + dir[0] * len * w.reach + nx * sway * w.sway + away[0] * w.rise, root[1] + dir[1] * len * w.reach + ny * sway * w.sway + away[1] * w.rise]);
}

/** A lock of hair: a ribbon along `path` that swells and runs out to a point, with a few strands inside. */
function lock(p: Pen, path: readonly Vec2[], width: number, color: string): void {
  const smooth = catmullRom(path, 3);
  const last = smooth.length - 1;
  const poly = ribbon(smooth, smooth.map((_, i) => width * swell(i / last)));
  const side = normals(smooth);
  const strand = (d: number): Vec2[] => smooth.slice(1, Math.ceil(last * 0.85)).map(([x, y], i): Vec2 => [x + side[i + 1]![0] * d, y + side[i + 1]![1] * d]);
  const tone = shades(color);
  paintMass(p, [poly], {
    base: color,
    relief: 0.9,
    line: 0.85,
    detail: () => {
      stroke(p, strand(width * 0.22), tone.highlight, 0.5, 0.7);
      stroke(p, strand(-width * 0.18), tone.shade, 0.45, 0.6);
    },
  });
}

/** Where along the neck (0 at the withers, 1 at the poll) each lock of the mane grows, how long it is and how wide. */
const MANE = [
  { at: 0.93, len: 8, width: 2.4 },
  { at: 0.8, len: 11, width: 2.8 },
  { at: 0.66, len: 14, width: 3 },
  { at: 0.52, len: 17, width: 3.2 },
  { at: 0.38, len: 17, width: 3.2 },
  { at: 0.24, len: 15, width: 3 },
  { at: 0.1, len: 12, width: 2.8 },
] as const;

/** The mane: locks that grow along the crest, one colour after the other, and stream away along `flow`; `reach` scales their length. `crest` finds the spot at a position along the neck. */
export function mane(p: Pen, crest: (t: number) => NeckSpot, flow: Vec2, hair: Hair, reach: number): void {
  MANE.forEach(({ at, len, width }, i) => {
    const q = crest(at);
    const root: Vec2 = [q.c[0] + q.up[0] * (q.w * 0.5 - 0.8), q.c[1] + q.up[1] * (q.w * 0.5 - 0.8)];
    lock(p, flowing(root, turn(flow, (i - 3) * 0.05), len * reach, 1.6, [q.up[0] * 1.6, q.up[1] * 1.6]), width, hair[i % 3]!);
  });
}

/** The tail: three locks that leave `root` and fan out along `flow`. */
export function tail(p: Pen, root: Vec2, flow: Vec2, hair: Hair): void {
  for (const j of [2, 1, 0]) lock(p, flowing([root[0] + 0.4 * j, root[1] + 0.5 * j], turn(flow, (j - 1) * 0.26), 22 + 2 * j, j % 2 ? -2.6 : 2.6), 6.4 - 0.6 * j, hair[j]!);
}

/** A swept forelock over the brow, in the head frame. */
export function forelock(hp: Pen, hair: Hair): void {
  lock(hp, [[0.4, -4.2], [2.2, -4.5], [3.3, -3.3], [3.4, -1.9]], 2.4, hair[0]);
}
