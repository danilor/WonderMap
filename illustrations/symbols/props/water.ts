import { defineSymbol } from '../../kit/define';
import { rgba } from '../../kit/colors';
import { clipped, dot, ellipse, groundShadow, line, linearGradient, shades, shape } from '../../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../../kit/types';
import { ROOF } from '../../parts/building';
import { coneRoof } from '../../parts/settle-castle';
import { INK, makeIso, tuft } from '../../parts/settle-geom';
import { LEAF, METALS, STONES, TIMBER, WATER, beam, bucket, flowers, grassClump, ivy, logEnd, mossPatch, post, rope } from '../../parts/town-props';
import { waterPool } from '../../parts/town-props-fx';
import { gableRoof } from '../../parts/town-props-roof';
import type { RoofKind } from '../../parts/town-props-roof';
import { basin, cylinder, stoneBox } from '../../parts/town-props-stone';

const DARK_WATER = ['#0f2230', '#1b3f52', '#3a7890'] as const;

interface WellSpec {
  stone: string;
  moss: number;
  roof: RoofKind | 'cone' | 'pulley';
  roofColor: string;
  timber: string;
  r: number;
  ringH: number;
  ivy?: boolean;
  flowers?: boolean;
  /** Bucket rests on the rim instead of hanging over the hole. */
  bucketOnRim?: boolean;
}

const WELLS: readonly WellSpec[] = [
  { stone: STONES.gray, moss: 0.2, roof: 'tile', roofColor: ROOF.red, timber: TIMBER.oak, r: 17, ringH: 13 },
  { stone: STONES.warm, moss: 0.5, roof: 'thatch', roofColor: ROOF.thatch, timber: TIMBER.dark, r: 16, ringH: 12, flowers: true },
  { stone: STONES.pale, moss: 0, roof: 'slate', roofColor: ROOF.slate, timber: TIMBER.gray, r: 17, ringH: 14, ivy: true },
  { stone: '#76736e', moss: 0.7, roof: 'shingle', roofColor: ROOF.brown, timber: TIMBER.oak, r: 18, ringH: 12 },
  { stone: STONES.cold, moss: 0.1, roof: 'cone', roofColor: ROOF.teal, timber: TIMBER.pine, r: 17, ringH: 13 },
  { stone: STONES.warm, moss: 0.4, roof: 'pulley', roofColor: ROOF.brown, timber: TIMBER.oak, r: 16, ringH: 13, bucketOnRim: true, ivy: true },
];

