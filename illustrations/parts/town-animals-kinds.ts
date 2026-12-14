import { shades } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { quadPts, tube } from './nature-common';
import { type Marking, type Pen, mapPts, oval, paintMass, patches, pt, stroke } from './town-animals';
import { type CowHead, cowHead } from './town-animals-heads';
import { type Anat, type Build, type Gait, type NeckPose, neckPoint, quadruped } from './town-animals-rig';

/* ------------------------------------------------------------------------------------ */
/* Cattle                                                                                */
/* ------------------------------------------------------------------------------------ */

export const COW_BUILD: Build = {
  len: 30,
  depth: 15,
  leg: 11.4,
  legW: 4.4,
  hoof: 2.4,
  round: 2.5,
  back: 0.4,
  hip: 1.6,
  tuck: 0.7,
  chest: 0.45,
  bend: 1,
  neck: { len: 7.5, w0: 10.5, w1: 8, rise: 0.34, arch: 0.06, at: 0.08 },
};

export interface CowLook {
  coat: string;
  face?: string;
  /** Patch colour and how many patches. */
  spot?: string;
  spots?: number;
  extra?: Marking;
  muzzle?: string;
  horns?: CowHead['horns'];
  ring?: boolean;
  bell?: boolean;
  udder?: boolean;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  build?: Build;
  hoof?: string;
  tail?: string;
  tailLen?: number;
  headSize?: number;
  /** Painted over the body before the head (yokes, blankets). */
  front?: (p: Pen, a: Anat) => void;
}

function ropeTail(p: Pen, a: Anat, color: string, tuft: string, len: number, swing: number): void {
  const [x, y] = a.tailRoot;
  const pts = quadPts([x, y + 0.6], [x - 3 - swing, y + len * 0.45], [x - 1.2 - swing * 0.7, y + len], 5);
  tube(p.ctx, mapPts(p, pts), 2 * p.k, 1.3 * p.k, color, { ink: p.ink, inkW: p.inkW * 0.9, shaded: false });
  const end = pts[pts.length - 1]!;
  paintMass(p, [oval(end[0] - 0.2, end[1] + 1.4, 1.5, 2.7, 10, 0.1)], { base: tuft, relief: 0.6, line: 0.9 });
}

function udderOf(p: Pen, a: Anat): void {
  const x = a.legs.hindX + 6.4;
  paintMass(p, [oval(x, a.bot(x) + 0.2, 3.6, 2.6, 10)], { base: '#e9a79d', relief: 0.6, line: 0.9 });
}

function bellOf(p: Pen, a: Anat): void {
  const n = neckPoint(a, 0.34);
  const half = n.w / 2;
  const l: Vec2 = [n.c[0] - n.up[0] * half, n.c[1] - n.up[1] * half];
  const r: Vec2 = [n.c[0] + n.up[0] * half, n.c[1] + n.up[1] * half];
  stroke(p, [l, r], p.ink, 2.4);
  stroke(p, [l, r], '#7a4a2a', 1.3);
  paintMass(p, [oval(l[0] - n.up[0] * 0.4, l[1] - n.up[1] * 0.4 + 1.2, 1.9, 2.1, 9)], { base: '#e0b43a', relief: 0.9, line: 0.9 });
  const [bx, by] = pt(p, l[0] - n.up[0] * 0.4, l[1] - n.up[1] * 0.4 + 2.4);
  p.ctx.fillStyle = '#4a3a1a';
  p.ctx.beginPath();
  p.ctx.arc(bx, by, 0.5 * p.k, 0, Math.PI * 2);
  p.ctx.fill();
}

export function drawCow(p: Pen, o: CowLook): void {
  const marks = o.spot ? patches({ color: o.spot, count: o.spots ?? 6, size: [3.2, 6], squash: 0.85 }) : o.extra;
  quadruped(p, {
    build: o.build ?? COW_BUILD,
    coat: o.coat,
    hoof: o.hoof ?? '#3d322b',
    marks,
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    headLen: 12.8 * (o.headSize ?? 1),
    farTone: shades(o.coat).shade,
    centre: true,
    tail: 3,
    behind: (q, a) => {
      if (o.udder && !o.lie) udderOf(q, a);
    },
    front: (q, a) => {
      ropeTail(q, a, o.tail ?? o.coat, o.spot ?? shades(o.coat).deep, o.tailLen ?? 12, o.gait === 'walk' ? 1.6 : 0.2);
      o.front?.(q, a);
      if (o.bell) bellOf(q, a);
    },
    head: (hp) =>
      cowHead(hp, {
        coat: o.coat,
        face: o.face,
        marks: o.spot ? patches({ color: o.spot, count: 1, size: [2.2, 3], squash: 0.9 }) : undefined,
        muzzle: o.muzzle ?? '#e9b3a6',
        ear: o.spot ?? shades(o.coat).shade,
        horns: o.horns,
        ring: o.ring,
        size: o.headSize,
      }),
  });
}
