import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, box, drawBox, strokeSegs, tone, type Cam } from './town-regional';

type Seg = [number, number, number, number];

/** Wooden crate on the ground (`u`, `v` is its front corner). */
export function crate(ctx: Ctx2D, c: Cam, rand: Rng, u: number, v: number, s: number, color: string, z = 0, hgt = s * 0.9): void {
  const braces = (w: number, h: number): void => {
    rect(ctx, 0.7, 0.7, w - 1.4, h - 1.4, { stroke: rgba(darken(color, 0.45), 0.9), width: 1.1 });
    strokeSegs(ctx, [[1, 1, w - 1, h - 1]], rgba(darken(color, 0.45), 0.8), 1);
  };
  const wall = { kind: 'planks', color } as const;
  drawBox(ctx, c, box(u, v, s, s, hgt, z), rand, { left: { wall, paint: braces }, right: { wall, paint: braces }, top: lighten(color, 0.14) });
}

/** Upright barrel; `(x, y)` is the centre of its base. */
export function barrel(ctx: Ctx2D, x: number, y: number, s: number, color: string, lid = true): void {
  const r = s * 0.38;
  const g = linearGradient(ctx, x - r, 0, x + r, 0, [lighten(color, 0.3), color, darken(color, 0.4)]);
  const body: Vec2[] = [[x - r * 0.86, y - s], [x - r, y - s * 0.5], [x - r * 0.86, y]];
  for (let i = 1; i < 6; i++) {
    const a = Math.PI - (i / 6) * Math.PI;
    body.push([x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.36]);
  }
  body.push([x + r * 0.86, y], [x + r, y - s * 0.5], [x + r * 0.86, y - s]);
  shape(ctx, body, { fill: g, stroke: INK, width: 0.9 });
  for (const k of [0.22, 0.78]) {
    const hy = y - s * k;
    const hr = r * (k < 0.5 ? 0.94 : 0.94);
    line(ctx, [[x - hr, hy], [x, hy + r * 0.38], [x + hr, hy]], darken(color, 0.62), 1.2, { smooth: true });
  }
  strokeSegs(ctx, [[x - r * 0.45, y - s * 0.9, x - r * 0.5, y - s * 0.1]], rgba('#ffffff', 0.25), 0.7);
  if (lid) {
    ellipse(ctx, x, y - s, r * 0.86, r * 0.36, { fill: lighten(color, 0.22), stroke: INK, width: 0.9 });
    ellipse(ctx, x, y - s, r * 0.55, r * 0.22, { stroke: rgba(INK, 0.4), width: 0.5 });
  }
}

/** Grain sack; `(x, y)` is the centre of its base. */
export function sack(ctx: Ctx2D, x: number, y: number, s: number, color: string): void {
  const pts: Vec2[] = [[x - s * 0.5, y], [x - s * 0.62, y - s * 0.45], [x - s * 0.4, y - s * 0.86], [x - s * 0.14, y - s * 1.02], [x + s * 0.16, y - s * 1], [x + s * 0.42, y - s * 0.86], [x + s * 0.62, y - s * 0.42], [x + s * 0.5, y]];
  shape(ctx, pts, { fill: linearGradient(ctx, x - s * 0.6, y - s, x + s * 0.6, y, [lighten(color, 0.22), color, darken(color, 0.3)]), stroke: INK, width: 0.9, smooth: true });
  line(ctx, [[x - s * 0.22, y - s * 0.9], [x, y - s * 0.84], [x + s * 0.22, y - s * 0.9]], darken(color, 0.5), 1);
  strokeSegs(ctx, [[x - s * 0.1, y - s * 0.5, x + s * 0.2, y - s * 0.25]], rgba(INK, 0.22), 0.6);
}

