import { lighten, mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shades, shape, taper } from '../kit/draw';
import { clamp, lerp } from '../kit/math';
import { catmullRom, normals, ribbon } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { FOAM, foamStrip, ripple, wake, waterShadow } from './sea-fx';
import type { Pen } from './ship-parts';

/** Sea turtles from the side, floating at the surface: a domed shell of plates, a head on a long neck and a flipper paddling the water. */

export interface TurtleSkin {
  /** The plates, and the seams between them. */
  shell: string;
  seam: string;
  /** Head, neck and flippers, with their darker scales. */
  skin: string;
  scale: string;
  /** The horny beak. */
  beak: string;
}

export interface Dome {
  /** Middle of the shell on the water line. */
  x: number;
  wl: number;
  /** Half the width of the shell and its height above the water. */
  rx: number;
  ry: number;
}

export interface TurtleLook {
  dome: Dome;
  skin: TurtleSkin;
  /** `dx` is how far the head stands in front of the shell and `rise` how high above the water it is. */
  head?: { dx: number; rise: number; size?: number; tilt?: number; sleepy?: boolean };
  /** 0 keeps the front flipper below the water, 1 swings it out over the surface. */
  paddle?: number;
  /** Length of the wake trailing behind. */
  wake?: number;
  /** Painted over the plates, clipped to the shell. */
  onShell?: (d: Dome) => void;
  /** Painted on top of the shell, behind the head, and not clipped to it (things growing on the back). */
  onTop?: (d: Dome) => void;
}

const QUARTER = Math.PI / 2;
const DIM = rgba('#0a3552', 0.38);

/** A point on the shell: `phi` goes from -90° at the front to 90° at the back, `t` from 0 on the water line to 1 over the top. */
export function domePoint(d: Dome, phi: number, t: number): Vec2 {
  const p = clamp(phi, -QUARTER, QUARTER);
  const h = d.ry * Math.cos(p) ** 1.15 * (1 - 0.1 * Math.sin(p));
  return [d.x + Math.sin(p) * d.rx, d.wl - t * h];
}

/** The curve over the top of the shell, from the front to the back. */
function arc(d: Dome): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i <= 36; i++) out.push(domePoint(d, -QUARTER + (Math.PI * i) / 36, 1));
  return out;
}

/** A honeycomb laid out in angle and height, so the plates wrap round the dome. */
function plates(d: Dome): Vec2[][] {
  const coarse = d.rx < 20;
  const a = coarse ? 0.55 : 0.36;
  const b = coarse ? 0.3 : 0.17;
  const cols = Math.ceil((QUARTER + a) / (1.5 * a));
  const rows = Math.ceil(1.2 / (2 * b));
  const out: Vec2[][] = [];
  for (let j = -cols; j <= cols; j++) {
    const off = Math.abs(j) % 2 ? b : 0;
    for (let k = 0; k <= rows; k++) {
      const phi = j * 1.5 * a;
      const t = k * 2 * b + off;
      out.push(([[-a, 0], [-a / 2, b], [a / 2, b], [a, 0], [a / 2, -b], [-a / 2, -b]] as Vec2[]).map(([dp, dt]) => domePoint(d, phi + dp * 0.88, t + dt * 0.88)));
    }
  }
  return out;
}

