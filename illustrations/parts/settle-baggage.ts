import { mix, rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { drawPrism } from './settle-castle';
import { INK, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

/** What travellers leave lying about: a sleeping mat with a blanket, a rucksack with a rolled cloak, a tied sack. Positions are grid coordinates like the other `settle-*` parts. */

const SHADOW = '#1d160c';
const MAT = '#c2a572';
const PILLOW = '#e9dfc7';
const LEATHER = '#8b5e3c';
const CLOAK = '#5e7d8a';
const BRASS = '#d9b54a';
const MAT_HEIGHT = 0.6;
const BLANKET_HEIGHT = 1.1;
const PILLOW_HEIGHT = 1.9;
/** Share of the bed's length taken by the pillow end. */
const HEAD = 0.26;
const BLANKET_INSET = 0.5;
const STRIPE_COUNT = 3;

export interface BedrollOpts {
  dir?: 'u' | 'v';
  len?: number;
  width?: number;
  blanket?: string;
}

/** A straw mat with a striped blanket and a pillow. */
export function addBedroll(st: Stage, u: number, v: number, o: BedrollOpts = {}): void {
  const { ctx, iso, scene } = st;
  const dir = o.dir ?? 'u';
  const len = o.len ?? 10;
  const w = o.width ?? 4.6;
  const blanket = o.blanket ?? '#8d4a3a';
  const slab = (s0: number, s1: number, t0: number, t1: number): Vec2[] =>
    dir === 'u' ? [[u + s0, v + t0], [u + s1, v + t0], [u + s1, v + t1], [u + s0, v + t1]] : [[u + t0, v + s0], [u + t1, v + s0], [u + t1, v + s1], [u + t0, v + s1]];
  const at = (s: number, t: number, z: number): Vec2 => (dir === 'u' ? iso(u + s, v + t, z) : iso(u + t, v + s, z));
  scene.shadow(shadowOf(slab(0, len, 0, w).map((p): Vec2 => iso(p[0], p[1])), PILLOW_HEIGHT, 0.5));
  scene.add(u + v + (len + w) / 2, () => {
    const tone = shades(blanket);
    drawPrism(ctx, iso, { poly: slab(0, len, 0, w), h: MAT_HEIGHT, stone: MAT, lineWidth: 0.7 });
    const s0 = len * HEAD;
    const z = MAT_HEIGHT + BLANKET_HEIGHT;
    drawPrism(ctx, iso, { poly: slab(s0, len - BLANKET_INSET, BLANKET_INSET, w - BLANKET_INSET), z0: MAT_HEIGHT, h: BLANKET_HEIGHT, stone: blanket, top: tone.light, lineWidth: 0.7 });
    for (let i = 0; i < STRIPE_COUNT; i++) {
      const s = s0 + ((len - BLANKET_INSET - s0) * (i + 0.7)) / (STRIPE_COUNT + 0.4);
      line(ctx, [at(s, BLANKET_INSET + 0.3, z), at(s, w - BLANKET_INSET - 0.3, z)], i % 2 ? tone.highlight : tone.deep, 0.7);
    }
    drawPrism(ctx, iso, { poly: slab(BLANKET_INSET, s0 - 0.3, BLANKET_INSET + 0.4, w - BLANKET_INSET - 0.4), z0: MAT_HEIGHT, h: PILLOW_HEIGHT - MAT_HEIGHT, stone: PILLOW, lineWidth: 0.7 });
  });
}

/** A leather rucksack with a buckled flap, two straps and a rolled cloak on top. */
export function addPack(st: Stage, u: number, v: number, size = 1): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  const w = 2.9 * size;
  const h = 5.4 * size;
  scene.add(u + v, () => {
    const t = shades(LEATHER);
    softBlob(ctx, x + w * 0.5, y + 0.4, w * 1.6, w * 0.5, SHADOW, 0.3);
    const body = new Path2D();
    body.moveTo(x - w, y - h * 0.1);
    body.bezierCurveTo(x - w * 1.15, y - h * 0.5, x - w * 0.9, y - h * 0.95, x - w * 0.5, y - h);
    body.lineTo(x + w * 0.5, y - h);
    body.bezierCurveTo(x + w * 0.9, y - h * 0.95, x + w * 1.15, y - h * 0.5, x + w, y - h * 0.1);
    body.ellipse(x, y - h * 0.1, w, w * 0.32, 0, 0, Math.PI, false);
    body.closePath();
    ctx.fillStyle = linearGradient(ctx, x - w, 0, x + w, 0, [[0, t.highlight], [0.45, t.base], [1, t.deep]]);
    ctx.fill(body);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    ctx.stroke(body);
    shape(ctx, [[x - w * 1.02, y - h * 0.5], [x - w * 0.55, y - h], [x + w * 0.55, y - h], [x + w * 1.02, y - h * 0.5], [x, y - h * 0.28]], { fill: t.light, stroke: INK, width: 0.7 });
    for (const side of [-1, 1]) line(ctx, [[x + side * w * 0.5, y - h * 0.34], [x + side * w * 0.55, y]], rgba(INK, 0.7), 0.7);
    ellipse(ctx, x, y - h * 0.36, w * 0.17, w * 0.17, { fill: BRASS, stroke: INK, width: 0.4 });
    const roll = shades(CLOAK);
    const ry = y - h - w * 0.3;
    line(ctx, [[x - w * 1.05, ry], [x + w * 1.05, ry]], INK, w * 0.78 + 1);
    line(ctx, [[x - w * 1.05, ry], [x + w * 1.05, ry]], roll.base, w * 0.78);
    line(ctx, [[x - w * 0.9, ry - w * 0.2], [x + w * 0.9, ry - w * 0.2]], rgba(roll.highlight, 0.8), w * 0.22);
    for (const side of [-0.55, 0.55]) line(ctx, [[x + side * w, ry - w * 0.4], [x + side * w, ry + w * 0.4]], rgba(INK, 0.75), 0.6);
  });
}

/** A grain sack, tied at the neck. */
export function addSack(st: Stage, u: number, v: number, color = '#d4c08c', size = 1): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  const w = 2.4 * size;
  const h = 4.2 * size;
  scene.add(u + v, () => {
    const t = shades(color);
    softBlob(ctx, x + w * 0.5, y + 0.4, w * 1.5, w * 0.45, SHADOW, 0.3);
    const body = new Path2D();
    body.moveTo(x - w * 0.35, y - h);
    body.bezierCurveTo(x - w * 0.6, y - h * 0.75, x - w * 1.2, y - h * 0.45, x - w, y - h * 0.1);
    body.ellipse(x, y - h * 0.1, w, w * 0.34, 0, Math.PI, 0, true);
    body.bezierCurveTo(x + w * 1.2, y - h * 0.45, x + w * 0.6, y - h * 0.75, x + w * 0.35, y - h);
    body.closePath();
    ctx.fillStyle = linearGradient(ctx, x - w, 0, x + w, 0, [[0, t.highlight], [0.5, t.base], [1, t.shade]]);
    ctx.fill(body);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    ctx.stroke(body);
    line(ctx, [[x - w * 0.45, y - h * 0.8], [x + w * 0.45, y - h * 0.8]], mix(INK, t.deep, 0.3), 0.8);
    shape(ctx, [[x - w * 0.38, y - h], [x - w * 0.7, y - h - 1.2 * size], [x - w * 0.1, y - h - 0.5 * size], [x + w * 0.5, y - h - 1.3 * size], [x + w * 0.38, y - h]], { fill: t.base, stroke: INK, width: 0.6 });
  });
}
