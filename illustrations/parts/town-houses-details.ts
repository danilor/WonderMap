import { mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, shape } from '../kit/draw';
import type { Ctx2D, Rng } from '../kit/types';
import { INK, inPlane } from './town-houses-geom';
import type { Wall } from './town-houses-geom';

/** Windows, doors, shutters and flower boxes, painted on a wall in its own local frame. */

export type GlassKind = 'day' | 'lamp' | 'dark' | 'mixed';

export interface WindowStyle {
  kind?: 'cross' | 'lattice' | 'plain';
  frame?: string;
  glass?: GlassKind;
  shutters?: string;
  /** Flower colours of the box under `f` windows. */
  box?: readonly string[];
  w?: number;
  h?: number;
  /** Stone sill and lintel. */
  stone?: string;
}

export interface DoorStyle {
  color: string;
  frame?: string;
  kind?: 'plank' | 'arch' | 'half';
  w?: number;
  h?: number;
  step?: boolean;
  /** Colour of a small canopy over the door. */
  hood?: string;
}

/**
 * Openings of one face. `bays` lists the storeys from the top down, separated by `/`, one character per bay:
 * `w` window, `f` window with a flower box, `p` window with shutters, `a` arched window, `s` small window,
 * `o` round window, `d` door, `D` double door, `b` barn door, `h` hay hatch, `.` solid wall.
 */
export interface FaceSpec {
  bays?: string;
  win?: WindowStyle;
  door?: DoorStyle;
  /** Opening in the gable triangle above the wall. */
  gable?: 'round' | 'small' | 'hatch' | 'vent';
  /** Height of the foot (plinth) that the openings should clear. */
  foot?: number;
  /** Timber bays of the face; defaults to the widest storey. */
  cells?: number;
  /** Relative heights of the storeys, top first (equal by default). */
  split?: readonly number[];
}

export const FLOWERS = ['#d9475a', '#f2c94c', '#ece6f2', '#c277d1', '#f08a4b'] as const;

interface Ink {
  lit: boolean;
  rand: Rng;
}

const dim = (c: string, lit: boolean): string => (lit ? c : mix(c, '#2a2244', 0.22));

function archPath(ctx: Ctx2D, x: number, y: number, w: number, h: number): void {
  const r = Math.max(0.1, w / 2);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + h - r);
  ctx.arc(x + r, y + h - r, r, Math.PI, 0, true);
  ctx.lineTo(x + w, y);
  ctx.closePath();
}

function rectPath(ctx: Ctx2D, x: number, y: number, w: number, h: number): void {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
}

function glass(ctx: Ctx2D, x: number, y: number, w: number, h: number, kind: Exclude<GlassKind, 'mixed'>, lit: boolean, arch: boolean): void {
  if (kind === 'lamp') {
    ctx.fillStyle = rgba('#ffcf70', lit ? 0.16 : 0.13);
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w * 0.95, h * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const stops: Record<typeof kind, [string, string]> = {
    day: lit ? ['#c4d9de', '#7fa1b2'] : ['#8ea9b8', '#566f84'],
    lamp: ['#ffe7a0', '#e8993c'],
    dark: ['#3b4658', '#222a38'],
  };
  const g = linearGradient(ctx, x, y + h, x + w, y, stops[kind]);
  if (arch) archPath(ctx, x, y, w, h);
  else rectPath(ctx, x, y, w, h);
  ctx.fillStyle = g;
  ctx.fill();
  if (kind === 'day') {
    ctx.fillStyle = rgba('#ffffff', 0.35);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y + h * 0.95);
    ctx.lineTo(x + w * 0.5, y + h * 0.95);
    ctx.lineTo(x + w * 0.85, y + h * 0.2);
    ctx.lineTo(x + w * 0.5, y + h * 0.2);
    ctx.closePath();
    ctx.fill();
  }
}

