import { darken, lighten, mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, radialGradient, shape } from '../kit/draw';
import type { Ctx2D } from '../kit/types';
import { INK } from './settle-geom';
import { paintSolid, queueSmoke } from './town-civic';
import type { FaceCtx, FaceSpec, Site } from './town-civic';
import { openBay, openingPath } from './town-civic-parts';
import type { Arch } from './town-civic-parts';
import { piece } from './town-civic-props';

/** Wares, workshop props and shop windows for the small trades. */

export type Good = 'loaf' | 'pretzel' | 'bottle' | 'jar' | 'cloth' | 'fruit' | 'cheese' | 'fish' | 'pot' | 'meat' | 'sack';

const PALETTE = {
  bottle: ['#4f9a6a', '#8a5aa8', '#d89a3a', '#4a7fb0', '#b04a4a'],
  cloth: ['#c8493b', '#3f6fa8', '#e0b84a', '#5a9a5a', '#8a4a8a', '#ece4d0'],
  fruit: ['#cf4a3a', '#8bb04a', '#e8b83a', '#d8603a', '#a8c45a'],
  pot: ['#b8663a', '#c9824a', '#9a5230', '#d09a64'],
} as const;

/** One small item standing on (x, y), drawn y-down; `i` varies colours along a row. */
export function drawGood(ctx: Ctx2D, kind: Good, x: number, y: number, i: number): void {
  const col = (k: keyof typeof PALETTE): string => PALETTE[k][i % PALETTE[k].length]!;
  const edge = (w = 0.5): void => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  ctx.beginPath();
  if (kind === 'loaf') {
    ctx.ellipse(x, y - 1.7, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = linearGradient(ctx, x, y - 3.5, x, y, ['#e6b062', '#a8672f']);
    ctx.fill();
    edge();
    ctx.beginPath();
    for (let k = -1; k <= 1; k++) {
      ctx.moveTo(x + k * 1.2 - 0.5, y - 2.6);
      ctx.lineTo(x + k * 1.2 + 0.4, y - 0.9);
    }
    ctx.strokeStyle = 'rgba(255,238,196,0.85)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  } else if (kind === 'pretzel') {
    ctx.ellipse(x, y - 2.2, 2.5, 2, 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#c4823e';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 1.6, y - 3.4);
    ctx.lineTo(x + 1.6, y - 1);
    ctx.moveTo(x + 1.6, y - 3.4);
    ctx.lineTo(x - 1.6, y - 1);
    ctx.strokeStyle = '#e4a65a';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  } else if (kind === 'bottle' || kind === 'jar') {
    const w = kind === 'bottle' ? 2.2 : 3;
    const h = kind === 'bottle' ? 3.6 : 3.8;
    ctx.rect(x - w / 2, y - h, w, h);
    if (kind === 'bottle') ctx.rect(x - 0.6, y - h - 1.8, 1.2, 1.9);
    ctx.fillStyle = col('bottle');
    ctx.fill();
    edge(0.45);
    ctx.fillStyle = kind === 'bottle' ? '#8a6238' : '#efe6cc';
    ctx.fillRect(x - (kind === 'bottle' ? 0.7 : w / 2), y - h - (kind === 'bottle' ? 2.3 : 1), kind === 'bottle' ? 1.4 : w, kind === 'bottle' ? 0.8 : 1);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x - w / 2 + 0.4, y - h + 0.6, 0.5, h - 1.4);
  } else if (kind === 'cloth') {
    ctx.rect(x - 1.6, y - 6, 3.2, 6);
    ctx.fillStyle = linearGradient(ctx, x - 1.6, 0, x + 1.6, 0, [lighten(col('cloth'), 0.16), darken(col('cloth'), 0.14)]);
    ctx.fill();
    edge(0.45);
    ellipse(ctx, x, y - 6, 1.6, 0.8, { fill: lighten(col('cloth'), 0.3), stroke: INK, width: 0.45 });
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - 1.6, y - 3, 3.2, 0.6);
  } else if (kind === 'fruit') {
    for (const [dx, dy] of [[-1.7, 0], [1.7, 0], [0, -2.5]] as const) {
      ctx.beginPath();
      ctx.arc(x + dx, y - 1.6 + dy, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.fruit[(i + (dx > 0 ? 1 : dy < 0 ? 2 : 0)) % PALETTE.fruit.length]!;
      ctx.fill();
      edge(0.4);
    }
  } else if (kind === 'cheese') {
    ctx.rect(x - 3, y - 3, 6, 3);
    ctx.fillStyle = '#e8c15a';
    ctx.fill();
    edge(0.5);
    ellipse(ctx, x, y - 3, 3, 1.2, { fill: '#f4d676', stroke: INK, width: 0.5 });
    ellipse(ctx, x + 0.8, y - 3, 0.6, 0.35, { fill: '#b8902e' });
  } else if (kind === 'fish') {
    ctx.ellipse(x, y - 1.6, 3.4, 1.4, 0, 0, Math.PI * 2);
    ctx.moveTo(x + 3, y - 1.6);
    ctx.lineTo(x + 5, y - 3);
    ctx.lineTo(x + 5, y - 0.2);
    ctx.fillStyle = linearGradient(ctx, x, y - 3, x, y, ['#c9d8e0', '#6f8fa6']);
    ctx.fill();
    edge(0.45);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 2.4, y - 2, 0.7, 0.7);
  } else if (kind === 'pot') {
    ctx.moveTo(x - 1.4, y);
    ctx.bezierCurveTo(x - 3.6, y - 1.6, x - 2.4, y - 4.4, x - 1.2, y - 4.4);
    ctx.lineTo(x + 1.2, y - 4.4);
    ctx.bezierCurveTo(x + 2.4, y - 4.4, x + 3.6, y - 1.6, x + 1.4, y);
    ctx.closePath();
    ctx.fillStyle = col('pot');
    ctx.fill();
    edge(0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x - 1.8, y - 3.4, 0.7, 1.8);
  } else if (kind === 'meat') {
    ctx.ellipse(x, y - 1.5, 3, 1.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#c4585a' : '#a8423f';
    ctx.fill();
    edge(0.45);
    ellipse(ctx, x - 0.8, y - 1.8, 1.1, 0.6, { fill: '#f0d6c8' });
  } else {
    ctx.moveTo(x - 3, y);
    ctx.bezierCurveTo(x - 4.4, y - 3, x - 2.4, y - 5.4, x - 1, y - 5.6);
    ctx.lineTo(x + 1, y - 5.6);
    ctx.bezierCurveTo(x + 2.4, y - 5.4, x + 4.4, y - 3, x + 3, y);
    ctx.closePath();
    ctx.fillStyle = linearGradient(ctx, x - 3, 0, x + 3, 0, ['#ecdcae', '#c2a870']);
    ctx.fill();
    edge(0.5);
    ctx.fillStyle = '#7a5632';
    ctx.fillRect(x - 1.1, y - 6, 2.2, 0.9);
  }
}

/** Items in a row along a wall, in the wall's frame (x along, z up). */
export function goodsRow(ctx: Ctx2D, kinds: Good | readonly Good[], x0: number, x1: number, base: number, step = 3.6): void {
  const list = Array.isArray(kinds) ? kinds : [kinds as Good];
  ctx.save();
  ctx.translate(0, 2 * base);
  ctx.scale(1, -1);
  for (let x = x0 + step / 2, i = 0; x < x1; x += step, i++) drawGood(ctx, list[i % list.length]!, x, base, i);
  ctx.restore();
}

export interface DisplayOpts {
  goods: Good | readonly Good[];
  shelves?: number;
  frame?: string;
  arch?: Arch;
  /** 0..1 lamplight inside. */
  glow?: number;
}

/** A shop window with shelves of goods behind glass. */
export function displayWindow(f: FaceCtx, x: number, z: number, w: number, h: number, o: DisplayOpts): void {
  const { ctx } = f;
  const arch = o.arch ?? 'rect';
  openingPath(ctx, arch, x, z, w, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.strokeStyle = f.tone(o.frame ?? '#5a3d26');
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.save();
  openingPath(ctx, arch, x, z, w, h);
  ctx.clip();
  const glow = o.glow ?? 0.7;
  ctx.fillStyle = linearGradient(ctx, 0, z + h, 0, z, [mix('#6a4426', '#2c1d12', f.lit ? 0.2 : 0.45), mix('#a8652e', '#4a2c16', f.lit ? 0.2 : 0.45)]);
  ctx.fillRect(x, z, w, h);
  ctx.fillStyle = radialGradient(ctx, x + w / 2, z + h * 0.4, 0, Math.max(w, h) * 0.75, [rgba('#ffd98a', 0.65 * glow), rgba('#ffd98a', 0)]);
  ctx.fillRect(x, z, w, h);
  const n = o.shelves ?? 2;
  for (let s = 0; s < n; s++) {
    const sz = z + (h * (s + 0.55)) / (n + 0.2);
    goodsRow(ctx, o.goods, x + 0.6, x + w - 0.6, sz + 0.8, w > 14 ? 4.2 : 3.6);
    ctx.fillStyle = f.tone('#7a5632');
    ctx.fillRect(x, sz, w, 1.2);
    ctx.fillStyle = rgba('#1d160c', 0.5);
    ctx.fillRect(x, sz - 0.3, w, 0.35);
  }
  ctx.fillStyle = rgba('#ffffff', f.lit ? 0.16 : 0.08);
  ctx.beginPath();
  ctx.moveTo(x, z + h * 0.7);
  ctx.lineTo(x + w * 0.5, z + h);
  ctx.lineTo(x + w * 0.8, z + h);
  ctx.lineTo(x, z + h * 0.25);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = f.tone(o.frame ?? '#5a3d26');
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, z);
  ctx.lineTo(x + w / 2, z + h);
  ctx.stroke();
  ctx.fillStyle = f.tone('#6a4a2e');
  ctx.fillRect(x - 1.5, z - 2.4, w + 3, 2.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x - 1.5, z - 2.4, w + 3, 2.4);
}

/** A wooden counter or stall table with wares along its top. */
export function counter(site: Site, u: number, v: number, a: number, b: number, goods: Good | readonly Good[], o: { color?: string; top?: string; h?: number } = {}): void {
  const { ctx, iso, rand } = site;
  const h = o.h ?? 6;
  const box = { u, v, a, b };
  const list = Array.isArray(goods) ? goods : [goods as Good];
  site.cast(box, h, 0.4);
  site.add(box, h + 8, () => {
    paintSolid(ctx, iso, rand, box, 0, h, { kind: 'planks', color: o.color ?? '#8a6238', bay: 2.4 }, o.top ?? '#c9a56c');
    const along = a >= b;
    const n = Math.max(2, Math.floor(Math.max(a, b) / 4.2));
    for (let k = n - 1; k >= 0; k--) {
      const t = (k + 0.5) / n;
      const [x, y] = along ? iso(u + t * a, v + b / 2, h) : iso(u + a / 2, v + t * b, h);
      drawGood(ctx, list[k % list.length]!, x, y + 0.6, k);
    }
  }, 1);
}

/** A log stump with an anvil on it. */
export function anvil(site: Site, u: number, v: number): void {
  const { ctx } = site;
  piece(site, u, v, 3.2, 14, (x, y) => {
    ctx.fillStyle = linearGradient(ctx, x - 3.4, 0, x + 3.4, 0, ['#a07848', '#5e4228']);
    ctx.fillRect(x - 3.4, y - 5.2, 6.8, 5.2);
    ellipse(ctx, x, y, 3.4, 1.5, { fill: '#5e4228' });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x - 3.4, y - 5.2, 6.8, 5.2);
    ellipse(ctx, x, y - 5.2, 3.4, 1.5, { fill: '#c0955c', stroke: INK, width: 0.6 });
    const t = y - 5.2;
    shape(ctx, [[x - 3.6, t], [x + 3.6, t], [x + 2.2, t - 1.8], [x + 2.2, t - 3.4], [x + 4.2, t - 3.6], [x + 4.2, t - 5.4], [x - 2.2, t - 5.4], [x - 5.8, t - 4.2], [x - 2.2, t - 3.4], [x - 2.2, t - 1.8]], { fill: linearGradient(ctx, x - 5, t - 5, x + 4, t, ['#8a909c', '#3f444e']), stroke: INK, width: 0.7 });
    shape(ctx, [[x - 2.4, t - 5], [x + 3.8, t - 5]], { stroke: '#cfd5de', width: 0.7, closed: false });
  }, 0.3);
}

