import { rgba } from '../kit/colors';
import { groundShadow, linearGradient } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, tuft } from './settle-geom';
import { FRONT, STONES, onFace, wallRun, type Stone } from './town-fortify';
import { hipRoof } from './town-fortify-box';
import { CLOTH, hangingBanner, ivy, pennant, torch } from './town-fortify-detail';
import type { RoofPattern } from './town-fortify-round';
import { faceMarks, type Mark } from './town-fortify-towers';
import { beam, bell, darkWood, ladder, log, palisade, plankDeck, plankWall, rail, type Wood } from './town-fortify-wood';

/** Palisade watchtowers on posts, seen from the front like the stone wall. */

const FLOOR = 44;
const HEAD = 28;
const HALF = 21;
const WIDE = 29;
const DEPTH_PX = 11;

export interface WoodTowerOptions {
  /** Middle of the tower on the ground. */
  x: number;
  y: number;
  rand: Rng;
  wood: Wood;
  body: 'palisade' | 'rails' | 'cabin';
  roof: { color: string; pattern?: RoofPattern; ridge?: number; ball?: string; pennant?: string };
  /** A stone footing the platform stands on instead of open posts. */
  plinth?: { stone: Stone; marks?: readonly Mark[] };
  ladder?: 'left' | 'right';
  bell?: boolean;
  banner?: string;
  torch?: boolean;
  ivy?: boolean;
}

