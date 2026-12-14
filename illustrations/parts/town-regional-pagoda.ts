import { darken, lighten, rgba } from '../kit/colors';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { at, box, castShadow, drawBox, fitCam, groundTufts, makeCam, strokeSegs, wallFace, type Box, type Pt3, type Wall, type WallKind } from './town-regional';
import { bambooClump, bonsai, eastDoor, eaveBeam, finial, lattice, moonWin, pillar, shoji, stairs, stoneLantern, streamer } from './town-regional-east';
import { hipRoof } from './town-regional-hip';
import { banner, flowerPatch, jar, lantern, rocks, snowDrift } from './town-regional-props';
import type { Roof } from './town-regional-roof';

interface Tier {
  a: number;
  h: number;
  rise: number;
  over: number;
}

type Extra = 'stonelamp' | 'bamboo' | 'bonsai' | 'banner' | 'lanterns' | 'snow' | 'flowers' | 'rocks' | 'pots' | 'streamers';

interface PagodaSpec {
  tiers: Tier[];
  wall: Wall;
  pillar: string;
  beam: string;
  gold: string;
  roof: Roof;
  edge: string;
  stone: string;
  stoneKind?: WallKind;
  door: string;
  lamp: string;
  paper?: string;
  win: 'shoji' | 'lattice';
  glow?: boolean;
  sweep: number;
  curl: number;
  grass: string;
  extras: Extra[];
}

const T3: Tier[] = [{ a: 40, h: 26, rise: 12, over: 10 }, { a: 27, h: 19, rise: 12, over: 8 }, { a: 17, h: 14, rise: 11, over: 6.5 }];
const T3b: Tier[] = [{ a: 38, h: 25, rise: 13, over: 10.5 }, { a: 26, h: 18, rise: 13, over: 8.5 }, { a: 16, h: 13, rise: 12, over: 7 }];
const T2: Tier[] = [{ a: 42, h: 27, rise: 14, over: 9.5 }, { a: 29, h: 21, rise: 15, over: 8 }];
const T2b: Tier[] = [{ a: 40, h: 25, rise: 13, over: 8.5 }, { a: 28, h: 20, rise: 14, over: 7.5 }];

