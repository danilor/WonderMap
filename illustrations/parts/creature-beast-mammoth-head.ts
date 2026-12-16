import { mix } from '../kit/colors';
import { catmullRom, normals, ribbon } from '../kit/shapes';
import type { Rng, Vec2 } from '../kit/types';
import { locks } from './creature-beast-fur';
import { type Jaw, openMouth } from './creature-beast-mouth';
import { strand } from './creature-beast-rig';
import { type Pen, bead, fillPoly, oval, paintMass, scaled, stroke } from './town-animals';

/** Which head to draw: a woolly mammoth, its calf or a bare-skinned elephant. */
export type TuskerKind = 'woolly' | 'calf' | 'elephant';

/** The colours of a tusker's head. */
export interface TuskerColors {
  coat: string;
  /** Shade of the hair and of the ear of a mammoth. */
  dark: string;
  ivory: string;
}

interface Shape {
  size: number;
  skull: readonly Vec2[];
  /** Depth of the shaggy hair on the dome and under the chin; 0 is bare skin. */
  hair: number;
  /** The tusk from its root to its tip, and its width at the root. */
  tusk: readonly Vec2[];
  tuskW: number;
  /** Scale of the trunk and its width at the root. */
  trunk: readonly [scale: number, width: number];
}

/** A high-domed skull in the head frame: the face looks right, the trunk grows from the front. */
const DOME: readonly Vec2[] = [
  [-6.2, -0.6], [-6.3, -4.4], [-5, -8.2], [-2, -10.4], [1.8, -10.6], [4.8, -8.2], [7.2, -4.4], [8.6, -1], [9.2, 2.4], [8.4, 5], [5.8, 6.2], [2.4, 6], [-1.4, 5.6], [-4.6, 4.4],
];

const ROUND: readonly Vec2[] = [
  [-5.8, -0.4], [-5.8, -4.2], [-3.6, -7.2], [0, -8.2], [3.6, -7.4], [6.2, -4.8], [7.8, -1.4], [8.6, 2], [8.2, 4.8], [5.8, 6.2], [2.2, 6.2], [-1.4, 5.8], [-4.4, 4.4],
];

/** Where the big ear of an elephant is hinged, in the head frame. */
const EAR_AT: Vec2 = [-2.6, 0.4];

const FAN_EAR: readonly Vec2[] = [
  [-0.8, -6.8], [-3.4, -8.6], [-7.2, -8.4], [-10.6, -6], [-11.8, -1.8], [-10.8, 3.4], [-8.4, 8.4], [-6, 10.2], [-4.4, 8.4], [-3, 4.6], [-1.6, 1.2], [-0.8, -2.4],
];

const FAN_EAR_INNER: readonly Vec2[] = [[-2, -5.8], [-4.2, -7], [-7, -6.8], [-9.4, -4.6], [-10, -1.4], [-8.8, 3], [-6.4, 7], [-4.8, 5.4], [-3.6, 2.4], [-2.6, -1]];

const TUSK_CURL: readonly Vec2[] = [[6.2, 3.4], [8.6, 7.4], [12.4, 10.6], [16.8, 11.2], [20.6, 9.2], [22.6, 5.6], [22.6, 2.2]];
const TUSK_STRAIGHT: readonly Vec2[] = [[6.2, 3.8], [9.4, 6.6], [13.4, 8.6], [17.6, 9.2], [21.6, 8.2], [24.4, 6.4]];

const TRUNK_HANGING: readonly Vec2[] = [[6.2, 0.2], [9.4, 2.4], [10.8, 6], [10.8, 10], [10.2, 13.6], [10.8, 16.4], [12.6, 17.8], [14.6, 16.8]];
const TRUNK_RAISED: readonly Vec2[] = [[6.2, 0], [9.8, -2.2], [12.4, -6], [13, -10.4], [12, -14.4], [13.4, -17.6], [16.2, -18.6], [18, -16.6]];
const TRUNK_TIP = 2.2;

const JAW: Jaw = {
  outline: [[3.2, 4], [6.4, 4.6], [8.8, 5.2], [9.2, 6.6], [7.4, 8], [4.6, 8.2], [2.4, 6.8]],
  hinge: [3.2, 4.4],
  lip: [[3.4, 3.8], [6.2, 4.3], [8.8, 4.6]],
  edge: [[8.4, 5.2], [6, 4.8], [3.4, 4.2]],
  tongue: [[4.4, 5], [6.4, 4.8], [8, 5.2], [7.2, 6.2], [5, 6.2]],
};

const TRUMPET = 0.9;
const EYE = '#1b130d';
const CREASE = '#3a2a22';
const FLESH = '#e8aeb0';

const scale = (path: readonly Vec2[], s: number, [ox, oy]: Vec2 = [0, 0]): Vec2[] => path.map(([x, y]): Vec2 => [ox + (x - ox) * s, oy + (y - oy) * s]);
const grow = (path: readonly Vec2[], s: number): Vec2[] => scale(path, s, path[0]!);
const moved = (path: readonly Vec2[], [dx, dy]: Vec2): Vec2[] => path.map(([x, y]): Vec2 => [x + dx, y + dy]);

