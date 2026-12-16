import { rgba } from '../kit/colors';
import { clipped, dot, line, linearGradient, shades, shape, taper } from '../kit/draw';
import { DEG } from '../kit/math';
import { catmullRom } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { placer } from './place';
import type { Place } from './place';
import { foamBlob, foamStrip, ripple, splashBurst, wake, waterShadow } from './sea-fx';
import type { Pen } from './ship-parts';

/** Sharks: a fin cutting the surface over a dim shape, a hammerhead's shadow and a great white leaping out of the sea. */

export interface SharkSkin {
  back: string;
  belly: string;
  fin: string;
}

const DIM = rgba('#0a3552', 0.38);

const edge = (pts: Vec2[], n = 6): Vec2[] => catmullRom(pts, n);

// Every outline here is in the shark's own units: facing left, x along the body, y down.
const BODY =  catmullRom([[0, 7.6], [2.4, 4.6], [7, 1.8], [14, -0.2], [22, -1.9], [32, -3.3], [42, -3.6], [52, -2.3], [62, 0.2], [72, 3], [80, 5.2], [87, 7.2], [87, 9.8], [78, 12.4], [68, 14.8], [58, 17.6], [46, 20.4], [34, 21.4], [22, 20.2], [12, 17.4], [5, 13.8], [1.2, 10.6]], 5, true);
const DORSAL: Vec2[] = [...edge([[32, -2.8], [37, -11], [43, -19], [48.5, -25]]), ...edge([[48.5, -25], [49.5, -15], [52.5, -7.5], [57, -1.5]]).slice(1), [57, 4], [32, 4]];
const TAIL: Vec2[] = [...edge([[82, 4.5], [90, -4], [99, -12.5], [107, -22]]), ...edge([[107, -22], [100.5, -10], [96.5, -1], [96, 7]]).slice(1), ...edge([[96, 7], [99, 13], [99, 20.5]]).slice(1), ...edge([[99, 20.5], [92, 16.5], [86, 12.5], [82, 11]]).slice(1)];
const PECTORAL: Vec2[] = [...edge([[22, 17.5], [29, 20], [40, 29.5]]), ...edge([[40, 29.5], [32, 26], [25, 22], [20, 18.5]]).slice(1)];

/** A hammerhead from above, to be squashed like the sea is: the head is a bar across the front. */
const HAMMER = catmullRom([[8, -18], [2, -17], [-1, -9], [-1.5, 0], [-1, 9], [2, 17], [8, 18], [11, 14], [12, 6.5], [22, 6], [34, 8], [48, 7.5], [62, 5.5], [76, 3.5], [86, 2.5], [86, -2.5], [76, -3.5], [62, -5.5], [48, -7.5], [34, -8], [22, -6], [12, -6.5], [11, -14]], 5, true);
const FIN_TOP: Vec2[] = [...edge([[30, -7], [36, -17], [46, -25]]), ...edge([[46, -25], [43, -13], [40, -7]]).slice(1)];
const FIN_BOTTOM: Vec2[] = FIN_TOP.map(([x, y]) => [x, -y]);
const TAIL_TOP: Vec2[] = [...edge([[84, -2.5], [95, -7], [112, -18]]), ...edge([[112, -18], [103, -4], [97, 0]]).slice(1), ...edge([[97, 0], [110, 13], [95, 5], [84, 2.5]]).slice(1)];

export interface SharkLook {
  /** Where the snout would be, and the water line. */
  x: number;
  wl: number;
  sc: number;
  skin: SharkSkin;
  /** Swims to the right instead of the left. */
  flip?: boolean;
  /** Length of the wake behind the fin. */
  wake?: number;
}

function dimShape(pen: Pen, pts: readonly Vec2[]): void {
  shape(pen.ctx, pts, { fill: DIM, stroke: rgba(pen.ink, 0.26), width: 1.6, join: 'round' });
}

function paintFin(pen: Pen, pts: readonly Vec2[], skin: SharkSkin): void {
  const { ctx, ink, u } = pen;
  const T = shades(skin.fin);
  const xs = pts.map((p) => p[0]);
  shape(ctx, pts, { fill: linearGradient(ctx, Math.min(...xs), 0, Math.max(...xs), 0, [T.light, T.base, T.shade]), stroke: ink, width: 1.9 * u, join: 'round' });
  clipped(ctx, pts, () => line(ctx, pts.map((p): Vec2 => [p[0] + 1.5, p[1]]), rgba(T.highlight, 0.6), 2.2), false);
}

/** A fin standing in the water: the foam it throws up and the wake behind it. */
function finSurf(pen: Pen, x0: number, x1: number, wl: number, k: number): void {
  const { ctx, rand } = pen;
  const lo = Math.min(x0, x1);
  const hi = Math.max(x0, x1);
  ripple(ctx, (lo + hi) / 2, wl + 2.5, (hi - lo) * 0.8, 3.4 * k + 1, { alpha: 0.5, rings: 2 });
  foamStrip(ctx, rand, lo, hi, wl - 0.8, { depth: 1.8 + k * 1.3, alpha: 0.95, scallop: 2.8 + k });
  foamBlob(ctx, rand, x0, wl + 0.6, 4 * k + 1, 1.8 * k + 0.6, { alpha: 0.8, edge: false });
}

