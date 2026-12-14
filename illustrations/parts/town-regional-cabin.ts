import { darken, lighten, rgba } from '../kit/colors';
import { ellipse, line, rect } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, at, box, castShadow, drawBox, extent, fitCam, groundTufts, logEnds, makeCam, puffs, wallFace } from './town-regional';
import { door, roundWin, win } from './town-regional-parts';
import { antlers, barrel, fence, flowerPatch, mushroom, pelt, rocks, snowDrift, stump, woodpile } from './town-regional-props';
import { gableBoards } from './town-regional-homes';
import { chimney, gableRoof, planeSurf, roofSurface, type Roof } from './town-regional-roof';

type Prop = 'wood' | 'stump' | 'barrel' | 'pelt' | 'antlers' | 'mush' | 'flowers' | 'fence' | 'snow' | 'lantern' | 'rocks' | 'boxes';

interface CabinSpec {
  ridge: 'u' | 'v';
  cam: number;
  a: number;
  b: number;
  h: number;
  rise: number;
  logs: string;
  roof: Roof;
  door: string;
  trim: string;
  chim: string;
  props: Prop[];
  glow?: boolean;
  moss?: boolean;
  porch?: boolean;
  boards: string;
}

const CABIN: CabinSpec[] = [
  { ridge: 'u', cam: 26, a: 46, b: 36, h: 24, rise: 19, logs: '#a9794a', roof: { kind: 'shingle', color: '#7c5a3c' }, door: '#6b4a2b', trim: '#5b6d3a', chim: '#9a948a', props: ['wood', 'stump', 'barrel'], boards: '#d2b27c' },
  { ridge: 'u', cam: 26, a: 46, b: 36, h: 24, rise: 20, logs: '#8b6a48', roof: { kind: 'plank', color: '#7c6a52', snow: 0.9 }, door: '#4a3826', trim: '#3f5a73', chim: '#8f9aa6', props: ['snow', 'wood', 'lantern'], glow: true, boards: '#c9b79a' },
  { ridge: 'v', cam: 24, a: 36, b: 48, h: 23, rise: 18, logs: '#6e5a3a', roof: { kind: 'shingle', color: '#5f5a3a', moss: 0.85 }, door: '#4f6a3a', trim: '#4f6a3a', chim: '#7d8a72', props: ['mush', 'flowers', 'barrel'], moss: true, boards: '#8a7a56' },
  { ridge: 'v', cam: 24, a: 36, b: 50, h: 24, rise: 18, logs: '#c49a62', roof: { kind: 'shingle', color: '#a3472f' }, door: '#356c8a', trim: '#356c8a', chim: '#b8b0a2', props: ['flowers', 'wood', 'fence'], porch: true, boards: '#efe2c0' },
  { ridge: 'u', cam: 26, a: 48, b: 38, h: 24, rise: 20, logs: '#5e5446', roof: { kind: 'turf', color: '#6f8f4a', accent: '#f3e9a8' }, door: '#3f3326', trim: '#6b4a2b', chim: '#8d8374', props: ['pelt', 'antlers', 'stump'], boards: '#9b8a6a' },
  { ridge: 'v', cam: 24, a: 38, b: 46, h: 25, rise: 17, logs: '#d0a864', roof: { kind: 'thatch', color: '#d1ac5a' }, door: '#a94836', trim: '#a94836', chim: '#c1b8a8', props: ['flowers', 'fence', 'barrel'], boards: '#f0e3c0' },
  { ridge: 'u', cam: 28, a: 44, b: 36, h: 22, rise: 18, logs: '#7d6a50', roof: { kind: 'slate', color: '#6f7d86' }, door: '#2f5a6e', trim: '#2f5a6e', chim: '#8d8374', props: ['boxes', 'rocks', 'lantern'], boards: '#a9966f' },
  { ridge: 'v', cam: 24, a: 36, b: 52, h: 24, rise: 21, logs: '#7a5c3c', roof: { kind: 'shingle', color: '#6e7a82', snow: 0.8 }, door: '#6b4a2b', trim: '#8a3b2e', chim: '#9aa3ab', props: ['snow', 'wood', 'stump'], glow: true, boards: '#d8d0bc' },
];

export const CABIN_VARIANTS = CABIN.length;

