import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, box, castShadow, extent, fitCam, groundTufts, makeCam, puffs, strokeSegs, tone, type Cam, type Wall, drawBox, wallFace } from './town-regional';
import { band, door, frieze, plinth, posts, roundWin, slit, win } from './town-regional-parts';
import { barrel, crate, flowerPatch, horseHead, pennant, rocks, sack, woodpile, type Emblem } from './town-regional-props';
import { gableRoof, type Roof } from './town-regional-roof';

export const dir = (from: Vec2, to: Vec2): Vec2 => {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return [(to[0] - from[0]) / d, (to[1] - from[1]) / d];
};

/** Horse-head or dragon-head carving at the end of a board: `dir` is the direction the board points to. */
export function finial(ctx: Ctx2D, tip: Vec2, d: Vec2, size: number, color: string, kind: 'horse' | 'knob' | 'dragon', mirror: boolean): void {
  if (kind === 'knob') {
    dot(ctx, tip[0], tip[1], size * 0.12 + 1.2, INK);
    dot(ctx, tip[0], tip[1], size * 0.12 + 0.6, color);
    return;
  }
  ctx.save();
  ctx.translate(tip[0], tip[1]);
  ctx.rotate(Math.atan2(d[0], -d[1]));
  ctx.scale(1, -1);
  if (kind === 'horse') horseHead(ctx, 0, -2.5, size, { coat: color, mane: darken(color, 0.35), flip: mirror });
  else {
    const k = mirror ? -1 : 1;
    const P = (x: number, y: number): Vec2 => [x * size * k, y * size];
    shape(ctx, [P(-1, -1), P(-1.2, 4), P(0, 8), P(2.4, 10), P(5.2, 9.6), P(6.4, 8), P(5.6, 7), P(3.4, 7.2), P(2.2, 6), P(2.6, 3), P(1.6, -1)], { fill: color, stroke: INK, width: 0.9, smooth: true });
    shape(ctx, [P(0.6, 9.6), P(-1.4, 13), P(1.4, 11.4)], { fill: darken(color, 0.2), stroke: INK, width: 0.7 });
    dot(ctx, P(3.2, 8.4)[0], P(3.2, 8.4)[1], 0.7 * size, '#f3e9a8');
  }
  ctx.restore();
}

/** Both gable boards of a roof end, optionally crossing above the apex like the carved gables of the north. */
export function gableBoards(ctx: Ctx2D, eL: Vec2, eR: Vec2, apex: Vec2, color: string, ext: number, head: 'none' | 'horse' | 'knob' | 'dragon' = 'none', headColor = color): void {
  const dl = dir(eL, apex);
  const dr = dir(eR, apex);
  const tl: Vec2 = [apex[0] + dl[0] * ext, apex[1] + dl[1] * ext];
  const tr: Vec2 = [apex[0] + dr[0] * ext, apex[1] + dr[1] * ext];
  for (const [from, to] of [[eL, tl], [eR, tr]] as const) {
    line(ctx, [from, to], INK, 5);
    line(ctx, [from, to], color, 3.2);
    line(ctx, [[from[0], from[1] - 0.9], [to[0], to[1] - 0.9]], lighten(color, 0.3), 0.9);
  }
  if (head !== 'none') {
    finial(ctx, tl, dl, 0.9, headColor, head, false);
    finial(ctx, tr, dr, 0.9, headColor, head, true);
  }
}

interface LongSpec {
  a: number;
  b: number;
  h: number;
  rise: number;
  wall: Wall;
  post: string;
  roof: Roof;
  barge: string;
  stone?: string;
  door: string;
  trim: string;
  head: 'none' | 'horse' | 'knob' | 'dragon';
  louvre: boolean;
  frieze?: boolean;
  flag?: [string, Emblem];
  props: Array<'wood' | 'barrel' | 'crate' | 'shield' | 'sacks' | 'rocks' | 'bench'>;
  arch?: boolean;
  winKind: 'slit' | 'shutter' | 'none';
  glow?: boolean;
}