function trail(pen: Pen, x: number, y: number, len: number, flip: boolean | undefined): void {
  const { ctx, rand } = pen;
  ctx.save();
  ctx.translate(x, 0);
  if (!flip) ctx.scale(-1, 1);
  wake(ctx, rand, 0, y, len, { alpha: 0.5 });
  ctx.restore();
}

/** A shark just under the surface: only its dorsal fin and the tip of its tail show, over a dim shape of the body. */
export function cruiser(pen: Pen, w: number, h: number, o: SharkLook): void {
  const { ctx } = pen;
  const P = placer(o.x, o.wl + 3, o.sc, o.sc, 0, o.flip);
  const at = (lx: number): number => P([lx, 0])[0];
  waterShadow(ctx, at(50), o.wl + 12, 48 * o.sc, 6 * o.sc, 0.2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, o.wl, w, h - o.wl);
  ctx.clip();
  for (const part of [PECTORAL, TAIL, DORSAL, BODY]) dimShape(pen, part.map(P));
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, o.wl);
  ctx.clip();
  paintFin(pen, DORSAL.map(P), o.skin);
  paintFin(pen, TAIL.map(P), o.skin);
  ctx.restore();

  finSurf(pen, at(o.flip ? 55 : 33), at(o.flip ? 33 : 55), o.wl, o.sc);
  finSurf(pen, at(o.flip ? 98 : 90.5), at(o.flip ? 90.5 : 98), o.wl, o.sc * 0.5);
  if (o.wake) trail(pen, at(55), o.wl - 1, o.wake, o.flip);
}

/** A hammerhead gliding under the sea: its shadow seen from above, and its sickle of a fin above the water. */
export function hammerhead(pen: Pen, w: number, h: number, o: SharkLook): void {
  const { ctx } = pen;
  const flat = placer(o.x, o.wl + 17, o.sc, o.sc * 0.5, 0, o.flip);
  const side = placer(o.x, o.wl + 3, o.sc, o.sc * 1.12, 0, o.flip);
  const at = (lx: number): number => side([lx, 0])[0];
  waterShadow(ctx, at(50), o.wl + 22, 52 * o.sc, 7 * o.sc, 0.2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, o.wl, w, h - o.wl);
  ctx.clip();
  for (const part of [FIN_TOP, FIN_BOTTOM, TAIL_TOP, HAMMER]) dimShape(pen, part.map(flat));
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, o.wl);
  ctx.clip();
  paintFin(pen, DORSAL.map(side), o.skin);
  ctx.restore();

  finSurf(pen, at(o.flip ? 56 : 33), at(o.flip ? 33 : 56), o.wl, o.sc);
  if (o.wake) trail(pen, at(55), o.wl - 1, o.wake, o.flip);
}

export interface BreachLook {
  /** The snout, and the angle of the body: 0 would point it left, positive turns it up. */
  x: number;
  y: number;
  rot: number;
  sc: number;
  wl: number;
  skin: SharkSkin;
  /** How wide the jaws are open, in degrees. */
  gape: number;
  /** How big a splash where the tail goes in. */
  splash?: number;
}

const MOUTH_TIP: Vec2 = [1.4, 9.8];
/** The hinge of the jaw. */
const MOUTH_CORNER: Vec2 = [18, 15.2];
/** The lower jaw in its closed position: along the mouth line, then back under the chin. */
const JAW: Vec2[] = [MOUTH_TIP, [1.3, 10.8], [5, 13.8], [12, 17.4], [18, 19.2], MOUTH_CORNER];
/** Which way the upper teeth hang: perpendicular to the mouth line. */
const DOWN: Vec2 = (() => {
  const dx = MOUTH_CORNER[0] - MOUTH_TIP[0];
  const dy = MOUTH_CORNER[1] - MOUTH_TIP[1];
  const len = Math.hypot(dx, dy);
  return [-dy / len, dx / len];
})();

/** A row of teeth along a line, all drawn in the shark's own units and pointing along `normal`. */
function teeth(pen: Pen, P: Place, a: Vec2, b: Vec2, count: number, size: number, normal: Vec2): void {
  const { ctx, ink } = pen;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / len;
  const dy = (b[1] - a[1]) / len;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.7) / (count + 0.4);
    const px = a[0] + (b[0] - a[0]) * t;
    const py = a[1] + (b[1] - a[1]) * t;
    const s = size * (0.75 + 0.5 * Math.sin(Math.PI * t));
    const tri: Vec2[] = [[px - dx * s * 0.5, py - dy * s * 0.5], [px + dx * s * 0.5, py + dy * s * 0.5], [px + normal[0] * s * 1.3, py + normal[1] * s * 1.3]];
    shape(ctx, tri.map(P), { fill: '#fbfaf2', stroke: rgba(ink, 0.7), width: 0.5, join: 'round' });
  }
}

