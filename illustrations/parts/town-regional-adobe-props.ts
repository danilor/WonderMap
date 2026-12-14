import { darken, lighten, mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, radialGradient, rect, shape, taper } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, at, strokeSegs, tone, type Box, type Cam } from './town-regional';

type Seg = [number, number, number, number];

/** A string of dried red chillies hanging from `(x, y)`; painted in screen space. */
export function ristra(ctx: Ctx2D, x: number, y: number, n: number, s = 1, colors: readonly [string, string] = ['#a8231c', '#d4472a']): void {
  const step = 4.2 * s;
  line(ctx, [[x, y - 1.5 * s], [x, y + n * step + 1.5 * s]], '#5c4326', 1.1);
  for (let i = 0; i < n; i++) {
    const k = 1 - (i / Math.max(1, n)) * 0.22;
    for (const side of [-1, 1] as const) {
      const cy = y + 2.4 * s + i * step + (side > 0 ? 1.4 * s : 0);
      const cx = x + side * 1.45 * s;
      ellipse(ctx, cx, cy, 1.5 * s * k, 3.6 * s * k, { fill: colors[(i + (side > 0 ? 1 : 0)) % 2]!, stroke: rgba(INK, 0.8), width: 0.55, rotation: -side * 0.3 });
      line(ctx, [[cx - side * 0.2 * s, cy - 2 * s * k], [cx - side * 0.5 * s, cy + 0.6 * s]], rgba('#ffffff', 0.35), 0.5);
    }
  }
  dot(ctx, x, y + s, 1.2 * s, '#6d8a3a');
}

/** A beehive-shaped clay oven; `(x, y)` is the centre of its base. */
export function horno(ctx: Ctx2D, x: number, y: number, s: number, color: string): void {
  const r = 9.5 * s;
  const hgt = 12.5 * s;
  const sil: Vec2[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + (i / 16) * Math.PI;
    sil.push([x + Math.cos(a) * r, y + Math.sin(a) * hgt]);
  }
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    sil.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.4]);
  }
  shape(ctx, sil, { fill: radialGradient(ctx, x - r * 0.1, y - hgt * 0.5, 0, r * 1.7, [lighten(color, 0.34), color, darken(color, 0.36)]), stroke: INK, width: 1 });
  clipped(ctx, sil, () => {
    for (const t of [0.34, 0.68]) {
      const rt = r * Math.sqrt(1 - t * t);
      const ring: Vec2[] = [];
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        ring.push([x + Math.cos(a) * rt, y - t * hgt + Math.sin(a) * rt * 0.4]);
      }
      line(ctx, ring, rgba(darken(color, 0.45), 0.4), 0.8, { smooth: true });
    }
  });
  const ox = x - 2.2 * s;
  const by = y + 3.6 * s;
  const arch: Vec2[] = [[ox - 2.8 * s, by], [ox - 2.8 * s, by - 3.8 * s]];
  for (let i = 1; i < 7; i++) {
    const a = Math.PI + (i / 7) * Math.PI;
    arch.push([ox + Math.cos(a) * 2.8 * s, by - 3.8 * s + Math.sin(a) * 2.8 * s]);
  }
  arch.push([ox + 2.8 * s, by - 3.8 * s], [ox + 2.8 * s, by]);
  ellipse(ctx, ox, by - 6.4 * s, 3.4 * s, 2.6 * s, { fill: rgba('#2a1a10', 0.28) });
  shape(ctx, arch, { fill: '#1b120c', stroke: INK, width: 0.9 });
  ellipse(ctx, ox, by - 0.6 * s, 2 * s, 1.1 * s, { fill: rgba('#f08a30', 0.75) });
  ellipse(ctx, x + 0.5 * s, y - hgt + 0.9 * s, 1.9 * s, 0.9 * s, { fill: '#1f150d', stroke: rgba(INK, 0.7), width: 0.5 });
}

