import { darken, lighten, rgba } from '../kit/colors';
import { clipped, ellipse, line, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, box, castShadow, drawBox, extent, fitCam, groundTufts, makeCam, paintWall, type Box, type Cam, type Pt3, type Wall } from './town-regional';
import { agave, blanket, cactus, dome, flatLid, horno, palm, ristra, vigas } from './town-regional-adobe-props';
import { awning, door, ladder, slit, win } from './town-regional-parts';
import { barrel, basket, flowerPatch, jar, lantern, rocks, sack, woodpile } from './town-regional-props';
import { chimney, planeSurf, roofSurface } from './town-regional-roof';

interface FaceCtx {
  ctx: Ctx2D;
  w: number;
  h: number;
  s: Spec;
  rand: Rng;
}

type Feat = (f: FaceCtx) => void;

interface G {
  ctx: Ctx2D;
  c: Cam;
  rand: Rng;
}

type Prop = (g: G) => void;

interface Blk {
  u: number;
  v: number;
  a: number;
  b: number;
  h: number;
  z?: number;
  L?: Feat[];
  R?: Feat[];
  /** Beam ends under the roof line, per wall. */
  vig?: number;
  merlon?: boolean;
  dome?: { r: number; color: string };
  after?: Prop[];
}

interface Spec {
  cam: number;
  wall: Wall;
  trim: string;
  wood: string;
  top: string;
  floor: string;
  weeds: string;
  /** Density of bare-brick patches where the plaster has fallen off. */
  patches?: number;
  blocks: Blk[];
  back?: Prop[];
  front?: Prop[];
  extra?: Pt3[];
}

/* ------------------------------------------------------------------------------------ */
/* Details painted in the plane of a wall                                                */
/* ------------------------------------------------------------------------------------ */

interface DoorO {
  w?: number;
  h?: number;
  color?: string;
  arch?: boolean;
  studs?: boolean;
}

const fDoor = (x: number, o: DoorO = {}): Feat => ({ ctx, w, h, s }) => {
  const dw = o.w ?? 10;
  const dh = Math.min(h - 6, o.h ?? 19);
  const x0 = x * w - dw / 2;
  door(ctx, x0, dw, dh, { color: o.color ?? s.trim, frame: s.wood, arch: o.arch, studs: o.studs ? '#2a2d33' : undefined, knob: '#d8b24a', step: '#a39178' });
  if (!o.arch) {
    rect(ctx, x0 - 3.2, dh + 1.8, dw + 6.4, 2.7, { fill: s.wood, stroke: INK, width: 0.8 });
    for (const ex of [x0 - 3.2, x0 + dw + 3.2]) ellipse(ctx, ex, dh + 3.15, 1.35, 1.35, { fill: lighten(s.wood, 0.3), stroke: INK, width: 0.6 });
  }
};

interface WinO {
  y?: number;
  w?: number;
  h?: number;
  cross?: boolean;
  shut?: string;
  glow?: boolean;
}

const fWin = (x: number, o: WinO = {}): Feat => ({ ctx, w, h, s }) => {
  const ww = o.w ?? 6.4;
  win(ctx, x * w - ww / 2, o.y ?? h * 0.4, ww, o.h ?? 7.6, { frame: s.trim, glass: '#2c3a46', cross: o.cross, shutters: o.shut, glow: o.glow, sill: lighten(s.wall.color, 0.12) });
};

/** A dark arched opening. */
const fArch = (x: number, y: number, aw: number, ah: number): Feat => ({ ctx, w, s }) => {
  ctx.save();
  ctx.translate(0, y);
  door(ctx, x * w - aw / 2, aw, ah, { color: '#26333d', frame: s.trim, arch: true, dark: true });
  ctx.restore();
};

const fSlit = (x: number, y: number, sh = 8): Feat => ({ ctx, w, s }) => slit(ctx, x * w - 1.1, y, 2.2, sh, darken(s.wall.color, 0.25));

const fRistra = (x: number, n = 3, k = 0.9): Feat => ({ ctx, w, h }) => {
  ctx.save();
  ctx.scale(1, -1);
  ristra(ctx, x * w, -(h - 7.5), n, k);
  ctx.restore();
};

const fRug = (x: number, bw: number, bh: number, colors: readonly string[]): Feat => ({ ctx, w, h }) => blanket(ctx, x * w - bw / 2, h - 8 - bh, bw, bh, colors);

