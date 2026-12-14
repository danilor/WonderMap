import { darken, lighten, mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, radialGradient, rect, shape } from '../kit/draw';
import { TAU, lerp, pointInPoly } from '../kit/math';
import { ellipsePoints } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, puffs, strokeSegs, tone } from './town-regional';
import { bench, fireflies, gardenTree, hive, ivy, lampPost, leafLitter, pumpkin, sunflowers, vegBed } from './town-regional-burrow-props';
import { roundWin } from './town-regional-parts';
import { barrel, flowerPatch, mushroom, rocks, snowDrift } from './town-regional-props';

type Seg = [number, number, number, number];
type StackKind = 'brick' | 'stone' | 'pot' | 'none';
type FenceKind = 'picket' | 'wattle' | 'wall' | 'none';
type Extra = 'garden' | 'hive' | 'tree' | 'veg' | 'shrooms' | 'pumpkins' | 'snow' | 'grand';

interface Spec {
  turf: string;
  rx: number;
  hm: number;
  door: string;
  ring: string;
  /** Number of dressed stones round the door; 0 gives a plain timber frame. */
  stones: number;
  radial: boolean;
  brass: string;
  dr: number;
  /** Round windows as `[dx, dy, radius]` from the hill centre. */
  wins: ReadonlyArray<readonly [number, number, number]>;
  glow: boolean;
  stack: StackKind;
  stackDx: number;
  stackColor: string;
  fence: FenceKind;
  fenceColor: string;
  flowers: readonly string[];
  extra: Extra;
  snow?: boolean;
}

const WILD = ['#d94a3d', '#f0cd3e', '#fffaf0', '#e37fb0'] as const;

const BURROW: readonly Spec[] = [
  { turf: '#6faa45', rx: 52, hm: 40, door: '#3f9a4e', ring: '#8a6b45', stones: 0, radial: false, brass: '#e7bd4a', dr: 11, wins: [[27, -3, 6]], glow: false, stack: 'brick', stackDx: 24, stackColor: '#a8553a', fence: 'picket', fenceColor: '#efe8d5', flowers: WILD, extra: 'garden' },
  { turf: '#78ad47', rx: 53, hm: 41, door: '#b83a30', ring: '#a39d8c', stones: 10, radial: false, brass: '#e9c34f', dr: 11, wins: [[-35, -4, 5], [27, -3, 6]], glow: false, stack: 'pot', stackDx: -22, stackColor: '#c4733a', fence: 'wattle', fenceColor: '#a8844c', flowers: ['#f4c93a', '#fff3c4', '#f08a3a'], extra: 'hive' },
  { turf: '#5fa04a', rx: 52, hm: 42, door: '#e4b82d', ring: '#6a4a2c', stones: 0, radial: true, brass: '#c9d3d8', dr: 11.5, wins: [[28, -2, 6.5]], glow: false, stack: 'stone', stackDx: 24, stackColor: '#9b9488', fence: 'picket', fenceColor: '#b08d5c', flowers: ['#fff3e0', '#f2a9c4', '#c7a3e8'], extra: 'tree' },
  { turf: '#7fb255', rx: 53, hm: 39, door: '#3f6fb5', ring: '#9a9a96', stones: 12, radial: false, brass: '#e7bd4a', dr: 11, wins: [[-36, -2, 5.5], [27, -2, 5.5]], glow: false, stack: 'brick', stackDx: 22, stackColor: '#b0603f', fence: 'wall', fenceColor: '#a8a496', flowers: ['#ec6a5c', '#f6d75a'], extra: 'veg' },
  { turf: '#4f9a6a', rx: 52, hm: 41, door: '#8a57b3', ring: '#7f8f78', stones: 9, radial: true, brass: '#f0d870', dr: 11, wins: [[28, -3, 6]], glow: true, stack: 'pot', stackDx: -24, stackColor: '#8a6a9a', fence: 'none', fenceColor: '#8a6a4a', flowers: ['#9ad8f0', '#e8b5f5', '#fff3a0'], extra: 'shrooms' },
  { turf: '#a9a24a', rx: 52, hm: 40, door: '#c8662a', ring: '#7a5a3a', stones: 0, radial: false, brass: '#e7bd4a', dr: 11, wins: [[-33, -3, 5], [27, -3, 6]], glow: true, stack: 'brick', stackDx: 22, stackColor: '#9a4a30', fence: 'picket', fenceColor: '#9a7448', flowers: ['#d96a2a', '#f0b43a', '#b8452c'], extra: 'pumpkins' },
  { turf: '#f1f6ff', rx: 52, hm: 40, door: '#2f6f5a', ring: '#7a7670', stones: 10, radial: false, brass: '#e7bd4a', dr: 11, wins: [[28, -3, 6]], glow: true, stack: 'stone', stackDx: -24, stackColor: '#8d8a86', fence: 'picket', fenceColor: '#a89070', flowers: ['#ffffff'], extra: 'snow', snow: true },
  { turf: '#6fae4a', rx: 58, hm: 46, door: '#3f8f43', ring: '#a8a294', stones: 14, radial: true, brass: '#f0c850', dr: 13, wins: [[-40, -3, 6.5], [31, -4, 6.5], [46, -2, 5.5]], glow: false, stack: 'brick', stackDx: -27, stackColor: '#a8553a', fence: 'picket', fenceColor: '#f4efe0', flowers: ['#e8506a', '#f6d34a', '#ffffff', '#9a6ae0'], extra: 'grand' },
];