function drawWell(ctx: Ctx2D, rand: Rng, s: WellSpec): void {
  const cx = 30;
  const cy = 59;
  const iso = makeIso(cx, cy);
  groundShadow(ctx, cx + 4, cy + 1, s.r * 1.35, s.r * 0.66, 0.3);
  basin(ctx, { cx, cy, r: s.r, h: s.ringH, color: s.stone, rand, wall: 3.2, drop: 4.2, water: { tones: DARK_WATER, ripples: 1, glints: 2 }, moss: s.moss });
  for (let i = 0; i < 3; i++) tuft(ctx, cx + rand.range(-s.r * 1.2, s.r * 1.2), cy + rand.range(0.2, s.r * 0.5), 3.4, LEAF.base, rand);

  const rm = s.r * 1.035 - 1.6;
  const topY = cy - s.ringH;
  const back: Vec2 = [cx + 0.655 * rm, topY - 0.378 * rm];
  const front: Vec2 = [cx - 0.655 * (rm + 0.8), topY + 0.378 * (rm + 0.8)];
  const pulley = s.roof === 'pulley';
  const postH = pulley ? 29 : 24;
  const t = s.timber;
  post(ctx, back[0], back[1], back[1] - postH, 3.4, t, { rand });
  const rollerAt = (p: Vec2): Vec2 => [p[0], p[1] - postH * 0.52];
  const rb = rollerAt(back);
  const rf = rollerAt(front);
  const hub: Vec2 = pulley ? [(back[0] + front[0]) / 2 - 2, (back[1] + front[1]) / 2 - postH + 1] : [cx, (rb[1] + rf[1]) / 2];

  if (pulley) {
    beam(ctx, [back[0] - 2, back[1] - postH + 1], [front[0] - 2, front[1] - postH + 1], 3.2, t, { rand });
    dot(ctx, hub[0], hub[1] + 3, 3.4, INK);
    dot(ctx, hub[0], hub[1] + 3, 2.6, '#6d6d78');
    dot(ctx, hub[0], hub[1] + 3, 0.9, INK);
  } else {
    const end: Vec2 = [rf[0] - 4.4, rf[1] + 2.5];
    beam(ctx, rb, end, 3.4, TIMBER.pine, { rand });
    for (let i = 1; i < 6; i++) {
      const k = 0.2 + i * 0.1;
      const mx = rb[0] + (rf[0] - rb[0]) * k;
      const my = rb[1] + (rf[1] - rb[1]) * k;
      line(ctx, [[mx, my - 1.8], [mx, my + 1.8]], 'rgba(120,90,50,0.8)', 0.7);
    }
    const grip: Vec2 = [end[0], end[1] + 7];
    line(ctx, [end, grip], INK, 2.1);
    line(ctx, [end, grip], '#6d6d78', 1.1);
    line(ctx, [grip, [grip[0] - 3, grip[1] + 1.5]], INK, 2.2);
    line(ctx, [grip, [grip[0] - 3, grip[1] + 1.5]], '#c9a06a', 1.3);
  }

  const bx = s.bucketOnRim ? cx + 8 : cx;
  const by = s.bucketOnRim ? topY + 5.5 : topY + 3;
  rope(ctx, [[hub[0], hub[1] + (pulley ? 5.5 : 1.4)], [bx + 0.3, (hub[1] + by) / 2], [bx, by - 9.4]]);
  bucket(ctx, bx, by, 7.4, 7.2, { wood: s.roof === 'slate' ? TIMBER.gray : TIMBER.oak, water: s.bucketOnRim ? undefined : WATER.mid });

  post(ctx, front[0], front[1], front[1] - postH, 3.6, t, { rand });
  if (s.ivy) {
    const path: Vec2[] = [];
    for (let i = 0; i <= 7; i++) path.push([front[0] + Math.sin(i * 1.3) * 1.6, front[1] - i * 2.8]);
    ivy(ctx, rand, path, 1.8);
  }
  if (s.roof === 'cone') coneRoof(ctx, cx, topY - postH - 1, s.r + 3, (s.r + 3) * 0.5, 17, s.roofColor, undefined, rand);
  else if (!pulley) gableRoof(ctx, iso, { u: 15.5, w: 10, zEave: s.ringH + postH, rise: 11.5, kind: s.roof as RoofKind, color: s.roofColor, rand, gable: s.timber === TIMBER.dark ? TIMBER.oak : s.timber, thick: s.roof === 'thatch' ? 2.4 : 1.6 });
  if (s.flowers) flowers(ctx, rand, cx - s.r * 0.9, cy + 3, 6, 2, 5, ['#f2c94c', '#e8e8f4', '#e07a8f']);
}

/* ------------------------------------------------------------------------------------ */
/* prop.well.simple                                                                      */
/* ------------------------------------------------------------------------------------ */

type SimpleKind = 'planks' | 'lid' | 'crib' | 'sweep' | 'windlass' | 'ruin' | 'barrel';

interface SimpleSpec {
  kind: SimpleKind;
  stone: string;
  wood: string;
  moss: number;
}