/** A band of painted triangles. */
const fZig = (y: number, bh: number, color: string): Feat => ({ ctx, w }) => {
  const step = bh * 1.3;
  for (let x = -step / 2; x < w; x += step) {
    shape(ctx, [[x, y], [x + step / 2, y + bh], [x + step, y]], { fill: color });
    shape(ctx, [[x + step / 2, y + bh], [x + step, y], [x + step * 1.5, y + bh]], { fill: color });
  }
  rect(ctx, 0, y + bh - 0.6, w, 0.9, { fill: color });
};

function patches(ctx: Ctx2D, rand: Rng, wall: Wall, density: number, w: number, h: number): void {
  const n = Math.round((w / 28) * density);
  for (let i = 0; i < n; i++) {
    const bw = rand.range(8, 14);
    const bh = rand.range(5, 8);
    const x = rand.range(1, Math.max(2, w - bw - 1));
    const y = rand.chance(0.6) ? 0 : Math.max(0, h - bh - 6);
    const pts: Vec2[] = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      pts.push([x + bw / 2 + Math.cos(a) * (bw / 2) * rand.range(0.7, 1.05), y + bh / 2 + Math.sin(a) * (bh / 2) * rand.range(0.7, 1.05)]);
    }
    clipped(ctx, pts, () => {
      ctx.save();
      ctx.translate(x - 1, y - 1);
      paintWall(ctx, { kind: 'brick', color: darken(wall.color, 0.08) }, bw + 2, bh + 2, rand);
      ctx.restore();
    });
    shape(ctx, pts, { stroke: rgba(INK, 0.45), width: 0.6 });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Props placed on the grid                                                              */
/* ------------------------------------------------------------------------------------ */

const P = {
  jar: (u: number, v: number, s: number, color: string, band?: string, z = 0): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v, z);
    jar(ctx, x, y, s, color, band);
  },
  barrel: (u: number, v: number, s: number, color: string, z = 0): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v, z);
    barrel(ctx, x, y, s, color);
  },
  basket: (u: number, v: number, s: number, color: string, z = 0): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v, z);
    basket(ctx, x, y, s, color, false);
  },
  sack: (u: number, v: number, s: number, color: string): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v);
    sack(ctx, x, y, s, color);
  },
  horno: (u: number, v: number, s: number, color: string): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v);
    horno(ctx, x, y, s, color);
  },
  cactus: (u: number, v: number, s: number): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v);
    cactus(ctx, x, y, s);
  },
  agave: (u: number, v: number, s: number, color?: string): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v);
    agave(ctx, x, y, s, color);
  },
  palm: (u: number, v: number, s: number, lean = 1): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v);
    palm(ctx, x, y, s, lean);
  },
  rocks: (u: number, v: number, n: number, spread: number, color?: string): Prop => ({ ctx, c, rand }) => {
    const [x, y] = at(c, u, v);
    rocks(ctx, rand, x, y, n, spread, color);
  },
  flowers: (u: number, v: number, spread: number, n: number, colors: readonly string[]): Prop => ({ ctx, c, rand }) => {
    const [x, y] = at(c, u, v);
    flowerPatch(ctx, rand, x, y, spread, n, colors);
  },
  wood: (u: number, v: number, len: number, rows: number): Prop => ({ ctx, c, rand }) => woodpile(ctx, c, rand, u, v, len, rows),
  lantern: (u: number, v: number, z: number, s: number, color: string): Prop => ({ ctx, c }) => {
    const [x, y] = at(c, u, v, z);
    lantern(ctx, x, y, s, color, 3);
  },
  ladder: (u0: number, v0: number, u1: number, v1: number, z1: number, color = '#8a5a34'): Prop => ({ ctx, c }) => ladder(ctx, at(c, u0, v0), at(c, u1, v1, z1), 6, color),
  chimney: (u: number, v: number, z0: number, z1: number, color = '#caa070'): Prop => ({ ctx, c }) => chimney(ctx, c, { u, v, w: 6, d: 6, zTop: z1, base: () => z0, color }),
  /** Cloth awning on a wall facing -u, standing out `out` px, with poles down to `pole`. */
  awnL: (u: number, v0: number, v1: number, z: number, out: number, drop: number, colors: readonly [string, string], pole = 0): Prop => ({ ctx, c }) => {
    const b0 = at(c, u - out, v1, z - drop);
    const b1 = at(c, u - out, v0, z - drop);
    for (const [pv, b] of [[v1, b0], [v0, b1]] as const) {
      const g = at(c, u - out, pv, pole);
      line(ctx, [g, b], INK, 2.6);
      line(ctx, [g, b], '#8a5a34', 1.3);
    }
    awning(ctx, at(c, u, v1, z), at(c, u, v0, z), b0, b1, colors, 6);
  },
  /** The same on a wall facing -v. */
  awnR: (v: number, u0: number, u1: number, z: number, out: number, drop: number, colors: readonly [string, string], pole = 0): Prop => ({ ctx, c }) => {
    const b0 = at(c, u0, v - out, z - drop);
    const b1 = at(c, u1, v - out, z - drop);
    for (const [pu, b] of [[u0, b0], [u1, b1]] as const) {
      const g = at(c, pu, v - out, pole);
      line(ctx, [g, b], INK, 2.6);
      line(ctx, [g, b], '#8a5a34', 1.3);
    }
    awning(ctx, at(c, u0, v, z), at(c, u1, v, z), b0, b1, colors, 6);
  },
  /** Palm-leaf shade on four posts. */
  pergola: (u0: number, v0: number, u1: number, v1: number, z: number, h: number, color: string): Prop => ({ ctx, c, rand }) => {
    for (const [pu, pv] of [[u1, v1], [u0, v1], [u1, v0], [u0, v0]] as const) {
      const a = at(c, pu, pv, z);
      const b = at(c, pu, pv, z + h);
      line(ctx, [a, b], INK, 3.4);
      line(ctx, [a, b], '#8a6a46', 2);
    }
    const surf = planeSurf(at(c, u0, v0, z + h), at(c, u0, v1, z + h), at(c, u1, v1, z + h + 2), at(c, u1, v0, z + h + 2));
    roofSurface(ctx, surf, { kind: 'thatch', color }, true, rand, 3);
  },
  /** A drying rack hung with chillies; the bar runs from (u0, v0) to (u1, v1) at height `z + h`. */
  rack: (u0: number, v0: number, u1: number, v1: number, z: number, h: number, n: number): Prop => ({ ctx, c }) => {
    const a = at(c, u0, v0, z + h);
    const b = at(c, u1, v1, z + h);
    for (const [pu, pv] of [[u0, v0], [u1, v1]] as const) {
      const g = at(c, pu, pv, z);
      const t = at(c, pu, pv, z + h);
      line(ctx, [g, t], INK, 3);
      line(ctx, [g, t], '#8a6a46', 1.7);
    }
    line(ctx, [a, b], INK, 3);
    line(ctx, [a, b], '#9a7a52', 1.7);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      ristra(ctx, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 1.2, 3, 0.85);
    }
  },
};

