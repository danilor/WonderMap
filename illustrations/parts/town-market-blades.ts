import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient, radialGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import type { Iso } from './settle-geom';
import { contact } from './town-market-items';

export const STEEL = '#aab3bd';
export const GOLD = '#d9a63c';
const HAFT = '#9a6b3e';

const bladeFill = (ctx: Ctx2D, w: number, steel: string) => {
  const t = shades(steel);
  return linearGradient(ctx, -w, 0, w, 0, [t.highlight, t.light, t.base, t.shade]);
};

/* ------------------------------------------------------------------------------------ */
/* Standing weapons: `(x, y)` is the foot, `lean` tilts them in radians                  */
/* ------------------------------------------------------------------------------------ */

function upright(ctx: Ctx2D, x: number, y: number, lean: number, fn: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  fn();
  ctx.restore();
}

/** A sword standing blade up with its pommel on `(x, y)`. */
export function sword(ctx: Ctx2D, x: number, y: number, len: number, lean = 0, grip = '#5a3a25'): void {
  upright(ctx, x, y - 5.6, lean, () => {
    shape(ctx, [[-1.3, 0], [1.3, 0], [1.2, -len * 0.9], [0, -len], [-1.2, -len * 0.9]], { fill: bladeFill(ctx, 1.4, STEEL), stroke: INK, width: 0.8, smooth: false });
    line(ctx, [[0, -2], [0, -len * 0.78]], rgba(shades(STEEL).deep, 0.6), 0.5);
    line(ctx, [[-2.8, 0.2], [2.8, 0.2]], INK, 2.2);
    line(ctx, [[-2.8, 0.2], [2.8, 0.2]], GOLD, 1.1);
    line(ctx, [[0, 0.4], [0, 4.2]], INK, 2);
    line(ctx, [[0, 0.4], [0, 4.2]], grip, 1.1);
    ellipse(ctx, 0, 4.8, 1.3, 1.3, { fill: GOLD, stroke: INK, width: 0.6 });
  });
}

/** An axe on a long haft; `double` adds a second blade. */
export function axe(ctx: Ctx2D, x: number, y: number, len: number, lean = 0, double = false): void {
  upright(ctx, x, y, lean, () => {
    line(ctx, [[0, 0], [0, -len]], INK, 2.3);
    line(ctx, [[0, 0], [0, -len]], HAFT, 1.2);
    for (const s of double ? [1, -1] : [1]) {
      shape(ctx, [[s * 0.6, -len + 1.4], [s * 3.4, -len - 0.8], [s * 5, -len + 0.4], [s * 4.5, -len + 4.4], [s * 3, -len + 5.6], [s * 0.6, -len + 4.4]], {
        fill: bladeFill(ctx, 4, STEEL),
        stroke: INK,
        width: 0.8,
        smooth: false,
      });
      line(ctx, [[s * 4.7, -len + 0.8], [s * 4.3, -len + 4.2]], rgba('#ffffff', 0.7), 0.5);
    }
    ellipse(ctx, 0, -len + 3, 1, 1, { fill: GOLD });
  });
}

export function spear(ctx: Ctx2D, x: number, y: number, len: number, lean = 0): void {
  upright(ctx, x, y, lean, () => {
    line(ctx, [[0, 0], [0, -len]], INK, 2);
    line(ctx, [[0, 0], [0, -len]], HAFT, 1);
    shape(ctx, [[0, -len - 6], [2.1, -len - 2], [0, -len + 0.8], [-2.1, -len - 2]], { fill: bladeFill(ctx, 2, STEEL), stroke: INK, width: 0.8, smooth: false });
    line(ctx, [[0, -len - 4.5], [0, -len - 1]], rgba('#ffffff', 0.6), 0.45);
    line(ctx, [[0, -len + 1], [0.6, -len + 4.5]], '#b8382e', 1.1);
  });
}