/** Clay pot; `(x, y)` is the centre of its base. */
export function jar(ctx: Ctx2D, x: number, y: number, s: number, color: string, bandColor?: string): void {
  const pts: Vec2[] = [[x - s * 0.26, y], [x - s * 0.48, y - s * 0.3], [x - s * 0.47, y - s * 0.62], [x - s * 0.24, y - s * 0.8], [x - s * 0.3, y - s * 0.94], [x + s * 0.3, y - s * 0.94], [x + s * 0.24, y - s * 0.8], [x + s * 0.47, y - s * 0.62], [x + s * 0.48, y - s * 0.3], [x + s * 0.26, y]];
  shape(ctx, pts, { fill: linearGradient(ctx, x - s * 0.5, 0, x + s * 0.5, 0, [lighten(color, 0.3), color, darken(color, 0.4)]), stroke: INK, width: 0.9, smooth: true });
  ellipse(ctx, x, y - s * 0.94, s * 0.3, s * 0.09, { fill: '#2a1a10', stroke: INK, width: 0.7 });
  if (bandColor) line(ctx, [[x - s * 0.47, y - s * 0.55], [x, y - s * 0.47], [x + s * 0.47, y - s * 0.55]], bandColor, s * 0.1, { smooth: true });
  strokeSegs(ctx, [[x - s * 0.3, y - s * 0.7, x - s * 0.36, y - s * 0.4]], rgba('#ffffff', 0.3), 0.8);
}

/** Woven basket; `(x, y)` is the centre of its base. */
export function basket(ctx: Ctx2D, x: number, y: number, s: number, color: string, handle = true): void {
  if (handle) line(ctx, [[x - s * 0.4, y - s * 0.55], [x, y - s * 1.15], [x + s * 0.4, y - s * 0.55]], INK, 2.4, { smooth: true });
  if (handle) line(ctx, [[x - s * 0.4, y - s * 0.55], [x, y - s * 1.15], [x + s * 0.4, y - s * 0.55]], lighten(color, 0.1), 1.2, { smooth: true });
  const body: Vec2[] = [[x - s * 0.34, y], [x - s * 0.52, y - s * 0.6], [x + s * 0.52, y - s * 0.6], [x + s * 0.34, y]];
  shape(ctx, body, { fill: linearGradient(ctx, x - s * 0.5, 0, x + s * 0.5, 0, [lighten(color, 0.2), color, darken(color, 0.32)]), stroke: INK, width: 0.9 });
  const weave: Seg[] = [];
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    weave.push([x - s * (0.34 + 0.18 * t), y - s * 0.6 * t, x + s * (0.34 + 0.18 * t), y - s * 0.6 * t]);
  }
  strokeSegs(ctx, weave, rgba(INK, 0.4), 0.6);
  ellipse(ctx, x, y - s * 0.6, s * 0.52, s * 0.14, { fill: darken(color, 0.35), stroke: INK, width: 0.8 });
}

/** A stack of firewood: logs run along `u`, so their ends face the lit left side. */
export function woodpile(ctx: Ctx2D, c: Cam, rand: Rng, u: number, v: number, len: number, rows: number, bark = '#6e4a2c'): void {
  const r = 2.7;
  const hgt = rows * r * 1.75 + 1.5;
  const ends = (w: number, h: number): void => {
    const cols = Math.floor(w / (r * 2));
    for (let j = 0; j < rows; j++) {
      const off = j % 2 ? r : 0;
      for (let i = 0; i < cols - (j % 2 ? 1 : 0); i++) {
        const x = r + off + i * r * 2 + rand.range(-0.2, 0.2);
        const y = r + j * r * 1.75;
        if (y > h) continue;
        ellipse(ctx, x, y, r * 0.95, r * 0.95, { fill: rand.chance(0.5) ? '#d9b27a' : '#c9a06a', stroke: INK, width: 0.7 });
        ellipse(ctx, x, y, r * 0.5, r * 0.5, { stroke: rgba('#6b4a2b', 0.6), width: 0.5 });
      }
    }
  };
  drawBox(ctx, c, box(u, v, 11, len, hgt), rand, {
    left: { wall: { kind: 'plain', color: '#3a2a1c' }, paint: ends },
    right: { wall: { kind: 'logs', color: bark, course: r * 1.75 } },
    top: darken(bark, 0.1),
  });
}

/** Drinking trough with water in it. */
export function trough(ctx: Ctx2D, c: Cam, rand: Rng, u: number, v: number, len: number, color = '#8a6540'): void {
  const wall = { kind: 'planks', color } as const;
  drawBox(ctx, c, box(u, v, 7, len, 7), rand, { left: { wall }, right: { wall }, top: darken(color, 0.2) });
  const z = 7;
  const water = [at(c, u + 1.4, v + 1.4, z), at(c, u + 5.6, v + 1.4, z), at(c, u + 5.6, v + len - 1.4, z), at(c, u + 1.4, v + len - 1.4, z)];
  shape(ctx, water, { fill: linearGradient(ctx, water[3]![0], water[3]![1], water[1]![0], water[1]![1], ['#8fc6e0', '#4f8fb0']), stroke: rgba(INK, 0.6), width: 0.6 });
  const mid = at(c, u + 3, v + len * 0.4, z);
  strokeSegs(ctx, [[mid[0] - 3, mid[1], mid[0] + 3, mid[1]]], rgba('#ffffff', 0.55), 0.7);
}