const LONG: LongSpec[] = [
  { a: 50, b: 166, h: 30, rise: 30, wall: { kind: 'planks', color: '#8a6644' }, post: '#5e4128', roof: { kind: 'turf', color: '#5f8a3a', accent: '#f3e9a8' }, barge: '#c9a06a', stone: '#8d8374', door: '#6b4a2b', trim: '#3a3f46', head: 'knob', louvre: true, frieze: true, props: ['wood', 'barrel', 'shield'], winKind: 'slit' },
  { a: 54, b: 160, h: 31, rise: 32, wall: { kind: 'planks', color: '#b98a58' }, post: '#7a4f2c', roof: { kind: 'thatch', color: '#cfa84c' }, barge: '#e8dcc0', stone: '#a29a88', door: '#4f7a3a', trim: '#d8b24a', head: 'horse', louvre: true, frieze: true, flag: ['#3f7a3a', 'disc'], props: ['crate', 'barrel', 'shield'], arch: true, winKind: 'shutter' },
  { a: 48, b: 150, h: 29, rise: 28, wall: { kind: 'planks', color: '#7d6a55' }, post: '#4c3b2c', roof: { kind: 'thatch', color: '#8b8571' }, barge: '#6b5a48', stone: '#9a948a', door: '#5a4631', trim: '#3a3f46', head: 'none', louvre: true, props: ['wood', 'sacks', 'rocks'], winKind: 'slit' },
  { a: 50, b: 160, h: 30, rise: 30, wall: { kind: 'planks', color: '#7a5a3c' }, post: '#4c3622', roof: { kind: 'turf', color: '#6f8f58', snow: 0.92 }, barge: '#b79a6e', stone: '#8f9aa6', door: '#5b3f26', trim: '#3a3f46', head: 'knob', louvre: true, frieze: true, props: ['wood', 'barrel'], winKind: 'slit', glow: true },
  { a: 52, b: 156, h: 31, rise: 28, wall: { kind: 'plaster', color: '#e4d6b8', frame: '#4d3624' }, post: '#4d3624', roof: { kind: 'tube', color: '#b9593a' }, barge: '#4d3624', door: '#a63d32', trim: '#3a3f46', head: 'knob', louvre: false, props: ['crate', 'barrel', 'bench'], winKind: 'shutter' },
  { a: 56, b: 168, h: 32, rise: 34, wall: { kind: 'planks', color: '#6e4b32' }, post: '#3f2a1a', roof: { kind: 'shingle', color: '#5c4a38' }, barge: '#8a3b2e', stone: '#7d7466', door: '#8a3b2e', trim: '#d8b24a', head: 'dragon', louvre: true, frieze: true, flag: ['#8a3b2e', 'cross'], props: ['shield', 'barrel', 'wood'], arch: true, winKind: 'slit' },
  { a: 50, b: 150, h: 28, rise: 27, wall: { kind: 'logs', color: '#54402c', course: 6 }, post: '#3a2a1c', roof: { kind: 'thatch', color: '#7d7a4a', moss: 0.6 }, barge: '#4d3a28', stone: '#6f7a62', door: '#4a3826', trim: '#3a3f46', head: 'none', louvre: true, props: ['rocks', 'sacks', 'wood'], winKind: 'slit' },
  { a: 52, b: 172, h: 31, rise: 31, wall: { kind: 'planks', color: '#9a7448' }, post: '#6a4a2a', roof: { kind: 'plank', color: '#8d7650' }, barge: '#d9c9a0', stone: '#8d8374', door: '#35566f', trim: '#d8b24a', head: 'horse', louvre: false, flag: ['#35566f', 'chevron'], props: ['crate', 'sacks', 'barrel'], winKind: 'shutter', arch: true },
];

export const LONGHOUSE_VARIANTS = LONG.length;

function sideWall(ctx: Ctx2D, rand: Rng, s: LongSpec, w: number, h: number): void {
  if (s.stone) plinth(ctx, w, 4.5, s.stone, rand);
  posts(ctx, w, h, 36, s.post, 2);
  band(ctx, w, h - 3.2, 3.2, s.post);
  if (s.frieze) frieze(ctx, w, h - 3.6, 5, lighten(s.post, 0.12));
  const dw = 11;
  const dx = w * 0.56;
  door(ctx, dx, dw, 21, { color: s.door, arch: s.arch, strap: s.trim, studs: s.arch ? s.trim : undefined, knob: '#d8b24a', step: s.stone ?? '#8d8374' });
  const wy = 9;
  const xs = [w * 0.2, w * 0.38, w * 0.8];
  for (const x of xs) {
    if (s.winKind === 'slit') slit(ctx, x, wy + 2, 2.6, 8, lighten(s.post, 0.1));
    else if (s.winKind === 'shutter') win(ctx, x - 3, wy, 6.4, 7.4, { frame: s.post, shutters: s.trim === '#3a3f46' ? '#6b4a2b' : s.door, cross: true, glow: s.glow });
  }
  if (s.props.includes('shield')) {
    const x = w * 0.2 + 18;
    ellipse(ctx, x, h * 0.46, 5.4, 5.4, { fill: '#a6402f', stroke: INK, width: 0.9 });
    ellipse(ctx, x, h * 0.46, 5.4, 5.4, { stroke: '#e8dcc0', width: 1.2 });
    dot(ctx, x, h * 0.46, 1.4, '#c9c3b4');
    strokeSegs(ctx, [[x - 5, h * 0.46, x + 5, h * 0.46], [x, h * 0.46 - 5, x, h * 0.46 + 5]], rgba(INK, 0.45), 0.6);
  }
}