export const BURROW_VARIANTS = BURROW.length;

interface Hill {
  cx: number;
  yb: number;
  rx: number;
  ry: number;
  hm: number;
}

const domeY = (m: Hill, t: number): number => m.yb - m.hm * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.1)), 1 / 1.7);
const frontY = (m: Hill, t: number): number => m.yb + m.ry * Math.sqrt(Math.max(0, 1 - t * t));

function outline(m: Hill): Vec2[] {
  const pts: Vec2[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const t = -1 + (2 * i) / n;
    pts.push([m.cx + t * m.rx, domeY(m, t)]);
  }
  for (let i = 1; i < n; i++) {
    const t = 1 - (2 * i) / n;
    pts.push([m.cx + t * m.rx, frontY(m, t)]);
  }
  return pts;
}

/** Tufts of grass standing on a curve, leaning away from the hill. */
function tuft(ctx: Ctx2D, rand: Rng, x: number, y: number, nx: number, ny: number, len: number, color: string): void {
  const blades: Seg[] = [];
  for (const k of [-1, 0, 1]) {
    const a = k * 0.45 + rand.range(-0.15, 0.15);
    const dx = nx * Math.cos(a) - ny * Math.sin(a);
    const dy = nx * Math.sin(a) + ny * Math.cos(a);
    const l = len * (k === 0 ? 1.15 : 0.85) * rand.range(0.85, 1.1);
    blades.push([x - nx * 1.2, y - ny * 1.2, x + dx * l, y + dy * l]);
  }
  strokeSegs(ctx, blades, rgba(INK, 0.8), 1.7);
  strokeSegs(ctx, blades, tone(color, rand.range(-0.2, 0.08)), 0.95);
}

