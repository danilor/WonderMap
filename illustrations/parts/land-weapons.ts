import { rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import { WOOD } from './settle-geom';

/** Thickness of the ink outline on the battlefield props. */
export const OUTLINE = 0.9;
/** Colour of the shadow a prop casts on the churned earth. */
export const SHADOW = '#1d160c';
/** Blade steel; the lit side is lighter, the far side a cold grey. */
export const STEEL = '#a3adb5';
const BRASS = '#c5a04a';
const BRASS_DARK = '#7d5f26';
const LEATHER = '#4d3322';
const IRON = '#5b5148';
const SOIL = ['#6a5030', '#523b24'] as const;
const SHAFT = 2.3;
const SOCKET = 2.2;
const HEAD_LEN = 12;
/** How far into the length of a leaf blade its widest point lies (an exponent: smaller is nearer the base). */
const LEAF_BELLY = 0.72;
const LEAF_STEPS = 7;
const GUARD_HALF = 4.6;
const GUARD_THICK = 1.9;
const GRIP_LEN = 5.2;
const POMMEL_R = 1.9;
const BLADE_HALF = 1.7;
/** The shadow of something lying down falls to the lower right. */
const CAST: Vec2 = [1.3, 1.7];

/** Runs `paint` for something stuck in the ground: a contact shadow below it, a few clods of earth in front of its foot. */
export function planted(ctx: Ctx2D, x: number, y: number, paint: () => void): void {
  softBlob(ctx, x + 1.2, y + 0.5, 3.8, 1.4, SHADOW, 0.5);
  paint();
  ellipse(ctx, x - 1.7, y + 0.2, 1.6, 0.8, { fill: SOIL[0], stroke: rgba(INK, 0.5), width: 0.5 });
  ellipse(ctx, x + 1.6, y + 0.4, 1.3, 0.7, { fill: SOIL[1], stroke: rgba(INK, 0.5), width: 0.5 });
}

/** The thin shadow of a long thing lying on the ground between two points. */
export function lyingShadow(ctx: Ctx2D, a: Vec2, b: Vec2, width: number): void {
  line(ctx, [[a[0] + CAST[0], a[1] + CAST[1]], [b[0] + CAST[0], b[1] + CAST[1]]], rgba(SHADOW, 0.3), width);
}

/** The point `d` along a shaft planted (or lying) at `x`,`y` and leaning by `lean` radians from the vertical. */
export function alongShaft(x: number, y: number, lean: number, d: number): Vec2 {
  return [x + Math.sin(lean) * d, y - Math.cos(lean) * d];
}

/** Which side of a lying shaft the light falls on: the upper one, so the rotated "left" flips when it points left. */
function litSide(o: { lean?: number; lying?: boolean }): 1 | -1 {
  return o.lying && (o.lean ?? 0) < 0 ? 1 : -1;
}

/** A leaf-shaped blade standing on the origin and pointing up. */
function leafBlade(len: number, half: number): Vec2[] {
  const left: Vec2[] = [];
  for (let i = 0; i <= LEAF_STEPS; i++) {
    const t = i / LEAF_STEPS;
    left.push([-half * Math.sin(Math.PI * t ** LEAF_BELLY), -len * t]);
  }
  return [...left, ...left.slice(1, -1).reverse().map(([x, y]): Vec2 => [-x, y])];
}

export type SpearHead = 'leaf' | 'barbed';

/** A spearhead whose socket sits on the origin and whose point looks up. */
export function drawSpearHead(ctx: Ctx2D, kind: SpearHead, len = HEAD_LEN): void {
  const steel = shades(STEEL);
  const half = len * 0.2;
  const blade = leafBlade(len, half).map(([x, y]): Vec2 => [x, y - SOCKET]);
  const socket: Vec2[] = [[-1.1, 0.8], [-1, -SOCKET - 0.4], [1, -SOCKET - 0.4], [1.1, 0.8]];
  const barbs: Vec2[][] =
    kind === 'barbed' ? [-1, 1].map((s): Vec2[] => [[s * 0.8, -SOCKET - 0.2], [s * half * 1.6, -SOCKET + 1.3], [s * half * 1.05, -SOCKET - len * 0.36]]) : [];
  for (const p of [socket, ...barbs, blade]) shape(ctx, p, { fill: INK, stroke: INK, width: OUTLINE * 2 });
  shape(ctx, socket, { fill: IRON });
  for (const b of barbs) shape(ctx, b, { fill: steel.shade });
  shape(ctx, blade, { fill: linearGradient(ctx, -half, 0, half, 0, [[0, steel.highlight], [0.5, steel.light], [0.5, steel.shade], [1, steel.deep]]) });
  line(ctx, [[0, -SOCKET - 1], [0, -SOCKET - len * 0.8]], rgba(steel.deep, 0.55), 0.5);
}

/** A swallow-tailed streamer tied to a shaft at height `y` (in the shaft's own frame) and blown to the right. */
export function drawPennon(ctx: Ctx2D, color: string, y: number): void {
  const tones = shades(color);
  const tail: Vec2[] = [[0.8, y - 0.2], [4, y - 0.9], [8, y + 0.3], [11.4, y + 0.6], [8.4, y + 2.4], [11, y + 5], [6, y + 4.8], [3, y + 3.6], [0.8, y + 4]];
  shape(ctx, tail, { fill: linearGradient(ctx, 0, y, 11, y + 5, [tones.light, tones.base, tones.shade]), stroke: INK, width: 0.7 });
}

export interface SpearStyle {
  /** Where the butt meets the ground. */
  x: number;
  y: number;
  length: number;
  /** Radians from the vertical, positive leaning to the right. */
  lean?: number;
  /** Without a head the spear is a broken stump. */
  head?: SpearHead | 'snapped';
  /** Colour of a streamer tied below the head. */
  pennon?: string;
  wood?: string;
  /** Lying on the ground (the lean is then its direction) instead of planted in it. */
  lying?: boolean;
}

/** A spear or lance: an ash shaft with a steel head and an optional pennon. */
export function drawSpear(ctx: Ctx2D, o: SpearStyle): void {
  const lean = o.lean ?? 0;
  const wood = shades(o.wood ?? WOOD.base);
  const side = litSide(o);
  const paint = (): void => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(lean);
    line(ctx, [[0, 0], [0, -o.length]], INK, SHAFT + OUTLINE * 2);
    line(ctx, [[0, 0], [0, -o.length]], wood.base, SHAFT);
    line(ctx, [[side * SHAFT * 0.22, -1], [side * SHAFT * 0.22, -o.length + 1]], wood.highlight, SHAFT * 0.3);
    line(ctx, [[-side * SHAFT * 0.3, -1], [-side * SHAFT * 0.3, -o.length + 1]], wood.shade, SHAFT * 0.25);
    ctx.translate(0, -o.length);
    if (o.head === 'snapped') {
      const splinters: Vec2[] = [[-1.2, 0.4], [-0.9, -2.6], [-0.2, -0.8], [0.5, -3.4], [1.2, 0.4]];
      shape(ctx, splinters, { fill: wood.light, stroke: INK, width: OUTLINE });
    } else {
      drawSpearHead(ctx, o.head ?? 'leaf');
    }
    if (o.pennon && !o.lying) drawPennon(ctx, o.pennon, 3.4);
    ctx.restore();
  };
  if (o.lying) {
    lyingShadow(ctx, [o.x, o.y], alongShaft(o.x, o.y, lean, o.length), SHAFT + 1);
    paint();
  } else {
    planted(ctx, o.x, o.y, paint);
  }
}