/** A hay bale. */
export function hayBale(ctx: Ctx2D, c: Cam, rand: Rng, u: number, v: number, a: number, b: number, hgt: number, z = 0, color = '#d8b85a'): void {
  const straw = (w: number, h: number): void => {
    const segs: Seg[] = [];
    for (let i = 0; i < (w * h) / 5; i++) {
      const x = rand.range(0, w);
      const y = rand.range(0, h);
      segs.push([x, y, x + rand.range(2, 5), y + rand.range(-0.6, 0.6)]);
    }
    strokeSegs(ctx, segs, rgba(darken(color, 0.4), 0.55), 0.6);
    strokeSegs(ctx, [[w * 0.28, 0, w * 0.28, h], [w * 0.72, 0, w * 0.72, h]], rgba(INK, 0.55), 0.8);
  };
  const wall = { kind: 'plain', color } as const;
  drawBox(ctx, c, box(u, v, a, b, hgt, z), rand, { left: { wall, paint: straw }, right: { wall, paint: straw }, top: lighten(color, 0.12) });
}

/** A fence between two ground points (grid coordinates). */
export function fence(ctx: Ctx2D, c: Cam, rand: Rng, u0: number, v0: number, u1: number, v1: number, hgt: number, color: string, picket = true): void {
  const len = Math.hypot(u1 - u0, v1 - v0);
  const rail = (z: number): void => {
    const a = at(c, u0, v0, z);
    const b = at(c, u1, v1, z);
    line(ctx, [a, b], INK, 2.3);
    line(ctx, [a, b], lighten(color, 0.1), 1.2);
  };
  rail(hgt * 0.32);
  rail(hgt * 0.7);
  const n = Math.max(1, Math.round(len / (picket ? 4 : 9)));
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    const v = v0 + ((v1 - v0) * i) / n;
    const g = at(c, u, v, 0);
    const jig = rand.range(-0.8, 0.8);
    const top = picket ? hgt + jig : hgt * 1.05;
    const w = picket ? 1.5 : 2.1;
    shape(ctx, [[g[0] - w, g[1]], [g[0] + w, g[1]], [g[0] + w, g[1] - top + 1.6], [g[0], g[1] - top - 0.6], [g[0] - w, g[1] - top + 1.6]], { fill: tone(color, rand.range(-0.1, 0.1)), stroke: INK, width: 0.7 });
  }
}

/** A hanging paper lantern: `(x, y)` is where the cord is fixed. */
export function lantern(ctx: Ctx2D, x: number, y: number, s: number, color = '#c8372d', cord = 4, gold = '#e8c25a'): void {
  const cy = y + cord + s;
  line(ctx, [[x, y], [x, y + cord]], INK, 0.9);
  ellipse(ctx, x, cy, s * 0.8, s, { fill: linearGradient(ctx, x - s * 0.8, 0, x + s * 0.8, 0, [lighten(color, 0.4), color, darken(color, 0.4)]), stroke: INK, width: 0.9 });
  for (const k of [0.4, 0.75]) ellipse(ctx, x, cy, s * 0.8 * k, s, { stroke: rgba(darken(color, 0.55), 0.55), width: 0.5 });
  rect(ctx, x - s * 0.36, cy - s - 0.4, s * 0.72, 1.7, { fill: gold, stroke: INK, width: 0.6 });
  rect(ctx, x - s * 0.36, cy + s - 1.3, s * 0.72, 1.7, { fill: gold, stroke: INK, width: 0.6 });
  line(ctx, [[x, cy + s + 0.4], [x, cy + s + 3.4]], gold, 0.9);
  dot(ctx, x, cy + s + 3.6, 0.9, gold);
}

export type Emblem = 'none' | 'disc' | 'diamond' | 'stripe' | 'chevron' | 'cross' | 'crescent' | 'wave';