function paintHill(ctx: Ctx2D, rand: Rng, m: Hill, s: Spec): Vec2[] {
  const pts = outline(m);
  const lo = s.snow ? '#a9bbdc' : darken(mix(s.turf, '#1b3a52', 0.2), 0.3);
  shape(ctx, pts, {
    fill: linearGradient(ctx, m.cx - m.rx * 0.75, m.yb - m.hm, m.cx + m.rx * 0.95, m.yb + m.ry, [[0, s.snow ? '#ffffff' : lighten(s.turf, 0.32)], [0.42, s.turf], [1, lo]]),
    stroke: INK,
    width: 1.5,
  });
  const hi = s.snow ? '#ffffff' : lighten(s.turf, 0.4);
  const dk = s.snow ? '#7f93b8' : darken(s.turf, 0.45);
  clipped(ctx, pts, () => {
    for (let i = 0; i < 10; i++) {
      const x = m.cx + rand.range(-0.9, 0.9) * m.rx;
      const y = m.yb + rand.range(-0.9 * m.hm, m.ry * 0.8);
      ellipse(ctx, x, y, rand.range(6, 13), rand.range(3, 6), { fill: rgba(rand.chance(0.5) ? hi : dk, 0.16) });
    }
    const blades: Seg[] = [];
    const lights: Seg[] = [];
    for (let gy = m.yb - m.hm + 5; gy < m.yb + m.ry; gy += 4.2) {
      for (let gx = m.cx - m.rx; gx < m.cx + m.rx; gx += 5.2) {
        const x = gx + rand.range(-2, 2);
        const y = gy + rand.range(-1.5, 1.5);
        if (!pointInPoly(x, y, pts) || rand.chance(s.snow ? 0.55 : 0.28)) continue;
        const len = rand.range(2, 3.8);
        const lean = rand.range(-1.3, 1.3);
        blades.push([x, y, x + lean, y - len]);
        lights.push([x + 1, y, x + lean + 1, y - len]);
      }
    }
    strokeSegs(ctx, blades, rgba(dk, 0.55), 1.1);
    strokeSegs(ctx, lights, rgba(hi, 0.5), 0.8);
    const rim: Vec2[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = -0.96 + (1.92 * i) / 16;
      rim.push([m.cx + t * m.rx, frontY(m, t) - 1.2]);
    }
    line(ctx, rim, rgba(dk, 0.5), 2.4, { smooth: true });
    const crest: Vec2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = -0.9 + (0.95 * i) / 12;
      crest.push([m.cx + t * m.rx + 1, domeY(m, t) + 2.2]);
    }
    line(ctx, crest, rgba(hi, 0.55), 1.6, { smooth: true });
  });
  // ragged crest and a grassy skirt along the front
  const n = 34;
  for (let i = 0; i < n; i++) {
    const t = -0.97 + (1.94 * (i + rand.range(0.1, 0.9))) / n;
    const x = m.cx + t * m.rx;
    const y = domeY(m, t);
    const dx = 0.02 * m.rx;
    const dy = domeY(m, t + 0.02) - y;
    const l = Math.hypot(dx, dy) || 1;
    tuft(ctx, rand, x, y, dy / l, -dx / l, rand.range(2.2, 3.6), s.snow ? '#e8f0ff' : s.turf);
  }
  for (let i = 0; i < 20; i++) {
    const t = -0.94 + (1.88 * (i + rand.range(0.15, 0.85))) / 20;
    tuft(ctx, rand, m.cx + t * m.rx, frontY(m, t) + 1, 0, -1, rand.range(2.4, 3.8), s.snow ? '#dbe6fa' : lighten(s.turf, 0.12));
  }
  return pts;
}

