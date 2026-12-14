import { darken, lighten, mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK, K, bush, groundPatch } from './settle-geom';
import { drawFence, drawHaystack } from './nature-farm';
import type { HayKind } from './nature-farm';
import { drawSack } from './nature-camp';
import { drawRoundTree } from './tree';
import { drawIcon } from './town-civic-icons';
import type { IconKind } from './town-civic-icons';
import { openingPath } from './town-civic-parts';
import { paintSolid } from './town-civic';
import type { Box, FaceSpec, Site, WallSpec } from './town-civic';

/** Free-standing things around a building. Every prop is a piece of the `Site`, so it is sorted against the walls. */

/** Add a screen-space sprite standing on grid point (u, v). `draw` receives the screen point of its foot. */
export function piece(site: Site, u: number, v: number, r: number, zTop: number, draw: (x: number, y: number) => void, shadow = 0.32): void {
  const [x, y] = site.iso(u, v, 0);
  site.add({ u: u - r, v: v - r, a: 2 * r, b: 2 * r }, zTop, () => {
    if (shadow > 0) softBlob(site.ctx, x + r * 0.5, y + r * 0.15, r * 1.9, r * 0.9, '#1d160c', shadow);
    draw(x, y);
  }, 1);
}

const WOOD = '#a9763f';
const IRON = '#4b4f58';

function cask(ctx: Ctx2D, x: number, y: number, rx: number, h: number, color: string, bulge: number, hoops: readonly number[], top: string | null): void {
  const ry = rx * 0.55;
  const t = shades(color);
  ctx.beginPath();
  ctx.moveTo(x - rx, y - h);
  ctx.bezierCurveTo(x - rx - bulge, y - h * 0.72, x - rx - bulge, y - h * 0.28, x - rx, y);
  ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0, true);
  ctx.bezierCurveTo(x + rx + bulge, y - h * 0.28, x + rx + bulge, y - h * 0.72, x + rx, y - h);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - rx - bulge, 0, x + rx + bulge, 0, [[0, mix(color, t.highlight, 0.3)], [0.4, color], [1, t.shade]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(t.deep, 0.5);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let k = -2; k <= 2; k++) {
    ctx.moveTo(x + k * rx * 0.4, y - h);
    ctx.lineTo(x + k * rx * 0.4, y + ry);
  }
  ctx.stroke();
  ctx.restore();
  for (const f of hoops) {
    const bow = rx + bulge * Math.sin(Math.PI * (1 - f)) * 1.1;
    ctx.beginPath();
    ctx.ellipse(x, y - h * f, bow, ry, 0, 0.05, Math.PI - 0.05, false);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.strokeStyle = f > 0.5 ? '#6a707a' : IRON;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - rx, y - h);
  ctx.bezierCurveTo(x - rx - bulge, y - h * 0.72, x - rx - bulge, y - h * 0.28, x - rx, y);
  ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0, true);
  ctx.bezierCurveTo(x + rx + bulge, y - h * 0.28, x + rx + bulge, y - h * 0.72, x + rx, y - h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ellipse(ctx, x, y - h, rx, ry, { fill: top ?? lighten(color, 0.14), stroke: INK, width: 0.9 });
  if (!top) {
    ellipse(ctx, x, y - h, rx * 0.78, ry * 0.78, { stroke: rgba(t.deep, 0.55), width: 0.5 });
    ellipse(ctx, x + rx * 0.2, y - h - ry * 0.1, 0.9, 0.55, { fill: darken(color, 0.45) });
  }
}

export interface BarrelOpts {
  r?: number;
  h?: number;
  color?: string;
  /** Contents seen through an open top. */
  fill?: string;
}