function endWall(ctx: Ctx2D, rand: Rng, s: LongSpec, w: number, h: number): void {
  if (s.stone) plinth(ctx, w, 4.5, s.stone, rand);
  posts(ctx, w, h, w - 3.4, s.post, 0);
  band(ctx, w, h - 3.2, 3.2, s.post);
  if (s.winKind === 'shutter') win(ctx, w * 0.5 - 3, h * 0.38, 6, 7, { frame: s.post, shutters: s.door, cross: true });
  else slit(ctx, w * 0.5 - 1.3, h * 0.4, 2.6, 8, lighten(s.post, 0.1));
  roundWin(ctx, w / 2, h + s.rise * 0.34, 3.4, s.post, !!s.glow);
}

export function drawLonghouse(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = LONG[variant % LONG.length]!;
  const bx = box(0, 0, s.a, s.b, s.h);
  const extra: Array<readonly [number, number, number]> = [[-18, s.b * 0.9, 0], [-12, 0, 0], [s.a + 14, 0, 0]];
  const c = fitCam(makeCam(16, 'v'), extent(bx, s.rise + 12, 6, extra), w, h, 6);
  const over = 6;
  castShadow(ctx, c, bx, 9);
  const base0 = at(c, 0, 0);
  const baseN = at(c, 0, s.b);
  groundTufts(ctx, rand, at(c, -3, s.b * 0.98), at(c, -3, s.b * 0.05), 16, '#6f9a3c');
  groundTufts(ctx, rand, at(c, s.a * 0.1, -2), at(c, s.a + 3, -2), 5, '#6f9a3c');
  void baseN;

  if (s.props.includes('wood')) woodpile(ctx, c, rand, -13, s.b * 0.8, 24, 3);

  wallFace(ctx, c, bx, 'R', rand, { wall: s.wall, gable: s.rise, paint: (ww, hh) => endWall(ctx, rand, s, ww, hh) });
  wallFace(ctx, c, bx, 'L', rand, { wall: s.wall, eave: 5, paint: (ww, hh) => sideWall(ctx, rand, s, ww, hh) });
  const g = gableRoof(ctx, c, bx, { roof: s.roof, ridge: 'v', rise: s.rise, over, th: 4 }, rand);

  const eL = at(c, -over, -over, s.h);
  const eR = at(c, s.a + over, -over, s.h);
  gableBoards(ctx, eL, eR, g.ridgeFrom, s.barge, 7, s.head, lighten(s.barge, 0.15));

  if (s.louvre) {
    const lb = box(s.a / 2 - 4.5, s.b * 0.52, 9, 15, 5, g.zRidge - 2);
    const wood = { kind: 'planks', color: '#6b4a2b' } as const;
    drawBox(ctx, c, lb, rand, {
      left: { wall: wood, paint: (ww, hh) => { for (let x = 2; x < ww - 1; x += 2.6) rect(ctx, x, 1, 1.6, hh - 2, { fill: '#17110b' }); } },
      right: { wall: wood },
    });
    gableRoof(ctx, c, lb, { roof: { kind: 'shingle', color: '#7a5a3c' }, ridge: 'v', rise: 4, over: 1.5, th: 1.2 }, rand);
    const top = at(c, lb.u + 4.5, lb.v + 8, lb.z + lb.h + 4);
    puffs(ctx, top[0], top[1] - 2, 4, 1.05);
  }
  if (s.flag) {
    const p = at(c, s.a / 2, s.b * 0.88, g.zRidge);
    pennant(ctx, p[0], p[1], 20, s.flag[0], 16, s.flag[1]);
  }

  if (s.props.includes('barrel')) barrel(ctx, ...at(c, -9, s.b * 0.5), 12, '#8a6234');
  if (s.props.includes('crate')) crate(ctx, c, rand, -12, s.b * 0.3, 9, '#a8803f');
  if (s.props.includes('sacks')) {
    const p = at(c, -9, s.b * 0.34);
    sack(ctx, p[0], p[1], 10, '#d9c79a');
    sack(ctx, p[0] + 8, p[1] + 2, 9, '#c9b684');
  }
  if (s.props.includes('rocks')) {
    const p = at(c, -12, s.b * 0.55);
    rocks(ctx, rand, p[0], p[1], 4, 7);
  }
  if (s.props.includes('bench')) {
    const bn = box(-9, s.b * 0.34, 5, 24, 6);
    const wood = { kind: 'planks', color: '#8a6540' } as const;
    drawBox(ctx, c, bn, rand, { left: { wall: wood }, right: { wall: wood }, top: '#9a7448' });
  }
  const f = at(c, 6, -8);
  flowerPatch(ctx, rand, f[0], f[1], 7, 5, ['#f3e9a8', '#ffffff', '#d98fb0']);
  void base0;
  void tone;
}

export type { Cam };