function footing(ctx: Ctx2D, x: number, y: number): void {
  const stone = STONES.dark;
  ctx.fillStyle = linearGradient(ctx, x - 4.5, 0, x + 4.5, 0, [stone.highlight, stone.face, stone.shade]);
  ctx.fillRect(x - 4.5, y - 3, 9, 4.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(x - 4.5, y - 3, 9, 4.5);
}

function cabinDetails(ctx: Ctx2D, x: number, yTop: number, wood: Wood, left: boolean): void {
  const dark = darkWood(wood);
  const wx = x + (left ? -11 : 11);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(wx - 4.5, yTop + 5, 9, 9);
  ctx.strokeStyle = wood.light;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(wx - 4.5, yTop + 5, 9, 9);
  ctx.strokeStyle = dark.base;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(wx - 4, yTop + 5.5);
  ctx.lineTo(wx + 4, yTop + 13.5);
  ctx.moveTo(wx + 4, yTop + 5.5);
  ctx.lineTo(wx - 4, yTop + 13.5);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(wx - 5.2, yTop + 4.3, 10.4, 10.4);
  const dx = x + (left ? 11 : -11);
  ctx.fillStyle = linearGradient(ctx, dx - 4.5, 0, dx + 4.5, 0, [dark.light, dark.base]);
  ctx.beginPath();
  ctx.moveTo(dx - 4.5, yTop + 24);
  ctx.lineTo(dx - 4.5, yTop + 9);
  ctx.quadraticCurveTo(dx, yTop + 4, dx + 4.5, yTop + 9);
  ctx.lineTo(dx + 4.5, yTop + 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.strokeStyle = rgba(INK, 0.5);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(dx, yTop + 6);
  ctx.lineTo(dx, yTop + 24);
  ctx.stroke();
  ctx.fillStyle = '#d9b44a';
  ctx.beginPath();
  ctx.arc(dx + 2, yTop + 16, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

/** Draws a watchtower of timber on posts; the stone variant stands on a plinth. */
export function woodTower(ctx: Ctx2D, o: WoodTowerOptions): void {
  const { x, y, rand, wood } = o;
  const plinth = o.plinth ? 38 : 0;
  const yf = y - FLOOR;
  const yb = yf - DEPTH_PX;
  const ye = yf - HEAD;
  const ladderX = x + (o.ladder === 'right' ? 1 : -1) * 12;
  const gap: [number, number] | undefined = o.ladder ? [ladderX - 5.5, ladderX + 5.5] : undefined;
  const dark = darkWood(wood);

  groundShadow(ctx, x + 6, y + 1, 31, 6.5, 0.34);

  if (o.body !== 'cabin') {
    ctx.fillStyle = linearGradient(ctx, 0, ye - 4, 0, yb, [[0, rgba('#1d160c', 0.92)], [1, rgba('#4b3826', 0.78)]]);
    ctx.fillRect(x - WIDE + 3, ye - 4, WIDE * 2 - 6, yb - ye + 4);
    palisade(ctx, x - WIDE + 3, x + WIDE - 3, yb, 11, dark, rand, { tip: 3.4, w: 4.6, jitter: 1.6, rails: [4] });
  }

  if (plinth) {
    const st = o.plinth!.stone;
    const marks = o.plinth!.marks ?? [];
    wallRun(ctx, x - HALF, x + HALF, {
      stone: st,
      rand,
      y,
      height: plinth,
      open: false,
      merlons: false,
      walk: false,
      overlay: () => faceMarks(ctx, HALF, 0, st, rand, marks, 'stone'),
    });
    onFace(ctx, [x - HALF, y], FRONT, () => faceMarks(ctx, HALF, 0, st, rand, marks, 'front'));
  } else {
    const under = linearGradient(ctx, 0, yf + 5, 0, y, [[0, rgba('#1d160c', 0.55)], [1, rgba('#1d160c', 0.08)]]);
    ctx.fillStyle = under;
    ctx.fillRect(x - HALF, yf + 5, HALF * 2, y - yf - 5);
    beam(ctx, x - HALF + 2, y - 6, x + HALF - 2, yf + 9, 3.2, dark);
    beam(ctx, x + HALF - 2, y - 6, x - HALF + 2, yf + 9, 3.2, wood);
    rail(ctx, x - HALF, x + HALF, yf + (y - yf) * 0.5, 3.4, wood);
  }

  plankDeck(ctx, x - WIDE, x + WIDE, yf, DEPTH_PX, wood, rand);
  rail(ctx, x - WIDE, x + WIDE, yf + 3, 6, wood);
  ctx.fillStyle = dark.base;
  for (let jx = x - WIDE + 4; jx < x + WIDE - 3; jx += 8) {
    ctx.fillRect(jx, yf + 6, 3, 2.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.strokeRect(jx, yf + 6, 3, 2.4);
  }
  if (plinth) {
    ctx.fillStyle = linearGradient(ctx, 0, yf + 6, 0, yf + 15, [[0, rgba('#1d160c', 0.4)], [1, rgba('#1d160c', 0)]]);
    ctx.fillRect(x - HALF, yf + 6, HALF * 2, 9);
  }

  if (o.body === 'palisade') palisade(ctx, x - WIDE + 1, x + WIDE - 1, yf, 13, wood, rand, { tip: 4.2, rails: [4.5, 9], gap, w: 5.2 });
  else if (o.body === 'rails') {
    const fence = (a: number, b: number) => {
      if (b - a < 1) return;
      rail(ctx, a, b, yf - 4.5, 2.4, wood);
      rail(ctx, a, b, yf - 9.5, 2.4, wood);
    };
    if (gap) {
      fence(x - WIDE + 1, gap[0]);
      fence(gap[1], x + WIDE - 1);
    } else fence(x - WIDE + 1, x + WIDE - 1);
    for (let px = x - WIDE + 3; px < x + WIDE - 2; px += 12.6) {
      if (!gap || px < gap[0] - 1 || px > gap[1] + 1) log(ctx, px, yf, yf - 12.5, 3.2, wood, { tip: 0 });
    }
  } else {
    plankWall(ctx, x - 25, x + 25, yf - 4, HEAD - 4, wood, rand, 5.6);
    cabinDetails(ctx, x, ye, wood, o.ladder === 'right');
  }

  if (o.bell && o.body !== 'cabin') bell(ctx, x, ye + 0.5, 0.9);

  const postTop = ye - 1;
  const bottom = plinth ? yf : y - 2.5;
  for (const s of [-1, 1]) {
    log(ctx, x + s * HALF, bottom, postTop, 6.4, wood, { tip: 0 });
    if (!plinth) footing(ctx, x + s * HALF, y);
  }
  if (!plinth) {
    ctx.fillStyle = linearGradient(ctx, 0, ye + 4, 0, ye + 12, [[0, rgba('#1d160c', 0.3)], [1, rgba('#1d160c', 0)]]);
    ctx.fillRect(x - HALF + 3, ye + 4, HALF * 2 - 6, 8);
  }

  if (o.ladder) ladder(ctx, ladderX, y + 1, FLOOR + 9, 8, wood);

  if (o.ivy) ivy(ctx, rand, x - HALF - 2, y, 4, FLOOR + 16, 3);
  if (o.banner) {
    hangingBanner(ctx, x + (o.ladder === 'right' ? -10 : 10), yf + 9, 10, plinth ? 22 : 26, { color: o.banner, trim: CLOTH.gold, emblem: 'chevron' });
  }
  if (o.torch) torch(ctx, plinth ? x + HALF - 5 : x + HALF, plinth ? y - 20 : yf + 24);

  const apex = hipRoof(ctx, {
    x0: x - WIDE - 3,
    x1: x + WIDE + 3,
    y: ye,
    depth: DEPTH_PX + 2,
    h: 24,
    color: o.roof.color,
    pattern: o.roof.pattern ?? 'shingle',
    ridge: o.roof.ridge,
    ball: o.roof.ball,
  });
  if (o.roof.pennant) pennant(ctx, apex[0], apex[1] + 2, 11, o.roof.pennant, 1);
  for (const dx of [-0.8, 0.9]) tuft(ctx, x + dx * (HALF + 5), y + rand.range(1, 3), rand.range(4.5, 6), '#5f8c43', rand);
}