export function barrel(site: Site, u: number, v: number, o: BarrelOpts = {}): void {
  const r = o.r ?? 3.6;
  const h = o.h ?? 8.4;
  const rx = r * 1.2247;
  piece(site, u, v, r, h, (x, y) => {
    cask(site.ctx, x, y, rx, h, o.color ?? WOOD, rx * 0.2, [0.18, 0.8], o.fill ? mix(o.fill, '#1d160c', 0.1) : null);
    if (o.fill) {
      const { ctx, rand } = site;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = lighten(o.fill, rand.range(-0.05, 0.14));
        ctx.beginPath();
        ctx.arc(x + rand.range(-rx * 0.6, rx * 0.6), y - h + rand.range(-1.3, 1.3), 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** A neat group of barrels: bottom row `n`, a barrel resting on top of two. */
export function barrelStack(site: Site, u: number, v: number, n = 2, o: BarrelOpts = {}): void {
  const r = o.r ?? 3.6;
  for (let i = 0; i < n; i++) barrel(site, u, v + i * r * 2.15, o);
  if (n >= 2) {
    const { ctx } = site;
    const [x, y] = site.iso(u, v + r * 1.07, 0);
    const rx = r * 1.2247;
    const h = o.h ?? 8.4;
    site.add({ u: u - r, v: v - r, a: 2 * r, b: n * r * 2.15 }, h * 1.8, () => cask(ctx, x, y - h * 0.82, rx, h, o.color ?? WOOD, rx * 0.2, [0.18, 0.8], null), 1);
  }
}

export interface CrateOpts {
  color?: string;
  /** Colours of the produce piled on top. */
  produce?: readonly string[];
}

const crateFace: FaceSpec = {
  paint: (f) => {
    const { ctx } = f;
    ctx.strokeStyle = rgba('#1d160c', 0.5);
    ctx.lineWidth = 0.6;
    ctx.strokeRect(0.8, 0.8, f.len - 1.6, f.h - 1.6);
    ctx.beginPath();
    ctx.moveTo(0.8, 0.8);
    ctx.lineTo(f.len - 0.8, f.h - 0.8);
    ctx.stroke();
  },
};

export function crate(site: Site, u: number, v: number, s: number, h: number, o: CrateOpts = {}): void {
  const { ctx, iso, rand } = site;
  const box: Box = { u: u - s / 2, v: v - s / 2, a: s, b: s };
  const wall: WallSpec = { kind: 'planks', color: o.color ?? '#b58a52', bay: 2.4 };
  site.cast(box, h, 0.4);
  site.add(box, h + 3, () => {
    paintSolid(ctx, iso, rand, box, 0, h, wall, darken(o.color ?? '#b58a52', 0.22), crateFace, crateFace);
    for (const c of o.produce ?? []) {
      const [px, py] = iso(u + rand.range(-s * 0.32, s * 0.32), v + rand.range(-s * 0.32, s * 0.32), h);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(px, py - 0.6, rand.range(1.1, 1.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.7);
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }
  }, 1);
}

export function sacks(site: Site, u: number, v: number, n = 3, color = '#d6bb82', h = 7): void {
  const { ctx } = site;
  const spots: Array<[number, number, number]> = [[0, 0, 0], [2.6, 3.4, 0], [-1.5, 4.4, 0], [1.1, 1.6, h * 0.62]];
  for (let i = 0; i < Math.min(n, spots.length); i++) {
    const [du, dv, dz] = spots[i]!;
    piece(site, u + du, v + dv, 2.6, h + dz, (x, y) => drawSack(ctx, x, y - dz, h, i % 2 ? mix(color, '#fff', 0.1) : color), i === 0 ? 0.3 : 0);
  }
}

/** A plank bench along `u` or `v`. */
export function bench(site: Site, u: number, v: number, dir: 'u' | 'v', len = 14, color = '#9a6f45'): void {
  const { ctx, iso, rand } = site;
  const a = dir === 'u' ? len : 3.6;
  const b = dir === 'v' ? len : 3.6;
  const box: Box = { u: u - a / 2, v: v - b / 2, a, b };
  const wall: WallSpec = { kind: 'planks', color, bay: 2 };
  site.cast(box, 5.2, 0.35);
  site.add(box, 6, () => {
    for (const k of [0.1, 0.9]) {
      const leg: Box = dir === 'u' ? { u: box.u + (len - 1.6) * k, v: box.v + 0.7, a: 1.6, b: b - 1.4 } : { u: box.u + 0.7, v: box.v + (len - 1.6) * k, a: a - 1.4, b: 1.6 };
      paintSolid(ctx, iso, rand, leg, 0, 3.4, wall, darken(color, 0.1));
    }
    paintSolid(ctx, iso, rand, box, 3.4, 5, wall, lighten(color, 0.08));
  }, 1);
}

function mugAt(ctx: Ctx2D, x: number, y: number, foam: boolean): void {
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(x - 1.1, y - 3, 2.2, 3);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x - 1.1, y - 3, 2.2, 3);
  ctx.beginPath();
  ctx.arc(x + 1.5, y - 1.5, 0.9, -1.5, 1.5);
  ctx.stroke();
  if (foam) {
    ctx.fillStyle = '#fff6df';
    ctx.fillRect(x - 1.2, y - 3.8, 2.4, 1);
  }
}

export interface TableOpts {
  color?: string;
  cloth?: string;
  mugs?: number;
}

export function table(site: Site, u: number, v: number, a: number, b: number, o: TableOpts = {}): void {
  const { ctx, iso, rand } = site;
  const box: Box = { u: u - a / 2, v: v - b / 2, a, b };
  const color = o.color ?? '#a2784a';
  const wall: WallSpec = { kind: 'planks', color, bay: 2.2 };
  site.cast(box, 7, 0.4);
  site.add(box, 12, () => {
    for (const [lu, lv] of [[0.6, 0.6], [a - 1.8, 0.6], [0.6, b - 1.8], [a - 1.8, b - 1.8]] as const) paintSolid(ctx, iso, rand, { u: box.u + lu, v: box.v + lv, a: 1.2, b: 1.2 }, 0, 6.4, wall, color);
    paintSolid(ctx, iso, rand, box, 6.4, 7.8, o.cloth ? { kind: 'plaster', color: o.cloth } : wall, lighten(o.cloth ?? color, 0.12));
    for (let i = 0; i < (o.mugs ?? 0); i++) {
      const [x, y] = iso(box.u + a * (0.28 + 0.44 * (i % 2)), box.v + b * (0.3 + 0.4 * ((i >> 1) % 2)), 7.8);
      mugAt(ctx, x, y, true);
    }
  }, 1);
}

export interface CartOpts {
  /** Direction of travel / length. */
  dir?: 'u' | 'v';
  color?: string;
  load?: 'barrels' | 'hay' | 'sacks' | 'none';
}

function wheel(ctx: Ctx2D, iso: Site['iso'], dir: 'u' | 'v', u: number, v: number, r: number): void {
  const [x, y] = iso(u, v, 0);
  ctx.save();
  ctx.transform(dir === 'u' ? K : -K, -0.5, 0, -1, x, y);
  ctx.beginPath();
  ctx.arc(0, r, r, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = '#8a5f35';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    ctx.moveTo(0, r);
    ctx.lineTo(Math.cos(a) * r * 0.92, r + Math.sin(a) * r * 0.92);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, r, 0.9, 0, Math.PI * 2);
  ctx.fillStyle = IRON;
  ctx.fill();
  ctx.restore();
}

export function cart(site: Site, u: number, v: number, o: CartOpts = {}): void {
  const { ctx, iso, rand } = site;
  const dir = o.dir ?? 'u';
  const a = dir === 'u' ? 24 : 12;
  const b = dir === 'u' ? 12 : 24;
  const color = o.color ?? '#8c6238';
  const box: Box = { u, v, a, b };
  const wall: WallSpec = { kind: 'planks', color, bay: 2.4 };
  const R = 5.6;
  site.cast(box, 9, 0.4);
  site.add(box, 18, () => {
    const farV = dir === 'u' ? v + b - 0.5 : v + b * 0.7;
    const farU = dir === 'u' ? u + a * 0.6 : u + a - 0.5;
    wheel(ctx, iso, dir, farU, farV, R);
    paintSolid(ctx, iso, rand, box, R * 0.9, R * 0.9 + 2.2, wall, darken(color, 0.15));
    paintSolid(ctx, iso, rand, { u: u + 0.5, v: v + 0.5, a: a - 1, b: b - 1 }, R * 0.9 + 2.2, R * 0.9 + 3.4, wall, '#5a4128');
    const top = R * 0.9 + 3.4;
    if (o.load === 'barrels') {
      for (const [lu, lv] of dir === 'u' ? [[0.3, 0.5], [0.7, 0.5]] as const : [[0.5, 0.3], [0.5, 0.7]] as const) {
        const [x, y] = iso(u + a * lu, v + b * lv, top);
        cask(ctx, x, y, 4, 7.4, WOOD, 0.9, [0.2, 0.8], null);
      }
    } else if (o.load === 'hay') {
      const [x, y] = iso(u + a / 2, v + b / 2, top);
      drawHaystack(ctx, { cx: x, baseY: y, w: Math.max(a, b) * 0.9, h: 11, kind: 'dome', rand, straw: '#dcb55c' });
    } else if (o.load === 'sacks') {
      for (const [lu, lv] of [[0.3, 0.4], [0.62, 0.6], [0.5, 0.3]] as const) {
        const [x, y] = iso(u + a * lu, v + b * lv, top);
        drawSack(ctx, x, y, 6.5);
      }
    }
    const nearV = dir === 'u' ? v + 0.5 : v + b * 0.3;
    const nearU = dir === 'u' ? u + a * 0.6 : u + 0.5;
    wheel(ctx, iso, dir, nearU, nearV, R);
    const [h0] = [dir === 'u' ? iso(u, v + b / 2, R) : iso(u + a / 2, v, R)];
    const [h1] = [dir === 'u' ? iso(u - 11, v + b / 2, 1.5) : iso(u + a / 2, v - 11, 1.5)];
    shape(ctx, [h0, h1], { stroke: INK, width: 2.6, closed: false });
    shape(ctx, [h0, h1], { stroke: '#a37a48', width: 1.4, closed: false });
  }, 3);
}

export function woodpile(site: Site, u: number, v: number, a: number, b: number, h = 7): void {
  const { ctx, iso, rand } = site;
  const box: Box = { u, v, a, b };
  site.cast(box, h, 0.4);
  site.add(box, h, () => {
    paintSolid(ctx, iso, rand, box, 0, h, { kind: 'logs', color: '#8b6540' }, '#7a5632');
    const left = [iso(u, v + b, 0), iso(u, v, 0)] as const;
    const rows = Math.floor(h / 2.2);
    ctx.fillStyle = '#d2a56a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.45;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < Math.floor(b / 2.3); i++) {
        const t = (i + 0.5 + (r % 2) * 0.5) / Math.floor(b / 2.3);
        const x = left[0][0] + (left[1][0] - left[0][0]) * Math.min(0.97, t);
        const y = left[0][1] + (left[1][1] - left[0][1]) * Math.min(0.97, t) - r * 2.2 - 1.2;
        ellipse(ctx, x, y, 0.95, 1.15, { fill: '#d2a56a', stroke: INK, width: 0.45 });
      }
    }
  }, 1);
}

export interface FenceOpts {
  wood?: string;
  h?: number;
  gap?: number;
}

/** A fence along a straight run of the grid. */
export function fenceRun(site: Site, u0: number, v0: number, u1: number, v1: number, o: FenceOpts = {}): void {
  const box: Box = { u: Math.min(u0, u1) - 0.5, v: Math.min(v0, v1) - 0.5, a: Math.abs(u1 - u0) + 1, b: Math.abs(v1 - v0) + 1 };
  site.add(box, o.h ?? 6, () => drawFence(site.ctx, [site.iso(u0, v0, 0), site.iso(u1, v1, 0)], { ink: INK, wood: o.wood ?? '#a07a4a', h: o.h ?? 6, gap: o.gap ?? 7 }), 1);
}

export type TombKind = 'round' | 'cross' | 'slab';

/** An upright gravestone facing the viewer. */
export function tomb(site: Site, u: number, v: number, kind: TombKind = 'round', color = '#aeb0ab'): void {
  const { ctx } = site;
  piece(site, u, v, 2, 9, (x, y) => {
    ctx.save();
    ctx.transform(K, -0.5, 0, -1, x - 2.5, y + 1.2);
    const t = shades(color);
    if (kind === 'cross') {
      ctx.beginPath();
      ctx.rect(2, 0, 2.2, 8);
      ctx.rect(0.4, 4.6, 5.4, 2);
    } else {
      openingPath(ctx, kind === 'slab' ? 'rect' : 'round', 0.3, 0, 5.2, kind === 'slab' ? 5.6 : 7.4);
    }
    ctx.fillStyle = linearGradient(ctx, 0, 8, 5, 0, [t.light, t.shade]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    if (kind !== 'cross') {
      ctx.fillStyle = rgba(t.deep, 0.7);
      ctx.fillRect(2.2, 3, 1.2, 3);
      ctx.fillRect(1.2, 4.2, 3.2, 1);
    }
    ctx.restore();
    ellipse(ctx, x + 2, y + 1.6, 3.2, 1.2, { fill: rgba('#5f7d3a', 0.7) });
  }, 0.2);
}

export interface BedOpts {
  plants: readonly string[];
  soil?: string;
  frame?: string;
  /** 'herb' bushes or 'flower' dots. */
  kind?: 'herb' | 'flower';
}

/** A raised garden bed. */
export function bed(site: Site, u: number, v: number, a: number, b: number, o: BedOpts): void {
  const { ctx, iso, rand } = site;
  const box: Box = { u, v, a, b };
  const wall: WallSpec = { kind: 'planks', color: o.frame ?? '#8a6238', bay: 2.2 };
  site.add(box, 8, () => {
    paintSolid(ctx, iso, rand, box, 0, 2.6, wall, o.soil ?? '#5a3d26');
    const inset = 0.9;
    const top = [iso(u + inset, v + inset, 2.6), iso(u + a - inset, v + inset, 2.6), iso(u + a - inset, v + b - inset, 2.6), iso(u + inset, v + b - inset, 2.6)];
    shape(ctx, top, { fill: o.soil ?? '#4a3220' });
    const n = Math.round((a * b) / 11);
    const spots: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) spots.push([u + inset + 1 + rand.range(0, a - 2 * inset - 2), v + inset + 1 + rand.range(0, b - 2 * inset - 2)]);
    spots.sort((p, q) => q[0] + q[1] - (p[0] + p[1]));
    for (const [pu, pv] of spots) {
      const [x, y] = iso(pu, pv, 2.6);
      const color = rand.pick(o.plants);
      if (o.kind === 'flower') {
        ctx.strokeStyle = '#4f8a3a';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 3.4);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y - 3.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.6);
        ctx.lineWidth = 0.4;
        ctx.stroke();
      } else {
        bush(ctx, x, y + 0.5, rand.range(1.7, 2.6), color, INK, rand);
      }
    }
  }, 1);
}

export function shrub(site: Site, u: number, v: number, r: number, color = '#5f8a3a'): void {
  const { ctx, rand } = site;
  piece(site, u, v, r * 0.7, r * 2, (x, y) => bush(ctx, x, y, r, color, INK, rand), 0);
}

export function treeAt(site: Site, u: number, v: number, w: number, h: number, leaf = '#5f8a3a'): void {
  const { ctx, rand } = site;
  piece(site, u, v, w * 0.2, h, (x, y) => drawRoundTree(ctx, { cx: x, baseY: y, w, h, leaf, ink: INK, rand, shadow: true }), 0);
}

export function hay(site: Site, u: number, v: number, w: number, h: number, kind: HayKind = 'dome'): void {
  const { ctx, rand } = site;
  piece(site, u, v, w * 0.4, h, (x, y) => drawHaystack(ctx, { cx: x, baseY: y, w, h, kind, rand }), 0.2);
}

/** A free-standing post with a swinging sign (the sign hangs in the plane of the right face). */
export function signPost(site: Site, u: number, v: number, icon: IconKind, o: { color?: string; height?: number } = {}): void {
  const { ctx } = site;
  const h = o.height ?? 22;
  piece(site, u, v, 1.6, h, (x, y) => {
    shape(ctx, [[x, y], [x, y - h]], { stroke: INK, width: 3, closed: false });
    shape(ctx, [[x, y], [x, y - h]], { stroke: '#8a6238', width: 1.7, closed: false });
    const arm: Vec2 = [x + 13 * K, y - h + 13 * 0.5];
    shape(ctx, [[x, y - h + 1], arm], { stroke: INK, width: 2.4, closed: false });
    shape(ctx, [[x, y - h + 1], arm], { stroke: '#8a6238', width: 1.2, closed: false });
    ctx.save();
    ctx.transform(K, 0.5, 0, -1, x + 2.2 * K, y - h + 1.1 + 4.5);
    ctx.fillStyle = o.color ?? '#e7d29b';
    ctx.fillRect(0, -9, 10.5, 9);
    ctx.strokeStyle = '#5a3d26';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(0, -9, 10.5, 9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-0.6, -9.6, 11.7, 10.2);
    ctx.translate(5.25, -4.5);
    drawIcon(ctx, icon, 7);
    ctx.restore();
  }, 0.25);
}

/** A tall lantern post (iron pole and a glowing lamp). */
export function lampPost(site: Site, u: number, v: number, h = 20): void {
  const { ctx } = site;
  piece(site, u, v, 1.4, h, (x, y) => {
    shape(ctx, [[x, y], [x, y - h + 4]], { stroke: INK, width: 2.6, closed: false });
    shape(ctx, [[x, y], [x, y - h + 4]], { stroke: '#3a3d44', width: 1.2, closed: false });
    const g = ctx.createRadialGradient(x, y - h, 0, x, y - h, 9);
    g.addColorStop(0, 'rgba(255,214,120,0.55)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 9, y - h - 9, 18, 18);
    shape(ctx, [[x - 2.2, y - h + 4], [x + 2.2, y - h + 4], [x + 1.8, y - h - 1.2], [x - 1.8, y - h - 1.2]], { fill: '#ffd98a', stroke: INK, width: 0.8 });
    shape(ctx, [[x - 2.8, y - h - 1.2], [x, y - h - 4.2], [x + 2.8, y - h - 1.2]], { fill: '#3a3d44', stroke: INK, width: 0.7 });
  }, 0.18);
}

/** A trough on legs (watering, quenching). */
export function trough(site: Site, u: number, v: number, dir: 'u' | 'v', len = 14, water = '#6d9fb4'): void {
  const { ctx, iso, rand } = site;
  const a = dir === 'u' ? len : 4.4;
  const b = dir === 'v' ? len : 4.4;
  const box: Box = { u: u - a / 2, v: v - b / 2, a, b };
  site.cast(box, 4.5, 0.4);
  site.add(box, 6, () => {
    paintSolid(ctx, iso, rand, box, 0, 4.4, { kind: 'planks', color: '#8a6238', bay: 2.2 }, '#6b4a2b');
    const i = 0.8;
    shape(ctx, [iso(box.u + i, box.v + i, 4.4), iso(box.u + a - i, box.v + i, 4.4), iso(box.u + a - i, box.v + b - i, 4.4), iso(box.u + i, box.v + b - i, 4.4)], { fill: water });
  }, 1);
}

/** Packed-earth patch under a yard. */
export function dirt(site: Site, u: number, v: number, a: number, b: number, color = '#8a6a3c', alpha = 0.42): void {
  const [x, y] = site.iso(u + a / 2, v + b / 2, 0);
  const rx = ((a + b) * K) / 2;
  const ry = (a + b) / 4;
  site.under(() => groundPatch(site.ctx, x, y, rx * 1.05, ry * 1.1, site.rand, color, alpha), { u, v, a, b });
}

/** A square hanging banner on a pole, standing in the ground. */
export function flagPole(site: Site, u: number, v: number, h: number, color: string, trim = '#e8c75a'): void {
  const { ctx } = site;
  piece(site, u, v, 1.2, h + 2, (x, y) => {
    shape(ctx, [[x, y], [x, y - h]], { stroke: INK, width: 2.2, closed: false });
    shape(ctx, [[x, y], [x, y - h]], { stroke: '#a08050', width: 1, closed: false });
    const p: Vec2[] = [[x + 0.8, y - h + 0.5], [x + 10, y - h + 2.5], [x + 8.6, y - h + 5.5], [x + 10, y - h + 8.5], [x + 0.8, y - h + 8.5]];
    shape(ctx, p, { fill: color, stroke: INK, width: 0.8 });
    shape(ctx, [[x + 0.8, y - h + 4.4], [x + 8.2, y - h + 4.4]], { stroke: trim, width: 1.2, closed: false });
    ellipse(ctx, x, y - h - 0.6, 1.1, 1.1, { fill: trim, stroke: INK, width: 0.5 });
  }, 0.18);
}

/** Convenience for a light cone on the ground: a warm pool under a window or lantern. */
export function glowPool(site: Site, u: number, v: number, r: number, alpha = 0.3): void {
  const [x, y] = site.iso(u, v, 0);
  site.under(() => softBlob(site.ctx, x, y, r * 1.2247, r * 0.7071, '#ffd27a', alpha));
}