const PAGODA: PagodaSpec[] = [
  { tiers: T3, wall: { kind: 'plaster', color: '#dcc89b' }, pillar: '#9a3a2a', beam: '#2f6f5a', gold: '#e2b94c', roof: { kind: 'tube', color: '#4f9a5a' }, edge: '#d9b44a', stone: '#a9a293', door: '#8a3426', lamp: '#c8372d', win: 'lattice', glow: true, sweep: 1.7, curl: 5, grass: '#6f9a3c', extras: ['stonelamp', 'bamboo'] },
  { tiers: T3b, wall: { kind: 'plaster', color: '#9c3a30' }, pillar: '#2a2428', beam: '#c0302a', gold: '#e6b840', roof: { kind: 'tube', color: '#3a363f' }, edge: '#c0302a', stone: '#57525a', door: '#2a2428', lamp: '#e0502a', win: 'lattice', glow: true, sweep: 1.9, curl: 6.5, grass: '#6d8a3a', extras: ['banner', 'lanterns'] },
  { tiers: T2, wall: { kind: 'ice', color: '#d2e8f3' }, pillar: '#6e9fc4', beam: '#3f78a6', gold: '#eef7fc', roof: { kind: 'slate', color: '#86b6da', snow: 0.55 }, edge: '#f2f9fd', stone: '#bfd8e6', stoneKind: 'ice', door: '#2f5b80', lamp: '#6fd0f0', win: 'lattice', glow: true, sweep: 1.5, curl: 4, grass: '#eaf3fa', extras: ['snow', 'rocks', 'lanterns'] },
  { tiers: T2b, wall: { kind: 'plaster', color: '#f0eadb' }, pillar: '#4a3426', beam: '#3a2e26', gold: '#bda35a', roof: { kind: 'slate', color: '#4c545e' }, edge: '#2e343c', stone: '#8f8b82', door: '#5a3a26', lamp: '#d83a2c', win: 'shoji', paper: '#f6efd8', sweep: 1.4, curl: 3.2, grass: '#6f9a3c', extras: ['stonelamp', 'bonsai'] },
  { tiers: T3, wall: { kind: 'plaster', color: '#b3302b' }, pillar: '#8a1f1d', beam: '#1f5a8a', gold: '#f0c64a', roof: { kind: 'tube', color: '#e3b83c' }, edge: '#b3302b', stone: '#e8e2d2', door: '#7f1f1c', lamp: '#d83a2c', win: 'lattice', glow: true, sweep: 1.8, curl: 5.5, grass: '#6f9a3c', extras: ['lanterns', 'pots'] },
  { tiers: T2b, wall: { kind: 'plaster', color: '#f0e6c8' }, pillar: '#2f6a52', beam: '#b4482c', gold: '#e0b84a', roof: { kind: 'tube', color: '#2f8f86' }, edge: '#ecdfae', stone: '#9d978a', door: '#a9482d', lamp: '#f08a2a', win: 'shoji', paper: '#f7ecd0', sweep: 1.6, curl: 4.5, grass: '#7aa84a', extras: ['lanterns', 'bamboo', 'flowers'] },
  { tiers: T3b, wall: { kind: 'planks', color: '#8a6a4a' }, pillar: '#b3321f', beam: '#4a3a2a', gold: '#d8b04a', roof: { kind: 'slate', color: '#707a86', snow: 0.8 }, edge: '#3f454e', stone: '#8f8b82', door: '#5a3a26', lamp: '#d83a2c', win: 'lattice', glow: true, sweep: 1.7, curl: 4.5, grass: '#e6eef6', extras: ['snow', 'stonelamp', 'streamers'] },
  { tiers: T2, wall: { kind: 'bamboo', color: '#c8b45a' }, pillar: '#7a5a32', beam: '#5a7a3a', gold: '#d8b85a', roof: { kind: 'thatch', color: '#c9a24c' }, edge: '#8a6a32', stone: '#8f8a7a', door: '#6a4a2a', lamp: '#e08a3a', win: 'shoji', paper: '#f2e6c0', sweep: 1.5, curl: 3, grass: '#7aa84a', extras: ['bamboo', 'bonsai', 'pots'] },
];

export const PAGODA_VARIANTS = PAGODA.length;

const PH = 4;
const PAD = 6;

interface Layer {
  bx: Box;
  t: Tier;
  zE: number;
}

function roofZ(zE: number, t: Tier, half: number, sweep: number): number {
  return zE + t.rise * Math.max(0, 1 - half / (t.a / 2 + t.over)) ** sweep;
}

function layout(s: PagodaSpec): Layer[] {
  const cu = s.tiers[0]!.a / 2;
  const out: Layer[] = [];
  let z = PH;
  s.tiers.forEach((t, i) => {
    const zE = z + t.h;
    out.push({ bx: box(cu - t.a / 2, cu - t.a / 2, t.a, t.a, t.h, z), t, zE });
    const next = s.tiers[i + 1];
    z = next ? roofZ(zE, t, next.a / 2, s.sweep) : zE + t.rise;
  });
  return out;
}