/* ------------------------------------------------------------------------------------ */
/* Variants                                                                              */
/* ------------------------------------------------------------------------------------ */

const TEAL = '#2f93a0';
const BLUE = '#2c6cb2';
const CLOTH: readonly [string, string] = ['#d9442f', '#f2e6cc'];

const ADOBE: Spec[] = [
  {
    cam: 30,
    wall: { kind: 'adobe', color: '#d8a86e' },
    trim: TEAL,
    wood: '#6e4a2c',
    top: '#e6c394',
    floor: '#c9a06a',
    weeds: '#a89a58',
    patches: 1.5,
    blocks: [
      { u: 0, v: 0, a: 44, b: 38, h: 30, vig: 6, L: [fDoor(0.7), fWin(0.27, { cross: true }), fRistra(0.49, 3)], R: [fWin(0.25), fWin(0.7, { w: 5.6, h: 6.8 })], after: [P.jar(8, 26, 9, '#b9673a', undefined, 30)] },
      { u: 20, v: 12, a: 24, b: 22, h: 18, z: 30, vig: 4, L: [fWin(0.5, { cross: true })], R: [fDoor(0.4, { color: '#6e4a2c', h: 15 })], after: [P.chimney(37, 26, 48, 56)] },
    ],
    front: [P.ladder(15, -11, 15, 0.5, 33), P.jar(-7, 25, 11, '#b9673a', TEAL), P.jar(-8, 3, 9, '#c98a4a'), P.basket(-9, 31, 8, '#b08a50'), P.rocks(-6, 12, 3, 8)],
    extra: [[37, 26, 60]],
  },
  {
    cam: 28,
    wall: { kind: 'adobe', color: '#c9703f' },
    trim: '#efe3c6',
    wood: '#5e3d25',
    top: '#df9a66',
    floor: '#b86a40',
    weeds: '#9a9050',
    patches: 1,
    blocks: [
      { u: 0, v: 0, a: 40, b: 36, h: 30, vig: 5, L: [fDoor(0.62, { arch: true, studs: true, color: '#5a3a22', h: 20 }), fWin(0.2, { shut: '#2f6f78' })], R: [fWin(0.3, { shut: '#2f6f78' }), fWin(0.72, { shut: '#2f6f78' })] },
      { u: 0, v: 36, a: 30, b: 26, h: 21, vig: 4, L: [fWin(0.78, { shut: '#2f6f78' }), fDoor(0.3, { h: 15, color: '#2f6f78' })], R: [] },
    ],
    front: [P.awnL(0, 38, 54, 19, 10, 5, CLOTH), P.jar(-8, 46, 11, '#a85a30', '#efe3c6'), P.sack(-9, 52, 9, '#d8c49a'), P.horno(46, -6, 1.1, '#d8a074'), P.wood(40, -14, 14, 2), P.jar(-8, 3, 9, '#c98a4a')],
    extra: [[40, -14, 4]],
  },
  {
    cam: 30,
    wall: { kind: 'plaster', color: '#f2ebdc' },
    trim: BLUE,
    wood: '#5a4632',
    top: '#fffaf0',
    floor: '#d9cdb4',
    weeds: '#8da35a',
    blocks: [
      { u: 0, v: 0, a: 42, b: 38, h: 29, L: [fDoor(0.68, { arch: true, color: BLUE, h: 20 }), fWin(0.26, { shut: BLUE, cross: true })], R: [fWin(0.3, { shut: BLUE }), fWin(0.72, { shut: BLUE })] },
      { u: 16, v: 8, a: 20, b: 20, h: 19, z: 29, L: [fArch(0.5, 6, 6, 9)], R: [fArch(0.5, 6, 6, 9)], dome: { r: 11, color: BLUE } },
    ],
    front: [P.flowers(-4, 30, 6, 9, ['#d6407f', '#f08ab0', '#ffffff']), P.jar(-7, 12, 10, '#f4f0e6', BLUE), P.jar(-8, 4, 9, '#f4f0e6', BLUE), P.flowers(-3, 3, 5, 6, ['#e86a8a', '#f5e07a']), P.agave(46, -5, 1)],
    extra: [[26, 18, 29 + 19 + 12]],
  },
  {
    cam: 32,
    wall: { kind: 'adobe', color: '#c29764' },
    trim: '#6b4429',
    wood: '#5a3a22',
    top: '#d9b384',
    floor: '#b88a58',
    weeds: '#a08f54',
    patches: 1.5,
    blocks: [
      { u: 0, v: 0, a: 34, b: 32, h: 42, merlon: true, L: [fDoor(0.7, { arch: true, studs: true, color: '#5a3a22', h: 22 }), fSlit(0.3, 24, 9), fSlit(0.5, 30, 9), fZig(34, 3.2, '#8f6a40')], R: [fSlit(0.25, 24, 9), fSlit(0.5, 29, 9), fSlit(0.75, 24, 9), fZig(34, 3.2, '#8f6a40')] },
      { u: 0, v: 32, a: 26, b: 22, h: 24, vig: 4, L: [fWin(0.3, { cross: true }), fArch(0.75, 0, 8, 15)], R: [] },
    ],
    back: [P.palm(42, 8, 1)],
    front: [P.jar(-7, 20, 10, '#a85a30'), P.basket(-8, 42, 8, '#b08a50'), P.rocks(-8, 6, 3, 9), P.agave(36, -8, 1)],
    extra: [[44, 8, 60], [54, 0, 60], [32, 16, 60]],
  },
  {
    cam: 26,
    wall: { kind: 'adobe', color: '#dbac5e' },
    trim: '#b3412c',
    wood: '#6a4426',
    top: '#efcd8e',
    floor: '#c79b54',
    weeds: '#a69a50',
    blocks: [
      { u: 0, v: 0, a: 44, b: 38, h: 29, vig: 6, L: [fDoor(0.56), fWin(0.2, { cross: true }), fRistra(0.82, 3)], R: [fWin(0.3), fWin(0.7)], after: [P.pergola(8, 8, 30, 28, 29, 17, '#c9a255'), P.jar(34, 30, 9, '#a85a30', undefined, 29)] },
    ],
    back: [P.palm(52, 6, 0.9, -1)],
    front: [P.ladder(36, -11, 36, 0.5, 32), P.jar(-7, 28, 11, '#b9673a', '#b3412c'), P.barrel(-8, 6, 11, '#8a6234'), P.basket(-9, 33, 8, '#b08a50'), P.agave(48, -6, 1)],
    extra: [[52, 6, 56], [60, 0, 50]],
  },
  {
    cam: 30,
    wall: { kind: 'adobe', color: '#d98c78' },
    trim: '#1f7a78',
    wood: '#4a2d1c',
    top: '#ecb09c',
    floor: '#c47a64',
    weeds: '#8da35a',
    blocks: [
      { u: 0, v: 0, a: 44, b: 40, h: 31, vig: 5, L: [fDoor(0.7, { arch: true, studs: true, color: '#4a2d1c', h: 21 }), fArch(0.3, 12, 6, 11), fRug(0.5, 7, 10, ['#c8372d', '#f2e6cc', '#1f7a78'])], R: [fArch(0.3, 12, 6, 11), fArch(0.7, 12, 6, 11)] },
      { u: 4, v: 14, a: 22, b: 20, h: 17, z: 31, L: [fWin(0.5, { shut: '#1f7a78' })], R: [fDoor(0.5, { h: 13, color: '#1f7a78' })], after: [P.awnR(14, 6, 26, 31 + 14, 12, 5, ['#1f7a78', '#f2e6cc'], 31)] },
    ],
    back: [P.palm(-4, 54, 0.9, 1)],
    front: [P.lantern(-1.5, 12, 26, 1, '#e8c25a'), P.jar(-7, 28, 11, '#a85a30', '#1f7a78'), P.jar(-7, 5, 9, '#d8c49a', '#1f7a78'), P.flowers(-4, 34, 5, 6, ['#e0558a', '#f5e07a'])],
    extra: [[-4, 54, 60], [-14, 64, 46]],
  },
  {
    cam: 34,
    wall: { kind: 'adobe', color: '#b8a07e' },
    trim: '#6d4b32',
    wood: '#5a4330',
    top: '#cdb894',
    floor: '#a98f6b',
    weeds: '#a8975a',
    patches: 2.5,
    blocks: [
      { u: 0, v: 0, a: 34, b: 50, h: 27, vig: 5, L: [fDoor(0.64, { h: 18, color: '#7a5a3c' }), fWin(0.25, { cross: true }), fRistra(0.42, 3)], R: [fWin(0.5, { w: 5.6, h: 6.4 })], after: [P.rack(6, 8, 6, 24, 27, 13, 4)] },
      { u: 14, v: 22, a: 18, b: 16, h: 15, z: 27, L: [fSlit(0.5, 5, 7)], R: [fWin(0.5)] },
    ],
    front: [P.cactus(-8, 52, 1), P.agave(-8, 2, 1), P.rocks(-8, 28, 3, 9), P.wood(36, -6, 14, 2), P.jar(-8, 14, 9, '#b9673a')],
    extra: [[-8, 52, 36]],
  },
  {
    cam: 30,
    wall: { kind: 'adobe', color: '#d6b283' },
    trim: '#2e7d86',
    wood: '#6b4a2c',
    top: '#e8cfa4',
    floor: '#c4a074',
    weeds: '#a8975a',
    patches: 1,
    blocks: [
      { u: 0, v: 0, a: 44, b: 38, h: 28, vig: 5, L: [fDoor(0.62, { arch: true, color: '#2e7d86', h: 19 }), fArch(0.25, 11, 6, 11)], R: [fArch(0.3, 11, 6, 11), fArch(0.7, 11, 6, 11)] },
      { u: 28, v: 10, a: 12, b: 12, h: 26, z: 28, L: [fSlit(0.25, 6, 14), fSlit(0.5, 6, 14), fSlit(0.75, 6, 14)], R: [fSlit(0.25, 6, 14), fSlit(0.5, 6, 14), fSlit(0.75, 6, 14)] },
      { u: 4, v: 22, a: 16, b: 14, h: 14, z: 28, L: [fWin(0.5, { shut: '#2e7d86' })], R: [] },
    ],
    back: [P.palm(-6, 58, 0.9, 1)],
    front: [P.jar(-7, 24, 11, '#a85a30', '#2e7d86'), P.jar(-7, 4, 9, '#d8c49a', '#2e7d86'), P.basket(-8, 32, 8, '#b08a50'), P.agave(48, -4, 1)],
    extra: [[-6, 58, 56], [-16, 68, 50]],
  },
];

