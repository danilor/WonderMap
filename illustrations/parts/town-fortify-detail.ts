import { mix, rgba } from '../kit/colors';
import { linearGradient, radialGradient, shades } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import type { Stone } from './town-fortify';
import { INK } from './settle-geom';

/** Openings, flags and weathering for fortifications. Everything here paints in the frame of a face (y up = negative) or on the screen. */

export const IRON = '#3b342c';
export const TIMBER = { light: '#c9a06a', base: '#9a6f45', dark: '#6b4a2b' } as const;
export const CLOTH = { red: '#b8352b', blue: '#3f5f9e', gold: '#d7a73a', green: '#4a7a3c', purple: '#6c4a8c' } as const;
export const LEAVES = ['#4f7a3a', '#5f8c43', '#3f6b34', '#74a04f'] as const;

type PathLike = Pick<Path2D, 'moveTo' | 'lineTo' | 'arc' | 'quadraticCurveTo' | 'closePath'>;
export type ArchKind = 'round' | 'pointed' | 'flat';

/** Outline of an arched opening standing at height `y0` (default the ground): centered on `x`, `w` wide and `h` high. */
export function archPath(p: PathLike, x: number, w: number, h: number, kind: ArchKind = 'round', y0 = 0): void {
  const r = w / 2;
  p.moveTo(x - r, y0);
  if (kind === 'flat') {
    p.lineTo(x - r, y0 - h);
    p.lineTo(x + r, y0 - h);
  } else if (kind === 'pointed') {
    const apex = y0 - h;
    const spring = apex + r * 1.7;
    p.lineTo(x - r, spring);
    p.quadraticCurveTo(x - r, apex + r * 0.95, x, apex);
    p.quadraticCurveTo(x + r, apex + r * 0.95, x + r, spring);
  } else {
    p.lineTo(x - r, y0 - (h - r));
    p.arc(x, y0 - (h - r), r, Math.PI, 0, false);
  }
  p.lineTo(x + r, y0);
  p.closePath();
}

export interface OpeningOptions {
  stone: Stone;
  kind?: ArchKind;
  /** Width of the ring of arch stones; 0 gives a plain hole. */
  ring?: number;
  /** Painted inside the opening, clipped to it. */
  content: () => void;
}