function paintStack(ctx: Ctx2D, rand: Rng, m: Hill, s: Spec): void {
  if (s.stack === 'none') return;
  const x = m.cx + s.stackDx;
  const yBase = domeY(m, s.stackDx / m.rx) + 3.5;
  const top = yBase - 15;
  const c = s.stackColor;
  if (s.stack === 'pot') {
    shape(ctx, [[x - 3.4, yBase], [x - 2.8, top + 3], [x - 4.2, top + 1.6], [x - 4.2, top - 1.6], [x + 4.2, top - 1.6], [x + 4.2, top + 1.6], [x + 2.8, top + 3], [x + 3.4, yBase]], { fill: linearGradient(ctx, x - 4, 0, x + 4, 0, [lighten(c, 0.3), c, darken(c, 0.4)]), stroke: INK, width: 1 });
    ellipse(ctx, x, top - 1.6, 4.2, 1.5, { fill: '#2a1a12', stroke: INK, width: 0.8 });
    strokeSegs(ctx, [[x - 4, top + 1.6, x + 4, top + 1.6]], rgba(INK, 0.5), 0.6);
  } else {
    const w = 8.4;
    shape(ctx, [[x - w / 2, yBase], [x - w / 2, top], [x + w / 2, top], [x + w / 2, yBase]], { fill: linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [lighten(c, 0.24), c, darken(c, 0.38)]), stroke: INK, width: 1 });
    const joints: Seg[] = [];
    for (let k = 1; k < 6; k++) {
      const yy = top + k * 2.7;
      joints.push([x - w / 2, yy, x + w / 2, yy]);
      for (let j = 0; j < 2; j++) joints.push([x - w / 2 + ((j + (k % 2) * 0.5 + 0.25) * w) / 2, yy - 2.7, x - w / 2 + ((j + (k % 2) * 0.5 + 0.25) * w) / 2, yy]);
    }
    strokeSegs(ctx, joints, rgba(s.stack === 'brick' ? '#f1dcc0' : INK, s.stack === 'brick' ? 0.42 : 0.5), 0.6);
    rect(ctx, x - w / 2 - 1.5, top - 2.8, w + 3, 3, { fill: lighten('#a9a393', 0.1), stroke: INK, width: 0.9 });
    ellipse(ctx, x, top - 2.8, w / 2 + 0.6, 1.1, { fill: '#2a1a12' });
  }
  puffs(ctx, x - 0.5, top - 4.5, 3, 0.58, s.snow ? '#ffffff' : '#ece7de');
  for (let i = 0; i < 4; i++) tuft(ctx, rand, x - 5 + i * 3.3, yBase, 0, -1, rand.range(2, 3), s.snow ? '#e8f0ff' : s.turf);
}

function paintWindows(ctx: Ctx2D, rand: Rng, m: Hill, s: Spec): void {
  for (const [dx, dy, r] of s.wins) {
    const x = m.cx + dx;
    const y = m.yb + dy;
    if (s.glow) ellipse(ctx, x, y, r * 3, r * 3, { fill: radialGradient(ctx, x, y, r, r * 3, [[0, 'rgba(255,214,120,0.38)'], [1, 'rgba(255,214,120,0)']]) });
    ellipse(ctx, x + 0.4, y + 0.6, r + 3.2, r + 3.2, { fill: rgba('#10200e', 0.38) });
    roundWin(ctx, x, y, r, s.ring, s.glow);
    if (s.stones) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        strokeSegs(ctx, [[x + Math.cos(a) * (r + 0.8), y + Math.sin(a) * (r + 0.8), x + Math.cos(a) * (r + 1.9), y + Math.sin(a) * (r + 1.9)]], rgba(INK, 0.55), 0.6);
      }
    }
    rect(ctx, x - r - 1.8, y + r + 1.4, 2 * r + 3.6, 2.2, { fill: lighten(s.ring, 0.2), stroke: INK, width: 0.7 });
    if (s.extra === 'garden' || s.extra === 'grand') {
      rect(ctx, x - r - 1, y + r + 3.4, 2 * r + 2, 3.4, { fill: '#8a6540', stroke: INK, width: 0.7 });
      for (let i = 0; i < 4; i++) dot(ctx, x - r + 0.5 + (i * (2 * r - 1)) / 3, y + r + 2.4 + rand.range(-0.5, 0.2), 1.45, s.flowers[i % s.flowers.length]!);
    }
  }
}

