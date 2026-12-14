import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, WOOD, tuft } from './settle-geom';
import { crow } from './town-farm-critters';
import { STRAW } from './town-farm-props';

/** A scarecrow on a pole: front view, a patched coat or dress, a head and a hat, and a few crows. */
export interface ScarecrowSpec {
  coat: string;
  patches: readonly string[];
  head: 'sack' | 'pumpkin' | 'bucket';
  hat: 'straw' | 'floppy' | 'top' | 'bonnet' | 'none';
  hatColor: string;
  /** Long skirt instead of a coat. */
  dress: boolean;
  /** Tin cans and ribbons hanging from the arms. */
  rattles: boolean;
  /** Crows: x offset from the pole, y above the ground, flying or perched, facing. */
  crows: readonly (readonly [number, number, boolean, 1 | -1])[];
}

const GROUND = 7;

function straw(ctx: Ctx2D, x: number, y: number, n: number, angle: number, rand: Rng): void {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = angle + rand.range(-0.55, 0.55);
    const len = rand.range(2.4, 4.6);
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = i % 2 ? STRAW.light : STRAW.base;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

function patch(ctx: Ctx2D, x: number, y: number, size: number, color: string, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = rgba(INK, 0.7);
  ctx.lineWidth = 0.5;
  ctx.setLineDash([1.1, 1]);
  ctx.strokeRect(-size / 2 + 0.7, -size / 2 + 0.7, size - 1.4, size - 1.4);
  ctx.restore();
}

/** Coat or dress silhouette: shoulders, sleeves along the cross bar and a ragged hem. */
function garment(ctx: Ctx2D, cx: number, sy: number, hem: number, s: ScarecrowSpec, rand: Rng): void {
  const t = shades(s.coat);
  const reach = s.dress ? 13.5 : 15;
  const bottom = s.dress ? 9.6 : 8;
  const pts: Vec2[] = [[cx - reach, sy - 1.6], [cx - 6, sy - 2.4], [cx - 2.6, sy - 3.2], [cx + 2.6, sy - 3.2], [cx + 6, sy - 2.4], [cx + reach, sy - 1.2]];
  for (let i = 0; i < 4; i++) pts.push([cx + reach - i * 0.8, sy + 4.4 - (i % 2) * 1.4]);
  pts.push([cx + 6.4, sy + 3.8]);
  const zig = 6;
  for (let i = 0; i <= zig; i++) pts.push([cx + bottom - (i * bottom * 2) / zig, hem + (i % 2 ? 2.2 : 0) + rand.range(-0.5, 0.5)]);
  pts.push([cx - 6.4, sy + 3.8]);
  for (let i = 3; i >= 0; i--) pts.push([cx - reach + i * 0.8, sy + 4.6 - (i % 2) * 1.4]);
  shape(ctx, pts, { fill: linearGradient(ctx, cx - 14, 0, cx + 14, 0, [t.light, t.base, t.shade]), stroke: INK, width: 1 });
  ctx.strokeStyle = rgba(t.deep, 0.55);
  ctx.lineWidth = 0.6;
  for (const k of [-3, 0.5, 3.6]) {
    ctx.beginPath();
    ctx.moveTo(cx + k, sy);
    ctx.lineTo(cx + k * 1.5, hem);
    ctx.stroke();
  }
  if (s.dress) {
    shape(ctx, [[cx - 4.6, sy + 6], [cx + 4.6, sy + 6], [cx + 6.6, hem + 1], [cx - 6.6, hem + 1]], { fill: '#e7dcc0', stroke: rgba(INK, 0.8), width: 0.7 });
    line(ctx, [[cx - 4.6, sy + 6], [cx + 4.6, sy + 6]], '#b3a27a', 0.8);
  } else {
    for (const k of [0.3, 0.55, 0.8]) dot(ctx, cx + 0.2, sy + 3 + (hem - sy) * k * 0.9, 0.7, '#2b2118');
  }
  s.patches.forEach((c, i) => {
    const [px, py] = [[-3.6, 0.5], [3, 0.72], [-11, 0.1]][i % 3]!;
    patch(ctx, cx + px, i % 3 === 2 ? sy + 1.2 : sy + 4 + (hem - sy - 6) * py, i % 3 === 2 ? 4 : 4.8, c, 0.1 * (i - 1));
  });
}

function head(ctx: Ctx2D, cx: number, hy: number, kind: ScarecrowSpec['head']): void {
  if (kind === 'pumpkin') {
    const t = shades('#e58a2d');
    ellipse(ctx, cx, hy, 6.8, 5.8, { fill: linearGradient(ctx, cx - 6, 0, cx + 6, 0, [t.light, t.base, t.shade]), stroke: INK, width: 1 });
    for (const k of [-3.4, 0, 3.4]) {
      ctx.strokeStyle = rgba(t.deep, 0.6);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.ellipse(cx + k * 0.6, hy, Math.abs(k) * 0.7 + 1.4, 5.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    shape(ctx, [[cx - 0.8, hy - 5.4], [cx + 0.6, hy - 8.4], [cx + 2, hy - 8.2], [cx + 1.6, hy - 5.2]], { fill: '#5d7a3a', stroke: INK, width: 0.7 });
    ctx.fillStyle = '#2b1a0c';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * 2.8, hy - 1.2);
      ctx.lineTo(cx + sx * 4.4, hy - 2.8);
      ctx.lineTo(cx + sx * 1.4, hy - 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 3.6, hy + 1.6);
    ctx.lineTo(cx - 2, hy + 3.2);
    ctx.lineTo(cx - 0.6, hy + 1.8);
    ctx.lineTo(cx + 0.8, hy + 3.2);
    ctx.lineTo(cx + 2.2, hy + 1.8);
    ctx.lineTo(cx + 3.8, hy + 1.4);
    ctx.lineTo(cx + 2.8, hy + 0.2);
    ctx.lineTo(cx - 3, hy + 0.2);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (kind === 'bucket') {
    const t = shades('#9aa0a4');
    shape(ctx, [[cx - 5.2, hy - 5], [cx + 5.2, hy - 5], [cx + 4, hy + 5.4], [cx - 4, hy + 5.4]], { fill: linearGradient(ctx, cx - 5, 0, cx + 5, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 1 });
    ellipse(ctx, cx, hy - 5, 5.2, 1.6, { fill: t.light, stroke: INK, width: 0.9 });
    line(ctx, [[cx - 4.6, hy - 1], [cx + 4.6, hy - 1]], rgba(t.deep, 0.7), 0.6);
    for (const sx of [-2, 2]) {
      dot(ctx, cx + sx, hy + 0.6, 1.1, '#f1ece0');
      dot(ctx, cx + sx, hy + 0.7, 0.55, '#1a120c');
    }
    line(ctx, [[cx - 2.2, hy + 3.4], [cx - 0.8, hy + 3], [cx + 0.8, hy + 3.4], [cx + 2.2, hy + 3]], '#2b1a0c', 0.7);
    return;
  }
  const t = shades('#d3c08f');
  shape(ctx, [[cx - 4.6, hy + 5], [cx - 5.4, hy - 1], [cx - 3.4, hy - 5.2], [cx, hy - 6.4], [cx + 3.4, hy - 5.2], [cx + 5.4, hy - 1], [cx + 4.6, hy + 5]], { fill: linearGradient(ctx, cx - 5, 0, cx + 5, 0, [t.light, t.base, t.shade]), stroke: INK, width: 1, smooth: true });
  line(ctx, [[cx - 4, hy + 4], [cx + 4, hy + 4]], '#7a5a37', 1.1);
  for (const sx of [-2.2, 2.2]) {
    dot(ctx, cx + sx, hy - 0.4, 1.15, '#2b1a0c');
    dot(ctx, cx + sx - 0.3, hy - 0.8, 0.35, '#f1ece0');
  }
  shape(ctx, [[cx - 0.8, hy + 0.8], [cx + 0.8, hy + 0.8], [cx, hy + 2]], { fill: '#b3935a', stroke: rgba(INK, 0.7), width: 0.4 });
  line(ctx, [[cx - 2.6, hy + 3], [cx - 1.4, hy + 2.4], [cx - 0.2, hy + 3], [cx + 1, hy + 2.4], [cx + 2.6, hy + 3]], '#2b1a0c', 0.6);
}

function hat(ctx: Ctx2D, cx: number, hy: number, s: ScarecrowSpec): void {
  const t = shades(s.hatColor);
  const base = hy - 3.2;
  if (s.hat === 'straw') {
    ellipse(ctx, cx, base, 10.4, 2.8, { fill: t.shade, stroke: INK, width: 1 });
    shape(ctx, [[cx - 5.4, base], [cx - 5.2, base - 4.6], [cx, base - 7], [cx + 5.2, base - 4.6], [cx + 5.4, base]], { fill: linearGradient(ctx, cx - 5, 0, cx + 5, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 1, smooth: true });
    ellipse(ctx, cx, base - 0.4, 5.4, 1.4, { fill: '#8f3a2c', stroke: INK, width: 0.5 });
    for (const k of [-3, 0, 3]) line(ctx, [[cx + k, base - 1.6], [cx + k * 0.6, base - 6]], rgba(t.deep, 0.55), 0.5);
  } else if (s.hat === 'floppy') {
    shape(ctx, [[cx - 9.6, base + 1.4], [cx - 5.6, base - 1.4], [cx + 5.6, base - 1.4], [cx + 9, base + 0.8], [cx + 3, base + 2.2], [cx - 4, base + 2.6]], { fill: t.shade, stroke: INK, width: 1, smooth: true });
    shape(ctx, [[cx - 5, base - 0.4], [cx - 3.8, base - 6], [cx + 1, base - 7.4], [cx + 5, base - 5], [cx + 5, base - 0.4]], { fill: linearGradient(ctx, cx - 5, 0, cx + 5, 0, [t.light, t.base, t.shade]), stroke: INK, width: 1, smooth: true });
    line(ctx, [[cx - 5, base - 1.6], [cx + 5, base - 1.8]], '#2b2118', 1.2);
  } else if (s.hat === 'top') {
    ellipse(ctx, cx, base + 0.4, 7.6, 2, { fill: t.shade, stroke: INK, width: 1 });
    shape(ctx, [[cx - 4.6, base], [cx - 4.4, base - 10], [cx + 4.4, base - 10], [cx + 4.6, base]], { fill: linearGradient(ctx, cx - 5, 0, cx + 5, 0, [t.light, t.base, t.shade]), stroke: INK, width: 1 });
    ellipse(ctx, cx, base - 10, 4.4, 1.3, { fill: t.light, stroke: INK, width: 0.8 });
    ctx.fillStyle = '#7a2f2a';
    ctx.fillRect(cx - 4.6, base - 3.6, 9.2, 2);
  } else if (s.hat === 'bonnet') {
    shape(ctx, [[cx - 6.4, hy + 3], [cx - 6.6, hy - 3], [cx - 3, hy - 8], [cx + 3, hy - 8], [cx + 6.6, hy - 3], [cx + 6.4, hy + 3], [cx + 3.4, hy - 2.4], [cx - 3.4, hy - 2.4]], { fill: linearGradient(ctx, cx - 6, 0, cx + 6, 0, [t.highlight, t.base, t.shade]), stroke: INK, width: 1, smooth: true });
    line(ctx, [[cx - 3.4, hy - 2.4], [cx + 3.4, hy - 2.4]], mix(t.deep, '#ffffff', 0.2), 0.6);
    line(ctx, [[cx - 5.6, hy + 2], [cx - 7.4, hy + 7.4]], '#c9594a', 1.1);
    line(ctx, [[cx + 5.6, hy + 2], [cx + 7.6, hy + 6.6]], '#c9594a', 1.1);
  }
}

/** Cans on strings under the arms and a ribbon, clattering in the wind. */
function rattles(ctx: Ctx2D, cx: number, sy: number): void {
  for (const [dx, len, col] of [[-12, 8, '#a8aaab'], [-7.6, 11, '#8f9192'], [8.2, 10, '#a8aaab'], [12.4, 7, '#7d848a']] as const) {
    line(ctx, [[cx + dx, sy + 3.6], [cx + dx, sy + 3.6 + len]], '#4b4034', 0.6);
    const y = sy + 4.2 + len;
    shape(ctx, [[cx + dx - 2, y], [cx + dx - 2, y + 4], [cx + dx + 2, y + 4], [cx + dx + 2, y]], { fill: col, stroke: INK, width: 0.7 });
    ellipse(ctx, cx + dx, y, 2, 0.8, { fill: '#d3d5d6', stroke: INK, width: 0.6 });
    line(ctx, [[cx + dx - 1.1, y + 0.8], [cx + dx - 1.1, y + 3.4]], rgba('#ffffff', 0.55), 0.5);
  }
  shape(ctx, [[cx + 14.4, sy + 1], [cx + 17.4, sy + 6], [cx + 15.4, sy + 11]], { stroke: '#c9594a', width: 1.4, closed: false, smooth: true });
}

export function drawScarecrow(ctx: Ctx2D, w: number, h: number, rand: Rng, s: ScarecrowSpec): void {
  const cx = w / 2;
  const gy = h - GROUND;
  const sy = gy - 29;
  const hem = gy - 12;
  const hy = sy - 8.6;
  softBlob(ctx, cx + 2, gy + 0.6, 12, 3.2, '#1d160c', 0.34);
  softBlob(ctx, cx, gy - 0.4, 8.4, 2.4, '#6b4a2b', 0.8);
  for (const dx of [-8, 7.6]) tuft(ctx, cx + dx, gy + 0.6, 3.8, '#6f8f45', rand);
  line(ctx, [[cx, gy], [cx, hy + 3]], INK, 3.8);
  line(ctx, [[cx, gy], [cx, hy + 3]], WOOD.base, 2.2);
  line(ctx, [[cx - 0.6, gy], [cx - 0.6, hy + 3]], WOOD.light, 0.7);
  line(ctx, [[cx - 17, sy + 1.2], [cx + 17, sy - 0.2]], INK, 3.4);
  line(ctx, [[cx - 17, sy + 1.2], [cx + 17, sy - 0.2]], WOOD.base, 1.9);
  garment(ctx, cx, sy, hem, s, rand);
  straw(ctx, cx - 14.6, sy + 3.2, 4, Math.PI * 0.95, rand);
  straw(ctx, cx + 14.6, sy + 2.8, 4, -0.1, rand);
  straw(ctx, cx - 4, hem + 1.6, 3, Math.PI * 0.55, rand);
  straw(ctx, cx + 3, hem + 1.8, 3, Math.PI * 0.45, rand);
  straw(ctx, cx, sy - 2.4, 3, -Math.PI / 2, rand);
  if (s.rattles) rattles(ctx, cx, sy);
  head(ctx, cx, hy, s.head);
  hat(ctx, cx, hy, s);
  for (const [dx, up, flying, dir] of s.crows) crow(ctx, cx + dx, gy - up, 1, dir, flying);
}
