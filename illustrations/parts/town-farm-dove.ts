import { rgba } from '../kit/colors';
import { line, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, ellipseFootprint, leftFace, rightFace, shadowOf, tuft } from './settle-geom';
import { paintWall, plankDoor, rectPoly } from './town-farm';
import type { WallStyle } from './town-farm';
import { dove } from './town-farm-critters';
import { gableShape, paintHip } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { FLAT, archDoor, cap, drum, finial, ringArc, ringPt } from './town-farm-round';
import type { CapCover, Drum, Surface } from './town-farm-round';
import { boxShadow, centered, paintHall, softPoly } from './town-farm-shell';

export interface DoveSpec {
  kind: 'round' | 'square' | 'pole';
  /** Round tower: surface, colour, radius, drum height. */
  surface: Surface;
  color: string;
  r: number;
  h: number;
  cap: { cover: CapCover; color: string; h: number; over: number };
  lantern: boolean;
  /** Rows of pigeon holes. */
  rows: number;
  wall: WallStyle;
  roof: RoofStyle;
  wood: string;
  doves: number;
}

const HOLE = '#1f150e';

function ledge(ctx: Ctx2D, d: Drum, z: number): void {
  const t = shades(d.color);
  shape(ctx, ringArc(d, z - 1.6), { stroke: rgba('#000000', 0.25), width: 1.8, closed: false });
  shape(ctx, ringArc(d, z), { stroke: INK, width: 2.6, closed: false });
  shape(ctx, ringArc(d, z + 0.2), { stroke: t.highlight, width: 1.4, closed: false });
}

/** Pigeon holes in staggered rows around the front of a round tower. */
function holes(ctx: Ctx2D, d: Drum, rows: number, z0: number, z1: number): void {
  const light = shades(d.color).highlight;
  for (let r = 0; r < rows; r++) {
    const z = z0 + ((z1 - z0) * r) / Math.max(1, rows - 1);
    for (let i = 0; i < 5; i++) {
      const t = 0.14 + i * 0.18 + (r % 2 ? 0.09 : 0);
      if (t > 0.9) continue;
      const [x, y] = ringPt(d, z, t);
      const w = 3.4 * Math.sin(t * Math.PI);
      shape(ctx, [[x - w / 2 - 0.6, y + 0.9], [x + w / 2 + 0.6, y + 0.9]], { stroke: light, width: 1.1, closed: false });
      shape(ctx, [[x - w / 2, y], [x - w / 2, y - 3.8], [x + w / 2, y - 3.8], [x + w / 2, y]], { fill: HOLE, stroke: rgba(INK, 0.7), width: 0.4 });
    }
  }
}

function lanternOn(ctx: Ctx2D, x: number, y: number, s: DoveSpec, rand: Rng): void {
  const lr = 4.6;
  const d: Drum = { x, y, r0: lr, r1: lr, h: 8, color: shades(s.wood).highlight, surface: 'planks' };
  drum(ctx, d, rand);
  const [ox, oy] = ringPt(d, 1.6, 0.5);
  shape(ctx, [[ox - 1.8, oy], [ox - 1.8, oy - 4.6], [ox + 1.8, oy - 4.6], [ox + 1.8, oy]], { fill: HOLE, stroke: INK, width: 0.5 });
  cap(ctx, { x, y: y - 8, r: lr + 1.7, h: 7, color: s.cap.color, cover: s.cap.cover }, false, rand);
  finial(ctx, x, y - 14, 6, '#c9b27a');
}

