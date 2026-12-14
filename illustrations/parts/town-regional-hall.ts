import { darken, lighten, rgba } from '../kit/colors';
import { clipped, ellipse, line, linearGradient, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, box, castShadow, drawBox, extent, fitCam, groundTufts, makeCam, onFace, strokeSegs, wallFace, type Box, type Cam, type FaceOpts, type Pt3, type Wall } from './town-regional';
import { bambooClump, bonsai, eaveBeam, eastDoor, finial, lattice, pillar, shoji, stairs, stoneLantern, streamer } from './town-regional-east';
import { hipRoof, type HipGeom } from './town-regional-hip';
import { banner, flowerPatch, jar, lantern, rocks, snowDrift, type Emblem } from './town-regional-props';
import type { Roof } from './town-regional-roof';

type Gate = 'roof' | 'torii' | 'moon';
type Extra = 'banners' | 'lanterns' | 'stonelamp' | 'bamboo' | 'bonsai' | 'pots' | 'snow' | 'flowers' | 'brazier' | 'streamers' | 'rocks';

interface HallSpec {
  wall: Wall;
  pillar: string;
  beam: string;
  gold: string;
  roof: Roof;
  edge: string;
  stone: string;
  paving: string;
  fence: Wall;
  cap: string;
  door: string;
  lamp: string;
  win: 'shoji' | 'lattice';
  paper?: string;
  glow?: boolean;
  gate: Gate;
  sweep: number;
  curl: number;
  cloth: string;
  trim: string;
  emblem: Emblem;
  grass: string;
  extras: Extra[];
}

const HALL: HallSpec[] = [
  { wall: { kind: 'plaster', color: '#dcc89b' }, pillar: '#9a3a2a', beam: '#2f6f5a', gold: '#e2b94c', roof: { kind: 'tube', color: '#4f9a5a' }, edge: '#d9b44a', stone: '#a9a293', paving: '#bdb6a2', fence: { kind: 'plaster', color: '#d6c08e' }, cap: '#4f9a5a', door: '#8a3426', lamp: '#c8372d', win: 'lattice', glow: true, gate: 'roof', sweep: 1.6, curl: 5, cloth: '#3f8a4a', trim: '#e2b94c', emblem: 'disc', grass: '#6f9a3c', extras: ['banners', 'stonelamp', 'bamboo', 'lanterns'] },
  { wall: { kind: 'plaster', color: '#9c3a30' }, pillar: '#2a2428', beam: '#c0302a', gold: '#e6b840', roof: { kind: 'tube', color: '#3a363f' }, edge: '#c0302a', stone: '#57525a', paving: '#6d6872', fence: { kind: 'plaster', color: '#8a2f28' }, cap: '#2f2b33', door: '#2a2428', lamp: '#e0502a', win: 'lattice', glow: true, gate: 'roof', sweep: 1.9, curl: 6.5, cloth: '#b3302b', trim: '#e6b840', emblem: 'disc', grass: '#6d8a3a', extras: ['banners', 'brazier', 'lanterns'] },
  { wall: { kind: 'ice', color: '#d2e8f3' }, pillar: '#6e9fc4', beam: '#3f78a6', gold: '#eef7fc', roof: { kind: 'slate', color: '#86b6da', snow: 0.4 }, edge: '#f2f9fd', stone: '#bfd8e6', paving: '#dbe9f3', fence: { kind: 'ice', color: '#cfe3ef' }, cap: '#eef7fc', door: '#2f5b80', lamp: '#6fd0f0', win: 'lattice', glow: true, gate: 'roof', sweep: 1.5, curl: 4, cloth: '#3f78a6', trim: '#eef7fc', emblem: 'wave', grass: '#eaf3fa', extras: ['banners', 'snow', 'lanterns', 'rocks'] },
  { wall: { kind: 'plaster', color: '#f0eadb' }, pillar: '#4a3426', beam: '#3a2e26', gold: '#bda35a', roof: { kind: 'slate', color: '#4c545e' }, edge: '#2e343c', stone: '#8f8b82', paving: '#a8a398', fence: { kind: 'plaster', color: '#e8e0cc' }, cap: '#4c545e', door: '#5a3a26', lamp: '#d83a2c', win: 'shoji', paper: '#f6efd8', gate: 'torii', sweep: 1.4, curl: 3.2, cloth: '#f4efe2', trim: '#d83a2c', emblem: 'disc', grass: '#6f9a3c', extras: ['banners', 'stonelamp', 'bonsai'] },
  { wall: { kind: 'plaster', color: '#b3302b' }, pillar: '#8a1f1d', beam: '#1f5a8a', gold: '#f0c64a', roof: { kind: 'tube', color: '#e3b83c' }, edge: '#b3302b', stone: '#e8e2d2', paving: '#d8d2c0', fence: { kind: 'plaster', color: '#a52b27' }, cap: '#e3b83c', door: '#7f1f1c', lamp: '#d83a2c', win: 'lattice', glow: true, gate: 'roof', sweep: 1.8, curl: 5.5, cloth: '#e3b83c', trim: '#b3302b', emblem: 'diamond', grass: '#6f9a3c', extras: ['banners', 'lanterns', 'pots'] },
  { wall: { kind: 'plaster', color: '#f0e6c8' }, pillar: '#2f6a52', beam: '#b4482c', gold: '#e0b84a', roof: { kind: 'tube', color: '#2f8f86' }, edge: '#ecdfae', stone: '#9d978a', paving: '#b9b3a2', fence: { kind: 'plaster', color: '#f0e6c8' }, cap: '#2f8f86', door: '#a9482d', lamp: '#f08a2a', win: 'shoji', paper: '#f7ecd0', gate: 'moon', sweep: 1.6, curl: 4.5, cloth: '#2f8f86', trim: '#ecdfae', emblem: 'none', grass: '#7aa84a', extras: ['lanterns', 'bamboo', 'flowers', 'pots'] },
  { wall: { kind: 'planks', color: '#8a6a4a' }, pillar: '#b3321f', beam: '#4a3a2a', gold: '#d8b04a', roof: { kind: 'slate', color: '#707a86', snow: 0.65 }, edge: '#3f454e', stone: '#8f8b82', paving: '#c8ccd0', fence: { kind: 'stone', color: '#8f8b82', course: 5 }, cap: '#707a86', door: '#5a3a26', lamp: '#d83a2c', win: 'lattice', glow: true, gate: 'roof', sweep: 1.7, curl: 4.5, cloth: '#d9822b', trim: '#f3e7b8', emblem: 'stripe', grass: '#e6eef6', extras: ['snow', 'stonelamp', 'streamers'] },
  { wall: { kind: 'bamboo', color: '#c8b45a' }, pillar: '#7a5a32', beam: '#5a7a3a', gold: '#d8b85a', roof: { kind: 'thatch', color: '#c9a24c' }, edge: '#8a6a32', stone: '#8f8a7a', paving: '#b3a98a', fence: { kind: 'bamboo', color: '#c8b45a' }, cap: '#c9a24c', door: '#6a4a2a', lamp: '#e08a3a', win: 'shoji', paper: '#f2e6c0', gate: 'roof', sweep: 1.5, curl: 3, cloth: '#6a9a3c', trim: '#f3e7b8', emblem: 'stripe', grass: '#7aa84a', extras: ['bamboo', 'bonsai', 'pots', 'banners'] },
];