const SIMPLE: readonly SimpleSpec[] = [
  { kind: 'planks', stone: STONES.gray, wood: TIMBER.oak, moss: 0.2 },
  { kind: 'lid', stone: STONES.warm, wood: TIMBER.pine, moss: 0.1 },
  { kind: 'crib', stone: STONES.gray, wood: TIMBER.dark, moss: 0.4 },
  { kind: 'sweep', stone: STONES.pale, wood: TIMBER.pine, moss: 0.3 },
  { kind: 'windlass', stone: STONES.cold, wood: TIMBER.oak, moss: 0.2 },
  { kind: 'ruin', stone: '#76736e', wood: TIMBER.gray, moss: 0.9 },
  { kind: 'barrel', stone: STONES.warm, wood: TIMBER.oak, moss: 0 },
];

const SX = 23;
const SY = 35;

/** Points of the rim ellipse between two angles (screen-space ellipse with the 0.5 ground ratio). */
function rimArc(rc: Vec2, R: number, from: number, to: number, n = 16): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    pts.push([rc[0] + Math.cos(a) * R, rc[1] + Math.sin(a) * R * 0.5]);
  }
  return pts;
}

/** Boards over a polygon: a thickness edge below, plank seams, grain and nails. */
function boards(ctx: Ctx2D, rand: Rng, pts: readonly Vec2[], color: string, thick: number, seams: ReadonlyArray<readonly [Vec2, Vec2]>): void {
  const t = shades(color);
  shape(ctx, pts.map(([x, y]): Vec2 => [x, y + thick]), { fill: t.deep, stroke: INK, width: 0.9 });
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  shape(ctx, pts, { fill: linearGradient(ctx, x0, y0, x1, y1, [[0, t.light], [0.55, t.base], [1, t.shade]]), stroke: INK, width: 0.9 });
  clipped(ctx, pts, () => {
    for (const [a, b] of seams) line(ctx, [a, b], rgba(t.deep, 0.8), 0.6);
    const [a, b] = seams[0] ?? [[0, 0], [1, 0]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const dx = (b[0] - a[0]) / len;
    const dy = (b[1] - a[1]) / len;
    for (let i = 0; i < 9; i++) {
      const gx = rand.range(x0, x1);
      const gy = rand.range(y0, y1);
      const l = rand.range(2, 4);
      line(ctx, [[gx, gy], [gx + dx * l, gy + dy * l]], rgba(t.deep, 0.35), 0.45);
    }
  });
}

/** Parallel seams starting along the segment `a`-`b` and running by `(dx, dy)`. */
function seamsFrom(a: Vec2, b: Vec2, n: number, dx: number, dy: number): Array<[Vec2, Vec2]> {
  const out: Array<[Vec2, Vec2]> = [];
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const p: Vec2 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    out.push([p, [p[0] + dx, p[1] + dy]]);
  }
  return out;
}