function flowerBox(ctx: Ctx2D, x: number, y: number, w: number, colors: readonly string[], ink: Ink): void {
  const { rand, lit } = ink;
  for (let i = 0; i < 5; i++) {
    const px = x + w * (0.08 + 0.84 * (i / 4)) + rand.range(-0.6, 0.6);
    ellipse(ctx, px, y + 3.1, 1.9, 1.7, { fill: dim(i % 2 ? '#4f7a36' : '#3f6a30', lit) });
  }
  shape(ctx, [[x, y], [x + w, y], [x + w - 0.6, y + 2.5], [x + 0.6, y + 2.5]], { fill: dim('#8a5f3a', lit), stroke: INK, width: 0.6 });
  const pts = Math.max(4, Math.round(w / 1.6));
  for (let i = 0; i < pts; i++) {
    const px = x + 1 + ((w - 2) * i) / (pts - 1);
    ctx.fillStyle = dim(colors[i % colors.length]!, lit);
    ctx.fillRect(px - 0.55, y + 3.5 + rand.range(-0.4, 1.6), 1.2, 1.2);
  }
}

function shutter(ctx: Ctx2D, x: number, y: number, w: number, h: number, color: string, ink: Ink): void {
  rectPath(ctx, x, y, w, h);
  ctx.fillStyle = dim(color, ink.lit);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.55;
  ctx.stroke();
  ctx.strokeStyle = rgba('#1c1410', 0.4);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  for (let sy = y + 1.5; sy < y + h - 0.5; sy += 1.6) {
    ctx.moveTo(x + 0.3, sy);
    ctx.lineTo(x + w - 0.3, sy);
  }
  ctx.stroke();
}

interface WinOpts {
  arch?: boolean;
  box?: boolean;
  shutters?: boolean;
  plain?: boolean;
}

function windowAt(ctx: Ctx2D, cx: number, cy: number, w: number, h: number, st: WindowStyle, ink: Ink, o: WinOpts): void {
  const { lit, rand } = ink;
  const frame = dim(st.frame ?? '#efe6d2', lit);
  const stone = dim(st.stone ?? '#cfc6b0', lit);
  const kind = st.glass === 'mixed' || !st.glass ? (rand.chance(0.38) ? 'lamp' : 'day') : st.glass;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const sh = st.shutters && !o.plain ? st.shutters : o.shutters ? '#4f6f58' : undefined;
  if (sh) {
    shutter(ctx, x - w * 0.5 - 0.6, y - 0.4, w * 0.5, h + 0.8, sh, ink);
    shutter(ctx, x + w + 0.6, y - 0.4, w * 0.5, h + 0.8, sh, ink);
  }
  if (o.arch) archPath(ctx, x - 1, y - 1, w + 2, h + 2);
  else rectPath(ctx, x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  glass(ctx, x, y, w, h, kind, lit, !!o.arch);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  const style = o.plain ? 'plain' : (st.kind ?? 'cross');
  if (style === 'cross') {
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, y + h);
    ctx.moveTo(x, y + h * 0.5);
    ctx.lineTo(x + w, y + h * 0.5);
  } else if (style === 'lattice') {
    ctx.lineWidth = 0.5;
    for (let k = -3; k <= 3; k++) {
      ctx.moveTo(cx + (k * w) / 3.4 - h / 3.2, y);
      ctx.lineTo(cx + (k * w) / 3.4 + h / 3.2, y + h);
      ctx.moveTo(cx + (k * w) / 3.4 + h / 3.2, y);
      ctx.lineTo(cx + (k * w) / 3.4 - h / 3.2, y + h);
    }
  }
  ctx.save();
  if (o.arch) archPath(ctx, x, y, w, h);
  else rectPath(ctx, x, y, w, h);
  ctx.clip();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = stone;
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.5;
  if (!o.box && !o.plain) {
    ctx.fillRect(x - 1.6, y - 2.1, w + 3.2, 1.2);
    ctx.strokeRect(x - 1.6, y - 2.1, w + 3.2, 1.2);
  }
  if (o.box) flowerBox(ctx, x - 1.2, y - 3.1, w + 2.4, st.box ?? FLOWERS, ink);
}