/** Emblem painted in the flat of a banner; `(cx, cy)` is its centre. */
function emblem(ctx: Ctx2D, kind: Emblem, cx: number, cy: number, s: number, color: string): void {
  switch (kind) {
    case 'disc': ellipse(ctx, cx, cy, s, s, { fill: color, stroke: rgba(INK, 0.5), width: 0.5 }); break;
    case 'diamond': shape(ctx, [[cx, cy - s * 1.2], [cx + s, cy], [cx, cy + s * 1.2], [cx - s, cy]], { fill: color, stroke: rgba(INK, 0.5), width: 0.5 }); break;
    case 'stripe': rect(ctx, cx - s * 0.35, cy - s * 1.8, s * 0.7, s * 3.6, { fill: color }); break;
    case 'chevron': line(ctx, [[cx - s, cy - s * 0.4], [cx, cy + s * 0.6], [cx + s, cy - s * 0.4]], color, s * 0.55, { join: 'miter' }); break;
    case 'cross': strokeSegs(ctx, [[cx, cy - s, cx, cy + s], [cx - s, cy, cx + s, cy]], color, s * 0.5); break;
    case 'crescent': {
      const arc: Vec2[] = [];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (0.3 + (i / 8) * 1.4);
        arc.push([cx + Math.cos(a) * s, cy + Math.sin(a) * s]);
      }
      line(ctx, arc, color, s * 0.6, { smooth: true });
      break;
    }
    case 'wave': line(ctx, [[cx - s, cy], [cx - s * 0.4, cy - s * 0.5], [cx + s * 0.2, cy + s * 0.5], [cx + s, cy]], color, s * 0.45, { smooth: true }); break;
    default: break;
  }
}

/** A cloth banner hanging from a crossbar on a pole: `(x, y)` is the foot of the pole. */
export function banner(ctx: Ctx2D, x: number, y: number, hgt: number, color: string, trim: string, kind: Emblem = 'none', clothW = 9): void {
  const top = y - hgt;
  line(ctx, [[x, y], [x, top]], INK, 2.6);
  line(ctx, [[x, y], [x, top]], '#8b6a45', 1.4);
  const bar = clothW / 2 + 2.4;
  line(ctx, [[x - bar, top + 2], [x + bar, top + 2]], INK, 2.2);
  line(ctx, [[x - bar, top + 2], [x + bar, top + 2]], '#a0794c', 1.1);
  dot(ctx, x, top - 0.4, 1.7, trim);
  const ch = hgt * 0.5;
  const pts: Vec2[] = [[x - clothW / 2, top + 3], [x + clothW / 2, top + 3], [x + clothW / 2, top + 3 + ch], [x, top + 3 + ch - clothW * 0.4], [x - clothW / 2, top + 3 + ch]];
  shape(ctx, pts, { fill: linearGradient(ctx, x - clothW / 2, 0, x + clothW / 2, 0, [lighten(color, 0.18), color, darken(color, 0.25)]), stroke: INK, width: 0.9 });
  line(ctx, [[x - clothW / 2 + 1, top + 4.5], [x + clothW / 2 - 1, top + 4.5]], trim, 0.9);
  emblem(ctx, kind, x, top + 3 + ch * 0.48, clothW * 0.2, trim);
}

/** A flag flying to the right from the top of a pole. */
export function pennant(ctx: Ctx2D, x: number, y: number, hgt: number, color: string, len = 14, kind: Emblem = 'none', trim = '#f3e7b8'): void {
  const top = y - hgt;
  line(ctx, [[x, y], [x, top]], INK, 2.4);
  line(ctx, [[x, y], [x, top]], '#9a7550', 1.2);
  dot(ctx, x, top - 0.5, 1.6, trim);
  const h = len * 0.58;
  const wave = (t: number): number => Math.sin(t * 5) * 1.2;
  const upper: Vec2[] = [];
  const lower: Vec2[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    upper.push([x + 1 + t * len, top + 1 + wave(t) + t * 1.4]);
    lower.push([x + 1 + t * len * 0.88, top + 1 + h + wave(t + 0.2) + t * 1.4]);
  }
  const tail: Vec2 = [x + 1 + len * 0.72, top + 1 + h * 0.5 + 2];
  const pts: Vec2[] = [...upper, tail, ...lower.reverse()];
  shape(ctx, pts, { fill: linearGradient(ctx, x, top, x + len, top + h, [lighten(color, 0.2), color, darken(color, 0.25)]), stroke: INK, width: 0.9 });
  emblem(ctx, kind, x + len * 0.32, top + 1 + h * 0.5, len * 0.1, trim);
}