/** A stone-framed opening: voussoir ring, dark depth and whatever fills it. */
export function archOpening(ctx: Ctx2D, x: number, w: number, h: number, o: OpeningOptions): void {
  const kind = o.kind ?? 'round';
  const ring = o.ring ?? 4;
  if (ring > 0) {
    const outer = new Path2D();
    archPath(outer, x, w + ring * 2, h + ring, kind);
    ctx.fillStyle = mix(o.stone.face, o.stone.highlight, 0.4);
    ctx.fill(outer);
    ctx.save();
    ctx.clip(outer);
    ctx.strokeStyle = rgba(o.stone.joint, 0.9);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    const r = w / 2;
    const cy = -(h - r);
    if (kind === 'round') {
      for (let i = 1; i < 9; i++) {
        const a = Math.PI + (i / 9) * Math.PI;
        ctx.moveTo(x + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * (r + ring + 1), cy + Math.sin(a) * (r + ring + 1));
      }
    }
    for (let z = 5; z < h - r; z += 7) {
      ctx.moveTo(x - r - ring, -z);
      ctx.lineTo(x - r, -z);
      ctx.moveTo(x + r, -z);
      ctx.lineTo(x + r + ring, -z);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke(outer);
  }
  const hole = new Path2D();
  archPath(hole, x, w, h, kind);
  ctx.fillStyle = linearGradient(ctx, 0, -h, 0, 0, [[0, '#120d09'], [1, '#2e2419']]);
  ctx.fill(hole);
  ctx.save();
  ctx.clip(hole);
  o.content();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke(hole);
}

export interface PassageOptions {
  doors: 'closed' | 'open' | 'none';
  portcullis: 'down' | 'up' | 'none';
  wood?: string;
}

/** Fill of a gate passage: planked double doors and/or a portcullis. Pass this as the `content` of an arched opening. */
export function passage(ctx: Ctx2D, x: number, w: number, h: number, o: PassageOptions): void {
  const wood = shades(o.wood ?? TIMBER.base);
  const left = x - w / 2;
  if (o.doors === 'closed') {
    for (let leaf = 0; leaf < 2; leaf++) {
      const x0 = left + (leaf * w) / 2;
      ctx.fillStyle = linearGradient(ctx, x0, 0, x0 + w / 2, 0, leaf ? [wood.base, wood.shade] : [wood.light, wood.base]);
      ctx.fillRect(x0, -h, w / 2, h);
    }
    ctx.strokeStyle = rgba(wood.deep, 0.75);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let px = left + 3.2; px < left + w; px += 3.6) {
      ctx.moveTo(px, -h);
      ctx.lineTo(px, 0);
    }
    ctx.stroke();
    ctx.strokeStyle = IRON;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (const z of [h * 0.2, h * 0.52, h * 0.8]) {
      ctx.moveTo(left, -z);
      ctx.lineTo(left + w, -z);
    }
    ctx.stroke();
    ctx.fillStyle = IRON;
    ctx.fillRect(x - 0.45, -h, 0.9, h);
    ctx.strokeStyle = '#d7c487';
    ctx.lineWidth = 0.8;
    for (const side of w >= 16 ? [-1, 1] : [1]) {
      ctx.beginPath();
      ctx.arc(x + side * (w >= 16 ? 2.6 : 2.4), -h * 0.4, w >= 16 ? 1.3 : 1, 0, TAU);
      ctx.stroke();
    }
  } else if (o.doors === 'open') {
    ctx.fillStyle = linearGradient(ctx, 0, -h, 0, 0, [[0, rgba('#e9b95a', 0)], [1, rgba('#e9b95a', 0.2)]]);
    ctx.fillRect(left, -h, w, h);
    for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? wood.light : wood.shade;
      ctx.fillRect(x + side * (w / 2 - 2), -h, 2, h);
      ctx.fillStyle = IRON;
      ctx.fillRect(x + side * (w / 2 - 2), -h * 0.3, 2, 1.2);
    }
  }
  if (o.portcullis === 'none') return;
  const reach = o.portcullis === 'down' ? h : h * 0.34;
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let px = left + 2; px < left + w; px += 4.2) {
    ctx.moveTo(px, -h);
    ctx.lineTo(px, -h + reach);
  }
  for (let z = h - 3; z > h - reach; z -= 6.5) {
    ctx.moveTo(left, -z);
    ctx.lineTo(left + w, -z);
  }
  ctx.stroke();
  ctx.fillStyle = IRON;
  for (let px = left + 2; px < left + w; px += 4.2) {
    ctx.beginPath();
    ctx.moveTo(px - 1.1, -h + reach);
    ctx.lineTo(px + 1.1, -h + reach);
    ctx.lineTo(px, -h + reach + 3);
    ctx.fill();
  }
}

/** An arrow loop: dark slot with a pale surround; `cross` adds the sideways arm of a crossbow loop. */
export function loop(ctx: Ctx2D, x: number, y: number, o: { w?: number; h?: number; stone: Stone; cross?: boolean }): void {
  const w = o.w ?? 2.6;
  const h = o.h ?? 12;
  ctx.fillStyle = mix(o.stone.face, o.stone.highlight, 0.45);
  ctx.fillRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
  ctx.fillStyle = '#1b140e';
  ctx.fillRect(x - w / 2, y - h, w, h);
  if (o.cross) ctx.fillRect(x - w * 1.8, y - h * 0.62, w * 3.6, w * 0.8);
  ctx.strokeStyle = rgba(INK, 0.9);
  ctx.lineWidth = 0.6;
  ctx.strokeRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
}

/** A small arched window with a warm lit pane and a mullion. */
export function windowAt(ctx: Ctx2D, x: number, y: number, o: { w?: number; h?: number; stone: Stone; glow?: string; dark?: boolean }): void {
  const w = o.w ?? 7;
  const h = o.h ?? 11;
  const frame = new Path2D();
  archPath(frame, x, w + 3, h + 1.5, 'round', y);
  ctx.fillStyle = mix(o.stone.face, o.stone.highlight, 0.45);
  ctx.fill(frame);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.stroke(frame);
  const pane = new Path2D();
  archPath(pane, x, w, h, 'round', y);
  ctx.fillStyle = o.dark
    ? linearGradient(ctx, 0, y - h, 0, y, [[0, '#120d09'], [1, '#2e2419']])
    : linearGradient(ctx, 0, y - h, 0, y, [[0, '#2b2118'], [0.4, o.glow ?? '#e9b95a'], [1, '#8a5a2a']]);
  ctx.fill(pane);
  ctx.strokeStyle = rgba(INK, 0.8);
  ctx.lineWidth = 0.6;
  ctx.stroke(pane);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x, y);
  ctx.moveTo(x - w / 2, y - h * 0.45);
  ctx.lineTo(x + w / 2, y - h * 0.45);
  ctx.stroke();
}

