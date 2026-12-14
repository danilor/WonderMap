import { line, shades } from '../kit/draw';
import { ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { quadPts } from './nature-common';
import { type Marking, type Pen, band, fillPoly, oval, paintMass, pt, stroke } from './town-animals';
import { forelock, horseHead } from './town-animals-heads';
import { type Anat, type Build, type Gait, type NeckPose, neckPoint, quadruped } from './town-animals-rig';

/* ------------------------------------------------------------------------------------ */
/* Horses, donkeys and their tack                                                        */
/* ------------------------------------------------------------------------------------ */

export const HORSE_BUILD: Build = {
  len: 33,
  depth: 15.4,
  leg: 15.4,
  legW: 3.8,
  hindW: 1.3,
  hoof: 2.4,
  round: 2.5,
  back: 0.3,
  hip: 0.8,
  tuck: 1.2,
  chest: 0.35,
  bend: 1.9,
  neck: { len: 13.5, w0: 11, w1: 6.2, rise: 0.98, arch: 0.1, at: 0.05 },
};

export const DONKEY_BUILD: Build = {
  len: 27,
  depth: 13,
  leg: 12.6,
  legW: 3.4,
  hoof: 2.2,
  round: 2.5,
  back: 0.3,
  hip: 0.4,
  tuck: 0.6,
  chest: 0.3,
  bend: 1.3,
  neck: { len: 9.5, w0: 8.6, w1: 6, rise: 0.66, arch: 0.04, at: 0.07 },
};

export interface Gear {
  blanket: string;
  trim: string;
  leather: string;
  reins?: boolean;
}

export interface Pack {
  basket: string;
  load: 'hay' | 'apples' | 'sacks' | 'jugs' | 'none';
  cloth: string;
}

export interface HorseLook {
  coat: string;
  mane: string;
  tail?: string;
  muzzle?: string;
  blaze?: string;
  /** Colour and height of white socks. */
  socks?: { color: string; h: number };
  marks?: Marking;
  gait?: Gait;
  neck?: NeckPose;
  lie?: boolean;
  gear?: Gear;
  pack?: Pack;
  donkey?: boolean;
  earsBack?: boolean;
  tailLift?: number;
  build?: Build;
  /** Stand-up mane (donkeys, ponies) instead of a flowing one. */
  short?: boolean;
  /** Scale of the head. */
  headSize?: number;
}

function maneOf(p: Pen, a: Anat, color: string, len: number, short: boolean): void {
  const rand = p.rand.fork('mane');
  const n = 8;
  const upper: Vec2[] = [];
  const lower: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const q = neckPoint(a, 0.03 + (0.95 * i) / n);
    const half = q.w / 2;
    const out = short ? 1.7 : 0.9;
    upper.push([q.c[0] + q.up[0] * (half + out), q.c[1] + q.up[1] * (half + out)]);
    const drop = len * (i % 2 ? rand.range(0.4, 0.65) : rand.range(0.8, 1.1));
    lower.push([q.c[0] + q.up[0] * (half - drop), q.c[1] + q.up[1] * (half - drop)]);
  }
  const poly = [...upper, ...lower.reverse()];
  paintMass(p, [poly], { base: color, relief: 0.9, line: 0.9 });
  const t = shades(color);
  const mid = upper.map((u, i): Vec2 => [(u[0] + lower[n - i]![0]) / 2, (u[1] + lower[n - i]![1]) / 2]);
  stroke(p, mid, t.shade, 0.6, 0.6);
}

function flowTail(p: Pen, a: Anat, color: string, len: number, lift: number): void {
  const [x, y] = a.tailRoot;
  const end: Vec2 = [x - len * 0.42 - lift * 3, y + len * 0.95 - lift * 8];
  const ctrl: Vec2 = [x - 3.4 - lift * 4, y + len * 0.3 - lift * 3];
  const pts = quadPts([x + 0.6, y + 0.8], ctrl, end, 9).map(([px, py], i): Vec2 => [px + Math.sin(i * 0.9) * 1.1, py]);
  const poly = ribbon(pts, [2.6, 3.8, 4.6, 5.2, 5.2, 4.8, 4, 3, 1.8, 0.6]);
  paintMass(p, [poly], { base: color, relief: 1, line: 0.9 });
  stroke(p, pts.slice(1, 8).map(([px, py]): Vec2 => [px + 0.8, py]), shades(color).light, 0.6, 0.55);
}

function ropeTail(p: Pen, a: Anat, color: string, tuft: string, len: number): void {
  const [x, y] = a.tailRoot;
  const pts = quadPts([x + 0.2, y + 0.6], [x - 2.4, y + len * 0.5], [x - 1.4, y + len], 5);
  paintMass(p, [ribbon(pts, [1.9, 1.7, 1.5, 1.4, 1.3, 1.2])], { base: color, relief: 0.7, line: 0.9 });
  const end = pts[pts.length - 1]!;
  paintMass(p, [oval(end[0] - 0.1, end[1] + 1.2, 1.5, 2.6, 9, 0.1)], { base: tuft, relief: 0.7, line: 0.9 });
}