export const ADOBE_VARIANTS = ADOBE.length;

function merlons(ctx: Ctx2D, c: Cam, bx: Box, rand: Rng, s: Spec): void {
  const m = 6.5;
  const zt = bx.z + bx.h;
  const spots: ReadonlyArray<readonly [number, number]> = [[bx.u + bx.a - m, bx.v + bx.b - m], [bx.u, bx.v + bx.b - m], [bx.u + bx.a - m, bx.v], [bx.u, bx.v]];
  for (const [mu, mv] of spots) drawBox(ctx, c, box(mu, mv, m, m, 7, zt), rand, { left: { wall: s.wall }, right: { wall: s.wall }, top: s.top });
}

function drawBlock(g: G, s: Spec, b: Blk): void {
  const { ctx, c, rand } = g;
  const bx = box(b.u, b.v, b.a, b.b, b.h, b.z ?? 0);
  const faces = (feats: Feat[] | undefined) => (w: number, h: number): void => {
    if (s.patches) patches(ctx, rand, s.wall, s.patches, w, h);
    for (const f of feats ?? []) f({ ctx, w, h, s, rand });
  };
  drawBox(ctx, c, bx, rand, { left: { wall: s.wall, eave: 3, paint: faces(b.L) }, right: { wall: s.wall, eave: 3, paint: faces(b.R) } });
  const zt = bx.z + bx.h;
  if (b.dome) {
    const lid = [at(c, bx.u, bx.v, zt), at(c, bx.u + bx.a, bx.v, zt), at(c, bx.u + bx.a, bx.v + bx.b, zt), at(c, bx.u, bx.v + bx.b, zt)];
    shape(ctx, lid, { fill: s.top, stroke: INK, width: 1 });
    const [x, y] = at(c, bx.u + bx.a / 2, bx.v + bx.b / 2, zt);
    dome(ctx, x, y, b.dome.r, b.dome.color);
  } else {
    flatLid(ctx, c, bx, rand, { top: s.top, wall: s.wall.color, floor: s.floor });
  }
  if (b.vig) {
    vigas(ctx, c, bx, 'L', b.vig, s.wood);
    vigas(ctx, c, bx, 'R', b.vig, s.wood);
  }
  if (b.merlon) merlons(ctx, c, bx, rand, s);
}