const SHAPES: Record<TuskerKind, Shape> = {
  woolly: { size: 0.95, skull: DOME, hair: 1, tusk: TUSK_CURL, tuskW: 3.2, trunk: [1, 6.2] },
  calf: { size: 0.66, skull: DOME, hair: 0.6, tusk: grow(TUSK_CURL, 0.42), tuskW: 2.4, trunk: [0.8, 6] },
  elephant: { size: 1.05, skull: ROUND, hair: 0, tusk: TUSK_STRAIGHT, tuskW: 2.6, trunk: [1, 7] },
};

/** How far in front of the head frame the tusks and the hanging trunk reach, in the units of the body. */
export const headReach = (kind: TuskerKind): number => SHAPES[kind].size * Math.max(...SHAPES[kind].tusk.map(([x]) => x), 15);

/** The skull of a tusker in the head frame, with the hair of its crown and a beard: polygons to merge into the outline of the body. */
export function skullMass(kind: TuskerKind, rand: Rng): Vec2[][] {
  const s = SHAPES[kind];
  const fit = (path: readonly Vec2[]): Vec2[] => scale(path, s.size);
  const skull = fit(s.skull);
  if (s.hair === 0) return [skull];
  const depth = s.size * s.hair;
  return [
    skull,
    ...locks(fit(catmullRom(DOME.slice(1, 7), 2)), 1.7 * depth, [-0.4, -0.9], rand.fork('crown'), [0.6, 1.4]),
    ...locks(fit(catmullRom(DOME.slice(9, 14), 2)), 2 * depth, [-0.1, 1], rand.fork('beard')),
  ];
}

const tuskPath = (s: Shape): Vec2[] => catmullRom(s.tusk, 3);

function tuskMass(p: Pen, path: readonly Vec2[], width: number, color: string): void {
  paintMass(p, [strand(path, width, 0.25, 0.9)], { base: color, relief: 0.9, line: 0.9 });
}

/** Creases across the trunk, one every other point. */
function rings(p: Pen, trunk: readonly Vec2[], widths: readonly number[]): void {
  const nm = normals(trunk);
  for (let i = 4; i < trunk.length - 2; i += 2) {
    const [x, y] = trunk[i]!;
    const [nx, ny] = nm[i]!;
    const hw = (widths[i] ?? 1) * 0.42;
    stroke(p, [[x - nx * hw, y - ny * hw], [x + ny * 0.25, y - nx * 0.25], [x + nx * hw, y + ny * hw]], CREASE, 0.4, 0.4);
  }
}

/** Paints the far tusk and the trunk in the head frame before the body: the skull covers their roots. `trumpet` raises the trunk. */
export function paintTrunk(hp: Pen, kind: TuskerKind, c: TuskerColors, trumpet: boolean): void {
  const s = SHAPES[kind];
  const p = scaled(hp, s.size);
  const trunk = catmullRom(grow(trumpet ? TRUNK_RAISED : TRUNK_HANGING, s.trunk[0]), 3);
  const widths = trunk.map((_, i) => s.trunk[1] + (TRUNK_TIP - s.trunk[1]) * Math.pow(i / (trunk.length - 1), 0.9));
  tuskMass(p, moved(tuskPath(s), [1.6, -1.8]), s.tuskW * 0.9, mix(c.ivory, c.dark, 0.35));
  paintMass(p, [ribbon(trunk, widths)], { base: c.coat, belly: 12, detail: () => rings(p, trunk, widths) });
}

function ear(p: Pen, c: TuskerColors): void {
  paintMass(p, [moved(FAN_EAR, EAR_AT)], { base: mix(c.coat, FLESH, 0.14), relief: 0.9 });
  fillPoly(p, moved(FAN_EAR_INNER, EAR_AT), FLESH, 0.45);
  for (const [x, y] of [[-4, 0], [-6.2, 2.4], [-5.6, -3.4]] as const) stroke(p, moved([[-2.4, y * 0.3 - 0.4], [x, y], [x - 1.4, y + 2.2]], EAR_AT), CREASE, 0.3, 0.4);
}

/** Paints the face of a tusker in the head frame: mouth, ear, eye and the near tusk. `trumpet` opens the mouth. */
export function paintFace(hp: Pen, kind: TuskerKind, c: TuskerColors, trumpet: boolean): void {
  const s = SHAPES[kind];
  const p = scaled(hp, s.size);
  if (trumpet) openMouth(p, JAW, TRUMPET, c.coat);
  else stroke(p, [[2.6, 3.9], [5.2, 4.5], [7.2, 4.2]], CREASE, 0.5, 0.7);
  // The ears of a mammoth are lost in its hair.
  if (kind === 'elephant') ear(p, c);
  bead(p, 4.8, -2.8, 0.85, EYE);
  bead(p, 5.05, -3.1, 0.28, 'rgba(255,248,232,0.9)');
  stroke(p, [[3.2, -4.3], [4.8, -4.8], [6.4, -3.9]], CREASE, 0.55, 0.75);

  const tusk = tuskPath(s);
  tuskMass(p, tusk, s.tuskW, c.ivory);
  // A clump of hair or skin hides the blunt root of the tusk.
  const [rx, ry] = tusk[0]!;
  const w = s.tuskW;
  const hair = kind === 'elephant' ? [] : locks([[rx - w * 0.5, ry + w * 0.1], [rx, ry + w * 0.35], [rx + w * 0.5, ry + w * 0.15]], 0.7 * w, [0.1, 1], p.rand.fork('socket'), [0.7, 1.3]);
  paintMass(p, [oval(rx, ry, w * 0.42, w * 0.38, 10), ...hair], { base: c.coat, relief: 0.8, line: 0.8 });
}