export type Emblem = 'stripe' | 'chevron' | 'disc' | 'cross' | 'none';

export interface BannerOptions {
  color: string;
  trim: string;
  emblem?: Emblem;
}

/** The plain charge of a banner or shield (no lettering) painted with the current fill; `yTop` is the top edge of the cloth. */
function charge(ctx: Ctx2D, emblem: Emblem | undefined, x: number, yTop: number, w: number, h: number): void {
  const cy = yTop + h * 0.4;
  if (emblem === 'stripe') ctx.fillRect(x - w * 0.14, yTop, w * 0.28, h);
  else if (emblem === 'cross') {
    ctx.fillRect(x - w * 0.12, yTop + h * 0.12, w * 0.24, h * 0.62);
    ctx.fillRect(x - w * 0.32, cy - w * 0.1, w * 0.64, w * 0.2);
  } else if (emblem === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, cy - w * 0.1);
    ctx.lineTo(x, cy + w * 0.4);
    ctx.lineTo(x + w / 2, cy - w * 0.1);
    ctx.lineTo(x + w / 2, cy + w * 0.2);
    ctx.lineTo(x, cy + w * 0.7);
    ctx.lineTo(x - w / 2, cy + w * 0.2);
    ctx.fill();
  } else if (emblem === 'disc') {
    ctx.beginPath();
    ctx.arc(x, cy, w * 0.26, 0, TAU);
    ctx.fill();
  }
}

/** A cloth banner hanging from a rod, with a swallow tail. Emblems are plain shapes: no lettering. */
export function hangingBanner(ctx: Ctx2D, x: number, yTop: number, w: number, h: number, o: BannerOptions): void {
  const cloth = shades(o.color);
  const tail = Math.min(h * 0.28, w * 0.55);
  const shape = new Path2D();
  shape.moveTo(x - w / 2, yTop);
  shape.lineTo(x + w / 2, yTop);
  shape.lineTo(x + w / 2, yTop + h);
  shape.lineTo(x, yTop + h - tail);
  shape.lineTo(x - w / 2, yTop + h);
  shape.closePath();
  ctx.fillStyle = linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [[0, cloth.light], [0.55, cloth.base], [1, cloth.shade]]);
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.fillStyle = o.trim;
  charge(ctx, o.emblem, x, yTop, w, h);
  ctx.fillStyle = rgba(cloth.deep, 0.22);
  ctx.fillRect(x + w * 0.18, yTop, w * 0.1, h);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';
  ctx.stroke(shape);
  ctx.strokeStyle = TIMBER.dark;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 2, yTop);
  ctx.lineTo(x + w / 2 + 2, yTop);
  ctx.stroke();
}

/** A heraldic shield fixed to a wall: a coloured field with one plain charge, in a gilt rim. `yTop` is the top edge. */
export function shield(ctx: Ctx2D, x: number, yTop: number, w: number, h: number, o: BannerOptions): void {
  const cloth = shades(o.color);
  const path = new Path2D();
  path.moveTo(x - w / 2, yTop);
  path.lineTo(x + w / 2, yTop);
  path.lineTo(x + w / 2, yTop + h * 0.5);
  path.quadraticCurveTo(x + w / 2, yTop + h * 0.86, x, yTop + h);
  path.quadraticCurveTo(x - w / 2, yTop + h * 0.86, x - w / 2, yTop + h * 0.5);
  path.closePath();
  ctx.fillStyle = linearGradient(ctx, x - w / 2, 0, x + w / 2, 0, [[0, cloth.light], [0.55, cloth.base], [1, cloth.shade]]);
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = o.trim;
  charge(ctx, o.emblem ?? 'chevron', x, yTop + 1, w, h - 1);
  ctx.restore();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = o.trim;
  ctx.lineWidth = 2.2;
  ctx.stroke(path);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.stroke(path);
}

/** A flag on a pole: `y` is where the pole stands, the pennant flies from the top towards `dir`. */
export function pennant(ctx: Ctx2D, x: number, y: number, len: number, color: string, dir: 1 | -1 = 1): void {
  const cloth = shades(color);
  const top = y - len;
  const L = Math.min(len * 0.62, 22);
  const H = L * 0.42;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, top);
  ctx.stroke();
  ctx.strokeStyle = TIMBER.light;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  const flag = new Path2D();
  flag.moveTo(x, top + 1);
  flag.quadraticCurveTo(x + dir * L * 0.45, top - 1.2, x + dir * L, top + 1.5);
  flag.lineTo(x + dir * L * 0.74, top + H * 0.55);
  flag.lineTo(x + dir * L, top + H);
  flag.quadraticCurveTo(x + dir * L * 0.45, top + H - 2.2, x, top + H + 1);
  flag.closePath();
  ctx.fillStyle = linearGradient(ctx, x, 0, x + dir * L, 0, [[0, cloth.light], [1, cloth.shade]]);
  ctx.fill(flag);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';
  ctx.stroke(flag);
  ctx.fillStyle = '#e0b64a';
  ctx.beginPath();
  ctx.arc(x, top - 0.6, 1.7, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.stroke();
}