/** A shark leaping nose first, jaws open, with only its tail still in the water. */
export function breacher(pen: Pen, w: number, h: number, o: BreachLook): void {
  const { ctx, rand, ink, u } = pen;
  const P = placer(o.x, o.y, o.sc, o.sc, o.rot);
  const T = shades(o.skin.back);
  // Where the body crosses the water line.
  const [ax, ay] = P([30, 8.4]);
  const [bx, by] = P([100, 8.4]);
  const entry = ax + (bx - ax) * ((o.wl - ay) / (by - ay));
  waterShadow(ctx, entry, o.wl + 9, 40 * o.sc, 6, 0.2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, o.wl, w, h - o.wl);
  ctx.clip();
  for (const part of [PECTORAL, TAIL, BODY]) dimShape(pen, part.map(P));
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, o.wl);
  ctx.clip();

  paintFin(pen, TAIL.map(P), o.skin);
  paintFin(pen, DORSAL.map(P), o.skin);

  const body = BODY.map(P);
  const bb = body.map((p) => p[0]);
  const bh = body.map((p) => p[1]);
  const across = (stops: Array<[number, string]>) => linearGradient(ctx, Math.min(...bb), Math.min(...bh), Math.max(...bb), Math.max(...bh), stops);
  shape(ctx, body, { fill: across([[0, T.light], [0.5, T.base], [1, T.shade]]), stroke: ink, width: 2 * u, join: 'round' });
  clipped(ctx, body, () => {
    // The pale belly below a wavy line, and the gills behind the jaw.
    const belly: Vec2[] = [[-4, 9], [8, 12.6], [18, 14.4], [30, 13.6], [42, 12.6], [58, 11.4], [76, 10], [96, 9.4], [96, 36], [-4, 36]];
    const lit = shades(o.skin.belly);
    shape(ctx, belly.map(P), { fill: across([[0, lit.highlight], [0.5, lit.base], [1, lit.shade]]) });
    line(ctx, belly.slice(1, 8).map(P), rgba(ink, 0.35), 0.9 * u, { smooth: true });
    for (const gx of [25, 28.5, 32, 35.5]) line(ctx, [P([gx, 2.8]), P([gx + 1.6, 8.6]), P([gx, 14.4])], rgba(ink, 0.7), 1 * u, { smooth: true });
    shape(ctx, body, { fill: across([[0, 'rgba(255,246,216,0.3)'], [0.5, 'rgba(255,246,216,0)'], [1, 'rgba(20,18,58,0.34)']]) });
  });

  // The open mouth: the dark inside, the tongue, the upper teeth, then the lower jaw swung down about its hinge.
  const g = o.gape * DEG;
  const cos = Math.cos(g);
  const sin = Math.sin(g);
  const turn = ([x, y]: Vec2): Vec2 => [x * cos + y * sin, -x * sin + y * cos];
  const swing = (p: Vec2): Vec2 => {
    const [x, y] = turn([p[0] - MOUTH_CORNER[0], p[1] - MOUTH_CORNER[1]]);
    return [MOUTH_CORNER[0] + x, MOUTH_CORNER[1] + y];
  };
  const lower = JAW.map(swing);
  const up = turn([-DOWN[0], -DOWN[1]]);
  const onJaw = (t: number, lift: number): Vec2 => {
    const [x, y] = swing([MOUTH_TIP[0] + (MOUTH_CORNER[0] - MOUTH_TIP[0]) * t, MOUTH_TIP[1] + (MOUTH_CORNER[1] - MOUTH_TIP[1]) * t]);
    return [x + up[0] * lift, y + up[1] * lift];
  };
  const dark = '#5e1222';
  shape(ctx, JAW.map(P), { fill: dark });
  shape(ctx, [MOUTH_TIP, MOUTH_CORNER, lower[0]].map(P), { fill: dark, stroke: ink, width: 1.2 * u, join: 'round' });
  taper(ctx, [onJaw(0.3, 1.2), onJaw(0.6, 2), onJaw(0.95, 1.6)].map(P), 1.2 * o.sc, 3.8 * o.sc, '#e0707e');
  teeth(pen, P, MOUTH_TIP, MOUTH_CORNER, 7, 2.5, DOWN);
  shape(ctx, lower.map(P), { fill: o.skin.belly, stroke: ink, width: 1.8 * u, join: 'round' });
  teeth(pen, P, lower[0], MOUTH_CORNER, 5, 2.3, up);
  line(ctx, [P(MOUTH_TIP), P(MOUTH_CORNER)], ink, 1.2 * u);

  const [ex, ey] = P([9.5, 5.6]);
  dot(ctx, ex, ey, 1.8, '#14110d');
  dot(ctx, ex - 0.5, ey - 0.6, 0.6, '#ffffff');
  const [nx, ny] = P([3, 6.6]);
  dot(ctx, nx, ny, 0.6, ink);
  paintFin(pen, PECTORAL.map(P), o.skin);
  ctx.restore();

  if (o.splash) splashBurst(ctx, rand, entry, o.wl, o.splash);
}