function facePaint(ctx: Ctx2D, s: PagodaSpec, i: number, front: boolean, w: number, h: number): void {
  const frame = darken(s.pillar, 0.3);
  const win = (x: number, y: number, ww: number, hh: number): void => {
    if (s.win === 'shoji') shoji(ctx, x, y, ww, hh, frame, s.paper, !!s.glow);
    else lattice(ctx, x, y, ww, hh, frame, !!s.glow);
  };
  const pw = 3.8;
  const bh = Math.min(5.2, h * 0.24);
  const free = h - bh;
  eaveBeam(ctx, w, h, bh, s.pillar, s.beam, s.gold);
  if (i === 0 && front) {
    const dw = 10;
    const dh = Math.min(free - 3.2, 18);
    eastDoor(ctx, w / 2 - dw / 2, dw, dh, s.door, s.gold);
    const bay = w / 2 - dw / 2 - 1.7 - pw;
    const ww = Math.min(6.6, bay - 4);
    if (ww > 3) {
      win(pw + (bay - ww) / 2, free * 0.34, ww, free * 0.4);
      win(w - pw - bay + (bay - ww) / 2, free * 0.34, ww, free * 0.4);
    }
  } else if (i === 0) {
    const ww = Math.min(9, w * 0.22);
    win(w * 0.26 - ww / 2 + 0.6, free * 0.34, ww, free * 0.42);
    win(w * 0.74 - ww / 2 - 0.6, free * 0.34, ww, free * 0.42);
    pillar(ctx, w / 2 - pw / 2, h, s.pillar, s.gold);
  } else if (i === s.tiers.length - 1) {
    if (front) {
      const ww = Math.min(11, w * 0.38);
      win(w / 2 - ww / 2, free * 0.24, ww, free * 0.54);
    } else {
      moonWin(ctx, w / 2, free * 0.46, Math.max(1.6, Math.min(w / 2 - pw - 3, free * 0.26)), frame, !!s.glow);
    }
  } else {
    const ww = Math.min(10, w * 0.34);
    win(w / 2 - ww / 2, free * 0.26, ww, free * 0.5);
  }
  pillar(ctx, 0, h, s.pillar, s.gold);
  pillar(ctx, w - pw, h, s.pillar, s.gold);
}