function paintDoor(ctx: Ctx2D, x: number, y: number, s: Spec): void {
  const rx = s.dr;
  const ry = s.dr * 1.07;
  const ringW = s.stones ? 3.6 : 2.7;
  ellipse(ctx, x, y, rx + ringW, ry + ringW, { fill: linearGradient(ctx, x - rx, y - ry, x + rx, y + ry, [lighten(s.ring, 0.3), s.ring, darken(s.ring, 0.42)]), stroke: INK, width: 1.2 });
  if (s.stones) {
    const joints: Seg[] = [];
    for (let i = 0; i < s.stones; i++) {
      const a = (i / s.stones) * TAU + 0.2;
      joints.push([x + Math.cos(a) * (rx + 0.4), y + Math.sin(a) * (ry + 0.4), x + Math.cos(a) * (rx + ringW), y + Math.sin(a) * (ry + ringW)]);
    }
    strokeSegs(ctx, joints, rgba(INK, 0.7), 0.8);
  } else {
    ellipse(ctx, x, y, rx + ringW * 0.5, ry + ringW * 0.5, { stroke: rgba(INK, 0.4), width: 0.6 });
  }
  ellipse(ctx, x, y, rx + 0.4, ry + 0.4, { fill: '#1f160f', stroke: INK, width: 0.9 });
  const lx = x + 0.9;
  const ly = y + 0.8;
  clipped(ctx, ellipsePoints(lx, ly, rx - 0.5, ry - 0.5, 28), () => {
    rect(ctx, lx - rx, ly - ry, rx * 2, ry * 2, { fill: linearGradient(ctx, lx - rx, ly - ry, lx + rx, ly + ry, [lighten(s.door, 0.3), s.door, darken(s.door, 0.36)]) });
    const joints: Seg[] = [];
    const glints: Seg[] = [];
    if (s.radial) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + 0.15;
        joints.push([lx, ly, lx + Math.cos(a) * rx * 1.2, ly + Math.sin(a) * ry * 1.2]);
        glints.push([lx + Math.cos(a + 0.09) * 3.4, ly + Math.sin(a + 0.09) * 3.4, lx + Math.cos(a + 0.09) * rx, ly + Math.sin(a + 0.09) * ry]);
      }
    } else {
      for (const f of [-0.62, -0.2, 0.22, 0.62]) {
        joints.push([lx + f * rx, ly - ry, lx + f * rx, ly + ry]);
        glints.push([lx + f * rx + 0.9, ly - ry, lx + f * rx + 0.9, ly + ry]);
      }
    }
    strokeSegs(ctx, joints, rgba(darken(s.door, 0.6), 0.75), 0.8);
    strokeSegs(ctx, glints, rgba(lighten(s.door, 0.5), 0.3), 0.6);
    if (!s.radial) {
      for (const f of [-0.48, 0.48]) {
        rect(ctx, lx - rx, ly + f * ry - 1.1, rx * 1.15, 2.2, { fill: '#33302f', stroke: rgba(INK, 0.8), width: 0.6 });
        dot(ctx, lx - rx + rx * 1.15, ly + f * ry, 1.5, '#33302f');
      }
    }
    ellipse(ctx, lx, ly, rx + 1.2, ry + 1.2, { stroke: rgba('#140c06', 0.38), width: 2.6 });
  });
  ellipse(ctx, lx, ly, rx - 0.5, ry - 0.5, { stroke: rgba(INK, 0.85), width: 0.9 });
  dot(ctx, lx + 0.4, ly + 0.8, 3, INK);
  dot(ctx, lx + 0.4, ly + 0.8, 2.3, s.brass);
  dot(ctx, lx - 0.3, ly, 0.9, '#fff6d0');
}

function paintStep(ctx: Ctx2D, x: number, y: number, rx: number, snow: boolean): void {
  ellipse(ctx, x, y, rx, 3, { fill: linearGradient(ctx, x - rx, y - 3, x + rx, y + 3, [snow ? '#ffffff' : '#c9c2b0', snow ? '#c6d4ec' : '#847e70']), stroke: INK, width: 0.95 });
  strokeSegs(ctx, [[x - rx * 0.6, y - 1.2, x + rx * 0.2, y - 1.8]], rgba('#ffffff', 0.4), 0.7);
}