function lamp(ctx: Ctx2D, x: number, y: number): void {
  rect(ctx, x - 2, y, 4, 5, { fill: '#ffe08a', stroke: INK, width: 0.8 });
  line(ctx, [[x - 2.4, y + 5.4], [x + 2.4, y + 5.4]], INK, 1);
  line(ctx, [[x - 2.4, y - 0.4], [x, y - 2], [x + 2.4, y - 0.4]], INK, 1);
  ellipse(ctx, x, y + 2.5, 6, 6, { fill: rgba('#ffd978', 0.22) });
}

type Role = 'gableFront' | 'gableSide' | 'longFront' | 'longSide';

function facePaint(ctx: Ctx2D, rand: Rng, s: CabinSpec, role: Role, w: number, h: number): void {
  const frame = darken(s.logs, 0.45);
  const shut = s.trim;
  const wy = h * 0.42;
  const dh = Math.min(h - 3, 19);
  const winAt = (cx: number): void => win(ctx, cx - 3.3, wy, 6.6, 7.6, { frame, shutters: shut, cross: true, glow: s.glow, sill: lighten(frame, 0.2) });
  const doorAt = (x: number): void => door(ctx, x, 11, dh, { color: s.door, strap: '#3a3f46', knob: '#d8b24a', step: '#8d8374' });
  if (role === 'gableFront') {
    doorAt(w / 2 - 5.5);
    if (w > 34) { winAt(w * 0.17); winAt(w * 0.83); }
    roundWin(ctx, w / 2, h + s.rise * 0.36, 3.2, frame, !!s.glow);
  } else if (role === 'gableSide') {
    winAt(w / 2);
    roundWin(ctx, w / 2, h + s.rise * 0.36, 3.2, frame, !!s.glow);
  } else if (role === 'longFront') {
    doorAt(w * 0.28);
    winAt(w * 0.72);
    winAt(w * 0.1);
  } else {
    winAt(w * 0.3);
    winAt(w * 0.7);
  }
  const doorX = role === 'gableFront' ? w / 2 : role === 'longFront' ? w * 0.28 + 5.5 : -1;
  if (doorX >= 0) {
    if (s.props.includes('antlers')) antlers(ctx, doorX, dh + 4, 1.1);
    if (s.props.includes('pelt')) { pelt(ctx, doorX + 11, 6, 9, 13, '#9a7a56'); pelt(ctx, doorX - 20, 8, 8, 11, '#7a6a5a'); }
    if (s.props.includes('lantern')) lamp(ctx, doorX + 12, h * 0.55);
  }
  if (s.moss) {
    for (let i = 0; i < w / 5; i++) ellipse(ctx, rand.range(0, w), rand.range(0, h * 0.5), rand.range(2, 6), rand.range(1, 2.6), { fill: rgba(rand.chance(0.5) ? '#6f9a3c' : '#4f7a2a', 0.5) });
  }
}