/** Pole with a spear or sword rack (weapons leaning on a frame). */
export function weaponRack(ctx: Ctx2D, x: number, y: number, s = 1): void {
  const w = 11 * s;
  const hgt = 15 * s;
  for (let i = 0; i < 4; i++) {
    const wx = x - w + 3 * s + i * 4.6 * s;
    const lean = (i - 1.5) * 0.9 * s;
    line(ctx, [[wx, y - 1], [wx + lean, y - hgt - 5 * s]], INK, 2);
    line(ctx, [[wx, y - 1], [wx + lean, y - hgt - 5 * s]], '#b08a58', 1);
    const tx = wx + lean;
    const ty = y - hgt - 5 * s;
    shape(ctx, [[tx - 1.4, ty + 1], [tx, ty - 4 * s], [tx + 1.4, ty + 1]], { fill: '#cfd5da', stroke: INK, width: 0.6 });
  }
  line(ctx, [[x - w, y], [x - w, y - hgt - 1]], INK, 3.2);
  line(ctx, [[x + w, y], [x + w, y - hgt - 1]], INK, 3.2);
  line(ctx, [[x - w, y], [x - w, y - hgt - 1]], '#8b6a45', 1.8);
  line(ctx, [[x + w, y], [x + w, y - hgt - 1]], '#8b6a45', 1.8);
  for (const k of [0.38, 0.8]) {
    line(ctx, [[x - w, y - hgt * k], [x + w, y - hgt * k]], INK, 2.6);
    line(ctx, [[x - w, y - hgt * k], [x + w, y - hgt * k]], '#a77f50', 1.4);
  }
  ellipse(ctx, x + w * 0.48, y - hgt * 0.42, 3.6 * s, 3.8 * s, { fill: '#9c3b30', stroke: INK, width: 0.8 });
  dot(ctx, x + w * 0.48, y - hgt * 0.42, 1.1 * s, '#e7d9a2');
}

export interface HorseOpts {
  coat: string;
  mane: string;
  blaze?: boolean;
  flip?: boolean;
  halter?: string;
}

/** Horse head leaning out of a stall, painted in the plane of the wall (y up). `(x, y)` is the base of the neck. */
export function horseHead(ctx: Ctx2D, x: number, y: number, s: number, o: HorseOpts): void {
  const k = o.flip ? -1 : 1;
  const P = (px: number, py: number): Vec2 => [x + px * s * k, y + py * s];
  const head: Vec2[] = [P(-4, 0), P(-4.6, 7), P(-3.2, 12), P(-1, 13.4), P(1.8, 12.4), P(5, 8), P(6.7, 5), P(6.9, 3.4), P(5.8, 2.4), P(4.6, 2.8), P(2.4, 4.6), P(0.6, 3.2), P(1.6, 0)];
  const ear: Vec2[] = [P(-3, 12), P(-2.3, 16.8), P(-0.8, 13.2)];
  shape(ctx, ear, { fill: darken(o.coat, 0.18), stroke: INK, width: 0.8 });
  shape(ctx, head, { fill: linearGradient(ctx, x - 5 * s, y, x + 7 * s, y + 13 * s, [lighten(o.coat, 0.18), o.coat, darken(o.coat, 0.28)]), stroke: INK, width: 0.9, smooth: true });
  if (o.blaze) line(ctx, [P(0.6, 12), P(3.2, 9), P(5.6, 5.2)], '#f5efe4', 1.5 * s);
  line(ctx, [P(-1.4, 13.2), P(-3.4, 10), P(-4.3, 5), P(-4.3, 0.5)], INK, 3.3 * s);
  line(ctx, [P(-1.4, 13.2), P(-3.4, 10), P(-4.3, 5), P(-4.3, 0.5)], o.mane, 2 * s);
  dot(ctx, P(1.8, 9.3)[0], P(1.8, 9.3)[1], 0.85 * s, INK);
  dot(ctx, P(6.2, 3.9)[0], P(6.2, 3.9)[1], 0.6 * s, rgba(INK, 0.7));
  if (o.halter) line(ctx, [P(0.6, 4.6), P(3, 7.4), P(4.4, 5.4)], o.halter, 1.1 * s);
}