function drawRound(ctx: Ctx2D, w: number, h: number, rand: Rng, s: DoveSpec): void {
  const cx = w / 2 - 1;
  const y0 = h - 12;
  const d: Drum = { x: cx, y: y0, r0: s.r, r1: s.r * 0.93, h: s.h, color: s.color, surface: s.surface };
  softPoly(ctx, shadowOf(ellipseFootprint(cx, y0, s.r * 1.04, s.r * FLAT * 1.05, 14), s.h * 0.9, 0.5), 0.3);
  softBlob(ctx, cx + 2, y0 + 3, s.r * 1.5, s.r * 0.6, '#7a5a30', 0.34);
  drum(ctx, d, rand);
  ledge(ctx, d, s.h * 0.3);
  holes(ctx, d, s.rows, s.h * 0.42, s.h * 0.88);
  const [dx, dy] = ringPt(d, 0, 0.5);
  archDoor(ctx, dx, dy + 0.4, 7.4, 12, s.wood, '#d9cfb4');
  const c = s.cap;
  const rc = d.r1 + c.over;
  cap(ctx, { x: cx, y: y0 - s.h, r: rc, h: c.h, color: c.color, cover: c.cover }, false, rand);
  if (s.lantern) lanternOn(ctx, cx, y0 - s.h - c.h * (1 - 4.6 / rc), s, rand);
  else finial(ctx, cx, y0 - s.h - c.h + 1, 6, '#c9b27a');
  const [lx, ly] = ringPt(d, s.h * 0.3, 0.22);
  const [rx, ry] = ringPt(d, s.h * 0.3, 0.82);
  const top = y0 - s.h - c.h;
  const spots: [number, number, 1 | -1, boolean][] = [[lx, ly - 1, 1, false], [rx, ry - 1, -1, false], [cx - rc - 7, top + c.h * 0.5, 1, true], [cx + rc + 6, top + c.h * 0.8, -1, true]];
  spots.slice(0, s.doves).forEach(([x, y, dir, fly]) => dove(ctx, x, y, 1.15, dir, fly));
  for (const [tx, ty] of [[cx - s.r - 4, y0 + 2], [cx + s.r + 3, y0 + 5]] as const) tuft(ctx, tx, ty, 4, '#6f8f45', rand);
}

function holesOnFace(ctx: Ctx2D, len: number, wallH: number, rows: number, light: string): () => void {
  return () => {
    const n = Math.max(3, Math.floor(len / 6.4));
    for (let r = 0; r < rows; r++) {
      const y = wallH * 0.5 + r * 6.2 + 1.6;
      for (let i = 0; i < n; i++) {
        const x = (len * (i + 0.5 + (r % 2 ? 0.25 : 0))) / n;
        if (x > len - 3) continue;
        ctx.fillStyle = light;
        ctx.fillRect(x - 2.1, y - 0.9, 4.2, 1);
        ctx.fillStyle = HOLE;
        ctx.fillRect(x - 1.5, y, 3, 3.6);
      }
    }
    ctx.fillStyle = rgba(light, 0.9);
    ctx.fillRect(0, wallH * 0.3, len, 1.7);
    ctx.fillStyle = rgba('#000000', 0.22);
    ctx.fillRect(0, wallH * 0.3 - 1.2, len, 1.2);
  };
}

function drawSquare(ctx: Ctx2D, w: number, h: number, rand: Rng, s: DoveSpec): void {
  const a = 28;
  const wallH = s.h;
  const rise = s.cap.h;
  const oh = 2.5;
  const iso = centered(w, h, a, a, (a / 2 + a + oh) / 2 + wallH + rise, { bottom: 12 });
  boxShadow(ctx, iso, 0, 0, a, a, wallH + rise * 0.5, 0.3);
  const light = shades(s.wall.color).highlight;
  paintWall(ctx, leftFace(iso, 0, 0, a), rectPoly(a, wallH), s.wall, true, rand, holesOnFace(ctx, a, wallH, s.rows, light));
  paintWall(ctx, rightFace(iso, 0, 0), rectPoly(a, wallH), s.wall, false, rand, () => {
    holesOnFace(ctx, a, wallH, s.rows, light)();
    plankDoor(ctx, a / 2 - 4, 0, 8, 14, s.wood);
  });
  paintHip(ctx, iso, { u: 0, v: 0, a, b: a, z: wallH, rise, oh }, s.roof, rand);
  const [fx, fy] = iso(a / 2, a / 2, wallH + rise);
  finial(ctx, fx, fy + 1, 7, '#c9b27a');
  const [px, py] = iso(a + 3, -3, 0);
  tuft(ctx, px, py, 4, '#6f8f45', rand);
  const [qx, qy] = iso(-3, a * 0.6, 0);
  tuft(ctx, qx, qy, 4, '#6f8f45', rand);
  const [d1x, d1y] = iso(a * 0.2, a * 0.2, wallH + rise * 0.35);
  const spots: [number, number, 1 | -1, boolean][] = [[d1x, d1y + 2, 1, false], [fx + 12, fy - 3, -1, true], [fx - 24, fy + 14, 1, true]];
  spots.slice(0, s.doves).forEach(([x, y, dir, fly]) => dove(ctx, x, y, 1.15, dir, fly));
}