function paintPath(ctx: Ctx2D, rand: Rng, x0: number, y0: number, x1: number, y1: number, s: Spec): void {
  const base = s.snow ? '#e8eefb' : '#d8c9a0';
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = lerp(x0, x1, t) + Math.sin(t * 3.2) * 2.6;
    const hw = 2.8 + t * 3.8;
    left.push([x - hw, lerp(y0, y1, t)]);
    right.push([x + hw, lerp(y0, y1, t)]);
  }
  shape(ctx, [...left, ...right.reverse()], { fill: linearGradient(ctx, x0, y0, x1, y1, [lighten(base, 0.12), darken(base, 0.1)]), stroke: rgba(INK, 0.75), width: 0.8, smooth: true });
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const x = lerp(x0, x1, t) + Math.sin(t * 3.2) * 2.6 + rand.range(-1.8, 1.8) * (0.4 + t);
    const y = lerp(y0, y1, t);
    const rx = 1.7 + t * 1.9 + rand.range(0, 0.6);
    ellipse(ctx, x, y, rx, rx * 0.5, { fill: tone(s.snow ? '#ffffff' : '#bdb095', rand.range(-0.1, 0.1)), stroke: rgba(INK, 0.45), width: 0.55 });
  }
}

interface FenceGeom {
  xv: number;
  yv: number;
  slope: number;
  reach: number;
  gate: number;
}

const fenceY = (g: FenceGeom, x: number): number => g.yv - Math.abs(x - g.xv) * g.slope;