/** Wooden pillory with three holes, painted in the plane of the wall. */
export function stocks(ctx: Ctx2D, x: number, w: number, color: string): void {
  const h = 17;
  for (const px of [x, x + w - 3.2]) {
    rect(ctx, px, 0, 3.2, h, { fill: linearGradient(ctx, px, 0, px + 3.2, 0, [lighten(color, 0.2), color, darken(color, 0.3)]), stroke: INK, width: 0.8 });
  }
  const bar = (y0: number, bh: number): void => rect(ctx, x - 1, y0, w + 2, bh, { fill: color, stroke: INK, width: 0.8 });
  bar(h * 0.62, 3.2);
  bar(h * 0.62 - 3.4, 3.2);
  for (let i = 0; i < 3; i++) {
    const hx = x + 3.2 + ((w - 6.4) * (i + 0.5)) / 3;
    ellipse(ctx, hx, h * 0.62, 1.6, 1.9, { fill: '#17110b', stroke: INK, width: 0.6 });
  }
  strokeSegs(ctx, [[x + 1, 1.2, x + w - 1, 1.2]], rgba(INK, 0.5), 1);
}

/** A hanging iron gibbet cage on a post. `(x, y)` is the foot of the post. */
export function gibbet(ctx: Ctx2D, x: number, y: number, s = 1, rand?: Rng): void {
  const hgt = 34 * s;
  line(ctx, [[x, y], [x, y - hgt]], INK, 3.6);
  line(ctx, [[x, y], [x, y - hgt]], '#7a5836', 2);
  line(ctx, [[x, y - hgt], [x + 11 * s, y - hgt]], INK, 3.2);
  line(ctx, [[x, y - hgt], [x + 11 * s, y - hgt]], '#7a5836', 1.8);
  line(ctx, [[x + 1, y - hgt * 0.78], [x + 7 * s, y - hgt + 1.2]], INK, 1.8);
  const cx = x + 11 * s;
  const top = y - hgt + 2;
  line(ctx, [[cx, y - hgt + 1], [cx, top + 3]], '#3b3f46', 1);
  const cageH = 15 * s;
  const cy = top + 3 + cageH / 2;
  ellipse(ctx, cx, cy, 5 * s, cageH / 2, { fill: rgba('#16120e', 0.82), stroke: '#2a2d33', width: 1 });
  const ribs: Seg[] = [];
  for (const k of [-0.62, -0.2, 0.2, 0.62]) ribs.push([cx + k * 5 * s * 0.4, top + 3, cx + k * 5 * s, cy]);
  for (const k of [-0.62, -0.2, 0.2, 0.62]) ribs.push([cx + k * 5 * s, cy, cx + k * 5 * s * 0.4, top + 3 + cageH]);
  strokeSegs(ctx, ribs, '#4b5058', 1);
  for (const f of [0.28, 0.72]) line(ctx, [[cx - 5 * s * Math.sin(f * Math.PI), top + 3 + cageH * f], [cx + 5 * s * Math.sin(f * Math.PI), top + 3 + cageH * f]], '#59606a', 1.1);
  rand?.next();
  dot(ctx, cx, top + 3 + cageH * 0.3, 1.8 * s, '#d9d2bf');
}

/** Mesh of a fishing net hanging from a line. `(x, y)` is the top-left corner. */
export function fishNet(ctx: Ctx2D, x: number, y: number, w: number, h: number, color = '#c9b88a', rand?: Rng): void {
  const sag = (t: number): number => Math.sin(t * Math.PI) * 2;
  const rows = Math.max(3, Math.round(h / 3.2));
  const cols = Math.max(4, Math.round(w / 3.4));
  const segs: Seg[] = [];
  for (let j = 0; j <= rows; j++) {
    const yy = y + (j / rows) * h;
    for (let i = 0; i < cols; i++) {
      const x0 = x + (i / cols) * w;
      const x1 = x + ((i + 1) / cols) * w;
      segs.push([x0, yy + sag(i / cols), x1, yy + sag((i + 1) / cols)]);
    }
  }
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j < rows; j++) {
      const xx = x + (i / cols) * w + (j % 2 ? 1 : -1) * 0.6;
      segs.push([xx, y + (j / rows) * h + sag(i / cols), xx + (j % 2 ? -0.6 : 0.6), y + ((j + 1) / rows) * h + sag(i / cols)]);
    }
  }
  strokeSegs(ctx, segs, rgba(INK, 0.45), 1.3);
  strokeSegs(ctx, segs, color, 0.6);
  line(ctx, [[x - 1, y - 0.5], [x + w + 1, y - 0.5]], INK, 1.8);
  line(ctx, [[x - 1, y - 0.5], [x + w + 1, y - 0.5]], '#8b6a45', 0.9);
  for (let i = 0; i < 3; i++) dot(ctx, x + (w * (i + 0.5)) / 3 + (rand ? rand.range(-1, 1) : 0), y + h + 1, 1.5, i % 2 ? '#e7d39a' : '#d9694a');
}