export interface SwordStyle {
  /** Where the blade enters the ground, or the tip of a lying blade. */
  x: number;
  y: number;
  /** Visible length of the blade. */
  blade: number;
  lean?: number;
  /** Lying on the ground with its point showing, instead of planted hilt-up. */
  lying?: boolean;
}

/** How far above the ground the top of a planted sword's pommel is, to rest something on it. */
export function swordHeight(blade: number): number {
  return blade + GUARD_THICK + GRIP_LEN + POMMEL_R * 2 - 0.6;
}

/** A sword with a brass crossguard, a leather grip and a round pommel. */
export function drawSword(ctx: Ctx2D, o: SwordStyle): void {
  const lean = o.lean ?? 0;
  const steel = shades(STEEL);
  const side = litSide(o);
  const guardY = -o.blade;
  const gripTop = guardY - GUARD_THICK - GRIP_LEN;
  const pommelY = gripTop - POMMEL_R + 0.5;
  const blade: Vec2[] = o.lying
    ? [[-BLADE_HALF, guardY], [-BLADE_HALF * 0.9, -o.blade * 0.2], [0, 0.6], [BLADE_HALF * 0.9, -o.blade * 0.2], [BLADE_HALF, guardY]]
    : [[-BLADE_HALF * 0.85, 0.5], [-BLADE_HALF, guardY], [BLADE_HALF, guardY], [BLADE_HALF * 0.85, 0.5]];
  const guard: Vec2[] = [[-GUARD_HALF, guardY - GUARD_THICK], [GUARD_HALF, guardY - GUARD_THICK], [GUARD_HALF, guardY], [-GUARD_HALF, guardY]];
  const grip: Vec2[] = [[-1, gripTop], [1, gripTop], [1, guardY - GUARD_THICK], [-1, guardY - GUARD_THICK]];
  const paint = (): void => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(lean);
    for (const p of [blade, guard, grip]) shape(ctx, p, { fill: INK, stroke: INK, width: OUTLINE * 2 });
    dot(ctx, 0, pommelY, POMMEL_R + OUTLINE, INK);
    shape(ctx, blade, {
      fill: linearGradient(ctx, side * BLADE_HALF, 0, -side * BLADE_HALF, 0, [[0, steel.highlight], [0.5, steel.light], [0.5, steel.shade], [1, steel.deep]]),
    });
    line(ctx, [[0, guardY + 1.5], [0, -o.blade * 0.3]], rgba(steel.deep, 0.5), 0.5);
    shape(ctx, grip, { fill: LEATHER });
    for (let y = gripTop + 1.2; y < guardY - GUARD_THICK; y += 1.4) line(ctx, [[-1, y], [1, y - 0.5]], rgba(INK, 0.55), 0.45);
    shape(ctx, guard, { fill: linearGradient(ctx, 0, guardY - GUARD_THICK, 0, guardY, [BRASS, BRASS, BRASS_DARK]) });
    dot(ctx, 0, pommelY, POMMEL_R, linearGradient(ctx, -POMMEL_R, pommelY - POMMEL_R, POMMEL_R, pommelY + POMMEL_R, [BRASS, BRASS_DARK]));
    ctx.restore();
  };
  if (o.lying) {
    lyingShadow(ctx, [o.x, o.y], alongShaft(o.x, o.y, lean, o.blade), 2);
    paint();
  } else {
    planted(ctx, o.x, o.y, paint);
  }
}