export function drawAdobe(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = ADOBE[variant % ADOBE.length]!;
  const pts: Pt3[] = [];
  for (const b of s.blocks) pts.push(...extent(box(b.u, b.v, b.a, b.b, b.h, b.z ?? 0), b.merlon ? 7 : 0));
  pts.push(...(s.extra ?? []));
  const c = fitCam(makeCam(s.cam, 'u'), pts, w, h, 5);
  const g: G = { ctx, c, rand };
  const grounded = s.blocks.filter((b) => !b.z);
  for (const b of grounded) castShadow(ctx, c, box(b.u, b.v, b.a, b.b, b.h), 7);
  for (const b of grounded) {
    groundTufts(ctx, rand, at(c, -2.5, b.v + b.b), at(c, -2.5, b.v + 2), 4, s.weeds);
    groundTufts(ctx, rand, at(c, b.u + 2, -2.5), at(c, b.u + b.a, -2.5), 4, s.weeds);
  }
  for (const p of s.back ?? []) p(g);
  const order = [...s.blocks].sort((p, q) => (p.z ?? 0) - (q.z ?? 0) || q.u + q.v - (p.u + p.v));
  for (const b of order) {
    drawBlock(g, s, b);
    for (const p of b.after ?? []) p(g);
  }
  for (const p of s.front ?? []) p(g);
}
