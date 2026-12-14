import { rgba } from '../kit/colors';
import { groundShadow, linearGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, tuft } from './settle-geom';
import { STONES } from './town-fortify';
import { hipRoof } from './town-fortify-box';
import { IRON, hangingBanner, ivy, torch } from './town-fortify-detail';
import type { RoofPattern } from './town-fortify-round';
import { beam, darkWood, log, palisade, rail, type Wood } from './town-fortify-wood';

/** A double palisade gate between two posts, seen from the front like the stone wall. */

const POST = 22;
const LEAF = 18;
const LEAF_H = 36;
const EAVES = 52;

export interface WoodGateOptions {
  x: number;
  y: number;
  rand: Rng;
  wood: Wood;
  /** `ajar` opens the right-hand leaf only. */
  leaves: 'closed' | 'ajar' | 'open';
  roof: { color: string; pattern?: RoofPattern; ridge?: number };
  brace?: boolean;
  torch?: boolean;
  lantern?: boolean;
  banner?: string;
  ivy?: boolean;
}

function lantern(ctx: Ctx2D, x: number, y: number): void {
  ctx.fillStyle = linearGradient(ctx, x, y + 6, x, y + 18, [[0, rgba('#ffd27a', 0.5)], [1, rgba('#ffd27a', 0)]]);
  ctx.fillRect(x - 10, y + 2, 20, 18);
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 4);
  ctx.stroke();
  ctx.fillStyle = IRON;
  ctx.fillRect(x - 2.6, y + 3.6, 5.2, 1.6);
  ctx.fillStyle = '#ffd45a';
  ctx.fillRect(x - 2, y + 5.2, 4, 5.6);
  ctx.fillStyle = IRON;
  ctx.fillRect(x - 2.6, y + 10.8, 5.2, 1.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.strokeRect(x - 2, y + 5.2, 4, 5.6);
}

/** One gate leaf hinged at (hx, y); `dir` points to the middle of the gate, `swing` is the opening angle in radians (0 = closed). */
function leaf(ctx: Ctx2D, hx: number, y: number, dir: 1 | -1, swing: number, wood: Wood, brace: boolean): void {
  const lit: Wood = dir > 0 ? wood : { light: wood.dark, base: wood.base, dark: wood.light };
  const strap = new Path2D();
  ctx.save();
  ctx.transform(dir * Math.cos(swing), -0.5 * Math.sin(swing), 0, 1, hx, y);
  const n = 4;
  const w = LEAF / n;
  for (let i = 0; i < n; i++) log(ctx, (i + 0.5) * w, 0, -LEAF_H, w + 0.3, lit, { tip: 0 });
  rail(ctx, 0, LEAF, -7, 3.2, lit);
  rail(ctx, 0, LEAF, -28, 3.2, lit);
  if (brace) beam(ctx, 1.5, -8.5, LEAF - 1.5, -26.5, 3, lit);
  for (const z of [7, 28]) {
    strap.moveTo(0, -z - 1.1);
    strap.lineTo(LEAF * 0.72, -z - 1.1);
    strap.lineTo(LEAF * 0.72 + 2.4, -z);
    strap.lineTo(LEAF * 0.72, -z + 1.1);
    strap.lineTo(0, -z + 1.1);
    strap.closePath();
  }
  ctx.fillStyle = IRON;
  ctx.fill(strap);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.stroke(strap);
  ctx.beginPath();
  ctx.arc(LEAF - 3.2, -17, 1.9, 0, TAU);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = IRON;
  ctx.stroke();
  ctx.restore();
}

export function woodGate(ctx: Ctx2D, o: WoodGateOptions): void {
  const { x, y, rand, wood } = o;
  const dark = darkWood(wood);
  const open = o.leaves !== 'closed';

  groundShadow(ctx, x + 6, y + 1.5, 44, 6.5, 0.34);
  palisade(ctx, 2, x - POST - 3, y, 34, wood, rand, { tip: 5, jitter: 3, rails: [8, 22], w: 5.2 });
  palisade(ctx, x + POST + 3, 88, y, 34, wood, rand, { tip: 5, jitter: 3, rails: [8, 22], w: 5.2 });

  ctx.fillStyle = linearGradient(ctx, 0, y - LEAF_H, 0, y, [[0, '#1f1710'], [1, '#4b3826']]);
  ctx.fillRect(x - POST + 4, y - LEAF_H, (POST - 4) * 2, LEAF_H);
  if (open) {
    ctx.fillStyle = rgba('#8a6a43', 0.55);
    ctx.beginPath();
    ctx.ellipse(x, y - 0.5, POST - 4, 3.2, 0, 0, TAU);
    ctx.fill();
  }
  const swing = (side: -1 | 1) => (o.leaves === 'open' ? 1.38 : o.leaves === 'ajar' && side > 0 ? 0.92 : 0);
  leaf(ctx, x - POST + 4, y, 1, swing(-1), wood, !!o.brace);
  leaf(ctx, x + POST - 4, y, -1, swing(1), wood, !!o.brace);

  rail(ctx, x - POST, x + POST, y - LEAF_H - 3, 6.4, wood);
  rail(ctx, x - POST, x + POST, y - EAVES + 4, 3.6, dark);
  ctx.fillStyle = linearGradient(ctx, 0, y - LEAF_H - 6, 0, y - LEAF_H + 4, [[0, rgba('#1d160c', 0)], [1, rgba('#1d160c', 0.42)]]);
  ctx.fillRect(x - POST + 4, y - LEAF_H, (POST - 4) * 2, 4);

  for (const s of [-1, 1]) {
    log(ctx, x + s * POST, y - 2, y - EAVES - 1, 8.4, wood, { tip: 0 });
    ctx.fillStyle = linearGradient(ctx, x + s * POST - 5.5, 0, x + s * POST + 5.5, 0, [STONES.grey.highlight, STONES.grey.face, STONES.grey.shade]);
    ctx.fillRect(x + s * POST - 5.5, y - 3.5, 11, 5.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + s * POST - 5.5, y - 3.5, 11, 5.5);
  }

  if (o.ivy) ivy(ctx, rand, x - POST - 6, y, 9, EAVES - 4, 3);
  if (o.banner) hangingBanner(ctx, x + POST + 7, y - EAVES + 8, 9, 26, { color: o.banner, trim: '#d7a73a', emblem: 'chevron' });
  if (o.torch) torch(ctx, x - POST, y - 20);
  if (o.lantern) lantern(ctx, x, y - EAVES + 6);

  ctx.fillStyle = linearGradient(ctx, 0, y - EAVES, 0, y - EAVES + 8, [[0, rgba('#1d160c', 0.32)], [1, rgba('#1d160c', 0)]]);
  ctx.fillRect(x - POST - 4, y - EAVES, POST * 2 + 8, 8);
  hipRoof(ctx, {
    x0: x - POST - 8,
    x1: x + POST + 8,
    y: y - EAVES,
    depth: 9,
    h: 12,
    color: o.roof.color,
    pattern: o.roof.pattern ?? 'shingle',
    ridge: o.roof.ridge ?? 24,
  });
  for (const dx of [-1.1, 1.05]) tuft(ctx, x + dx * (POST + 6), y + rand.range(1, 3), rand.range(4.5, 6), '#5f8c43', rand);
}