/** Small flowers and grass tufts scattered around a point. */
export function flowerPatch(ctx: Ctx2D, rand: Rng, x: number, y: number, spread: number, n: number, colors: readonly string[]): void {
  for (let i = 0; i < n; i++) {
    const fx = x + rand.range(-spread, spread);
    const fy = y + rand.range(-spread * 0.3, spread * 0.3);
    const h = rand.range(3, 6);
    line(ctx, [[fx, fy], [fx + rand.range(-0.5, 0.5), fy - h]], '#3f6f2c', 0.9);
    dot(ctx, fx, fy - h, 1.35, INK);
    dot(ctx, fx, fy - h, 1, rand.pick(colors));
  }
}

/** A few pebbles / rocks. */
export function rocks(ctx: Ctx2D, rand: Rng, x: number, y: number, n: number, spread: number, color = '#a6a091'): void {
  for (let i = 0; i < n; i++) {
    const rx = rand.range(1.6, 3.6);
    const cx = x + rand.range(-spread, spread);
    const cy = y + rand.range(-spread * 0.25, spread * 0.25);
    ellipse(ctx, cx, cy, rx, rx * 0.7, { fill: tone(color, rand.range(-0.12, 0.12)), stroke: rgba(INK, 0.75), width: 0.7 });
    strokeSegs(ctx, [[cx - rx * 0.5, cy - rx * 0.3, cx, cy - rx * 0.5]], rgba('#ffffff', 0.4), 0.6);
  }
}

/** Chopping block with an axe stuck in it; `(x, y)` is the centre of its base. */
export function stump(ctx: Ctx2D, x: number, y: number, r: number, hgt: number, axe = true): void {
  const body: Vec2[] = [[x - r, y - hgt], [x - r * 1.08, y - hgt * 0.4], [x - r, y]];
  for (let i = 1; i < 6; i++) {
    const a = Math.PI - (i / 6) * Math.PI;
    body.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.42]);
  }
  body.push([x + r, y], [x + r * 1.08, y - hgt * 0.4], [x + r, y - hgt]);
  shape(ctx, body, { fill: linearGradient(ctx, x - r, 0, x + r, 0, ['#a77b4c', '#7a5636', '#4d3420']), stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - hgt, r, r * 0.42, { fill: '#d6b27c', stroke: INK, width: 0.9 });
  ellipse(ctx, x, y - hgt, r * 0.62, r * 0.26, { stroke: rgba('#7a5636', 0.7), width: 0.5 });
  ellipse(ctx, x, y - hgt, r * 0.25, r * 0.1, { stroke: rgba('#7a5636', 0.7), width: 0.5 });
  if (axe) {
    line(ctx, [[x + r * 0.2, y - hgt], [x + r * 1.6, y - hgt - r * 1.9]], INK, 2.2);
    line(ctx, [[x + r * 0.2, y - hgt], [x + r * 1.6, y - hgt - r * 1.9]], '#b08a58', 1.1);
    shape(ctx, [[x + r * 1.1, y - hgt - r * 1.5], [x + r * 2.4, y - hgt - r * 1.55], [x + r * 2.2, y - hgt - r * 2.35], [x + r * 1.5, y - hgt - r * 2.2]], { fill: '#aeb5bb', stroke: INK, width: 0.7 });
  }
}

