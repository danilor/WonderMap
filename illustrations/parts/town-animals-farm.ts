import { shades } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { type Marking, type Pen, band, leaf, paintMass, scaled, speckles, stroke, together } from './town-animals';
import { horn } from './town-animals-heads';
import { curls, fleeceOutline, goatHead, pigHead, sheepHead } from './town-animals-heads2';
import { COW_BUILD, type CowLook } from './town-animals-kinds';
import { type Anat, type Build, type Gait, type NeckPose, neckPoint, quadruped } from './town-animals-rig';

/* ------------------------------------------------------------------------------------ */
/* Bulls, oxen and calves are built like cows, with their own proportions                */
/* ------------------------------------------------------------------------------------ */

export const BULL_BUILD: Build = {
  ...COW_BUILD,
  len: 32,
  depth: 17.4,
  leg: 10.4,
  legW: 5.2,
  hump: 3.4,
  chest: 0.9,
  back: 0.2,
  hip: 0.4,
  neck: { len: 8.5, w0: 14, w1: 11, rise: 0.16, arch: 0.1, at: 0.06 },
};

export const OX_BUILD: Build = {
  ...COW_BUILD,
  len: 33,
  depth: 16.6,
  leg: 11.6,
  legW: 5,
  hump: 1.6,
  chest: 0.7,
  back: 0.1,
  hip: 0.2,
  neck: { len: 8.6, w0: 13, w1: 10, rise: 0.14, arch: 0.05, at: 0.06 },
};

export const CALF_BUILD: Build = {
  ...COW_BUILD,
  len: 17.5,
  depth: 10,
  leg: 7,
  legW: 3.3,
  hoof: 1.7,
  round: 2.3,
  back: 0.2,
  hip: 0.6,
  tuck: 0.4,
  chest: 0.3,
  bend: 0.8,
  neck: { len: 5, w0: 7.6, w1: 6.4, rise: 0.4, arch: 0.04, at: 0.08 },
};

/** A wooden yoke across the neck of a draught ox, with its bows and a rope. */
export function yokeOf(wood: string, rope: string): CowLook['front'] {
  return (p: Pen, a: Anat) => {
    const n = neckPoint(a, 0.5);
    const half = n.w / 2 + 1.2;
    const top: Vec2 = [n.c[0] + n.up[0] * (half + 1.2), n.c[1] + n.up[1] * (half + 1.2)];
    const low: Vec2 = [n.c[0] - n.up[0] * (half - 0.4), n.c[1] - n.up[1] * (half - 0.4)];
    const bar: Vec2[] = [top, low];
    stroke(p, bar, p.ink, 4.8);
    stroke(p, bar, wood, 3.5);
    stroke(p, [[top[0] - n.dir[0] * 0.6, top[1] - n.dir[1] * 0.6], [low[0] - n.dir[0] * 0.6, low[1] - n.dir[1] * 0.6]], shades(wood).highlight, 0.8, 0.8);
    const t = shades(wood);
    for (const q of [0.35, 0.7]) {
      const x = top[0] + (low[0] - top[0]) * q;
      const y = top[1] + (low[1] - top[1]) * q;
      stroke(p, [[x - n.dir[0] * 2.1, y - n.dir[1] * 2.1], [x + n.dir[0] * 2.4, y + n.dir[1] * 2.4]], p.ink, 2);
      stroke(p, [[x - n.dir[0] * 1.9, y - n.dir[1] * 1.9], [x + n.dir[0] * 2.2, y + n.dir[1] * 2.2]], t.light, 1);
    }
    stroke(p, [[top[0] + n.dir[0] * 0.2, top[1] + n.dir[1] * 0.2], [top[0] + n.dir[0] * 3 + 1, top[1] + 2.2]], rope, 0.9);
  };
}

/* ------------------------------------------------------------------------------------ */
/* Sheep                                                                                 */
/* ------------------------------------------------------------------------------------ */