function drawPole(ctx: Ctx2D, w: number, h: number, rand: Rng, s: DoveSpec): void {
  const a = 24;
  const bh = 20;
  const rise = s.cap.h;
  const z0 = 36;
  const oh = 2.5;
  const iso = centered(w, h, a, a, (a / 2 + a + oh) / 2 + z0 + bh + rise, { bottom: 14 });
  boxShadow(ctx, iso, a * 0.3, a * 0.3, a * 0.4, a * 0.4, z0 + bh, 0.28);
  softBlob(ctx, ...iso(a / 2, a / 2), 22, 9, '#7a5a30', 0.34);
  const [bx, by] = iso(a / 2, a / 2, 0);
  const [tx, ty] = iso(a / 2, a / 2, z0 + 2);
  for (const [du, dv] of [[11, 0], [0, 11], [-11, 0]] as const) {
    const [ex, ey] = iso(a / 2 + du, a / 2 + dv, 0);
    line(ctx, [[ex, ey], [bx + (tx - bx) * 0.55, by + (ty - by) * 0.55]], INK, 2.8);
    line(ctx, [[ex, ey], [bx + (tx - bx) * 0.55, by + (ty - by) * 0.55]], s.wood, 1.4);
  }
  shape(ctx, [[bx - 2.8, by], [bx - 2.8, ty], [bx + 2.8, ty], [bx + 2.8, by]], { fill: s.wood, stroke: INK, width: 0.9 });
  shape(ctx, [[bx - 1.8, by], [bx - 1.8, ty]], { stroke: rgba('#ffffff', 0.25), width: 0.9, closed: false });
  const gy = by - z0 * 0.5;
  shape(ctx, [[bx - 8, gy + 2.6], [bx, gy - 3.6], [bx + 8, gy + 2.6], [bx, gy + 5.6]], { fill: '#9aa0a5', stroke: INK, width: 0.8 });
  const light = shades(s.wall.color).highlight;
  const open = holesOnFace(ctx, a, bh, 0, light);
  const front = (): void => {
    open();
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 3; i++) {
        const x = 4.2 + i * 7.6;
        ctx.fillStyle = HOLE;
        ctx.fillRect(x, 4 + r * 7, 3.2, 3.8);
        ctx.fillStyle = light;
        ctx.fillRect(x - 0.8, 3 + r * 7, 4.8, 1);
      }
    }
    ctx.fillStyle = s.wood;
    ctx.fillRect(1, 0.6, a - 2, 1.5);
  };
  paintHall(ctx, iso, {
    u: 0,
    v: 0,
    a,
    b: a,
    h: bh,
    z0,
    axis: 'v',
    roof: gableShape(a, bh, rise, oh),
    roofStyle: s.roof,
    oh,
    left: s.wall,
    right: s.wall,
    leftDetail: front,
    rightDetail: front,
  }, rand);
  const [fx, fy] = iso(a / 2, a / 2, z0 + bh + rise);
  finial(ctx, fx, fy + 1, 6, '#c9b27a');
  const [lx, ly] = iso(a, a * 0.4, z0 + bh + rise * 0.1);
  const spots: [number, number, 1 | -1, boolean][] = [[lx - 3, ly + 2, -1, false], [fx - 22, fy + 8, 1, true], [fx + 24, fy + 22, -1, true]];
  spots.slice(0, s.doves).forEach(([x, y, dir, fly]) => dove(ctx, x, y, 1.15, dir, fly));
  const [gx, gy2] = iso(-2, -2, 0);
  tuft(ctx, gx, gy2, 4, '#6f8f45', rand);
}

export function drawDovecote(ctx: Ctx2D, w: number, h: number, rand: Rng, s: DoveSpec): void {
  if (s.kind === 'round') drawRound(ctx, w, h, rand, s);
  else if (s.kind === 'square') drawSquare(ctx, w, h, rand, s);
  else drawPole(ctx, w, h, rand, s);
}
