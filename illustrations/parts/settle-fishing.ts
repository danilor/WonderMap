import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { drawPrism } from './settle-castle';
import { INK, WOOD, ellipseFootprint, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';
import { SEA } from './settle-harbor';
import { addSmoke } from './settle-ruin';
import { addHouse } from './settle-town';
import type { HouseSpec } from './settle-town';

/** Fishing-village props: net heaps, baskets, pots, a lantern post, plank walkways and smoking cottages. Positions are grid coordinates like the other `settle-*` parts. */

const SMOKE_PUFFS = 4;
const SMOKE_SIZE = 2.6;
const SMOKE_CLEARANCE = 0.5;
const CHIMNEY_TOP = 1.2;
const NET = '#9ea27e';
const CORK = '#e8c27a';
const WICKER = '#b58b50';
const FISH = ['#cfd6cc', '#b9c4c4', '#e0b86a', '#d8a35a'] as const;
const LANTERN_GLOW = '#ffd27a';
const WATER_SHADOW = '#10313f';
const EARTH_SHADOW = '#1d160c';

/** A house that sends a thread of smoke up from the chimney `addHouse` draws on its roof. */
export function addCottage(st: Stage, u: number, v: number, a: number, b: number, o: HouseSpec = {}): void {
  addHouse(st, u, v, a, b, o);
  if (!o.chimney || o.hip) return;
  const chimney = Math.max(2, a * 0.07);
  const alongY = o.ridge === 'y';
  const su = alongY ? u + a / 4 : u + a / 2;
  const sv = alongY ? v + b / 2 + chimney / 2 : v + b / 4 + chimney / 2;
  const top = (o.wallH ?? 7) + (o.roofH ?? 7) * CHIMNEY_TOP + SMOKE_CLEARANCE;
  addSmoke(st, su, sv, top, SMOKE_PUFFS, SMOKE_SIZE);
}

/** A heap of netting dotted with cork floats. */
export function addNetHeap(st: Stage, u: number, v: number, r = 3): void {
  const { ctx, iso, scene, rand } = st;
  const [x, y] = iso(u, v);
  const seed = rand.fork(rand.int(0, 1e9));
  const floats = Array.from({ length: 3 }, (): Vec2 => [seed.range(-0.75, 0.75) * r, -seed.range(0.3, 1) * r]);
  scene.shadow(shadowOf(ellipseFootprint(x, y, r * 1.15, r * 0.42, 8), r * 1.2, 0.5));
  scene.add(u + v, () => {
    const t = shades(NET);
    const body = new Path2D();
    body.moveTo(x - r * 1.15, y);
    body.bezierCurveTo(x - r * 1.2, y - r * 1.25, x - r * 0.45, y - r * 1.55, x + r * 0.05, y - r * 1.5);
    body.bezierCurveTo(x + r * 0.75, y - r * 1.45, x + r * 1.25, y - r * 0.95, x + r * 1.15, y);
    body.ellipse(x, y, r * 1.15, r * 0.42, 0, 0, Math.PI, false);
    body.closePath();
    ctx.fillStyle = linearGradient(ctx, x - r, y - r * 1.5, x + r, y, [[0, t.highlight], [0.5, t.light], [1, t.shade]]);
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    ctx.strokeStyle = rgba(INK, 0.45);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let d = -r * 1.6; d <= r * 1.6; d += 1.5) {
      ctx.moveTo(x + d, y - r * 1.6);
      ctx.lineTo(x + d + r, y + r * 0.5);
      ctx.moveTo(x + d, y - r * 1.6);
      ctx.lineTo(x + d - r, y + r * 0.5);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';
    ctx.stroke(body);
    for (const [dx, dy] of floats) ellipse(ctx, x + dx, y + dy, 0.95, 0.75, { fill: CORK, stroke: INK, width: 0.5 });
  });
}

/** A round wicker basket brimming with silver fish. */
export function addFishBasket(st: Stage, u: number, v: number, r = 2.2): void {
  const { ctx, iso, scene, rand } = st;
  const [x, y] = iso(u, v);
  const h = r * 1.1;
  const ry = r * 0.4;
  const seed = rand.fork(rand.int(0, 1e9));
  const catches = Array.from({ length: 4 }, () => ({ dx: seed.range(-0.65, 0.65) * r, dy: seed.range(-0.3, 0.3) * ry, tilt: seed.range(-0.6, 0.6), color: seed.pick(FISH) }));
  scene.add(u + v, () => {
    const t = shades(WICKER);
    softBlob(ctx, x + r * 0.5, y + 0.4, r * 1.5, ry * 1.1, EARTH_SHADOW, 0.28);
    const body = new Path2D();
    body.moveTo(x - r * 0.88, y - h);
    body.lineTo(x + r * 0.88, y - h);
    body.lineTo(x + r, y);
    body.ellipse(x, y, r, ry, 0, 0, Math.PI, false);
    body.closePath();
    ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [[0, t.light], [0.5, t.base], [1, t.deep]]);
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    ctx.strokeStyle = rgba(t.deep, 0.8);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let k = 1; k < 4; k++) {
      const yy = y - (h * k) / 4;
      ctx.moveTo(x - r * 1.2, yy);
      ctx.quadraticCurveTo(x, yy + ry * 1.2, x + r * 1.2, yy);
    }
    for (let k = -2; k <= 2; k++) {
      ctx.moveTo(x + k * r * 0.42, y - h);
      ctx.lineTo(x + k * r * 0.5, y + ry);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    ctx.stroke(body);
    ellipse(ctx, x, y - h, r * 0.88, ry * 0.9, { fill: '#5b4326', stroke: INK, width: 0.8 });
    for (const f of catches) ellipse(ctx, x + f.dx, y - h + f.dy - 0.4, r * 0.42, r * 0.17, { fill: f.color, stroke: INK, width: 0.45, rotation: f.tilt });
  });
}