export const SHEEP_BUILD: Build = {
  len: 15,
  depth: 6,
  leg: 8,
  legW: 2,
  hoof: 1.2,
  round: 2.2,
  bend: 0.6,
  tuck: 0,
  neck: { len: 4.6, w0: 5.4, w1: 4.6, rise: 0.5, at: 0.1 },
};

export interface SheepLook {
  wool: string;
  /** Face, ears and legs. */
  face: string;
  muzzle?: string;
  ear?: string;
  /** Curled ram horns. */
  horns?: string;
  shorn?: boolean;
  lamb?: boolean;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  /** Patches of another colour on the fleece. */
  marks?: Marking;
  /** Overall size of the animal. */
  size?: number;
  /** A wool-white face keeps its tuft. */
  tuft?: boolean;
}

export function drawSheep(p0: Pen, o: SheepLook): void {
  const lamb = o.lamb === true;
  const p = scaled(p0, (lamb ? 0.72 : 1) * (o.size ?? 1));
  const rand = p.rand.fork('fleece');
  const ry = o.shorn ? 5.6 : 6.6;
  const rx = o.shorn ? 9.6 : 10.4;
  const dark = shades(o.face);
  quadruped(p, {
    build: lamb ? { ...SHEEP_BUILD, leg: 8.6, legW: 1.9 } : SHEEP_BUILD,
    coat: o.face,
    hoof: dark.deep,
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    headLen: lamb ? 9.4 : 8.8,
    farTone: dark.deep,
    centre: true,
    tail: 2,
    shadowLen: 0.75,
    front: (q, a) => {
      const cy = a.belly - ry + (a.lie ? 1.2 : 2.7);
      const nk = neckPoint(a, 0.12);
      const body = fleeceOutline(rand, 0, cy, rx, ry, 9, o.shorn ? 0.05 : 0.2, 0.3);
      const ruff = fleeceOutline(rand, nk.c[0] + 0.6, nk.c[1] + 0.2, o.shorn ? 3.6 : 5.2, o.shorn ? 3.6 : 4.8, 6, o.shorn ? 0.05 : 0.2, 0.1);
      const t = shades(o.wool);
      paintMass(q, [body, ruff], {
        base: o.wool,
        belly: cy + ry * 0.5,
        marks: () => o.marks?.(q, { x0: -rx, y0: cy - ry, x1: rx + 2, y1: cy + ry }, 'wool'),
        detail: () => {
          if (o.shorn) return;
          curls(q, 0, cy, rx - 1.6, ry - 1.4, 9, t.deep);
          curls(q, nk.c[0] + 0.6, nk.c[1], 3, 2.6, 2, t.deep);
        },
      });
    },
    head: (hp) =>
      sheepHead(hp, {
        face: o.face,
        wool: o.wool,
        muzzle: o.muzzle ?? shades(o.face).light,
        ear: o.ear ?? shades(o.face).shade,
        horns: o.horns,
        tuft: o.tuft ?? !o.shorn,
        size: lamb ? 1.1 : 1,
      }),
  });
}

/* ------------------------------------------------------------------------------------ */
/* Goats                                                                                 */
/* ------------------------------------------------------------------------------------ */

export const GOAT_BUILD: Build = {
  len: 19,
  depth: 8.8,
  leg: 8.2,
  legW: 2.3,
  hoof: 1.4,
  round: 2.4,
  back: 0.2,
  hip: 0.4,
  tuck: 0.8,
  chest: 0.2,
  bend: 1.2,
  neck: { len: 6, w0: 6, w1: 4.4, rise: 0.6, arch: 0.05, at: 0.06 },
};

export interface GoatLook {
  coat: string;
  face?: string;
  /** Darker legs, belly and face points. */
  points?: string;
  beard?: string;
  horns?: { color: string; size: number };
  marks?: Marking;
  kid?: boolean;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  size?: number;
  headSize?: number;
}