export const HALL_VARIANTS = HALL.length;

const A = 36;
const B = 116;
const D = 36;
const G = 82;
const PH = 4;
const WALL_H = 26;
const RISE = 20;
const OVER = 8;
const FENCE_H = 10;

function brazier(ctx: Ctx2D, x: number, y: number, s = 1): void {
  for (const k of [-1, 0, 1]) line(ctx, [[x + k * 2.6 * s, y - 6 * s], [x + k * 4.4 * s, y]], INK, 2);
  shape(ctx, [[x - 6 * s, y - 9 * s], [x + 6 * s, y - 9 * s], [x + 3.6 * s, y - 5 * s], [x - 3.6 * s, y - 5 * s]], { fill: linearGradient(ctx, x - 6 * s, 0, x + 6 * s, 0, ['#76727c', '#3a373f', '#1f1d22']), stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - 9 * s, 6 * s, 1.8 * s, { fill: '#17141a', stroke: INK, width: 0.8 });
  const flame = (dx: number, hh: number, col: string): void => shape(ctx, [[x + (dx - 2.2) * s, y - 9 * s], [x + (dx - 1.4) * s, y - (9 + hh * 0.55) * s], [x + dx * s, y - (9 + hh) * s], [x + (dx + 1.2) * s, y - (9 + hh * 0.5) * s], [x + (dx + 2.2) * s, y - 9 * s]], { fill: col, stroke: INK, width: 0.7, smooth: true });
  flame(-1.8, 8, '#e0502a');
  flame(2, 7, '#e0502a');
  flame(0, 11, '#f5a13a');
  flame(0, 6, '#ffe08a');
  ellipse(ctx, x, y - 14 * s, 9 * s, 7 * s, { fill: rgba('#ffb04a', 0.16) });
}

function hallPaint(ctx: Ctx2D, s: HallSpec, front: boolean, w: number, h: number): void {
  const frame = darken(s.pillar, 0.3);
  const win = (x: number, y: number, ww: number, hh: number): void => {
    if (s.win === 'shoji') shoji(ctx, x, y, ww, hh, frame, s.paper, !!s.glow);
    else lattice(ctx, x, y, ww, hh, frame, !!s.glow);
  };
  const pw = 3.8;
  const bh = 4.6;
  const free = h - bh;
  eaveBeam(ctx, w, h, bh, s.pillar, s.beam, s.gold);
  const bays = front ? 5 : 2;
  const bw = (w - pw) / bays;
  const inner = bw - pw;
  for (let i = 0; i < bays; i++) {
    const cx = i * bw + pw + inner / 2;
    if (front && i === 2) {
      const dw = 14;
      eastDoor(ctx, cx - dw / 2, dw, Math.min(free - 4.4, 18), s.door, s.gold);
    } else {
      const ww = Math.min(11, inner - 5);
      win(cx - ww / 2, free * 0.3, ww, free * 0.46);
    }
  }
  for (let k = 0; k <= bays; k++) pillar(ctx, k * bw, h, s.pillar, s.gold);
}

function fencePaint(ctx: Ctx2D, s: HallSpec, w: number, h: number): void {
  const capH = 3;
  rect(ctx, 0, h - capH, w, capH, { fill: s.cap, stroke: rgba(INK, 0.7), width: 0.6 });
  const ticks: Array<[number, number, number, number]> = [];
  for (let x = 1.3; x < w; x += 2.6) ticks.push([x, h - capH + 0.4, x, h - 0.4]);
  strokeSegs(ctx, ticks, rgba(INK, 0.45), 0.6);
  if (w < 12) return;
  const n = Math.max(1, Math.round(w / 26));
  const frame = darken(s.fence.color, 0.4);
  for (let i = 0; i <= n; i++) rect(ctx, (i * (w - 2.2)) / n, 0, 2.2, h - capH, { fill: darken(s.fence.color, 0.14), stroke: rgba(INK, 0.4), width: 0.5 });
  if (w > 40) {
    for (let i = 0; i < n; i++) lattice(ctx, ((i + 0.5) * w) / n - 4, 2.2, 8, 3.2, frame, false);
  }
}

function gatePaint(ctx: Ctx2D, s: HallSpec, front: boolean, w: number, h: number): void {
  const pw = 3.4;
  eaveBeam(ctx, w, h, 4, s.pillar, s.beam, s.gold);
  if (front) {
    const dw = Math.min(14, w - 2 * pw - 4);
    eastDoor(ctx, w / 2 - dw / 2, dw, h - 10, s.door, s.gold);
  }
  pillar(ctx, 0, h, s.pillar, s.gold, pw);
  pillar(ctx, w - pw, h, s.pillar, s.gold, pw);
}

function moonPaint(ctx: Ctx2D, s: HallSpec, w: number, h: number): void {
  const r = Math.min(w / 2 - 3, h * 0.36);
  const cx = w / 2;
  const cy = h * 0.46;
  ellipse(ctx, cx, cy, r + 2, r + 2, { fill: lighten(s.stone, 0.12), stroke: INK, width: 0.9 });
  ellipse(ctx, cx, cy, r, r, { fill: linearGradient(ctx, cx, cy - r, cx, cy + r, ['#b9d98a', '#6f9a3c', s.paving]), stroke: rgba(INK, 0.8), width: 0.8 });
  ellipse(ctx, cx - r * 0.2, cy + r * 0.2, r * 0.45, r * 0.3, { fill: rgba('#2f6a3a', 0.55) });
  rect(ctx, 0, h - 3, w, 3, { fill: s.cap, stroke: rgba(INK, 0.7), width: 0.6 });
  const ticks: Array<[number, number, number, number]> = [];
  for (let x = 1.3; x < w; x += 2.6) ticks.push([x, h - 2.6, x, h - 0.4]);
  strokeSegs(ctx, ticks, rgba(INK, 0.45), 0.6);
}

function torii(ctx: Ctx2D, s: HallSpec, w: number, h: number): void {
  const pw = 3.4;
  const dark = darken(s.pillar, 0.05);
  rect(ctx, 0.5, h * 0.66, w - 1, 2.6, { fill: dark, stroke: INK, width: 0.8 });
  pillar(ctx, 2.4, h - 2, s.pillar, s.gold, pw);
  pillar(ctx, w - 2.4 - pw, h - 2, s.pillar, s.gold, pw);
  const beam = [[-5, h + 3.8], [-1.6, h + 1.2], [w + 1.6, h + 1.2], [w + 5, h + 3.8], [w + 3, h - 0.8], [-3, h - 0.8]] as const;
  shape(ctx, beam.map((p): Vec2 => [p[0], p[1]]), { fill: linearGradient(ctx, 0, h - 1, 0, h + 4, [darken(dark, 0.2), lighten(dark, 0.2)]), stroke: INK, width: 0.9 });
  rect(ctx, w / 2 - 3.2, h * 0.66 + 2.6, 6.4, h * 0.34 - 3.6, { fill: s.gold, stroke: INK, width: 0.7 });
}

/** The gate: returns the corner tips of its roof, if it has one. */
function drawGate(ctx: Ctx2D, c: Cam, rand: Rng, s: HallSpec): HipGeom | null {
  if (s.gate === 'torii') {
    onFace(ctx, c, box(-D - 3, G - 13, 3, 26, 26), 'L', (w, h) => torii(ctx, s, w, h));
    return null;
  }
  if (s.gate === 'moon') {
    const face: FaceOpts = { wall: s.fence, eave: 2, paint: (w, h) => moonPaint(ctx, s, w, h) };
    drawBox(ctx, c, box(-D - 3, G - 13, 3, 26, 24), rand, { left: face, right: { wall: s.fence }, top: s.cap });
    return null;
  }
  const gb = box(-D - 5, G - 14, 12, 28, 24);
  const face = (front: boolean): FaceOpts => ({ wall: s.wall, eave: 4, paint: (w, h) => gatePaint(ctx, s, front, w, h) });
  drawBox(ctx, c, gb, rand, { left: face(true), right: face(false) });
  return hipRoof(ctx, c, gb, { roof: s.roof, rise: 9, over: 5, th: 2.8, sweep: s.sweep, curl: s.curl * 0.6, edge: s.edge, tips: true }, rand);
}

function wallRun(ctx: Ctx2D, c: Cam, rand: Rng, s: HallSpec, bx: Box): void {
  const face: FaceOpts = { wall: s.fence, eave: 2, paint: (w, h) => fencePaint(ctx, s, w, h) };
  drawBox(ctx, c, bx, rand, { left: face, right: face, top: s.cap });
}

function paving(ctx: Ctx2D, c: Cam, s: HallSpec): void {
  const P = (u: number, v: number): Vec2 => at(c, u, v);
  const poly = [P(-D, -4), P(-6, -4), P(-6, B + 4), P(-D, B + 4)];
  shape(ctx, poly, { fill: s.paving, stroke: rgba(INK, 0.5), width: 0.8 });
  clipped(ctx, poly, () => {
    const segs: Array<[number, number, number, number]> = [];
    for (let u = -D + 9; u < -6; u += 9) {
      const a = P(u, -4);
      const b = P(u, B + 4);
      segs.push([a[0], a[1], b[0], b[1]]);
    }
    for (let v = 8; v < B + 4; v += 12) {
      const a = P(-D, v);
      const b = P(-6, v);
      segs.push([a[0], a[1], b[0], b[1]]);
    }
    strokeSegs(ctx, segs, rgba(darken(s.paving, 0.32), 0.55), 0.7);
  });
}

export function drawHall(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = HALL[variant % HALL.length]!;
  const terrace = box(-6, -5, A + 12, B + 10, PH);
  const hall = box(0, 0, A, B, WALL_H, PH);
  const top = PH + WALL_H + RISE;
  const extra: Pt3[] = [[-D - 3, -8, 0], [-D - 3, B + 8, 0], [-6, B + 8, 0], [-D - 8, G + 22, 44], [-D - 8, G - 22, 44], [-D + 4, B + 2, 38], [A / 2, B - A / 2, top + 10]];
  const c = fitCam(makeCam(26, 'v'), extent(hall, RISE + s.curl, OVER, extra), w, h, 5);
  const P = (u: number, v: number, z = 0): Vec2 => at(c, u, v, z);
  const has = (e: Extra): boolean => s.extras.includes(e);
  const mid = B / 2;

  castShadow(ctx, c, terrace, 9);
  paving(ctx, c, s);
  wallRun(ctx, c, rand, s, box(-D, B + 4, D - 6, 3, FENCE_H));

  const tw: Wall = { kind: s.wall.kind === 'ice' ? 'ice' : 'stone', color: s.stone, course: 5 };
  drawBox(ctx, c, terrace, rand, { left: { wall: tw }, right: { wall: tw }, top: lighten(s.stone, 0.22) });
  wallFace(ctx, c, hall, 'R', rand, { wall: s.wall, eave: 6, paint: (ww, hh) => hallPaint(ctx, s, false, ww, hh) });
  wallFace(ctx, c, hall, 'L', rand, { wall: s.wall, eave: 6, paint: (ww, hh) => hallPaint(ctx, s, true, ww, hh) });
  const g = hipRoof(ctx, c, hall, { roof: s.roof, rise: RISE, over: OVER, th: 3.6, sweep: s.sweep, curl: s.curl, edge: s.edge, tips: true }, rand);
  finial(ctx, g.ridgeFrom[0], g.ridgeFrom[1] + 1, 0.55, s.gold);
  finial(ctx, g.ridgeTo[0], g.ridgeTo[1] + 1, 0.55, s.gold);
  if (has('lanterns')) for (const t of g.tips) lantern(ctx, t[0], t[1] + 1.5, 0.85, s.lamp);

  stairs(ctx, c, rand, -6, mid - 9, 18, 2, 2, 3.6, s.stone, lighten(s.stone, 0.26));
  if (has('stonelamp')) for (const k of [-1, 1]) {
    const p = P(-12, mid + k * 17);
    stoneLantern(ctx, p[0], p[1], 0.95, true);
  }
  if (has('brazier')) for (const k of [-1, 1]) {
    const p = P(-12, mid + k * 17);
    brazier(ctx, p[0], p[1], 1);
  }
  if (has('bonsai')) for (const k of [-1, 1]) {
    const p = P(-13, mid + k * 28);
    bonsai(ctx, p[0], p[1], 1.1);
  }
  if (has('pots')) for (const k of [-1, 1]) {
    const p = P(-11, mid + k * 16);
    jar(ctx, p[0], p[1], 9, k > 0 ? '#a9603a' : '#8f4f34', s.gold);
  }
  if (has('flowers')) {
    for (const v of [mid + 34, mid - 36]) {
      const p = P(-D + 7, v);
      flowerPatch(ctx, rand, p[0], p[1], 10, 8, ['#e86a8a', '#f5e07a', '#ffffff', '#b58be8']);
    }
  }
  if (has('bamboo')) {
    for (const [u, v, n] of [[-D + 5, B + 1, 5], [-D + 7, -3, 4]] as const) {
      const p = P(u, v);
      bambooClump(ctx, rand, p[0], p[1], n, 38);
    }
  }
  if (has('rocks')) {
    const p = P(-D + 8, B * 0.8);
    rocks(ctx, rand, p[0], p[1], 5, 9, '#c3d4de');
  }

  wallRun(ctx, c, rand, s, box(-D, -7, D - 6, 3, FENCE_H));
  wallRun(ctx, c, rand, s, box(-D - 3, -7, 3, G - 14 + 7, FENCE_H));
  wallRun(ctx, c, rand, s, box(-D - 3, G + 14, 3, B + 7 - (G + 14), FENCE_H));
  const gate = drawGate(ctx, c, rand, s);
  groundTufts(ctx, rand, P(-D - 4, B + 8), P(-D - 4, -8), 12, s.grass);
  groundTufts(ctx, rand, P(-D, -9), P(-6, -9), 6, s.grass);
  if (gate && has('lanterns')) for (const t of gate.tips) lantern(ctx, t[0], t[1] + 1.5, 0.75, s.lamp);
  if (has('banners')) {
    for (const k of [-1, 1]) {
      const p = P(-D - 8, G + k * 22);
      banner(ctx, p[0], p[1], 40, s.cloth, s.trim, s.emblem, 10);
    }
  }
  if (has('streamers')) {
    for (const [v, d] of [[B + 4, 1], [-5, -1]] as const) {
      const p = P(-D - 2, v);
      streamer(ctx, p[0], p[1], 36, s.cloth, s.trim, d);
    }
  }
  if (has('snow')) {
    snowDrift(ctx, rand, P(-D - 5, B + 6), P(-D - 5, G + 16), 4);
    snowDrift(ctx, rand, P(-D - 5, G - 16), P(-D - 5, -6), 4);
    snowDrift(ctx, rand, P(-D, -9), P(-6, -9), 3.4);
  }
}