function span(pts: readonly Vec2[]): [number, number, number, number] {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function paintShell(pen: Pen, look: TurtleLook): void {
  const { ctx, rand, ink, u } = pen;
  const d = look.dome;
  const top = arc(d);
  const outline: Vec2[] = [...top, [d.x + d.rx, d.wl + 2], [d.x - d.rx, d.wl + 2]];
  shape(ctx, outline, { fill: look.skin.seam });
  clipped(ctx, outline, () => {
    for (const pts of plates(d)) {
      const T = shades(mix(look.skin.shell, rand.chance(0.5) ? '#ffffff' : '#000000', rand.range(0.02, 0.14)));
      const [x0, y0, x1, y1] = span(pts);
      shape(ctx, pts, { fill: linearGradient(ctx, x0, y0, x1, y1, [T.light, T.base, T.shade]), stroke: T.shade, width: 0.7 * u, join: 'round' });
      line(ctx, [pts[0]!, pts[1]!, pts[2]!], rgba(T.highlight, 0.7), 0.9 * u);
      if (d.rx >= 20) {
        const mid: Vec2 = [(x0 + x1) / 2, (y0 + y1) / 2];
        shape(ctx, pts.map((p): Vec2 => [lerp(mid[0], p[0], 0.5), lerp(mid[1], p[1], 0.5)]), { stroke: rgba(T.deep, 0.32), width: 0.7 * u });
      }
    }
    // Light from the top left, shade down the back, and a curved sheen over the crown.
    shape(ctx, outline, { fill: linearGradient(ctx, d.x - d.rx * 0.7, d.wl - d.ry * 1.2, d.x + d.rx * 0.9, d.wl + 2, [[0, 'rgba(255,246,216,0.4)'], [0.45, 'rgba(255,246,216,0)'], [1, 'rgba(20,18,58,0.42)']]) });
    line(ctx, [domePoint(d, -0.95, 0.62), domePoint(d, -0.72, 0.86), domePoint(d, -0.36, 0.95)], 'rgba(255,255,255,0.5)', 1.5 * u, { smooth: true });
    look.onShell?.(d);
  });
  line(ctx, top, ink, 2.3 * u, { smooth: true });
}

/** A flipper reaches out over the water (`paddle` 1) or hangs below it (0). */
const RAISED: ReadonlyArray<Vec2> = [[0, 0], [-9, -7], [-21, -9], [-33, 1]];
const HANGING: ReadonlyArray<Vec2> = [[0, 0], [-7, 5], [-15, 10], [-23, 14]];

interface Flipper {
  path: Vec2[];
  poly: Vec2[];
}

/** A blade along `path`: narrow at the root, broadest a third of the way along, and rounded at the tip. */
function blade(path: readonly Vec2[], width: number): Flipper {
  const n = path.length - 1;
  const widths = path.map((_, i) => width * Math.sin(Math.PI * (0.06 + 0.9 * (i / n)) ** 0.8) ** 0.7 * (1 - 0.3 * (i / n)) + 0.8);
  return { path: path.slice(), poly: ribbon(path, widths) };
}

function flipper(root: Vec2, paddle: number, k: number, width: number): Flipper {
  return blade(catmullRom(RAISED.map((p, i) => [root[0] + lerp(HANGING[i]![0], p[0], paddle) * k, root[1] + lerp(HANGING[i]![1], p[1], paddle) * k] as Vec2), 8), width * k);
}

function paintFlipper(pen: Pen, f: Flipper, sk: TurtleSkin): void {
  const { ctx, ink, u } = pen;
  const T = shades(sk.skin);
  const [x0, y0, x1, y1] = span(f.poly);
  shape(ctx, f.poly, { fill: linearGradient(ctx, x0, y0, x1, y1, [T.light, T.base, T.shade]), stroke: ink, width: 1.9 * u, smooth: true });
  // A pale leading edge, which also sets the flipper apart from the neck, and a few scales across the blade.
  const edge = f.poly.slice(0, f.path.length);
  line(ctx, edge.slice(2, -3).map((p): Vec2 => [p[0] + 0.6, p[1] + 1.1]), rgba(lighten(sk.beak, 0.2), 0.9), 1.7 * u, { smooth: true });
  const nm = normals(f.path);
  for (const i of [0.3, 0.5, 0.7].map((q) => Math.round(q * (f.path.length - 1)))) {
    const p = f.path[i]!;
    const n = nm[i]!;
    line(ctx, [[p[0] + n[0] * 2.6, p[1] + n[1] * 2.6], [p[0] - n[1] * 0.8, p[1] + n[0] * 0.8], [p[0] - n[0] * 2.6, p[1] - n[1] * 2.6]], rgba(T.deep, 0.4), 0.8 * u, { smooth: true });
  }
  dot(ctx, f.path[Math.round(f.path.length * 0.38)]![0] + nm[Math.round(f.path.length * 0.38)]![0] * 3, f.path[Math.round(f.path.length * 0.38)]![1] + nm[Math.round(f.path.length * 0.38)]![1] * 3, 0.9, sk.beak);
}

function paintNeck(pen: Pen, sk: TurtleSkin, path: Vec2[], w0: number, w1: number): void {
  const { ctx, ink, u } = pen;
  const T = shades(sk.skin);
  const [x0, , x1] = span(path);
  taper(ctx, path, w0 + 2.6 * u, w1 + 2.6 * u, ink);
  taper(ctx, path, w0, w1, linearGradient(ctx, x0 - w0 / 2, 0, x1 + w0 / 2, 0, [T.light, T.base, T.shade]));
  const nm = normals(path);
  for (let i = 4; i < path.length - 4; i += 4) {
    const p = path[i]!;
    const n = nm[i]!;
    const hw = lerp(w0, w1, i / path.length) * 0.4;
    line(ctx, [[p[0] - n[0] * hw, p[1] - n[1] * hw], [p[0], p[1] + 1.3], [p[0] + n[0] * hw, p[1] + n[1] * hw]], rgba(T.deep, 0.42), 0.8 * u, { smooth: true });
  }
}

/** The head, looking left, drawn in its own units and scaled by `s`. */
function paintHead(pen: Pen, sk: TurtleSkin, x: number, y: number, s: number, tilt: number, sleepy: boolean): void {
  const { ctx, ink, u } = pen;
  const T = shades(sk.skin);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  const skull = catmullRom([[-10.5, 1.2], [-8.6, -2.6], [-4, -5.6], [2.4, -6.2], [8, -3.8], [9.4, 1.6], [5, 5.8], [-2, 5.6], [-7.6, 3.6]], 6, true);
  shape(ctx, skull, { fill: linearGradient(ctx, -8, -6, 8, 6, [T.light, T.base, T.shade]), stroke: ink, width: 2 * u });
  clipped(ctx, skull, () => {
    // The pale chin and the beak.
    shape(ctx, [[-9, 3.4], [-2, 5.6], [5, 5.8], [-1, 3.4]], { fill: rgba(lighten(sk.skin, 0.4), 0.7), smooth: true });
    shape(ctx, [[-11, 1.4], [-9.6, -2.2], [-6.2, -3.4], [-5.2, 0.4], [-8, 2]], { fill: sk.beak, smooth: true });
    for (const pts of [[[-1, -5.8], [3.4, -6.2], [5.4, -4], [1.4, -3]], [[4.4, -3.2], [8, -3.4], [9, 0.4], [5.6, -0.6]], [[-4.2, -4.8], [-1.6, -4.8], [-0.6, -3.4], [-3.4, -3.2]]] as Vec2[][]) {
      shape(ctx, pts, { fill: rgba(sk.scale, 0.5), stroke: rgba(T.deep, 0.5), width: 0.5 * u, smooth: true });
    }
    line(ctx, [[-7, -3.2], [-3.6, -5], [1, -5.6]], 'rgba(255,244,210,0.55)', 0.9 * u, { smooth: true });
  }, true);
  line(ctx, [[-10, 2.3], [-6.6, 3.7], [-2, 3.9], [1.4, 2.6]], ink, 1.2 * u, { smooth: true });
  dot(ctx, -8.2, -0.6, 0.6, ink);
  if (sleepy) {
    line(ctx, [[-5.2, -1.4], [-2.8, 0.1], [-0.4, -1.4]], ink, 1.4 * u, { smooth: true });
    line(ctx, [[-5.6, -2.8], [-2.8, -2.2], [0, -3]], rgba(T.deep, 0.7), 0.9 * u, { smooth: true });
  } else {
    ellipse(ctx, -2.8, -1.4, 2.1, 2.3, { fill: ink });
    dot(ctx, -3.5, -2.3, 0.8, '#ffffff');
  }
  ctx.restore();
}

/** One turtle floating with its shell on the water line `d.wl`. `w` and `h` are the size of the picture. */
export function drawTurtle(pen: Pen, w: number, h: number, look: TurtleLook): void {
  const { ctx, rand, ink } = pen;
  const d = look.dome;
  const sk = look.skin;
  const kk = clamp(d.rx / 38, 0.26, 1.5);
  const paddle = look.paddle ?? 0;
  const hd = look.head ?? { dx: 8, rise: d.ry + 4 };
  const hs = (hd.size ?? 1) * kk;
  const hx = d.x - d.rx * 0.97 - hd.dx * kk;
  const hy = d.wl - hd.rise;

  const root = domePoint(d, -0.62, 0.05);
  const near = flipper(root, paddle, kk, 12);
  const far = flipper([root[0] + 10 * kk, root[1]], paddle * 0.3, kk * 0.85, 9);
  const stern = domePoint(d, 1.1, 0.06);
  const hind = blade(catmullRom([stern, [stern[0] + 6 * kk, stern[1] + 4 * kk], [stern[0] + 14 * kk, stern[1] + 7 * kk]], 6), 8 * kk);

  waterShadow(ctx, d.x + d.rx * 0.05, d.wl + d.ry * 0.4 + 4, d.rx * 1.12, d.ry * 0.3 + 2, 0.2);

  // What is under the water is only a dim shape.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, d.wl, w, h - d.wl);
  ctx.clip();
  const dim = { fill: DIM, stroke: rgba(ink, 0.26), width: 1.6 };
  for (const f of [far, hind, near]) shape(ctx, f.poly, { ...dim, smooth: true });
  ellipse(ctx, d.x, d.wl, d.rx * 0.98, d.ry * 0.6, dim);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, d.wl);
  ctx.clip();
  const base = domePoint(d, -1.1, 0.25);
  const crown: Vec2 = [hx + 6 * hs, hy + 4 * hs];
  paintNeck(pen, sk, catmullRom([base, [lerp(base[0], crown[0], 0.5) - 3 * kk, lerp(base[1], crown[1], 0.55)], crown], 8), 18 * kk, 11.5 * hs);
  paintShell(pen, look);
  look.onTop?.(d);
  paintHead(pen, sk, hx, hy, hs, hd.tilt ?? 0.12, hd.sleepy ?? false);
  paintFlipper(pen, near, sk);
  ctx.restore();

  // Foam round the shell, and where the flipper dips in.
  const rr = Math.max(d.rx * 0.9, Math.min(d.rx + 10, (d.x - 3) / 1.42, (w - 3 - d.x) / 1.42));
  ripple(ctx, d.x, d.wl + 3, rr, 3 + d.ry * 0.2, { alpha: 0.32, rings: 2, width: 0.9 });
  ellipse(ctx, d.x, d.wl + 1, d.rx + 3, 3.2, { fill: rgba(FOAM, 0.32) });
  foamStrip(ctx, rand, d.x - d.rx - 1, d.x + d.rx + 1, d.wl - 0.8, { depth: 1.8 + d.ry * 0.07, alpha: 0.95, scallop: 3 + d.rx * 0.06 });
  const tip = near.path[near.path.length - 1]!;
  if (paddle > 0.4 && tip[1] > d.wl - 5) {
    ripple(ctx, tip[0], d.wl + 2, 10 * kk, 2.8 * kk, { alpha: 0.55, rings: 2 });
    foamStrip(ctx, rand, tip[0] - 5 * kk, tip[0] + 6 * kk, d.wl - 0.8, { depth: 2.6, alpha: 0.9, scallop: 3.4 });
  }
  if (look.wake) {
    ctx.save();
    ctx.translate(d.x + d.rx * 0.78, 0);
    ctx.scale(-1, 1);
    wake(ctx, rand, 0, d.wl - 1, look.wake, { alpha: 0.5 });
    ctx.restore();
  }
}