export function drawGoat(p0: Pen, o: GoatLook): void {
  const kid = o.kid === true;
  const p = scaled(p0, (kid ? 0.7 : 1) * (o.size ?? 1));
  const t = shades(o.coat);
  const hs = o.headSize ?? (kid ? 1.15 : 1);
  quadruped(p, {
    build: kid ? { ...GOAT_BUILD, leg: 10, neck: { ...GOAT_BUILD.neck, len: 5.2 } } : GOAT_BUILD,
    coat: o.coat,
    hoof: '#35291f',
    marks: o.marks,
    legMarks: o.points ? band(o.points, -GOAT_BUILD.leg + 1.2, 3) : undefined,
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    headLen: 10.2 * hs,
    farTone: o.points ? shades(o.points).shade : t.shade,
    centre: true,
    tail: 3,
    behind: (q, a) => {
      const [x, y] = a.tailRoot;
      paintMass(q, [leaf([x + 0.6, y + 0.6], -1.15, 4.2, 2.8, 0.5)], { base: o.points ?? o.coat, relief: 0.7, line: 0.9 });
    },
    head: (hp) =>
      goatHead(hp, {
        coat: o.points ?? o.coat,
        face: o.face ?? o.coat,
        muzzle: o.points ? shades(o.points).light : t.light,
        ear: t.shade,
        horns: o.horns,
        beard: o.beard ?? (kid ? undefined : t.light),
        size: hs,
      }),
  });
}

/* ------------------------------------------------------------------------------------ */
/* Pigs                                                                                  */
/* ------------------------------------------------------------------------------------ */

export const PIG_BUILD: Build = {
  len: 20,
  depth: 11.6,
  leg: 4.6,
  legW: 3,
  hoof: 1.4,
  round: 2.3,
  back: 0.7,
  hip: 0.2,
  tuck: 0.15,
  chest: 0.2,
  bend: 0.5,
  neck: { len: 3.8, w0: 9.4, w1: 8.4, rise: 0.12, at: 0 },
};

export interface PigLook {
  coat: string;
  face?: string;
  snout?: string;
  ear?: string;
  marks?: Marking;
  piglet?: boolean;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  size?: number;
  /** Colour of a stripe of mud. */
  mud?: boolean;
}

function curlTail(p: Pen, a: Anat, color: string): void {
  const [x, y] = a.tailRoot;
  const pts: Vec2[] = [];
  for (let i = 0; i <= 7; i++) {
    const t = (i / 7) * 5;
    const r = 2.2 - i * 0.18;
    pts.push([x - 0.4 + Math.sin(t) * r - i * 0.1, y - 1.2 - (1 - Math.cos(t)) * r * 0.9 - i * 0.14]);
  }
  horn(p, pts, 1.5, 0.8, color);
}

export function drawPig(p0: Pen, o: PigLook): void {
  const baby = o.piglet === true;
  const p = scaled(p0, (baby ? 0.6 : 1) * (o.size ?? 1));
  const t = shades(o.coat);
  const mudMark: Marking | undefined = o.mud ? speckles({ color: '#7a5a3a', count: 34, size: [0.7, 1.7], alpha: 0.7 }) : undefined;
  quadruped(p, {
    build: baby ? { ...PIG_BUILD, leg: 5.6, neck: { ...PIG_BUILD.neck, len: 3.6 } } : PIG_BUILD,
    coat: o.coat,
    hoof: '#3a2a26',
    marks: o.marks && mudMark ? together(o.marks, mudMark) : (o.marks ?? mudMark),
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    headLen: baby ? 15.6 : 12.4,
    farTone: t.shade,
    centre: true,
    tail: 3,
    shadowLen: 0.62,
    front: (q, a) => curlTail(q, a, t.shade),
    head: (hp) =>
      pigHead(hp, {
        coat: o.coat,
        face: o.face,
        snout: o.snout ?? shades(o.coat).light,
        ear: o.ear ?? t.shade,
        marks: o.marks,
        size: baby ? 1.2 : 0.95,
      }),
  });
}