function saddleOf(p: Pen, a: Anat, g: Gear): { xc: number } {
  const xc = a.withers[0] - 5.2;
  const x0 = xc - 6.8;
  const x1 = xc + 5.8;
  const upper = [0, 0.25, 0.5, 0.75, 1].map((t): Vec2 => [x0 + (x1 - x0) * t, a.top(x0 + (x1 - x0) * t) - 0.4]);
  const yb = a.top(xc) + 7.8;
  paintMass(p, [[...upper, [x1 + 0.4, yb - 1.8], [x1 - 1, yb], [x0 + 1, yb], [x0 - 0.4, yb - 1.8]]], { base: g.blanket, relief: 0.9, line: 0.9 });
  stroke(p, [[x0 + 0.4, yb - 1.4], [x1 - 0.2, yb - 1.4]], g.trim, 1.1);
  stroke(p, [[x0 + 0.3, yb - 3.2], [x1 - 0.1, yb - 3.2]], g.trim, 0.55, 0.8);
  const ty = (x: number): number => a.top(x);
  const seat: Vec2[] = [[xc - 4.8, ty(xc - 4.8) + 0.4], [xc - 5.2, ty(xc - 4.8) - 3.4], [xc - 2.8, ty(xc - 3) - 2.4], [xc + 1.2, ty(xc + 1) - 2.2], [xc + 3.6, ty(xc + 3.6) - 3.8], [xc + 4.6, ty(xc + 4.4) - 0.8], [xc + 4.2, ty(xc + 4.2) + 0.8]];
  paintMass(p, [seat], { base: g.leather, relief: 1, line: 0.9 });
  const flap: Vec2[] = [[xc - 3.4, ty(xc) + 0.4], [xc + 3.6, ty(xc) + 0.4], [xc + 3.9, ty(xc) + 6.2], [xc - 3.5, ty(xc) + 6.4]];
  paintMass(p, [flap], { base: shades(g.leather).light, relief: 0.9, line: 0.9 });
  stroke(p, [[xc - 2.6, ty(xc) + 5.2], [xc + 3, ty(xc) + 5.2]], shades(g.leather).deep, 0.4, 0.7);
  const sx = xc + 0.6;
  const sy = ty(xc) + 6.4;
  stroke(p, [[sx, sy - 0.6], [sx + 0.3, sy + 3.4]], p.ink, 1.7);
  stroke(p, [[sx, sy - 0.6], [sx + 0.3, sy + 3.4]], g.leather, 0.8);
  paintMass(p, [oval(sx + 0.3, sy + 4.4, 1.9, 1.4, 9)], { base: '#b8bcc4', relief: 0.8, line: 0.85 });
  fillPoly(p, oval(sx + 0.3, sy + 4.5, 0.9, 0.55, 8), p.ink);
  return { xc };
}

function reinsOf(hp: Pen, a: Anat, p: Pen, xc: number, leather: string, donkey: boolean): void {
  const mouth = pt(hp, donkey ? 12.6 : 13.4, 3.6);
  const grip = pt(p, xc + 3.6, a.top(xc + 3.6) - 3.2);
  const low = Math.min(Math.max(mouth[1], grip[1]) + 3.2 * p.k, p.oy - 1.6 * p.k);
  const pts = quadPts(mouth, [(mouth[0] + grip[0]) / 2, low], grip, 9);
  line(p.ctx, pts, p.ink, 1.7, { smooth: false });
  line(p.ctx, pts, leather, 0.8, { smooth: false });
}

/* ------------------------------------------------------------------------------------ */
/* A donkey's load                                                                       */
/* ------------------------------------------------------------------------------------ */

