import { mix } from '../kit/colors';
import { shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { creases, hairStrokes, locks } from './creature-beast-fur';
import { type TuskerKind, headReach, paintFace, paintTrunk, skullMass } from './creature-beast-mammoth-head';
import { type Carriage, type LegStyle, type Stride, beast, ruff, strand } from './creature-beast-rig';
import { quadPts } from './nature-common';
import { type Marking, type Pen, band, leaf, makePen, paintMass, together } from './town-animals';
import type { Anat, Build } from './town-animals-rig';

/** What distinguishes one mammoth or elephant from another. */
export interface MammothLook {
  kind: TuskerKind;
  coat: string;
  /** Darker legs, hair and tail. */
  dark: string;
  ivory: string;
  /** A trumpet call: the trunk is raised and the mouth open. */
  trumpet?: boolean;
  stride?: Stride;
  carriage?: Carriage;
  /** Extra head pitch, positive lowers the nose. */
  pitch?: number;
}

interface Proportions {
  build: Build;
  legs: LegStyle;
  /** Depth of the long hair; 0 is bare skin. */
  fur: number;
  /** Height above the ground where the band of belly hair ends and the long locks begin. */
  skirt: number;
}

const KINDS: Record<TuskerKind, Proportions> = {
  woolly: {
    build: { len: 22, depth: 13.6, leg: 8, legW: 5.4, hoof: 0, round: 2.3, hip: -3.4, tuck: 0.1, chest: 0.3, bend: 0.2, hindW: 1.05, stance: 0.66, hump: 4, neck: { len: 4.2, w0: 12, w1: 11, rise: -0.05, at: 0.08 } },
    legs: { taper: [1.1, 1.02, 0.96, 0.94, 0.98, 1.08], foot: [5.6, 2.8], bulk: [4.6, 5.6] },
    fur: 1,
    skirt: 5,
  },
  calf: {
    build: { len: 11.4, depth: 7.8, leg: 4.4, legW: 3.4, hoof: 0, round: 2.3, hip: -1.6, tuck: 0.1, chest: 0.2, bend: 0.2, hindW: 1.05, stance: 0.66, hump: 1.8, neck: { len: 2, w0: 7, w1: 6.6, rise: 0.1, at: 0.05 } },
    legs: { taper: [1.1, 1.02, 0.96, 0.94, 0.98, 1.08], foot: [3.4, 1.8], bulk: [2.6, 3.2] },
    fur: 0.5,
    skirt: 2.6,
  },
  elephant: {
    build: { len: 24, depth: 14, leg: 10.2, legW: 6, hoof: 0, round: 2.4, back: 0.5, hip: -0.4, tuck: 0.15, chest: 0.2, bend: 0.2, hindW: 1.06, stance: 0.66, hump: 0.8, neck: { len: 3.2, w0: 11, w1: 10, rise: 0.08, at: 0.06 } },
    legs: { taper: [1.1, 1, 0.94, 0.92, 0.96, 1.06], foot: [5.8, 2.8], bulk: [4.8, 5.6], claws: '#e9dfc4' },
    fur: 0,
    skirt: 0,
  },
};

/** Spacing of the locks of hair along the outline, in body units. */
const LOCK_GAP = 1.6;

const evenly = (from: number, to: number, gap: number): number[] => {
  const n = Math.max(2, Math.round(Math.abs(to - from) / gap));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

/** A curtain of long hair hanging from the belly, its lower edge a fringe of locks: polygons to merge into the body. */
function skirt(a: Anat, edge: number, depth: number, rand: Rng): Vec2[][] {
  const xs = evenly(-a.half + 2, a.half - 2, LOCK_GAP * 0.8);
  const lower = xs.map((x): Vec2 => [x, -(edge + 0.9 * edge * Math.pow(x / a.half, 2))]);
  const upper = xs.map((x): Vec2 => [x, a.bot(x) - 1.2]);
  return [[...upper, ...[...lower].reverse()], ...locks(lower, depth * 3.2, [-0.1, 1], rand, [0.45, 1.5])];
}

/** Hair down the back behind the withers and over the rump. */
function mane(a: Anat, edge: number, depth: number, rand: Rng): Vec2[][] {
  const from = a.withers[0] - 8.2;
  const back = from > -a.half + 1.4 ? locks(evenly(from, -a.half + 0.6, LOCK_GAP * 0.8).map((x): Vec2 => [x, a.top(x) + 0.5]), depth * 1.8, [-0.5, -0.85], rand.fork('back')) : [];
  const rear = evenly(a.top(-a.half + 2.4) + 1.6, -edge, LOCK_GAP * 0.9).map((y): Vec2 => [-a.half + 0.4, y]);
  return [...back, ...locks(rear, depth * 2.2, [-0.55, 1], rand.fork('rump'))];
}

/** The thin tail of an elephant: a rope with a tuft, hanging over the rump. */
function elephantTail(p: Pen, a: Anat, o: MammothLook): void {
  const [rx, ry] = a.tailRoot;
  const rope = quadPts([rx, ry], [rx - 2.2, ry + 3], [rx - 2.4, ry + 7.4], 4);
  const [ex, ey] = rope[rope.length - 1]!;
  paintMass(p, [strand(rope, 0.9, 0.5), leaf([ex, ey - 0.8], Math.PI / 2 + 0.2, 3.4, 2.2, 0.4)], { base: mix(o.coat, o.dark, 0.4), relief: 0.7 });
}

const coatMarks = (o: MammothLook, k: Proportions): Marking => {
  const fine: Marking = k.fur > 0 ? hairStrokes(o.dark, 100, 5.4 * Math.max(0.6, k.fur), 0.33) : creases(o.dark, 56, 3, 0.3);
  const socks: Marking[] = k.fur > 0 ? [band(o.dark, -k.skirt + 0.6, 8)] : [];
  // The marks of the body reach up over the hump and out over the head, which belongs to the same silhouette.
  return (p, a, salt) => together(fine, ...socks)(p, { ...a, y0: a.y0 - 6, x1: a.x1 + 8, y1: -1 }, salt);
};

/** A mammoth or an elephant in the pen frame. */
function drawMammoth(p: Pen, o: MammothLook): void {
  const k = KINDS[o.kind];
  const rand = p.rand.fork('fur');
  const colors = { coat: o.coat, dark: o.dark, ivory: o.ivory };
  const trumpet = o.trumpet ?? false;
  beast(p, {
    build: k.build,
    coat: o.coat,
    legs: k.legs,
    stride: o.stride,
    carriage: o.carriage,
    pitch: o.pitch,
    headLen: headReach(o.kind),
    tail: 1.8,
    farTone: shades(o.coat).shade,
    marks: coatMarks(o, k),
    behind: (hp) => paintTrunk(hp, o.kind, colors, trumpet),
    extra: (a, place) => [
      ...skullMass(o.kind, rand.fork('skull')).map(place),
      ...(k.fur > 0 ? [...ruff(a, rand.fork('ruff'), 1.5 * k.fur, locks), ...skirt(a, k.skirt, k.fur, rand.fork('skirt')), ...mane(a, k.skirt, k.fur, rand.fork('mane'))] : []),
    ],
    front: (q, a) => {
      if (k.fur === 0) elephantTail(q, a, o);
    },
    head: (hp) => paintFace(hp, o.kind, colors, trumpet),
  });
}

/** One mammoth of a scene: where its feet stand, how big it is and which way it faces. */
export interface MammothFigure {
  x: number;
  y: number;
  k: number;
  dir?: 1 | -1;
  look: MammothLook;
}

/** Paints the mammoths in list order, so the later ones stand in front. */
export function drawMammoths(ctx: Ctx2D, rand: Rng, figures: readonly MammothFigure[]): void {
  figures.forEach(({ x, y, k, dir, look }, i) => drawMammoth(makePen(ctx, rand.fork(`mammoth-${i}`), { x, y, dir, k, inkW: 1.5 }), look));
}