function doorAt(ctx: Ctx2D, cx: number, w: number, h: number, st: DoorStyle, ink: Ink, double: boolean): void {
  const { lit, rand } = ink;
  const x = cx - w / 2;
  const wood = dim(st.color, lit);
  const frame = dim(st.frame ?? '#5a4332', lit);
  const arch = st.kind === 'arch';
  if (st.step !== false) {
    shape(ctx, [[x - 2.4, -1.7], [x + w + 2.4, -1.7], [x + w + 2.4, 0.2], [x - 2.4, 0.2]], { fill: dim('#bdb5a2', lit), stroke: rgba(INK, 0.85), width: 0.6 });
  }
  if (arch) archPath(ctx, x - 1.2, 0, w + 2.4, h + 1.2);
  else rectPath(ctx, x - 1.2, 0, w + 2.4, h + 1.2);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  if (arch) archPath(ctx, x, 0, w, h);
  else rectPath(ctx, x, 0, w, h);
  ctx.fillStyle = linearGradient(ctx, x, 0, x + w, 0, [mix(wood, '#ffffff', lit ? 0.08 : 0), wood, mix(wood, '#1c1410', 0.25)]);
  ctx.fill();
  ctx.save();
  if (arch) archPath(ctx, x, 0, w, h);
  else rectPath(ctx, x, 0, w, h);
  ctx.clip();
  ctx.strokeStyle = rgba('#1c1410', 0.55);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  const planks = double ? 6 : 3;
  for (let i = 1; i < planks; i++) {
    ctx.moveTo(x + (w * i) / planks, 0);
    ctx.lineTo(x + (w * i) / planks, h);
  }
  if (double) {
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
  }
  ctx.stroke();
  if (st.kind === 'half') {
    ctx.fillStyle = '#17110c';
    ctx.fillRect(x, h * 0.5, w, h * 0.5);
    ctx.fillStyle = frame;
    ctx.fillRect(x, h * 0.5 - 0.9, w, 1.1);
  } else {
    ctx.fillStyle = rgba('#1c1410', 0.75);
    for (const y of [h * 0.22, h * 0.72]) ctx.fillRect(x, y, w * 0.55, 0.9);
  }
  ctx.restore();
  ctx.fillStyle = dim('#d9c27a', lit);
  ctx.fillRect(x + w * (double ? 0.38 : 0.74), h * 0.42 + rand.range(-0.3, 0.3), 0.9, 0.9);
  if (st.hood) {
    const hx = x - 3;
    shape(ctx, [[hx, h + 1.4], [x + w + 3, h + 1.4], [x + w + 1.4, h + 4.6], [x - 1.4, h + 4.6]], { fill: dim(st.hood, lit), stroke: rgba(INK, 0.9), width: 0.7 });
    ctx.strokeStyle = rgba(INK, 0.85);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - 1.2, h + 1.4);
    ctx.lineTo(x - 1.2, h - 2.4);
    ctx.moveTo(x + w + 1.2, h + 1.4);
    ctx.lineTo(x + w + 1.2, h - 2.4);
    ctx.stroke();
  }
}

function barnDoor(ctx: Ctx2D, cx: number, w: number, h: number, st: DoorStyle, ink: Ink): void {
  const x = cx - w / 2;
  const wood = dim(st.color, ink.lit);
  rectPath(ctx, x - 1, 0, w + 2, h + 1);
  ctx.fillStyle = dim(st.frame ?? '#4a3526', ink.lit);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.fillStyle = wood;
  ctx.fillRect(x, 0, w, h);
  ctx.strokeStyle = rgba('#1c1410', 0.6);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let px = x + 3; px < x + w; px += 3) {
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
  }
  ctx.moveTo(x + w / 2, 0);
  ctx.lineTo(x + w / 2, h);
  ctx.stroke();
  ctx.strokeStyle = dim(st.frame ?? '#4a3526', ink.lit);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (const [a, b] of [[0, 0], [w / 2, 0]] as const) {
    ctx.moveTo(x + a + 0.6, 0.6);
    ctx.lineTo(x + a + w / 2 - 0.6, h - 0.6);
    ctx.moveTo(x + a + 0.6, h - 0.6 + b);
    ctx.lineTo(x + a + w / 2 - 0.6, 0.6);
  }
  ctx.stroke();
}

function hatchAt(ctx: Ctx2D, cx: number, cy: number, w: number, h: number, ink: Ink): void {
  const x = cx - w / 2;
  const y = cy - h / 2;
  rectPath(ctx, x - 0.8, y - 0.8, w + 1.6, h + 1.6);
  ctx.fillStyle = dim('#4a3526', ink.lit);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.fillStyle = '#1b130c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = dim('#c9a85a', ink.lit);
  for (let i = 0; i < 4; i++) ctx.fillRect(x + ink.rand.range(0.4, w - 3), y + h - 1.3 - ink.rand.range(0, 1.2), 2.4, 0.7);
}