function spikedBall(ctx: Ctx2D, x: number, y: number, r: number): void {
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2;
    line(ctx, [[x + Math.cos(ang) * r * 0.8, y + Math.sin(ang) * r * 0.8], [x + Math.cos(ang) * r * 1.5, y + Math.sin(ang) * r * 1.5]], INK, 1.2);
  }
  ellipse(ctx, x, y, r, r, { fill: radialGradient(ctx, x, y, 0, r * 1.2, [[0, '#f4f1e8'], [0.5, STEEL], [1, '#69727c']], x - r * 0.35, y - r * 0.4), stroke: INK, width: 0.8 });
}

export function mace(ctx: Ctx2D, x: number, y: number, len: number, lean = 0): void {
  upright(ctx, x, y, lean, () => {
    line(ctx, [[0, 0], [0, -len]], INK, 2.3);
    line(ctx, [[0, 0], [0, -len]], '#6b4a30', 1.2);
    spikedBall(ctx, 0, -len - 2.4, 2.9);
  });
}

export function bow(ctx: Ctx2D, x: number, y: number, h: number, lean = 0): void {
  upright(ctx, x, y, lean, () => {
    for (const [w, c] of [[2.6, INK], [1.4, '#a8744a']] as const) {
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(h * 0.5, -h / 2, 0, 0);
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    line(ctx, [[0, -h], [0, 0]], '#efe5c4', 0.5);
  });
}

export function quiver(ctx: Ctx2D, x: number, y: number, h: number): void {
  contact(ctx, x, y, 3);
  for (const [dx, tilt] of [[-1.2, -0.25], [0.2, 0.05], [1.4, 0.3]] as const) {
    line(ctx, [[x + dx, y - h * 0.5], [x + dx + tilt * h * 0.5, y - h - 3]], INK, 1.3);
    line(ctx, [[x + dx, y - h * 0.5], [x + dx + tilt * h * 0.5, y - h - 3]], '#a8744a', 0.6);
    line(ctx, [[x + dx + tilt * h * 0.38, y - h - 0.5], [x + dx + tilt * h * 0.5, y - h - 3]], '#b8382e', 1.6);
  }
  shape(ctx, [[x - 2.6, y - h * 0.55], [x + 2.6, y - h * 0.55], [x + 2.2, y], [x - 2.2, y]], { fill: '#7a4a2a', stroke: INK, width: 0.9, smooth: false });
  line(ctx, [[x - 2.4, y - h * 0.38], [x + 2.4, y - h * 0.38]], GOLD, 0.7);
}

export type HelmetStyle = 'cap' | 'plume' | 'horns' | 'crest';

/** A helmet sitting on `(x, y)`, `r` is its radius. */
export function helmet(ctx: Ctx2D, x: number, y: number, r: number, style: HelmetStyle, trim = '#b8382e'): void {
  const t = shades(STEEL);
  contact(ctx, x, y + 0.6, r * 1.05);
  if (style === 'horns') {
    for (const s of [-1, 1]) {
      shape(ctx, [[x + s * r * 0.9, y - r * 0.85], [x + s * r * 1.9, y - r * 1.3], [x + s * r * 2.1, y - r * 2.1], [x + s * r * 1.55, y - r * 1.5], [x + s * r * 0.7, y - r * 1.2]], { fill: '#efe5c4', stroke: INK, width: 0.7 });
    }
  }
  if (style === 'crest') shape(ctx, [[x - r * 0.15, y - r * 1.1], [x + r * 0.15, y - r * 1.1], [x + r * 0.85, y - r * 0.2], [x - r * 0.85, y - r * 0.2]], { fill: trim, stroke: INK, width: 0.7, smooth: false });
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.bezierCurveTo(x - r, y - r * 1.55, x + r, y - r * 1.55, x + r, y);
  ctx.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [t.highlight, t.light, t.base, t.shade]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  line(ctx, [[x - r * 0.95, y - r * 0.2], [x, y + r * 0.34], [x + r * 0.95, y - r * 0.2]], rgba(t.deep, 0.8), 0.8, { smooth: true });
  line(ctx, [[x, y + r * 0.34], [x, y + r * 0.9]], INK, 1.8);
  line(ctx, [[x, y + r * 0.34], [x, y + r * 0.9]], t.light, 0.9);
  line(ctx, [[x - r * 0.55, y - r * 0.95], [x - r * 0.8, y - r * 0.4]], rgba('#ffffff', 0.7), 0.8);
  if (style === 'plume') {
    shape(ctx, [[x, y - r * 1.1], [x + r * 0.7, y - r * 2.2], [x + r * 1.7, y - r * 1.9], [x + r * 1.3, y - r * 0.9]], { fill: trim, stroke: INK, width: 0.7, smooth: true });
  }
}

/* ------------------------------------------------------------------------------------ */
/* Weapons lying flat on a counter                                                      */
/* ------------------------------------------------------------------------------------ */

/** Maps (distance along the weapon, offset across it) to the screen; `ang` turns it away from the long axis of the counter. */
export type Laid = (s: number, w: number) => Vec2;

export function laid(q: Iso, u: number, v: number, ang: number, z = 0.8): Laid {
  const dir: Vec2 = [Math.sin(ang), Math.cos(ang)];
  const nrm: Vec2 = [Math.cos(ang), -Math.sin(ang)];
  return (s, w) => q(u + dir[0] * s + nrm[0] * w, v + dir[1] * s + nrm[1] * w, z);
}

export function swordLying(ctx: Ctx2D, pt: Laid, len: number, grip = '#5a3a25'): void {
  const t = shades(STEEL);
  shape(ctx, [pt(3, -1.3), pt(3, 1.3), pt(len * 0.92, 1.2), pt(len, 0), pt(len * 0.92, -1.2)], { fill: t.light, stroke: INK, width: 0.8, smooth: false });
  line(ctx, [pt(3.5, 0.2), pt(len * 0.86, 0.15)], rgba('#ffffff', 0.75), 0.5);
  line(ctx, [pt(3.5, -0.9), pt(len * 0.86, -0.85)], rgba(t.deep, 0.55), 0.5);
  line(ctx, [pt(3, -2.8), pt(3, 2.8)], INK, 2.2);
  line(ctx, [pt(3, -2.8), pt(3, 2.8)], GOLD, 1.1);
  line(ctx, [pt(0.2, 0), pt(3, 0)], INK, 2);
  line(ctx, [pt(0.2, 0), pt(3, 0)], grip, 1.1);
  const [px, py] = pt(-0.6, 0);
  ellipse(ctx, px, py, 1.3, 1.3, { fill: GOLD, stroke: INK, width: 0.6 });
}

export function axeLying(ctx: Ctx2D, pt: Laid, len: number, double = false): void {
  line(ctx, [pt(0, 0), pt(len, 0)], INK, 2.3);
  line(ctx, [pt(0, 0), pt(len, 0)], HAFT, 1.2);
  const t = shades(STEEL);
  for (const s of double ? [1, -1] : [1]) {
    shape(ctx, [pt(len - 3.4, s * 0.6), pt(len - 2.2, s * 3.8), pt(len - 0.2, s * 5.2), pt(len + 1, s * 4.4), pt(len + 0.8, s * 0.8)], { fill: t.light, stroke: INK, width: 0.8, smooth: false });
    line(ctx, [pt(len - 1.6, s * 4.4), pt(len + 0.4, s * 4.2)], rgba('#ffffff', 0.8), 0.5);
  }
}

export function maceLying(ctx: Ctx2D, pt: Laid, len: number): void {
  line(ctx, [pt(0, 0), pt(len, 0)], INK, 2.3);
  line(ctx, [pt(0, 0), pt(len, 0)], '#6b4a30', 1.2);
  const [x, y] = pt(len + 1.8, 0);
  spikedBall(ctx, x, y, 2.9);
}

export function bowLying(ctx: Ctx2D, pt: Laid, len: number, bulge = 3): void {
  const arc = Array.from({ length: 9 }, (_, i): Vec2 => pt((i / 8) * len, Math.sin((i / 8) * Math.PI) * bulge));
  line(ctx, arc, INK, 2.5, { smooth: true });
  line(ctx, arc, '#a8744a', 1.3, { smooth: true });
  line(ctx, [pt(0, 0), pt(len, 0)], '#efe5c4', 0.5);
}