/** A low enclosure round the front garden, opened at the gate; pickets, woven wattle or dry stone. */
function paintFence(ctx: Ctx2D, rand: Rng, g: FenceGeom, s: Spec): void {
  if (s.fence === 'none') return;
  const color = s.fenceColor;
  const hgt = s.fence === 'wall' ? 6.5 : 9;
  for (const side of [-1, 1]) {
    const xs = g.xv + side * (g.gate / 2 + 1);
    const xe = g.xv + side * g.reach;
    const a: Vec2 = [xs, fenceY(g, xs)];
    const b: Vec2 = [xe, fenceY(g, xe)];
    const steps = Math.max(2, Math.round(Math.abs(xe - xs) / (s.fence === 'picket' ? 5.8 : 6.4)));
    if (s.fence === 'picket') {
      for (const k of [0.32, 0.74]) {
        const seg: Vec2[] = [[a[0], a[1] - hgt * k], [b[0], b[1] - hgt * k]];
        line(ctx, seg, INK, 2.6);
        line(ctx, seg, darken(color, 0.12), 1.3);
      }
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const x = lerp(a[0], b[0], t);
      const y = lerp(a[1], b[1], t);
      if (s.fence === 'picket') {
        const jig = rand.range(-0.7, 0.7);
        shape(ctx, [[x - 1.9, y], [x + 1.9, y], [x + 1.9, y - hgt + 2 + jig], [x, y - hgt - 0.8 + jig], [x - 1.9, y - hgt + 2 + jig]], { fill: linearGradient(ctx, x - 1.9, 0, x + 1.9, 0, [lighten(color, 0.15), color, darken(color, 0.28)]), stroke: INK, width: 0.8 });
        if (s.snow) ellipse(ctx, x, y - hgt - 0.6 + jig, 2.3, 1.2, { fill: '#ffffff', stroke: rgba('#7d92b8', 0.8), width: 0.5 });
      } else if (s.fence === 'wattle') {
        const wob = rand.range(-0.8, 0.8);
        line(ctx, [[x, y + 0.5], [x + wob, y - hgt - 2]], INK, 2.4);
        line(ctx, [[x, y + 0.5], [x + wob, y - hgt - 2]], lighten(color, 0.12), 1.2);
      } else {
        for (const row of [0, 1]) {
          const sx = x + (row ? 3 : 0);
          const sy = y - row * 4.3;
          const rr = rand.range(3.2, 4.2);
          ellipse(ctx, sx, sy - 1.6, rr, rr * 0.78, { fill: tone(color, rand.range(-0.16, 0.14)), stroke: INK, width: 0.9 });
          strokeSegs(ctx, [[sx - rr * 0.5, sy - 2.6, sx + rr * 0.1, sy - 3.2]], rgba('#ffffff', 0.4), 0.7);
        }
      }
    }
    if (s.fence === 'wattle') {
      for (const k of [0.3, 0.55, 0.8]) {
        const seg: Vec2[] = [];
        for (let i = 0; i <= steps * 2; i++) {
          const t = i / (steps * 2);
          seg.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - hgt * k + (i % 2 ? 1.2 : -1.2) * (k > 0.5 ? -1 : 1)]);
        }
        line(ctx, seg, INK, 2.3, { smooth: true });
        line(ctx, seg, tone(color, k * 0.3 - 0.1), 1.2, { smooth: true });
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = g.xv + side * g.reach;
    const y = fenceY(g, x) + 0.6;
    const ph = hgt + 1.8;
    line(ctx, [[x, y], [x, y - ph]], INK, 3.2);
    line(ctx, [[x, y], [x, y - ph]], s.fence === 'wall' ? lighten(color, 0.05) : lighten(darken(color, 0.1), 0.06), 1.8);
    if (s.snow) ellipse(ctx, x, y - ph - 0.4, 2.4, 1.2, { fill: '#ffffff', stroke: rgba('#7d92b8', 0.8), width: 0.5 });
  }
  for (const side of [-1, 1]) {
    const x = g.xv + side * (g.gate / 2);
    const y = fenceY(g, x) + 0.6;
    const ph = hgt + 3.4;
    line(ctx, [[x, y], [x, y - ph]], INK, 3.4);
    line(ctx, [[x, y], [x, y - ph]], s.fence === 'wall' ? lighten(color, 0.1) : lighten(darken(color, 0.1), 0.1), 2);
    dot(ctx, x, y - ph - 0.8, 2, INK);
    dot(ctx, x, y - ph - 0.8, 1.45, s.fence === 'wall' ? tone(color, -0.1) : lighten(color, 0.18));
    if (s.snow) ellipse(ctx, x, y - ph - 2, 2.6, 1.3, { fill: '#ffffff', stroke: rgba('#7d92b8', 0.8), width: 0.5 });
  }
}