/** A heap of coal. */
export function coalPile(site: Site, u: number, v: number, r = 5): void {
  const { ctx, rand } = site;
  piece(site, u, v, r * 0.8, r, (x, y) => {
    shape(ctx, [[x - r * 1.3, y], [x - r * 0.8, y - r * 0.7], [x - r * 0.2, y - r * 1.05], [x + r * 0.5, y - r * 0.8], [x + r * 1.3, y]], { fill: '#3a3a40', stroke: INK, width: 0.8 });
    ctx.fillStyle = '#6a6a74';
    for (let i = 0; i < 9; i++) ctx.fillRect(x + rand.range(-r, r * 0.9), y - rand.range(0.6, r * 0.8), 1.2, 0.9);
  }, 0.25);
}

/** The glowing open side of a smithy: bay, hearth, flames and bellows. */
export function forgeBay(f: FaceCtx, x0: number, x1: number, z1: number): void {
  const { ctx } = f;
  openBay(f, x0, x1, z1, { glow: 0.95 });
  const cx = x0 + (x1 - x0) * 0.62;
  ctx.fillStyle = f.tone('#7c7a74');
  ctx.fillRect(cx - 5, 0, 10, 4.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  ctx.strokeRect(cx - 5, 0, 10, 4.4);
  ctx.fillStyle = radialGradient(ctx, cx, 5, 0, 10, [rgba('#ffd060', 0.95), rgba('#ff7a1a', 0)]);
  ctx.fillRect(cx - 10, 0, 20, 14);
  for (const [dx, h, c] of [[-2.6, 5, '#e8561a'], [0, 7.4, '#ff8a22'], [2.6, 4.6, '#e8561a']] as const) {
    shape(ctx, [[cx + dx - 1.8, 4.4], [cx + dx, 4.4 + h], [cx + dx + 1.8, 4.4]], { fill: c });
    shape(ctx, [[cx + dx - 0.8, 4.4], [cx + dx, 4.4 + h * 0.55], [cx + dx + 0.8, 4.4]], { fill: '#ffe27a' });
  }
  shape(ctx, [[x0 + 3, 3], [x0 + 9, 5.4], [x0 + 9, 8], [x0 + 3, 9.4]], { fill: f.tone('#4a3220'), stroke: INK, width: 0.5 });
}

/** Tools hanging on a wall: hammers, tongs, a horseshoe. */
export function toolRack(f: FaceCtx, x0: number, x1: number, z: number): void {
  const { ctx } = f;
  ctx.fillStyle = f.tone('#5a3d26');
  ctx.fillRect(x0, z + 4.4, x1 - x0, 1.1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.4;
  ctx.strokeRect(x0, z + 4.4, x1 - x0, 1.1);
  const iron = f.tone('#4a4e58');
  let i = 0;
  for (let x = x0 + 2.2; x < x1 - 1; x += 3.6, i++) {
    ctx.strokeStyle = f.tone('#8a6238');
    ctx.fillStyle = iron;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    if (i % 3 === 0) {
      ctx.moveTo(x, z + 4.6);
      ctx.lineTo(x, z - 1.6);
      ctx.stroke();
      ctx.fillRect(x - 1.5, z + 3.2, 3, 1.8);
    } else if (i % 3 === 1) {
      ctx.strokeStyle = iron;
      ctx.moveTo(x - 0.4, z + 4.6);
      ctx.lineTo(x - 1.2, z - 1);
      ctx.moveTo(x + 0.4, z + 4.6);
      ctx.lineTo(x + 1.2, z - 1);
      ctx.stroke();
    } else {
      ctx.strokeStyle = iron;
      ctx.lineWidth = 1;
      ctx.arc(x, z + 1.6, 1.8, Math.PI * 0.85, Math.PI * 2.15, true);
      ctx.stroke();
    }
  }
}

/** A domed brick bread oven with a glowing mouth and a stack. */
export function ovenDome(site: Site, u: number, v: number, r: number): void {
  const { ctx, rand } = site;
  piece(site, u, v, r, r * 2.4, (x, y) => {
    const rx = r * 1.25;
    const base = r * 0.5;
    ctx.beginPath();
    ctx.moveTo(x - rx, y);
    ctx.lineTo(x - rx, y - base);
    ctx.ellipse(x, y - base, rx, r * 1.25, 0, Math.PI, 0);
    ctx.lineTo(x + rx, y);
    ctx.ellipse(x, y, rx, r * 0.55, 0, 0, Math.PI);
    ctx.fillStyle = linearGradient(ctx, x - rx, y - r * 1.5, x + rx, y, ['#d68a62', '#8a4a38']);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgba('#3a1a10', 0.45);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let k = 1; k < 5; k++) {
      ctx.ellipse(x, y - base, rx, r * 0.3 * k, 0, 0, Math.PI);
      ctx.moveTo(x + (k - 2.5) * rx * 0.45, y - r * 1.8);
      ctx.lineTo(x + (k - 2.5) * rx * 0.7, y + r * 0.4);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = '#2a1810';
    openingPath(ctx, 'round', x - r * 0.42, y - r * 0.28, r * 0.84, r * 0.75);
    ctx.fill();
    ctx.fillStyle = radialGradient(ctx, x, y + r * 0.1, 0, r * 0.7, [rgba('#ffb04a', 0.9), rgba('#ffb04a', 0)]);
    ctx.fillRect(x - r * 0.7, y - r * 0.5, r * 1.4, r);
    paintStack(ctx, x, y - r * 1.9, r);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = rgba('#ffffff', 0.12);
      ctx.fillRect(x - rx + rand.range(0, rx), y - rand.range(base, r * 1.6), 0.6, 0.6);
    }
  }, 0.3);
  queueSmoke(site, u, v, r * 2.7, 4, 2.6);
  site.mark(u, v, r * 2.7 + 16, 8, 3);
}

function paintStack(ctx: Ctx2D, x: number, y: number, r: number): void {
  shape(ctx, [[x - r * 0.3, y + r * 0.2], [x - r * 0.3, y - r * 0.5], [x + r * 0.3, y - r * 0.5], [x + r * 0.3, y + r * 0.2]], { fill: '#8a4a38', stroke: INK, width: 0.7 });
  shape(ctx, [[x - r * 0.4, y - r * 0.5], [x + r * 0.4, y - r * 0.5], [x + r * 0.4, y - r * 0.8], [x - r * 0.4, y - r * 0.8]], { fill: '#6d6a63', stroke: INK, width: 0.6 });
}

/** A glass wall: pale panes between white bars with leafy plants behind them. */
export const glasshouse: FaceSpec = {
  paint: (f) => {
    const { ctx, rand } = f;
    const x0 = 1.2;
    const x1 = f.len - 1.2;
    const z0 = 4.2;
    const z1 = f.h - 0.8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, z0, x1 - x0, z1 - z0);
    ctx.clip();
    ctx.fillStyle = linearGradient(ctx, 0, z1, 0, z0, [f.tone('#e6f7f0'), f.tone('#93c9b8')]);
    ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
    for (let x = x0 + 1.5; x < x1; x += 3.2) {
      const h = rand.range(3.5, (z1 - z0) * 0.85);
      ctx.fillStyle = f.tone(rand.pick(['#4f8f4a', '#6aa84f', '#3f7a46', '#7fb254']));
      ctx.beginPath();
      ctx.ellipse(x, z0 + h / 2, rand.range(1.3, 2.2), h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = rgba('#e6f7f0', 0.38);
    ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
    ctx.fillStyle = rgba('#ffffff', f.lit ? 0.4 : 0.2);
    ctx.beginPath();
    ctx.moveTo(x0, z0 + (z1 - z0) * 0.55);
    ctx.lineTo(x0 + (x1 - x0) * 0.45, z1);
    ctx.lineTo(x0 + (x1 - x0) * 0.7, z1);
    ctx.lineTo(x0, z0 + (z1 - z0) * 0.12);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = f.tone('#f4efe2');
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    const n = Math.max(2, Math.round((x1 - x0) / 5.5));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      ctx.moveTo(x, z0);
      ctx.lineTo(x, z1);
    }
    ctx.moveTo(x0, (z0 + z1) / 2);
    ctx.lineTo(x1, (z0 + z1) / 2);
    ctx.strokeRect(x0, z0, x1 - x0, z1 - z0);
    ctx.stroke();
    ctx.strokeStyle = rgba(INK, 0.55);
    ctx.lineWidth = 0.4;
    ctx.strokeRect(x0 - 0.4, z0 - 0.4, x1 - x0 + 0.8, z1 - z0 + 0.8);
  },
};