/** Antlers mounted above a door, painted in the plane of the wall (y up). */
export function antlers(ctx: Ctx2D, x: number, y: number, s: number): void {
  for (const k of [-1, 1]) {
    const P = (px: number, py: number): Vec2 => [x + px * k * s, y + py * s];
    const beam = [P(0.8, 0), P(2.2, 2), P(3.4, 5.4), P(3.2, 8)];
    line(ctx, beam, INK, 1.9 * s, { smooth: true });
    line(ctx, beam, '#e3d6b2', 1 * s, { smooth: true });
    for (const [a, b, c2, d] of [[2.4, 2.4, 4.4, 3.6], [3.3, 5.2, 5.2, 6.6], [3.1, 7.2, 2.2, 9]] as const) {
      line(ctx, [P(a, b), P(c2, d)], INK, 1.5 * s);
      line(ctx, [P(a, b), P(c2, d)], '#e3d6b2', 0.8 * s);
    }
  }
  shape(ctx, [[x - 2.4 * s, y - 1.2 * s], [x + 2.4 * s, y - 1.2 * s], [x + 1.6 * s, y + 1.6 * s], [x - 1.6 * s, y + 1.6 * s]], { fill: '#7a5636', stroke: INK, width: 0.7 });
}

/** A stretched animal skin hanging on a wall (y up). */
export function pelt(ctx: Ctx2D, x: number, y: number, w: number, h: number, color: string): void {
  const pts: Vec2[] = [[x, y + h], [x + w * 0.3, y + h * 0.9], [x + w * 0.7, y + h * 0.9], [x + w, y + h], [x + w * 0.86, y + h * 0.62], [x + w * 0.96, y + h * 0.3], [x + w * 0.7, y + h * 0.12], [x + w * 0.5, y], [x + w * 0.3, y + h * 0.12], [x + w * 0.04, y + h * 0.3], [x + w * 0.14, y + h * 0.62]];
  shape(ctx, pts, { fill: linearGradient(ctx, x, y + h, x + w, y, [lighten(color, 0.2), color, darken(color, 0.25)]), stroke: INK, width: 0.8, smooth: true });
  strokeSegs(ctx, [[x + w * 0.5, y + h * 0.85, x + w * 0.5, y + h * 0.2]], rgba(darken(color, 0.4), 0.6), 0.6);
}

/** A little toadstool; `(x, y)` is the foot. */
export function mushroom(ctx: Ctx2D, x: number, y: number, s: number, cap = '#c8452f'): void {
  line(ctx, [[x, y], [x, y - s * 0.8]], INK, s * 0.45 + 0.8);
  line(ctx, [[x, y], [x, y - s * 0.8]], '#efe5cf', s * 0.45);
  shape(ctx, [[x - s * 0.8, y - s * 0.7], [x - s * 0.5, y - s * 1.3], [x + s * 0.5, y - s * 1.3], [x + s * 0.8, y - s * 0.7]], { fill: cap, stroke: INK, width: 0.8, smooth: true });
  dot(ctx, x - s * 0.25, y - s * 1.0, s * 0.14, '#fff6e0');
  dot(ctx, x + s * 0.3, y - s * 0.95, s * 0.12, '#fff6e0');
}

/** Soft snow heaped along a line of ground points. */
export function snowDrift(ctx: Ctx2D, rand: Rng, from: Vec2, to: Vec2, hgt: number): void {
  const n = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 10));
  for (let i = 0; i < n; i++) {
    const p = lerpPt(from, to, (i + rand.range(0.25, 0.75)) / n);
    const rx = rand.range(6, 9);
    const hh = rand.range(hgt * 0.8, hgt * 1.5);
    const x = p[0];
    const y = p[1];
    ellipse(ctx, x + 1, y + 1, rx * 1.05, 2.2, { fill: rgba('#5b6f98', 0.3) });
    const pts: Vec2[] = [[x - rx, y], [x - rx * 0.62, y - hh * 0.62], [x - rx * 0.2, y - hh], [x + rx * 0.3, y - hh * 0.86], [x + rx * 0.72, y - hh * 0.45], [x + rx, y], [x + rx * 0.4, y + 1.4], [x - rx * 0.4, y + 1.4]];
    shape(ctx, pts, { fill: linearGradient(ctx, x - rx, y - hh, x + rx, y + 1, [[0, '#ffffff'], [0.6, '#f2f7ff'], [1, '#c9d6ee']]), stroke: rgba('#7d92b8', 0.9), width: 0.8, smooth: true });
    strokeSegs(ctx, [[x - rx * 0.55, y - hh * 0.55, x - rx * 0.15, y - hh * 0.82]], '#ffffff', 1);
  }
}

const lerpPt = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