function drawBarrelWell(ctx: Ctx2D, rand: Rng, s: SimpleSpec): void {
  const cx = SX;
  const cy = SY - 1;
  const r = 11.5;
  const h = 15;
  const t = shades(s.wood);
  const r1 = r * 1.06;
  cylinder(ctx, { cx, cy, r, r1, h, color: s.wood, rand, courses: 1, cap: false });
  for (let i = 1; i < 10; i++) {
    const dx = -r + (2 * r * i) / 10;
    const yT = cy - h + Math.sqrt(Math.max(0, r1 * r1 - (dx * r1) / r * ((dx * r1) / r))) * 0.5;
    const yB = cy + Math.sqrt(Math.max(0, r * r - dx * dx)) * 0.5;
    line(ctx, [[cx + dx, yT], [cx + dx, yB]], rgba(t.deep, 0.5), 0.5);
    line(ctx, [[cx + dx + 0.6, yT + 1], [cx + dx + 0.6, yB - 1]], rgba(t.highlight, 0.22), 0.4);
  }
  for (const k of [0.1, 0.5, 0.9]) {
    const rr = r + (r1 - r) * k;
    ctx.save();
    ctx.lineCap = 'butt';
    for (const [w, c] of [[2.4, INK], [1.5, METALS.iron], [0.5, rgba('#ffffff', 0.35)]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.ellipse(cx, cy - h * k + (w === 0.5 ? -0.4 : 0), rr, rr * 0.5, 0, 0.05, Math.PI - 0.05);
      ctx.stroke();
    }
    ctx.restore();
  }
  ellipse(ctx, cx, cy - h, r1, r1 * 0.5, { fill: linearGradient(ctx, cx - r1, 0, cx + r1, 0, [t.highlight, t.light, t.base]), stroke: INK, width: 1 });
  const ix = r1 - 2;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy - h, ix, ix * 0.5, 0, 0, Math.PI * 2);
  ctx.clip();
  waterPool(ctx, rand, cx, cy - h + 2, ix, ix * 0.5, { tones: DARK_WATER, ripples: 1, glints: 2 });
  ctx.restore();
  ellipse(ctx, cx, cy - h, ix, ix * 0.5, { stroke: INK, width: 0.9 });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy - h, r1, r1 * 0.5, 0, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.strokeStyle = METALS.iron;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
  bucket(ctx, cx + 7.5, cy - h + 5.2, 6.8, 6.4, { wood: TIMBER.pine });
  rope(ctx, [[cx + 4.2, cy - h + 3.2], [cx + 2, cy - h + 3.8], [cx + 2.4, cy - h + 5.2]], 1);
  ctx.save();
  ctx.translate(cx - r - 4.2, cy - 6);
  ctx.rotate(-0.28);
  ellipse(ctx, 0, 0, 3.4, 8, { fill: t.base, stroke: INK, width: 0.9 });
  ellipse(ctx, -0.4, -0.4, 2.1, 6.4, { fill: t.light });
  line(ctx, [[-0.6, -6.5], [-0.6, 6.5]], rgba(t.deep, 0.7), 0.5);
  line(ctx, [[1, -6], [1, 6]], rgba(t.deep, 0.7), 0.5);
  ctx.restore();
}

function drawCribWell(ctx: Ctx2D, rand: Rng, s: SimpleSpec): void {
  const cx = SX;
  const cy = SY - 2;
  const a = 10.5;
  const h = 11;
  const iso = makeIso(cx, cy);
  const t = shades(s.wood);
  stoneBox(ctx, iso, { a, b: a, h, color: s.wood, rand, row: 2.75, block: 400, top: t.light });
  for (let k = 0; k < 4; k++) {
    for (const [u, v] of [[-a, a], [-a, -a], [a, -a]] as const) {
      const p = iso(u, v, 1.4 + k * 2.75);
      logEnd(ctx, rand, p[0], p[1], 1.45, s.wood);
    }
  }
  const wl = 2.2;
  const hole: Vec2[] = [iso(-a + wl, -a + wl, h), iso(a - wl, -a + wl, h), iso(a - wl, a - wl, h), iso(-a + wl, a - wl, h)];
  shape(ctx, hole, { fill: '#1d1812', stroke: INK, width: 0.9 });
  clipped(ctx, hole, () => {
    const m = iso(0, 0, h);
    waterPool(ctx, rand, m[0], m[1] + 2, 20, 12, { tones: DARK_WATER, ripples: 1, glints: 2 });
  });
  shape(ctx, hole, { stroke: INK, width: 0.9 });
  // Far half of the opening covered with boards, the near half open.
  const cover: Vec2[] = [iso(-a - 0.6, 0.4, h), iso(a + 0.6, 0.4, h), iso(a + 0.6, a + 0.6, h), iso(-a - 0.6, a + 0.6, h)];
  const dv = iso(0, 1, 0);
  const o = iso(0, 0, 0);
  boards(ctx, rand, cover, TIMBER.pine, 1.6, seamsFrom(cover[0]!, cover[1]!, 6, (dv[0] - o[0]) * 24, (dv[1] - o[1]) * 24));
  const hinge = iso(a * 0.2, a - 1, h);
  dot(ctx, hinge[0], hinge[1], 0.9, METALS.iron);
  const cb = iso(a * 0.55, -a * 0.2, h);
  bucket(ctx, cb[0], cb[1] + 1, 7, 6.6, { wood: TIMBER.oak, water: WATER.mid });
  rope(ctx, [[cb[0] - 4, cb[1] - 1], [cb[0] - 8, cb[1] + 1.4], [cb[0] - 6, cb[1] + 3]], 1.1);
  for (let i = 0; i < 3; i++) tuft(ctx, cx + rand.range(-18, 18), cy + rand.range(5, 8), 3.2, LEAF.base, rand);
}