export function drawCabin(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = CABIN[variant % CABIN.length]!;
  const alongV = s.ridge === 'v';
  const bx = box(0, 0, s.a, s.b, s.h);
  const over = 4.5;
  const cu = alongV ? s.a / 2 - 3.5 : s.a * 0.56;
  const cv = alongV ? s.b * 0.66 : s.b / 2 - 3.5;
  const extra: Array<readonly [number, number, number]> = [[-16, s.b * 0.9, 0], [-14, -14, 0], [s.a + 12, -12, 0], [cu, cv, s.h + s.rise + 20]];
  const c = fitCam(makeCam(s.cam, 'v'), extent(bx, s.rise + 10, over, extra), w, h, 6);
  castShadow(ctx, c, bx, 8);
  groundTufts(ctx, rand, at(c, -3, s.b), at(c, -3, 2), 8, '#6f9a3c');
  groundTufts(ctx, rand, at(c, 2, -3), at(c, s.a, -3), 6, '#6f9a3c');

  if (s.props.includes('wood')) {
    if (alongV) woodpile(ctx, c, rand, -13, s.b * 0.72, 22, 3);
    else woodpile(ctx, c, rand, s.a * 0.45, -24, 20, 3);
  }
  const wall = { kind: 'logs', color: s.logs, course: 6 } as const;
  const gR = !alongV ? 0 : s.rise;
  const gL = alongV ? 0 : s.rise;
  wallFace(ctx, c, bx, 'R', rand, { wall, gable: gR, eave: gR ? 0 : 5, paint: (ww, hh) => facePaint(ctx, rand, s, alongV ? 'gableSide' : 'longSide', ww, hh) });
  wallFace(ctx, c, bx, 'L', rand, { wall, gable: gL, eave: gL ? 0 : 5, paint: (ww, hh) => facePaint(ctx, rand, s, alongV ? 'longFront' : 'gableFront', ww, hh) });
  for (const [u, v] of [[0, 0], [0, s.b], [s.a, 0]] as const) logEnds(ctx, at(c, u, v), s.h, 6, s.logs, 0);

  if (s.porch) {
    const depth = 12;
    const v0 = s.b * 0.5 - 12;
    const len = 24;
    const deck = box(-depth, v0, depth, len, 2.5);
    drawBox(ctx, c, deck, rand, { left: { wall: { kind: 'planks', color: '#a3794a' } }, right: { wall: { kind: 'planks', color: '#a3794a' } }, top: '#c4975e' });
    for (const v of [v0 + 1.5, v0 + len - 1.5]) {
      const g = at(c, -depth + 1.5, v, 2.5);
      const t = at(c, -depth + 1.5, v, s.h - 7);
      line(ctx, [g, t], INK, 3.2);
      line(ctx, [g, t], '#d8c08a', 1.8);
    }
    const ze = s.h - 8;
    const zr = s.h - 1;
    const pr = planeSurf(at(c, -depth - 2, v0 - 2, ze), at(c, -depth - 2, v0 + len + 2, ze), at(c, 0, v0 + len + 2, zr), at(c, 0, v0 - 2, zr));
    roofSurface(ctx, pr, s.roof, true, rand, 2.4);
  }

  const g = gableRoof(ctx, c, bx, { roof: s.roof, ridge: s.ridge, rise: s.rise, over, th: 3.2 }, rand);
  const apex = g.ridgeFrom;
  const eA = at(c, -over, -over, s.h);
  const eB = alongV ? at(c, s.a + over, -over, s.h) : at(c, -over, s.b + over, s.h);
  gableBoards(ctx, eA, eB, apex, s.boards, 1.5, 'none');

  chimney(ctx, c, { u: cu, v: cv, w: 7, d: 7, zTop: g.zRidge + 7, base: (u, v) => g.zAt(u, v) - 2.5, color: s.chim });
  const top = at(c, cu + 3.5, cv + 3.5, g.zRidge + 7);
  puffs(ctx, top[0], top[1] - 2, 3, 0.85);

  if (s.props.includes('barrel')) {
    const p = alongV ? at(c, -9, s.b * 0.2) : at(c, s.a * 0.82, -8);
    barrel(ctx, p[0], p[1], 11, '#8a6234');
  }
  if (s.props.includes('stump')) {
    const p = alongV ? at(c, -12, s.b * 0.3) : at(c, -14, s.b * 0.08);
    stump(ctx, p[0], p[1], 5, 6);
  }
  if (s.props.includes('boxes')) {
    const p = at(c, s.a * 0.7, -9);
    barrel(ctx, p[0], p[1], 10, '#7a5a38');
    barrel(ctx, p[0] + 9, p[1] + 2, 9, '#8a6234');
  }
  if (s.props.includes('rocks')) {
    const p = at(c, -9, s.b * 0.8);
    rocks(ctx, rand, p[0], p[1], 4, 8);
  }
  if (s.props.includes('mush')) {
    const p = at(c, -6, s.b * 0.85);
    mushroom(ctx, p[0], p[1], 5);
    mushroom(ctx, p[0] + 6, p[1] + 2, 3.4, '#d9a441');
  }
  if (s.props.includes('flowers')) {
    const p = alongV ? at(c, -6, s.b * 0.2) : at(c, s.a * 0.3, -6);
    flowerPatch(ctx, rand, p[0], p[1], 9, 7, ['#e86a8a', '#f5e07a', '#ffffff', '#b58be8']);
  }
  if (s.props.includes('fence')) {
    fence(ctx, c, rand, -20, -14, -20, s.b * 0.6, 8, '#d8c08a');
    fence(ctx, c, rand, -20, -14, s.a * 0.7, -14, 8, '#d8c08a');
  }
  if (s.props.includes('snow')) {
    snowDrift(ctx, rand, at(c, -4, s.b * 0.95), at(c, -4, 4), 4);
    snowDrift(ctx, rand, at(c, 4, -4), at(c, s.a, -4), 4);
  }
}