function drawPot(ctx: Ctx2D, x: number, y: number, r: number): void {
  const t = shades(WICKER);
  softBlob(ctx, x + r * 0.45, y + 0.3, r * 1.4, r * 0.5, EARTH_SHADOW, 0.25);
  const body = new Path2D();
  body.moveTo(x - r, y);
  body.bezierCurveTo(x - r, y - r * 1.55, x + r, y - r * 1.55, x + r, y);
  body.ellipse(x, y, r, r * 0.36, 0, 0, Math.PI, false);
  body.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [[0, t.light], [0.5, t.base], [1, t.deep]]);
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  ctx.strokeStyle = rgba(t.deep, 0.85);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (const k of [-0.6, 0, 0.6]) {
    ctx.moveTo(x + k * r, y);
    ctx.quadraticCurveTo(x + k * r * 0.9, y - r * 1.3, x, y - r * 1.15);
  }
  for (const k of [0.35, 0.7]) {
    ctx.moveTo(x - r, y - r * k);
    ctx.quadraticCurveTo(x, y - r * k + r * 0.4, x + r, y - r * k);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ellipse(ctx, x - r * 0.15, y - r * 0.45, r * 0.34, r * 0.28, { fill: '#2b2118', stroke: INK, width: 0.5 });
}

/** A little pile of wicker lobster pots. */
export function addPots(st: Stage, u: number, v: number, n = 3): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  const r = 2.1;
  scene.add(u + v, () => {
    drawPot(ctx, x - r * 1.05, y, r);
    if (n > 1) drawPot(ctx, x + r * 1.05, y + 0.6, r);
    if (n > 2) drawPot(ctx, x, y - r * 1.15, r);
  });
}

/** A post with a hanging lantern and a soft pool of light. */
export function addLanternPost(st: Stage, u: number, v: number, h = 10): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  const arm = 3.2;
  scene.add(u + v, () => {
    softBlob(ctx, x + 1, y + 0.5, 2.6, 1.1, EARTH_SHADOW, 0.3);
    for (const [col, w] of [[INK, 2.2], [WOOD.base, 1.1]] as const) {
      line(ctx, [[x, y], [x, y - h]], col, w);
      line(ctx, [[x, y - h + 0.6], [x + arm, y - h + 0.6]], col, w * 0.85);
    }
    const lx = x + arm;
    const ly = y - h + 1.8;
    softBlob(ctx, lx, ly + 1.5, 6, 5, LANTERN_GLOW, 0.5);
    line(ctx, [[lx, ly - 1.2], [lx, ly]], INK, 0.7);
    shape(ctx, [[lx - 1.3, ly], [lx + 1.3, ly], [lx + 1.3, ly + 3], [lx - 1.3, ly + 3]], { fill: LANTERN_GLOW, stroke: INK, width: 0.7 });
    shape(ctx, [[lx - 1.8, ly], [lx, ly - 1.5], [lx + 1.8, ly]], { fill: '#4a3a2b', stroke: INK, width: 0.6 });
  });
}