function drawSimple(ctx: Ctx2D, rand: Rng, s: SimpleSpec): void {
  if (s.kind === 'barrel') {
    groundShadow(ctx, SX + 3, SY, 18, 7.2, 0.3);
    drawBarrelWell(ctx, rand, s);
    return;
  }
  if (s.kind === 'crib') {
    groundShadow(ctx, SX + 3, SY - 1, 21, 8.4, 0.3);
    drawCribWell(ctx, rand, s);
    return;
  }
  const cx = SX;
  const cy = SY;
  const wood = shades(s.wood);
  const ringH = s.kind === 'ruin' ? 7 : 9;
  const r = s.kind === 'sweep' || s.kind === 'windlass' ? 12.5 : 13.5;
  const R = r * 1.035;
  const rc: Vec2 = [cx, cy - ringH];
  const iso = makeIso(cx, cy);
  groundShadow(ctx, cx + 3, cy + 1, r * 1.45, r * 0.56, 0.3);

  const topY = cy - ringH;
  const rm = R - 1.4;
  const back: Vec2 = [cx + 0.655 * rm, topY - 0.378 * rm];
  const front: Vec2 = [cx - 0.655 * (rm + 0.8), topY + 0.378 * (rm + 0.8)];
  const postH = 17;
  const sweepPost = cx + 11;
  const tip: Vec2 = [cx - 3.5, 3.6];
  const pivot: Vec2 = [sweepPost, 8.6];
  const tail: Vec2 = [sweepPost + 7, 8.6 + 7 / 3 + 0.2];
  if (s.kind === 'sweep') {
    post(ctx, sweepPost, cy - 3, pivot[1] - 1, 3.4, s.wood, { rand });
    beam(ctx, [sweepPost - 2.4, pivot[1] - 3], [sweepPost, pivot[1] - 0.6], 1.8, s.wood, { rand });
    beam(ctx, [sweepPost + 2.4, pivot[1] - 3], [sweepPost, pivot[1] - 0.6], 1.8, s.wood, { rand });
  }
  if (s.kind === 'windlass') post(ctx, back[0], back[1], back[1] - postH, 3.2, s.wood, { rand });

  basin(ctx, {
    cx,
    cy,
    r,
    h: ringH,
    color: s.stone,
    rand,
    wall: s.kind === 'ruin' ? 3.4 : 2.8,
    drop: 3,
    water: s.kind === 'lid' ? false : { tones: DARK_WATER, ripples: 1, glints: 2 },
    moss: s.moss,
  });
  for (let i = 0; i < 3; i++) tuft(ctx, cx + rand.range(-r * 1.2, r * 1.2), cy + rand.range(0.5, r * 0.5), 3.2, LEAF.base, rand);

  if (s.kind === 'planks') {
    const half = rimArc(rc, R + 0.5, -0.855, -0.855 - Math.PI);
    const dv: Vec2 = [-0.866 * 30, -0.5 * 30];
    boards(ctx, rand, half, s.wood, 1.7, seamsFrom(half[half.length - 1]!, half[0]!, 7, dv[0], dv[1]));
    for (const k of [0.25, 0.75]) {
      const p: Vec2 = [half[half.length - 1]![0] + (half[0]![0] - half[half.length - 1]![0]) * k + 1, half[half.length - 1]![1] + (half[0]![1] - half[half.length - 1]![1]) * k - 1.2];
      dot(ctx, p[0], p[1], 0.5, METALS.iron);
    }
    const fx = (half[0]![0] + half[half.length - 1]![0]) / 2;
    const fy = (half[0]![1] + half[half.length - 1]![1]) / 2;
    ellipse(ctx, fx + 0.6, fy - 0.6, 1.9, 1.1, { stroke: METALS.iron, width: 0.9 });
    bucket(ctx, cx + 8.4, topY + 6.2, 7, 6.6, { wood: TIMBER.pine });
    rope(ctx, [[cx + 5, topY + 3.6], [fx + 3.4, fy + 1.4], [fx + 1.2, fy - 0.2]], 1);
  } else if (s.kind === 'lid') {
    const lid = rimArc(rc, R + 0.6, 0, Math.PI * 2, 24);
    const dv: Vec2 = [-0.866 * 30, -0.5 * 30];
    const a0: Vec2 = [cx - 0.655 * R, topY + 0.378 * R];
    const a1: Vec2 = [cx + 0.655 * R, topY - 0.378 * R];
    boards(ctx, rand, lid, s.wood, 1.8, seamsFrom(a0, a1, 7, dv[0], dv[1]));
    ellipse(ctx, cx - 0.4, topY + 0.4, 2.6, 1.5, { stroke: INK, width: 1.9 });
    ellipse(ctx, cx - 0.4, topY + 0.4, 2.6, 1.5, { stroke: METALS.iron, width: 1 });
    dot(ctx, cx - 0.4, topY - 0.4, 1, METALS.dark);
    for (const [bx, by] of [[-7, 2.4], [7.4, -2.3], [-4, -3.4], [3.6, 3.2]] as const) dot(ctx, cx + bx, topY + by, 0.45, METALS.iron);
    bucket(ctx, cx - 15.5, cy + 5.5, 6.6, 6.2, { wood: TIMBER.oak, water: WATER.mid });
    for (let i = 0; i < 2; i++) ellipse(ctx, cx + 6.2, topY + 3.3 - i * 0.3, 3.6 - i * 1.1, 1.3, { stroke: '#cdb487', width: 1.1 });
  } else if (s.kind === 'sweep') {
    beam(ctx, tip, tail, 2.8, s.wood, { rand });
    rope(ctx, [[sweepPost - 1, pivot[1] - 1.6], [sweepPost + 1.2, pivot[1] + 1.2]], 0.9);
    rope(ctx, [[tip[0], tip[1] + 0.8], [tip[0] + 0.3, 12], [tip[0], topY - 0.2]], 1);
    bucket(ctx, tip[0], topY + 5.6, 7, 6.6, { wood: TIMBER.oak, water: WATER.mid });
    rope(ctx, [[tail[0], tail[1] + 0.6], [tail[0] + 0.3, tail[1] + 3]], 1);
    const rx = tail[0] + 0.3;
    const ry = tail[1] + 6.2;
    dot(ctx, rx, ry, 4.5, INK);
    dot(ctx, rx, ry, 3.7, shades(s.stone).base);
    dot(ctx, rx - 0.9, ry - 0.9, 2.5, shades(s.stone).light);
    dot(ctx, rx - 1.5, ry - 1.6, 0.9, shades(s.stone).highlight);
    mossPatch(ctx, rand, rx + 1, ry + 1.6, 2, 1);
  } else if (s.kind === 'windlass') {
    const rollerAt = (p: Vec2): Vec2 => [p[0], p[1] - postH * 0.55];
    const rb = rollerAt(back);
    const rf = rollerAt(front);
    const end: Vec2 = [rf[0] - 4, rf[1] + 2.3];
    beam(ctx, rb, end, 3.2, TIMBER.pine, { rand });
    const grip: Vec2 = [end[0], end[1] + 6];
    line(ctx, [end, grip], INK, 2);
    line(ctx, [end, grip], METALS.iron, 1);
    line(ctx, [grip, [grip[0] - 2.8, grip[1] + 1.4]], INK, 2.1);
    line(ctx, [grip, [grip[0] - 2.8, grip[1] + 1.4]], '#c9a06a', 1.2);
    const hub: Vec2 = [cx, (rb[1] + rf[1]) / 2];
    rope(ctx, [[hub[0], hub[1] + 1.4], [cx + 0.3, (hub[1] + topY) / 2], [cx, topY + 0.2]], 1.1);
    bucket(ctx, cx, topY + 5.4, 7, 6.6, { wood: TIMBER.oak, water: WATER.mid });
    post(ctx, front[0], front[1], front[1] - postH, 3.4, s.wood, { rand });
    gableRoof(ctx, iso, { u: 11.5, w: 7.5, zEave: ringH + postH, rise: 8.6, kind: 'plank', color: s.wood, rand, gable: TIMBER.pine, thick: 1.6 });
  } else {
    // ruin: a gap in the rim, boards thrown across the hole, a fallen bucket, ivy and weeds
    const stones: Array<[number, number, number]> = [[-16, 8, 2.8], [13, 9.5, 2.3], [17, 5.5, 2], [-12, 11, 1.6]];
    for (const [sx, sy, sr] of stones) {
      shape(ctx, [[cx + sx - sr, cy + sy], [cx + sx - sr * 0.8, cy + sy - sr * 0.9], [cx + sx + sr * 0.5, cy + sy - sr], [cx + sx + sr, cy + sy - sr * 0.2], [cx + sx + sr * 0.8, cy + sy + sr * 0.3]], {
        fill: shades(s.stone).base,
        stroke: INK,
        width: 0.8,
      });
      mossPatch(ctx, rand, cx + sx, cy + sy - sr * 0.4, sr * 0.8, sr * 0.45);
    }
    beam(ctx, [cx - 10, topY + 3.6], [cx + 8, topY - 1.6], 3, s.wood, { rand });
    beam(ctx, [cx - 8, topY + 5.8], [cx + 1, topY + 2.8], 2.6, wood.base, { rand });
    ctx.save();
    ctx.translate(cx + 5.5, cy + 9);
    ctx.rotate(-1.35);
    bucket(ctx, 0, 0, 6.8, 6.4, { wood: TIMBER.gray, bail: false });
    ctx.restore();
    const path: Vec2[] = [];
    for (let i = 0; i <= 6; i++) path.push([cx - R * 0.55 + Math.sin(i * 1.2) * 1.8, cy - 1 - i * 1.4]);
    ivy(ctx, rand, path, 1.9);
    for (let i = 0; i < 4; i++) grassClump(ctx, rand, cx + rand.range(-R, R), cy + rand.range(4, 10), rand.range(4, 6.5), 4, true);
  }
}

export default [
  defineSymbol({
    id: 'prop.well',
    name: 'Well',
    category: 'props',
    size: [60, 70],
    anchor: [0.5, 59 / 70],
    variants: WELLS.length,
    layer: 'object',
    order: 10,
    tags: ['well', 'water', 'bucket', 'village', 'roof'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawWell(ctx, rand, WELLS[variant % WELLS.length]!),
  }),
  defineSymbol({
    id: 'prop.well.simple',
    name: 'Simple Well',
    category: 'props',
    size: [46, 44],
    anchor: [0.5, SY / 44],
    variants: SIMPLE.length,
    layer: 'object',
    order: 11,
    tags: ['well', 'water', 'bucket', 'cover', 'village', 'farm'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawSimple(ctx, rand, SIMPLE[variant % SIMPLE.length]!),
  }),
];