function roundAt(ctx: Ctx2D, cx: number, cy: number, r: number, st: WindowStyle, ink: Ink): void {
  const frame = dim(st.frame ?? '#efe6d2', ink.lit);
  ellipse(ctx, cx, cy, r + 1, r + 1, { fill: frame, stroke: rgba(INK, 0.9), width: 0.6 });
  const kind = st.glass === 'lamp' || (st.glass === 'mixed' && ink.rand.chance(0.4)) ? 'lamp' : st.glass === 'dark' ? 'dark' : 'day';
  const g = linearGradient(ctx, cx - r, cy + r, cx + r, cy - r, kind === 'lamp' ? ['#ffe7a0', '#e8993c'] : kind === 'dark' ? ['#3b4658', '#222a38'] : ink.lit ? ['#c4d9de', '#7fa1b2'] : ['#8ea9b8', '#566f84']);
  ellipse(ctx, cx, cy, r, r, { fill: g });
  ctx.strokeStyle = frame;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
}

/** Paints the windows and doors of a face. `top` is the height of the gable apex above the wall top (0 = no gable). */
export function paintOpenings(ctx: Ctx2D, wall: Wall, face: FaceSpec, rand: Rng, top = 0): void {
  const ink: Ink = { lit: wall.lit, rand };
  const rows = (face.bays ?? '').split('/');
  const foot = face.foot ?? 0;
  const weights = rows.map((_, i) => face.split?.[i] ?? 1);
  const unit = (wall.h - foot) / weights.reduce((s, x) => s + x, 0);
  const win = face.win ?? {};
  const door = face.door ?? { color: '#7a5535' };
  inPlane(ctx, wall.plane, () => {
    rows.forEach((row, ri) => {
      const rowH = unit * weights[ri]!;
      const base = foot + unit * weights.slice(ri + 1).reduce((s, x) => s + x, 0);
      const cw = wall.len / Math.max(1, row.length);
      [...row].forEach((ch, i) => {
        const cx = (i + 0.5) * cw;
        const ww = Math.min(win.w ?? 7.4, cw - 3.6);
        const wh = win.h ?? Math.max(6, Math.min(rowH * 0.44, 13));
        const wy = base + rowH * 0.56;
        if (ch === 'w' || ch === 'f' || ch === 'p' || ch === 'a') {
          windowAt(ctx, cx, wy, ww, wh, win, ink, { arch: ch === 'a', box: ch === 'f', shutters: ch === 'p' });
        } else if (ch === 's') {
          windowAt(ctx, cx, wy + 1, Math.min(5.2, cw - 3), 5.6, win, ink, { plain: true });
        } else if (ch === 'o') {
          roundAt(ctx, cx, wy, Math.min(4.4, cw / 2 - 1.5), win, ink);
        } else if (ch === 'd' || ch === 'D') {
          const dw = Math.min(door.w ?? (ch === 'D' ? 15 : 9.6), cw - 2.5);
          ctx.save();
          ctx.translate(0, base);
          doorAt(ctx, cx, dw, door.h ?? Math.min(rowH * 0.84, 25), door, ink, ch === 'D');
          ctx.restore();
        } else if (ch === 'b') {
          ctx.save();
          ctx.translate(0, base);
          barnDoor(ctx, cx, Math.min(door.w ?? 22, cw - 3), door.h ?? Math.min(rowH * 0.88, 26), door, ink);
          ctx.restore();
        } else if (ch === 'h') {
          hatchAt(ctx, cx, base + rowH * 0.58, 8, 8.5, ink);
        }
      });
    });
    if (face.gable && top > 5) {
      const cx = wall.len / 2;
      const cy = wall.h + top * 0.42;
      if (face.gable === 'round') roundAt(ctx, cx, cy, Math.min(3.6, top * 0.22), win, ink);
      else if (face.gable === 'small') windowAt(ctx, cx, cy, 5, 6, win, ink, { plain: true });
      else if (face.gable === 'hatch') hatchAt(ctx, cx, cy, 7, 7.5, ink);
      else {
        ctx.fillStyle = '#1b130c';
        for (let k = -1; k <= 1; k++) ctx.fillRect(cx + k * 2.6 - 0.7, cy - 3.2, 1.4, 6.4);
      }
    }
  });
}
