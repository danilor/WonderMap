import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, tuft } from './settle-geom';
import type { Iso } from './settle-geom';
import { barnDoors, cornerBoards, eaveShade, plankDoor, windowAt } from './town-farm';
import type { WallStyle } from './town-farm';
import { barrel, sack, tool } from './town-farm-props';
import type { ToolKind } from './town-farm-props';
import { monoShape } from './town-farm-roof';
import type { RoofStyle } from './town-farm-roof';
import { boxShadow, fitted, paintHall, softPoly } from './town-farm-shell';
import { chopBlock, wateringCan, wheelbarrow, woodpile } from './town-farm-yard';
import type { Load } from './town-farm-yard';

/** A lean-to tool shed with its tools, firewood and a barrow in the yard. */
export type ShedItem =
  | readonly ['logs', number, number, number, number]
  | readonly ['barrow', number, number, Load, 1 | -1]
  | readonly ['block', number, number]
  | readonly ['barrel', number, number]
  | readonly ['sacks', number, number]
  | readonly ['can', number, number]
  | readonly ['tool', number, number, ToolKind, number];

export interface ShedSpec {
  a: number;
  b: number;
  h: number;
  rise: number;
  wall: WallStyle;
  roof: RoofStyle;
  trim: string;
  wood: string;
  front: 'open' | 'doors' | 'door';
  ground: string;
  /** Colour of the barrow and the watering can. */
  paint: string;
  items: readonly ShedItem[];
}

function place(ctx: Ctx2D, iso: Iso, it: ShedItem, s: ShedSpec, rand: Rng): void {
  const [x, y] = iso(it[1], it[2]);
  switch (it[0]) {
    case 'logs':
      woodpile(ctx, iso, it[1], it[2], it[4], it[3], rand);
      break;
    case 'barrow':
      wheelbarrow(ctx, x, y, 0.85, it[4], it[3], s.paint);
      break;
    case 'block':
      chopBlock(ctx, x, y, 4.6, 5.6);
      break;
    case 'barrel':
      barrel(ctx, x, y, 4.2, 8.4, s.wood);
      break;
    case 'sacks':
      sack(ctx, x, y, 7);
      sack(ctx, x + 5.8, y + 1.2, 6.2, '#b9a778');
      break;
    case 'can':
      wateringCan(ctx, x, y, 0.8, s.paint);
      break;
    case 'tool':
      tool(ctx, it[3], x, y, 17, it[4]);
      break;
  }
}

/** The dark inside of an open shed with a shelf and tools hanging on the back wall. */
function interior(ctx: Ctx2D, s: ShedSpec): void {
  const x0 = 6.4;
  const x1 = s.a - 2.6;
  const oh = s.h - 1.4;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, 0, x1 - x0, oh);
  ctx.clip();
  ctx.fillStyle = linearGradient(ctx, x0, 0, x1, 0, ['#150f0a', '#3b2b1d']);
  ctx.fillRect(x0, 0, x1 - x0, oh);
  ctx.strokeStyle = rgba('#000000', 0.35);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let x = x0 + 2.6; x < x1; x += 2.6) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, oh);
  }
  ctx.stroke();
  line(ctx, [[x0 + 5, oh * 0.5], [x1, oh * 0.5]], '#6b4a2b', 1.1);
  for (const [i, fx] of [0.48, 0.66, 0.84].entries()) {
    ellipse(ctx, x0 + (x1 - x0) * fx, oh * 0.5 + 1.6, 1.2, 1.5, { fill: i === 1 ? '#7d848a' : '#a8553a', stroke: INK, width: 0.4 });
  }
  const kinds: ToolKind[] = ['spade', 'rake', 'scythe'];
  for (const [i, k] of kinds.entries()) tool(ctx, k, x0 + 3.6 + i * 3.4, oh - 1.2, oh - 3.6, 0);
  ctx.restore();
  ctx.strokeStyle = s.trim;
  ctx.lineWidth = 1.7;
  ctx.strokeRect(x0 - 0.6, 0, x1 - x0 + 1.2, oh + 0.6);
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.55;
  ctx.strokeRect(x0 - 1.4, 0, x1 - x0 + 2.8, oh + 1.4);
}

function front(ctx: Ctx2D, s: ShedSpec): void {
  const { a, h } = s;
  cornerBoards(ctx, a, h, s.trim, 1.4);
  eaveShade(ctx, a, h, 4);
  if (s.front === 'open') {
    interior(ctx, s);
  } else if (s.front === 'doors') {
    barnDoors(ctx, 3.2, a - 6.4, h - 1.6, s.wood, s.trim);
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(a / 2 - 1, h * 0.38, 2, 2.4);
  } else {
    ctx.fillStyle = s.trim;
    ctx.fillRect(2.4, 0, 9.8, h - 1);
    plankDoor(ctx, 3.4, 0, 7.8, h - 2.4, s.wood);
    windowAt(ctx, a - 11.5, h * 0.36, 7, h * 0.34, { trim: s.trim, shutter: s.wood });
  }
}

export function drawShed(ctx: Ctx2D, w: number, h: number, rand: Rng, s: ShedSpec): void {
  const { a, b } = s;
  const top = s.h + s.rise + 3;
  const iso = fitted(w, h, [[-9, -14, 0], [a + 8, -14, 0], [a + 8, b, 0], [-9, b, 0], [0, b, top], [a, b, top], [a, 0, top]], { dy: 1 });
  softPoly(ctx, [iso(-6, -12), iso(a + 7, -12), iso(a + 7, 3), iso(-6, 3)], 0.5, s.ground);
  boxShadow(ctx, iso, 0, 0, a, b, s.h + s.rise * 0.5, 0.32);
  paintHall(ctx, iso, {
    u: 0,
    v: 0,
    a,
    b,
    h: s.h,
    axis: 'v',
    roof: monoShape(a, s.h, s.rise, 2.4, true),
    roofStyle: s.roof,
    oh: 2.4,
    left: s.wall,
    right: s.wall,
    leftDetail: () => {
      cornerBoards(ctx, b, s.h, s.trim, 1.4);
      eaveShade(ctx, b, s.h, 4);
    },
    rightDetail: () => front(ctx, s),
  }, rand);
  const yard = [...s.items].sort((p, q) => q[1] + q[2] - (p[1] + p[2]));
  for (const item of yard) place(ctx, iso, item, s, rand);
  for (const [u, v] of [[a + 6, -4], [-8, -3], [a * 0.4, -13]] as const) {
    const [x, y] = iso(u, v);
    tuft(ctx, x, y, 4, '#6f8f45', rand);
  }
}