/** Ivy climbing from the ground at (`x`, `y`) over a patch `w` wide and `h` high (y up = negative in a face frame). */
export function ivy(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, vines: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let v = 0; v < vines; v++) {
    let px = x + rand.range(0, w);
    let py = y;
    const reach = h * rand.range(0.45, 1);
    const stem = new Path2D();
    stem.moveTo(px, py);
    const leaves: Array<readonly [number, number, number]> = [];
    while (y - py < reach) {
      px += rand.range(-3.2, 3.2);
      py -= rand.range(3.5, 6);
      stem.lineTo(px, py);
      for (let i = rand.int(1, 3); i > 0; i--) leaves.push([px + rand.range(-4, 4), py + rand.range(-2.5, 2.5), rand.range(0, TAU)]);
    }
    ctx.strokeStyle = '#34452a';
    ctx.lineWidth = 0.9;
    ctx.stroke(stem);
    for (const [lx, ly, rot] of leaves) {
      ctx.fillStyle = rand.pick(LEAVES);
      ctx.beginPath();
      ctx.ellipse(lx, ly, 2.5, 1.6, rot, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba('#1f3318', 0.55);
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Soft green moss patches clinging to the stone. */
export function moss(ctx: Ctx2D, rand: Rng, x: number, y: number, w: number, h: number, count: number): void {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const mx = x + rand.range(0, w);
    const my = y - rand.range(0, h);
    ctx.fillStyle = rgba(rand.chance(0.5) ? '#6c8a3e' : '#4f7a3a', rand.range(0.28, 0.5));
    ctx.beginPath();
    ctx.ellipse(mx, my, rand.range(2.5, 6), rand.range(1.4, 3), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** A jagged crack running down from (`x`, `y`). */
export function crack(ctx: Ctx2D, rand: Rng, x: number, y: number, len: number, stone: Stone): void {
  const pts: Vec2[] = [[x, y]];
  for (let d = 0; d < len; d += rand.range(3, 6)) {
    const [px, py] = pts[pts.length - 1]!;
    pts.push([px + rand.range(-2.4, 2.4), py + rand.range(3, 6)]);
  }
  ctx.strokeStyle = rgba(stone.deep, 0.8);
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
}

/** Rain streaks running down a wall from the top edge at `y` (face frame: y up is negative). */
export function stains(ctx: Ctx2D, rand: Rng, x0: number, x1: number, y: number, count: number, stone: Stone): void {
  for (let i = 0; i < count; i++) {
    const x = rand.range(x0, x1);
    const len = rand.range(10, 26);
    const w = rand.range(1.6, 4);
    ctx.fillStyle = linearGradient(ctx, 0, y, 0, y + len, [[0, rgba(stone.deep, 0.2)], [1, rgba(stone.deep, 0)]]);
    ctx.fillRect(x, y, w, len);
  }
}

/** A wall torch: an iron bracket holding a burning brand, with a warm glow on the stone. (`x`, `y`) is where the bracket meets the wall. */
export function torch(ctx: Ctx2D, x: number, y: number): void {
  ctx.fillStyle = radialGradient(ctx, x, y - 11, 0, 12, [[0, rgba('#ffd27a', 0.55)], [1, rgba('#ffd27a', 0)]]);
  ctx.fillRect(x - 12, y - 23, 24, 24);
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 4);
  ctx.moveTo(x - 2.6, y - 4);
  ctx.lineTo(x + 2.6, y - 4);
  ctx.stroke();
  ctx.fillStyle = TIMBER.dark;
  ctx.fillRect(x - 1.1, y - 11, 2.2, 7.5);
  const flame = (k: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.quadraticCurveTo(x - 3.8 * k, y - 14, x, y - 10 - 10 * k);
    ctx.quadraticCurveTo(x + 3.8 * k, y - 14, x, y - 10);
    ctx.fill();
  };
  flame(1, '#e9772b');
  flame(0.62, '#ffd45a');
}