export interface WalkwayOpts {
  u: number;
  v: number;
  len: number;
  /** Axis the walkway runs along. */
  dir: 'u' | 'v';
  w?: number;
  /** Height of the walking surface. */
  z?: number;
  wood?: string;
  /** A rope rail along the far edge. */
  rail?: boolean;
  /** 'water' draws foam rings at the pile feet. */
  base?: 'land' | 'water';
}

const WALK_SEGMENT = 6;
const WALK_PLANK = 1.5;
const WALK_THICK = 1;
const RAIL_H = 3;

/** A plank walkway on piles. It is painted in short segments so that boats and huts in front of it sort correctly. */
export function addWalkway(st: Stage, o: WalkwayOpts): void {
  const { ctx, iso, scene } = st;
  const w = o.w ?? 3.2;
  const z = o.z ?? 3.4;
  const wood = o.wood ?? '#a57f52';
  const tones = shades(wood);
  const water = o.base === 'water';
  const n = Math.max(1, Math.round(o.len / WALK_SEGMENT));
  const G = (s: number, t: number): Vec2 => (o.dir === 'u' ? [o.u + s, o.v + t] : [o.u + t, o.v + s]);
  const P = (s: number, t: number, h = 0): Vec2 => {
    const g = G(s, t);
    return iso(g[0], g[1], h);
  };
  for (let i = 0; i < n; i++) {
    const s0 = (o.len / n) * i;
    const s1 = (o.len / n) * (i + 1);
    const mid = G((s0 + s1) / 2, w / 2);
    const last = i === n - 1;
    scene.add(mid[0] + mid[1] + 0.4, () => {
      ctx.save();
      ctx.lineCap = 'round';
      shape(ctx, [P(s0, -0.2), P(s1, -0.2), P(s1, w + 1.4), P(s0, w + 1.4)], { fill: rgba(water ? WATER_SHADOW : EARTH_SHADOW, water ? 0.3 : 0.2) });
      const piles = last ? [(s0 + s1) / 2, s1 - 0.4] : [(s0 + s1) / 2];
      for (const s of piles) {
        for (const t of [0.5, w - 0.5]) {
          const foot = P(s, t, -0.8);
          const head = P(s, t, z - WALK_THICK + 0.05);
          line(ctx, [foot, head], INK, 2.2);
          line(ctx, [foot, head], tones.deep, 1.2);
          if (water) ellipse(ctx, foot[0], foot[1] + 0.3, 2, 0.8, { stroke: rgba(SEA.foam, 0.85), width: 0.8 });
        }
      }
      drawPrism(ctx, iso, { poly: [G(s0, 0), G(s1, 0), G(s1, w), G(s0, w)], z0: z - WALK_THICK, h: WALK_THICK, stone: wood, tones, top: tones.light, lineWidth: 0.9 });
      ctx.strokeStyle = rgba(INK, 0.35);
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (let k = WALK_PLANK; k < s1 - s0 - 0.2; k += WALK_PLANK) {
        const a = P(s0 + k, 0, z);
        const b = P(s0 + k, w, z);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
      if (o.rail) {
        const t = w - 0.3;
        const stations = i === 0 ? [s0, s1] : [s1];
        for (const s of stations) {
          const foot = P(s, t, z);
          const head = P(s, t, z + RAIL_H);
          line(ctx, [foot, head], INK, 1.8);
          line(ctx, [foot, head], tones.base, 0.9);
        }
        line(ctx, [P(s0, t, z + RAIL_H * 0.8), P(s1, t, z + RAIL_H * 0.8)], rgba(INK, 0.85), 0.8);
      }
      ctx.restore();
    });
  }
}