function paintExtras(ctx: Ctx2D, rand: Rng, m: Hill, s: Spec, g: FenceGeom, phase: 'back' | 'front'): void {
  const cx = m.cx;
  const at = (dx: number): number => fenceY(g, cx + dx);
  if (phase === 'back') {
    if (s.extra === 'tree') gardenTree(ctx, rand, cx - 31, domeY(m, -0.6) + 5, 19, '#4f9a3c');
    if (s.extra === 'grand') {
      ivy(ctx, rand, [cx - 20, m.yb + 6], [cx - 52, m.yb - 8], 8, '#4f8a3a');
      bench(ctx, cx - 41, at(-41) - 3, 15, '#b08a58');
    }
    if (s.extra === 'shrooms') {
      mushroom(ctx, cx + 44, m.yb + 7, 5, '#c8452f');
      mushroom(ctx, cx + 49, m.yb + 4, 3.4, '#e08a3a');
      mushroom(ctx, cx - 42, m.yb + 9, 4.2, '#9a5ad0');
      rocks(ctx, rand, cx - 45, m.yb + 12, 3, 5, '#8fa088');
    }
    flowerPatch(ctx, rand, cx - 31, at(-31) - 4, 12, 8, s.flowers);
    flowerPatch(ctx, rand, cx + 33, at(33) - 4, 11, 7, s.flowers);
    if (s.extra === 'hive') sunflowers(ctx, rand, cx - 42, at(-42) - 3, 3);
    if (s.extra === 'veg') vegBed(ctx, rand, cx + 9, at(26) - 9, 21);
    if (s.extra === 'pumpkins') {
      pumpkin(ctx, cx + 24, at(24) - 3, 7.4);
      pumpkin(ctx, cx + 34, at(34) - 3, 5.6, '#d9651c');
      pumpkin(ctx, cx + 14, at(14) - 4, 4.6, '#eaa03a');
    }
    if (s.extra === 'snow') {
      snowDrift(ctx, rand, [cx - 52, m.yb + 8], [cx - 22, at(-22) - 4], 4);
      snowDrift(ctx, rand, [cx + 50, m.yb + 9], [cx + 24, at(24) - 4], 4);
    }
  } else {
    if (s.extra === 'hive') hive(ctx, rand, cx + 38, at(38) + 6);
    if (s.extra === 'pumpkins') {
      leafLitter(ctx, rand, cx - 8, g.yv + 3, 40, 14, ['#d96a2a', '#f0b43a', '#b8452c', '#c98a2e']);
      bench(ctx, cx - 36, at(-36) + 2, 15, '#8a6540');
    }
    if (s.extra === 'veg') barrel(ctx, cx - 38, at(-38) + 3, 11, '#9a7447');
    if (s.extra === 'tree') lampPost(ctx, cx + 41, at(41) + 3, 22, false);
    if (s.extra === 'grand') {
      barrel(ctx, cx + 42, at(42) + 3, 11, '#8a6a47');
      lampPost(ctx, cx + g.gate / 2 + 6, at(g.gate / 2 + 6) + 3, 24, true);
    }
    if (s.extra === 'shrooms') fireflies(ctx, rand, 7, cx - 52, m.yb - 30, cx + 52, g.yv - 4);
    if (s.extra === 'garden') {
      flowerPatch(ctx, rand, cx - 18, g.yv + 3, 20, 5, s.flowers);
      flowerPatch(ctx, rand, cx + 20, g.yv + 1, 16, 4, s.flowers);
    }
  }
}

export function drawBurrow(ctx: Ctx2D, w: number, h: number, rand: Rng, variant: number): void {
  const s = BURROW[variant % BURROW.length]!;
  const m: Hill = { cx: w / 2, yb: h - 44, rx: s.rx, ry: 12, hm: s.hm };
  const g: FenceGeom = { xv: m.cx - 4, yv: h - 7, slope: 0.4, reach: 44, gate: 12 };
  ellipse(ctx, m.cx + 5, m.yb + 11, m.rx * 1.04, m.ry * 1.2, { fill: rgba('#1d160c', 0.22) });
  const pts = paintHill(ctx, rand.fork(1), m, s);
  paintStack(ctx, rand.fork(2), m, s);
  paintWindows(ctx, rand.fork(3), m, s);
  const dx = m.cx - 10;
  const dy = frontY(m, (dx - m.cx) / m.rx) - s.dr * 1.07 - 1;
  paintDoor(ctx, dx, dy, s);
  paintStep(ctx, dx, dy + s.dr * 1.07 + 3.8, s.dr + 4.6, !!s.snow);
  paintExtras(ctx, rand.fork(4), m, s, g, 'back');
  clipped(ctx, pts, () => flowerPatch(ctx, rand.fork(5), m.cx + 36, m.yb + 7, 8, 5, s.flowers));
  paintPath(ctx, rand.fork(6), dx, dy + s.dr * 1.07 + 8, g.xv, g.yv - 2, s);
  paintFence(ctx, rand.fork(7), g, s);
  paintExtras(ctx, rand.fork(8), m, s, g, 'front');
}
