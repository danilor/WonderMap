import { line, linearGradient, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, facePt, tuft } from './settle-geom';
import type { Face, Iso } from './settle-geom';
import { barnDoors, cornerBoards, eaveShade, louvre, openingAt, plankDoor, windowAt } from './town-farm';
import type { WallStyle } from './town-farm';
import { barrel, hayHeap, hayWisps, sack, tool } from './town-farm-props';
import { gableShape, gambrelShape, monoShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { boxShadow, centered, paintHall } from './town-farm-shell';

/** A farm barn: the gable end with X-braced doors and a hayloft faces the viewer; lean-to, cupola and hoist are optional. */
export interface BarnSpec {
  /** Span of the gable end and length of the long wall. */
  a: number;
  b: number;
  /** Wall height and roof rise. */
  h: number;
  rise: number;
  gambrel: boolean;
  side: WallStyle;
  end: WallStyle;
  roof: RoofStyle;
  trim: string;
  /** Door boards. */
  wood: string;
  loft: 'hay' | 'open' | 'shut';
  door: 'x' | 'plank';
  cupola?: RoofStyle;
  lean?: { c: number; from: number; to: number; roof: RoofStyle; wall: WallStyle; open: boolean };
  windows: number;
  hoist?: boolean;
  yard: 'hay' | 'barrels' | 'tools' | 'sacks';
}

/** Range of the long wall (local x) that a lean-to hides from the viewer. */
function hiddenByLean(s: BarnSpec): [number, number] {
  if (!s.lean) return [0, 0];
  return [s.b * (1 - s.lean.to) - s.lean.c - 4, s.b * (1 - s.lean.from) - s.lean.c + 4];
}

function sideDetail(ctx: Ctx2D, s: BarnSpec): () => void {
  return () => {
    cornerBoards(ctx, s.b, s.h, s.trim);
    eaveShade(ctx, s.b, s.h);
    const [x0, x1] = hiddenByLean(s);
    for (let i = 0; i < s.windows; i++) {
      const x = (s.b * (i + 0.5)) / s.windows;
      if (x > x0 && x < x1) continue;
      if (i % 2) louvre(ctx, x - 2.4, s.h * 0.55, 4.8, 6, s.trim);
      else windowAt(ctx, x - 2.8, s.h * 0.4, 5.6, 7, { trim: s.trim, glow: '#d8b062' });
    }
  };
}

function endDetail(ctx: Ctx2D, s: BarnSpec, rand: Rng): () => void {
  return () => {
    cornerBoards(ctx, s.a, s.h, s.trim);
    eaveShade(ctx, s.a, s.h);
    const dw = s.a * 0.44;
    const dh = s.h * 0.84;
    const x = (s.a - dw) / 2;
    if (s.door === 'x') {
      barnDoors(ctx, x, dw, dh, s.wood, s.trim);
    } else {
      ctx.fillStyle = s.trim;
      ctx.fillRect(x - 1.3, 0, dw + 2.6, dh + 1.3);
      plankDoor(ctx, x, 0, dw, dh, s.wood);
      ctx.fillStyle = '#3b3329';
      ctx.fillRect(x - 3, dh + 2, dw + 6, 1.2);
    }
    const hw = s.a * 0.19;
    const hh = s.rise * 0.4;
    const hx = (s.a - hw) / 2;
    if (s.loft === 'shut') {
      barnDoors(ctx, hx, hw, hh, s.wood, s.trim);
    } else {
      openingAt(ctx, hx, s.h + 3, hw, hh, s.trim);
      if (s.loft === 'hay') hayWisps(ctx, hx, s.h + 3, hw, rand);
    }
    louvre(ctx, s.a / 2 - 2.2, s.h + s.rise * 0.72, 4.4, 4.6, s.trim);
  };
}

function bayDetail(ctx: Ctx2D, len: number, h: number, wood: string, open: boolean, rand: Rng): () => void {
  return () => {
    eaveShade(ctx, len, h, 4);
    if (!open) {
      plankDoor(ctx, len * 0.5 - 3.5, 0, 7, h * 0.74, wood);
      windowAt(ctx, len * 0.18, h * 0.4, 5, 5.4, { trim: '#d9cfb4' });
      return;
    }
    ctx.fillStyle = linearGradient(ctx, 0, h, 0, 0, ['#2a1f17', '#53402c']);
    ctx.fillRect(2, 0, len - 4, h - 3.4);
    hayWisps(ctx, len * 0.3, 0.5, len * 0.4, rand);
    ctx.fillStyle = wood;
    for (const px of [2, len / 2, len - 2]) ctx.fillRect(px - 1.2, 0, 2.4, h);
    ctx.fillRect(0, h - 3.4, len, 1.6);
  };
}

function paintLean(ctx: Ctx2D, iso: Iso, s: BarnSpec, rand: Rng): void {
  const l = s.lean!;
  const lh = s.h * 0.62;
  const len = s.b * (l.to - l.from);
  paintHall(ctx, iso, {
    u: 0,
    v: s.b * l.from,
    a: l.c,
    b: len,
    h: lh,
    axis: 'v',
    roof: monoShape(l.c, lh, 7, 2, true),
    roofStyle: l.roof,
    oh: 2,
    left: l.wall,
    right: l.wall,
    leftDetail: bayDetail(ctx, len, lh, s.wood, l.open, rand),
    rightDetail: () => eaveShade(ctx, l.c, lh, 4),
  }, rand);
}

function paintCupola(ctx: Ctx2D, iso: Iso, s: BarnSpec, c: number, rand: Rng): void {
  const cs = 9;
  const z0 = s.h + s.rise - 1.5;
  const wall: WallStyle = { kind: 'planks', color: s.trim };
  paintHall(ctx, iso, {
    u: c + s.a / 2 - cs / 2,
    v: s.b / 2 - cs / 2,
    a: cs,
    b: cs,
    h: 8,
    z0,
    axis: 'v',
    roof: gableShape(cs, 8, 7, 1.6),
    roofStyle: s.cupola!,
    oh: 1.6,
    left: wall,
    right: wall,
    leftDetail: () => louvre(ctx, 2.2, 1.6, cs - 4.4, 5, '#cfc3a6'),
    rightDetail: () => louvre(ctx, 2.2, 1.6, cs - 4.4, 5, '#cfc3a6'),
  }, rand);
  const tip = iso(c + s.a / 2, s.b / 2, z0 + 15);
  line(ctx, [tip, [tip[0], tip[1] - 9]], INK, 1.7);
  line(ctx, [tip, [tip[0], tip[1] - 9]], '#5b5148', 0.8);
  shape(ctx, [[tip[0] - 4.5, tip[1] - 6.2], [tip[0] + 3.5, tip[1] - 7.4], [tip[0] - 4.5, tip[1] - 8.6]], { fill: '#3a3128', stroke: INK, width: 0.6 });
}

function paintHoist(ctx: Ctx2D, face: Face, s: BarnSpec): void {
  const p = facePt(face, s.a / 2, s.h + s.rise - 1.5);
  const tip: Vec2 = [p[0] + 7.4, p[1] + 4.2];
  line(ctx, [p, tip], INK, 2.8);
  line(ctx, [p, tip], '#8a6a45', 1.5);
  line(ctx, [[tip[0] - 1, tip[1] + 0.5], [tip[0] - 1, tip[1] + 11]], '#5b4a38', 0.8);
  shape(ctx, [[tip[0] - 2.4, tip[1] + 10.6], [tip[0] + 0.4, tip[1] + 10.6], [tip[0] - 1, tip[1] + 13]], { fill: '#4b4b4b', stroke: INK, width: 0.5 });
}

function paintYard(ctx: Ctx2D, iso: Iso, s: BarnSpec, c: number, rand: Rng): void {
  const at = (u: number, v: number): Vec2 => iso(c + s.a * u, v);
  if (s.yard === 'hay') {
    const [x, y] = at(0.92, -11);
    hayHeap(ctx, x, y, 10, rand);
    hayHeap(ctx, x - 14, y + 5, 6, rand);
  } else if (s.yard === 'barrels') {
    for (const [u, v, r] of [[0.1, -9, 5], [0.1, -17, 5], [0.24, -11, 4.2]] as const) {
      const [x, y] = at(u, v);
      barrel(ctx, x, y, r, r * 1.5);
    }
  } else if (s.yard === 'tools') {
    const [x, y] = at(0.86, -3);
    tool(ctx, 'fork', x, y, 24, -0.2);
    tool(ctx, 'rake', x + 4, y + 1, 22, -0.32);
    const [bx, by] = at(0.08, -8);
    barrel(ctx, bx, by, 5, 8);
  } else {
    for (const [u, v] of [[0.84, -8], [0.93, -12], [0.78, -15]] as const) {
      const [x, y] = at(u, v);
      sack(ctx, x, y, 9);
    }
  }
}

export function drawBarn(ctx: Ctx2D, w: number, h: number, rand: Rng, s: BarnSpec): void {
  const c = s.lean?.c ?? 0;
  const oh = 3;
  const iso = centered(w, h, c + s.a, s.b, (s.a / 2 + s.b + oh) / 2 + s.h + s.rise, { bottom: 12, shift: -5 });
  boxShadow(ctx, iso, 0, 0, c + s.a, s.b, s.h + s.rise * 0.6, 0.3);
  const [px, py] = iso(c + s.a / 2, -12);
  softBlob(ctx, px + 4, py, 44, 14, '#7a5a30', 0.42);
  const faces = paintHall(ctx, iso, {
    u: c,
    v: 0,
    a: s.a,
    b: s.b,
    h: s.h,
    axis: 'v',
    roof: s.gambrel ? gambrelShape(s.a, s.h, s.rise, oh) : gableShape(s.a, s.h, s.rise, oh),
    roofStyle: s.roof,
    oh,
    left: s.side,
    right: s.end,
    leftDetail: sideDetail(ctx, s),
    rightDetail: endDetail(ctx, s, rand),
    beforeRoof: s.lean ? () => paintLean(ctx, iso, s, rand) : undefined,
  }, rand);
  if (s.cupola) paintCupola(ctx, iso, s, c, rand);
  if (s.hoist) paintHoist(ctx, faces.right, s);
  paintYard(ctx, iso, s, c, rand);
  for (const [u, v] of [[0, -3], [c + s.a, -3], [c, s.b * 0.55], [0, s.b * 0.3]] as const) {
    const [x, y] = iso(u, v);
    tuft(ctx, x, y, 4, '#6f8f45', rand);
  }
}