export function drawPagoda(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = PAGODA[variant % PAGODA.length]!;
  const layers = layout(s);
  const a0 = s.tiers[0]!.a;
  const cu = a0 / 2;
  const plat = box(-PAD, -PAD, a0 + 2 * PAD, a0 + 2 * PAD, PH);
  const topL = layers[layers.length - 1]!;
  const zApex = topL.zE + topL.t.rise;
  const pts: Pt3[] = [[-PAD - 7, cu, 0], [-PAD, -PAD, 0], [a0 + PAD, -PAD, 0], [-PAD, a0 + PAD, 0], [a0 + PAD, a0 + PAD, 0], [cu, cu, zApex + 15]];
  for (const l of layers) {
    const e = l.t.a / 2 + l.t.over;
    for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) pts.push([cu + du * e, cu + dv * e, l.zE + s.curl + 3]);
  }
  if (s.extras.includes('bamboo')) pts.push([a0 + PAD + 12, -6, 0], [-6, a0 + PAD + 12, 0]);
  const c = fitCam(makeCam(30, 'u'), pts, w, h, 5);
  const P = (u: number, v: number, z = 0): Vec2 => at(c, u, v, z);

  castShadow(ctx, c, plat, 11);
  groundTufts(ctx, rand, P(-PAD - 1, a0 + PAD), P(-PAD - 1, -PAD), 7, s.grass);
  groundTufts(ctx, rand, P(-PAD, -PAD - 1), P(a0 + PAD, -PAD - 1), 7, s.grass);
  if (s.extras.includes('bamboo')) {
    const p = P(-3, a0 + PAD + 5);
    bambooClump(ctx, rand, p[0], p[1], 4, 36);
  }

  const kind = s.stoneKind ?? 'stone';
  const platWall = { kind, color: s.stone, course: 5 } as const;
  drawBox(ctx, c, plat, rand, { left: { wall: platWall }, right: { wall: platWall }, top: lighten(s.stone, 0.2) });
  const seams: Array<[number, number, number, number]> = [];
  for (let k = 1; k < 8; k++) {
    const t = -PAD + (k * (a0 + 2 * PAD)) / 8;
    const a = P(t, -PAD, PH);
    const b = P(t, a0 + PAD, PH);
    seams.push([a[0], a[1], b[0], b[1]]);
    const d = P(-PAD, t, PH);
    const e = P(a0 + PAD, t, PH);
    seams.push([d[0], d[1], e[0], e[1]]);
  }
  strokeSegs(ctx, seams, rgba('#2a2015', 0.16), 0.7);
  stairs(ctx, c, rand, -PAD, cu - 6.5, 13, 2, 1.4, 3.4, s.stone, lighten(s.stone, 0.26));

  layers.forEach((l, i) => {
    const wall = s.wall;
    wallFace(ctx, c, l.bx, 'R', rand, { wall, eave: 6, paint: (ww, hh) => facePaint(ctx, s, i, false, ww, hh) });
    wallFace(ctx, c, l.bx, 'L', rand, { wall, eave: 6, paint: (ww, hh) => facePaint(ctx, s, i, true, ww, hh) });
    const g = hipRoof(ctx, c, l.bx, { roof: s.roof, rise: l.t.rise, over: l.t.over, th: 3.4, sweep: s.sweep, curl: s.curl, edge: s.edge, tips: true }, rand);
    lantern(ctx, g.corner[0], g.corner[1] + 1, Math.max(2.2, 3.3 - i * 0.5), s.lamp, 4, s.gold);
    if (s.extras.includes('lanterns') && i < 2) {
      lantern(ctx, g.tips[0][0] + 1, g.tips[0][1] + 1, 2.4, s.lamp, 3, s.gold);
      lantern(ctx, g.tips[2][0] - 1, g.tips[2][1] + 1, 2.4, s.lamp, 3, s.gold);
    }
    if (i === layers.length - 1) {
      const apex = P(cu, cu, g.zTop);
      finial(ctx, apex[0], apex[1] + 1, 1, s.gold);
    }
  });

  for (const e of s.extras) {
    if (e === 'stonelamp') {
      for (const v of [cu + 13, cu - 13]) {
        const p = P(-PAD - 3.5, v);
        stoneLantern(ctx, p[0], p[1], 1, s.glow ?? false);
      }
    } else if (e === 'bamboo') {
      const p = P(a0 + PAD + 4, -4);
      bambooClump(ctx, rand, p[0], p[1], 3, 30);
    } else if (e === 'bonsai') {
      const p = P(-PAD - 3, cu - 13);
      bonsai(ctx, p[0], p[1], 1.1);
      const q = P(-PAD - 3, cu + 13);
      bonsai(ctx, q[0], q[1], 0.9);
    } else if (e === 'banner') {
      for (const v of [cu + 12, cu - 12]) {
        const p = P(-PAD - 5, v);
        banner(ctx, p[0], p[1], 36, s.beam, s.gold, 'disc', 9);
      }
    } else if (e === 'snow') {
      snowDrift(ctx, rand, P(-PAD - 3, a0 + PAD), P(-PAD - 3, -PAD), 4);
      snowDrift(ctx, rand, P(-PAD, -PAD - 3), P(a0 + PAD, -PAD - 3), 4);
    } else if (e === 'flowers') {
      const p = P(-PAD - 5, cu + 14);
      flowerPatch(ctx, rand, p[0], p[1], 9, 8, ['#e86a8a', '#f5e07a', '#ffffff', '#b58be8']);
    } else if (e === 'rocks') {
      const p = P(-PAD - 3, cu - 14);
      rocks(ctx, rand, p[0], p[1], 4, 8, '#aab6c0');
    } else if (e === 'pots') {
      const p = P(-PAD - 3, cu + 12);
      jar(ctx, p[0], p[1], 10, '#b46a3c', s.gold);
      const q = P(-PAD - 3, cu - 12);
      jar(ctx, q[0], q[1], 9, '#8a5a38', s.gold);
    } else if (e === 'streamers') {
      const p = P(-PAD + 1, -PAD + 1);
      streamer(ctx, p[0], p[1], 26, s.pillar, s.gold, 1);
      const q = P(-PAD + 1, a0 + PAD - 1);
      streamer(ctx, q[0], q[1], 26, s.pillar, s.gold, -1);
    }
  }
}