/** A saguaro; `(x, y)` is its foot. */
export function cactus(ctx: Ctx2D, x: number, y: number, s: number, color = '#5e9a58'): void {
  const limb = (pts: Vec2[], w: number): void => {
    line(ctx, pts, INK, w + 1.8 * s);
    line(ctx, pts, color, w);
    line(ctx, pts.map(([px, py]): Vec2 => [px - w * 0.22, py]), lighten(color, 0.24), w * 0.24);
  };
  limb([[x, y - 11 * s], [x - 7 * s, y - 11 * s], [x - 7 * s, y - 20 * s]], 3.4 * s);
  limb([[x, y - 15 * s], [x + 6.5 * s, y - 15 * s], [x + 6.5 * s, y - 22 * s]], 3.2 * s);
  limb([[x, y], [x, y - 28 * s]], 5.2 * s);
  const spines: Seg[] = [];
  for (let i = 0; i < 9; i++) {
    const py = y - (2 + i * 3) * s;
    spines.push([x - 1.2 * s, py, x - 2.1 * s, py - 0.9 * s], [x + 1.1 * s, py - 1.4 * s, x + 2 * s, py - 2.2 * s]);
  }
  strokeSegs(ctx, spines, rgba('#f1f0d4', 0.75), 0.5);
  dot(ctx, x, y - 28.6 * s, 1.5 * s, '#e0558a');
  dot(ctx, x - 7 * s, y - 20.6 * s, 1.2 * s, '#f0a8c4');
}

/** A rosette of thick pointed leaves. */
export function agave(ctx: Ctx2D, x: number, y: number, s: number, color = '#6f9c7c'): void {
  const angles = [-72, -48, -24, 0, 24, 48, 72];
  const order = [...angles].sort((a, b) => Math.abs(b) - Math.abs(a));
  for (const d of order) {
    const a = (d * Math.PI) / 180;
    const len = (11 - Math.abs(d) * 0.05) * s;
    const tipx = x + Math.sin(a) * len;
    const tipy = y - Math.cos(a) * len * 0.9 + (Math.abs(d) > 60 ? 2 * s : 0);
    const nx = Math.cos(a) * 1.9 * s;
    const ny = Math.sin(a) * 1.9 * s;
    shape(ctx, [[x - nx, y - ny], [tipx, tipy], [x + nx, y + ny]], { fill: tone(color, Math.abs(d) / 260 - 0.1), stroke: INK, width: 0.7 });
    line(ctx, [[x, y], [tipx, tipy]], rgba(darken(color, 0.4), 0.5), 0.5);
  }
}

/** A date palm; `(x, y)` is the foot of the trunk. */
export function palm(ctx: Ctx2D, x: number, y: number, s: number, lean = 1): void {
  const trunk: Vec2[] = [[x, y], [x + lean * 0.8 * s, y - 13 * s], [x + lean * 2.8 * s, y - 27 * s], [x + lean * 4 * s, y - 37 * s]];
  taper(ctx, trunk, 7 * s, 4.8 * s, INK);
  taper(ctx, trunk, 5.4 * s, 3.4 * s, '#92704b');
  const rings: Seg[] = [];
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const rx = x + lean * 4 * s * t * t;
    const ry = y - 37 * s * t;
    const hw = (2.7 - 1.1 * t) * s;
    rings.push([rx - hw, ry + 0.5 * s, rx + hw, ry - 0.4 * s]);
  }
  strokeSegs(ctx, rings, rgba(INK, 0.5), 0.7);
  const cx = x + lean * 4 * s;
  const cy = y - 37 * s;
  const leaf = '#4f8a3c';
  for (const th of [-108, -80, 80, 108, -54, 54, -26, 26, 0]) {
    const a = (th * Math.PI) / 180;
    const len = 17 * s;
    const droop = Math.pow(Math.abs(th) / 108, 1.4) * 9 * s;
    const tip: Vec2 = [cx + Math.sin(a) * len, cy - Math.cos(a) * len * 0.85 + droop];
    const mid: Vec2 = [cx + Math.sin(a) * len * 0.55, cy - Math.cos(a) * len * 0.7 - 1.5 * s];
    taper(ctx, [[cx, cy], mid, tip], 3.8 * s, 0.5 * s, tone(leaf, Math.abs(th) / 400 - 0.04));
    const ticks: Seg[] = [];
    for (let k = 1; k <= 6; k++) {
      const t = k / 7;
      const px = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * mid[0] + t * t * tip[0];
      const py = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * mid[1] + t * t * tip[1];
      const l = (3.4 - t * 1.8) * s;
      ticks.push([px, py, px - l * 0.7 + Math.sin(a) * l * 0.5, py + l * 0.8], [px, py, px + l * 0.7 + Math.sin(a) * l * 0.5, py + l * 0.8]);
    }
    strokeSegs(ctx, ticks, darken(leaf, 0.35), 0.7);
  }
  dot(ctx, cx - 1.5 * s, cy + 1.6 * s, 1.4 * s, '#b07a3a');
  dot(ctx, cx + 1.8 * s, cy + 1.8 * s, 1.4 * s, '#c48a40');
}