function packOf(p: Pen, a: Anat, pk: Pack): void {
  const xc = a.withers[0] - 4.4;
  const x0 = xc - 5.4;
  const x1 = xc + 5.4;
  const yt = a.top(xc);
  const heap = (): void => {
    if (pk.load === 'hay') {
      paintMass(p, [[[x0 - 1, yt + 0.4], [x0 + 0.4, yt - 5.6], [xc, yt - 8.2], [x1 - 0.4, yt - 5.4], [x1 + 1, yt + 0.4]]], { base: '#d9b95a', relief: 1, line: 0.9 });
      stroke(p, [[x0 + 1, yt - 1.4], [xc - 1, yt - 5.6]], '#a98638', 0.5, 0.8);
      stroke(p, [[xc + 1, yt - 1.2], [x1 - 1.6, yt - 4.4]], '#a98638', 0.5, 0.8);
    } else if (pk.load === 'apples') {
      paintMass(p, [[[x0 - 0.4, yt + 0.4], [x0 + 0.4, yt - 3], [x1 - 0.4, yt - 3], [x1 + 0.4, yt + 0.4]]], { base: '#3a2a1a', relief: 0.6, line: 0.9 });
      [[-3.6, -3.4], [-1.2, -4.8], [1.4, -3.8], [3.6, -4.6], [-0.2, -2.6]].forEach(([dx, dy], i) => paintMass(p, [oval(xc + dx!, yt + dy!, 1.9, 1.8, 8)], { base: i % 2 ? '#c4362c' : '#d86a2a', relief: 0.9, line: 0.8 }));
    } else if (pk.load === 'sacks') {
      paintMass(p, [[[x0 - 0.4, yt + 0.4], [x0 - 0.6, yt - 4.6], [xc - 1.2, yt - 6.2], [xc + 0.4, yt - 3], [xc + 1.8, yt - 6], [x1 + 0.8, yt - 4.2], [x1 + 0.4, yt + 0.4]]], { base: '#d8c79c', relief: 1, line: 0.9 });
      stroke(p, [[xc - 2.4, yt - 4.6], [xc - 0.4, yt - 3.6]], '#8a6a3a', 0.7);
    } else if (pk.load === 'jugs') {
      paintMass(p, [oval(xc - 2.6, yt - 3.2, 2.5, 3.4, 9)], { base: '#b5683a', relief: 1, line: 0.9 });
      paintMass(p, [oval(xc + 2.4, yt - 3.6, 2.5, 3.8, 9)], { base: '#c47a44', relief: 1, line: 0.9 });
      stroke(p, [[xc - 3.6, yt - 3.6], [xc - 1.6, yt - 3.6]], '#7a3c1c', 0.5, 0.8);
    }
  };
  heap();
  const wide = x1 - x0;
  const yb = yt + 11;
  const basket: Vec2[] = [[x0 - 1, yt + 1.4], [x1 + 1, yt + 1.4], [x1 - 0.4, yb - 1], [x1 - 1.6, yb], [x0 + 1.6, yb], [x0 + 0.4, yb - 1]];
  paintMass(p, [basket], {
    base: pk.basket,
    relief: 1,
    line: 0.95,
    detail: () => {
      const dark = shades(pk.basket).deep;
      for (let i = 1; i < 5; i++) stroke(p, [[x0 - 1 + (wide * i) / 5, yt + 2], [x0 + (wide * i) / 5 + 0.2, yb]], dark, 0.45, 0.55);
      for (let j = 1; j < 3; j++) stroke(p, [[x0 - 1, yt + 1.4 + j * 3.2], [x1 + 1, yt + 1.4 + j * 3.2]], dark, 0.45, 0.55);
      stroke(p, [[x0 - 1, yt + 2.2], [x1 + 1, yt + 2.2]], shades(pk.basket).highlight, 1.3, 0.8);
    },
  });
  stroke(p, [[x0 - 1.4, yt + 0.8], [x1 + 1.4, yt + 0.8]], p.ink, 2.1);
  stroke(p, [[x0 - 1.4, yt + 0.8], [x1 + 1.4, yt + 0.8]], pk.cloth, 1.2);
}

/* ------------------------------------------------------------------------------------ */
/* The painters                                                                          */
/* ------------------------------------------------------------------------------------ */

export function drawHorse(p: Pen, o: HorseLook): void {
  const d = o.donkey === true;
  const t = shades(o.coat);
  const sock = o.socks ? { marks: bandMark(o.socks.color, o.socks.h) } : undefined;
  let xc = 0;
  quadruped(p, {
    build: o.build ?? (d ? DONKEY_BUILD : HORSE_BUILD),
    coat: o.coat,
    hoof: d ? '#4a4038' : '#2f2620',
    marks: o.marks,
    legMarks: sock?.marks,
    gait: o.gait,
    neck: o.neck,
    lie: o.lie,
    headLen: (d ? 14 : 15) * (o.headSize ?? 1),
    farTone: t.shade,
    centre: true,
    tail: d ? 3 : 8 + (o.tailLift ?? 0) * 3,
    behind: (q, a) => {
      if (d) ropeTail(q, a, o.tail ?? o.coat, o.mane, 11);
      else flowTail(q, a, o.tail ?? o.mane, 15, o.tailLift ?? 0);
    },
    front: (q, a) => {
      if (o.pack) packOf(q, a, o.pack);
      else if (o.gear) xc = saddleOf(q, a, o.gear).xc;
      maneOf(q, a, o.mane, d ? 3.6 : 5.6, o.short ?? d);
    },
    head: (hp) =>
      horseHead(hp, {
        coat: o.coat,
        muzzle: o.muzzle ?? (d ? '#e6dccb' : t.deep),
        ear: t.shade,
        mane: o.mane,
        blaze: o.blaze,
        donkey: d,
        bridle: o.gear !== undefined,
        leather: o.gear?.leather,
        earsBack: o.earsBack,
        size: o.headSize,
      }),
    after: (hp, a, q) => {
      if (!d) forelock(hp, o.mane, 1);
      if (o.gear?.reins) reinsOf(hp, a, q, xc, o.gear.leather, d);
    },
  });
}

function bandMark(color: string, h: number): Marking {
  return band(color, -h, 3);
}