export interface AxeStyle {
  /** Where the haft's butt touches the ground. */
  x: number;
  y: number;
  length: number;
  lean?: number;
  lying?: boolean;
}

/** A single-bitted axe with a crescent blade. */
export function drawAxe(ctx: Ctx2D, o: AxeStyle): void {
  const lean = o.lean ?? 0;
  const wood = shades(WOOD.base);
  const steel = shades(STEEL);
  const top = -o.length;
  const head: Vec2[] = [[0.9, top - 0.6], [4.6, top - 2.6], [6.1, top - 0.8], [6.7, top + 2], [6, top + 4.4], [4.4, top + 6], [0.9, top + 4.4]];
  const paint = (): void => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(lean);
    line(ctx, [[0, 0], [0, top]], INK, SHAFT + OUTLINE * 2);
    line(ctx, [[0, 0], [0, top]], wood.base, SHAFT);
    line(ctx, [[-0.5, -1], [-0.5, top + 1]], wood.highlight, 0.7);
    shape(ctx, head, { fill: INK, stroke: INK, width: OUTLINE * 2 });
    shape(ctx, head, { fill: linearGradient(ctx, 0.9, 0, 6.7, 0, [[0, steel.shade], [0.55, steel.light], [1, steel.highlight]]) });
    line(ctx, [[1.6, top + 0.8], [1.6, top + 3.6]], rgba(INK, 0.5), 0.6);
    ctx.restore();
  };
  if (o.lying) {
    lyingShadow(ctx, [o.x, o.y], alongShaft(o.x, o.y, lean, o.length), SHAFT + 1);
    paint();
  } else {
    planted(ctx, o.x, o.y, paint);
  }
}