/** A dome on a square tower: silhouette is the upper half circle plus the front of the base ellipse. */
export function dome(ctx: Ctx2D, x: number, y: number, r: number, color: string, ribs = 6): void {
  const sil: Vec2[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    sil.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  for (let i = 1; i < 10; i++) {
    const a = (i / 10) * Math.PI;
    sil.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5]);
  }
  shape(ctx, sil, { fill: radialGradient(ctx, x - r * 0.35, y - r * 0.45, 0, r * 1.6, [lighten(color, 0.4), color, darken(color, 0.4)]), stroke: INK, width: 1 });
  clipped(ctx, sil, () => {
    for (let k = 0; k < ribs; k++) {
      const th = ((k + 0.5) / ribs - 0.5) * Math.PI * 0.96;
      const pts: Vec2[] = [];
      for (let i = 0; i <= 10; i++) {
        const al = (i / 10) * (Math.PI / 2);
        pts.push([x + r * Math.cos(al) * Math.sin(th), y - r * 0.866 * Math.sin(al) + r * 0.5 * Math.cos(al) * Math.cos(th)]);
      }
      line(ctx, pts, rgba(darken(color, 0.55), 0.45), 0.7, { smooth: true });
    }
    const rim: Vec2[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      rim.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5 - 1.6]);
    }
    line(ctx, rim, rgba(lighten(color, 0.45), 0.6), 1.2, { smooth: true });
  });
  line(ctx, [[x, y - r * 0.866], [x, y - r - 4]], INK, 1.9);
  line(ctx, [[x, y - r * 0.866], [x, y - r - 4]], '#d8b24a', 1);
  dot(ctx, x, y - r - 4.4, 1.9, INK);
  dot(ctx, x, y - r - 4.4, 1.2, '#e8c25a');
}

/** A woven blanket in the plane of a wall (y runs up; `y` is the lower edge). */
export function blanket(ctx: Ctx2D, x: number, y: number, w: number, h: number, colors: readonly string[]): void {
  const n = Math.max(3, Math.round(h / 2.4));
  const bh = h / n;
  for (let i = 0; i < n; i++) rect(ctx, x, y + i * bh, w, bh + 0.2, { fill: colors[i % colors.length]! });
  rect(ctx, x, y, w, h, { stroke: INK, width: 0.8 });
  const fringe: Seg[] = [];
  for (let fx = x + 0.7; fx < x + w; fx += 1.5) fringe.push([fx, y, fx, y - 1.8]);
  strokeSegs(ctx, fringe, colors[0]!, 0.6);
  rect(ctx, x - 1.4, y + h, w + 2.8, 1.3, { fill: '#6b4429', stroke: INK, width: 0.6 });
}

/* ------------------------------------------------------------------------------------ */
/* Flat roofs with a parapet                                                            */
/* ------------------------------------------------------------------------------------ */

export interface LidOpts {
  /** Top of the parapet. */
  top: string;
  /** Colour of the wall under it, used for the inner faces of the parapet. */
  wall: string;
  /** Packed earth of the roof terrace. */
  floor: string;
  /** Parapet height above the terrace. */
  p?: number;
}

/** A flat roof: a parapet ring around a sunken earthen terrace. */
export function flatLid(ctx: Ctx2D, c: Cam, bx: Box, rand: Rng, o: LidOpts): void {
  const zt = bx.z + bx.h;
  const k = 2.4;
  const p = o.p ?? 3.4;
  const { u, v, a, b } = bx;
  const P = (pu: number, pv: number, z = zt): Vec2 => at(c, pu, pv, z);
  const outer = [P(u, v), P(u + a, v), P(u + a, v + b), P(u, v + b)];
  shape(ctx, outer, { fill: linearGradient(ctx, outer[3]![0], outer[3]![1], outer[1]![0], outer[1]![1], [lighten(o.top, 0.3), o.top]), stroke: INK, width: 1 });
  const u0 = u + k;
  const v0 = v + k;
  const u1 = u + a - k;
  const v1 = v + b - k;
  const inner = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  clipped(ctx, inner, () => {
    shape(ctx, inner, { fill: linearGradient(ctx, inner[3]![0], inner[3]![1], inner[1]![0], inner[1]![1], [darken(o.floor, 0.1), lighten(o.floor, 0.08)]) });
    for (let i = 0; i < 6; i++) {
      const [bx0, by0] = P(u0 + (u1 - u0) * rand.next(), v0 + (v1 - v0) * rand.next(), zt - p);
      ellipse(ctx, bx0, by0, rand.range(2, 6), rand.range(1, 2.2), { fill: rand.chance(0.5) ? rgba('#fff0d0', 0.2) : rgba('#5a3320', 0.16) });
    }
    shape(ctx, [P(u1, v0, zt - p), P(u1, v1, zt - p), P(u1, v1), P(u1, v0)], { fill: mix(o.wall, '#fff3c4', 0.1) });
    shape(ctx, [P(u0, v1, zt - p), P(u1, v1, zt - p), P(u1, v1), P(u0, v1)], { fill: mix(o.wall, '#2b2552', 0.36) });
    line(ctx, [P(u1, v0, zt - p), P(u1, v1, zt - p), P(u0, v1, zt - p)], rgba(INK, 0.4), 0.8);
  });
  shape(ctx, inner, { stroke: rgba(INK, 0.75), width: 0.8 });
  line(ctx, [P(u, v + b), P(u, v), P(u + a, v)], rgba('#fff4d6', 0.5), 0.8);
}

/** Round beam ends (vigas) poking out of the wall just below the roof line. */
export function vigas(ctx: Ctx2D, c: Cam, bx: Box, side: 'L' | 'R', n: number, color: string): void {
  const zz = bx.z + bx.h - 5.8;
  const col = side === 'L' ? color : darken(color, 0.28);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const base = side === 'L' ? at(c, bx.u, bx.v + t * bx.b, zz) : at(c, bx.u + t * bx.a, bx.v, zz);
    const tip = side === 'L' ? at(c, bx.u - 3.4, bx.v + t * bx.b, zz) : at(c, bx.u + t * bx.a, bx.v - 3.4, zz);
    line(ctx, [base, tip], INK, 3.8);
    line(ctx, [base, tip], darken(col, 0.18), 2.5);
    ellipse(ctx, tip[0], tip[1], 1.9, 2.3, { fill: lighten(col, side === 'L' ? 0.34 : 0.14), stroke: INK, width: 0.8 });
    ellipse(ctx, tip[0] + 0.1, tip[1], 0.95, 1.2, { stroke: rgba(darken(col, 0.5), 0.7), width: 0.5 });
  }
}
