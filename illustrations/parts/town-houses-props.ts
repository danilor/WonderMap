import { mix, rgba } from '../kit/colors';
import { dot, ellipse, linearGradient, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { FLOWERS } from './town-houses-details';
import { INK, inPlane, makeWall } from './town-houses-geom';
import type { Iso, Rig, Wall } from './town-houses-geom';
import { bush, tuft } from './settle-geom';

/** Things that stand around a house: barrels, wood piles, plants, ivy. */

type Paint = (ctx: Ctx2D, x: number, y: number, rand: Rng) => void;

/** Adds a sprite that stands on the ground point `(u, v)`; `r` is half of its footprint. */
export function addProp(rig: Rig, u: number, v: number, r: number, height: number, rand: Rng, paint: Paint, reachUp = 0): void {
  rig.add({
    box: { u0: u - r, u1: u + r, v0: v - r, v1: v + r, z0: 0, z1: height },
    reach: reachUp ? (iso) => [[iso(u, v, 0)[0], iso(u, v, 0)[1] - reachUp]] : undefined,
    paint(ctx, iso: Iso) {
      const p = iso(u, v, 0);
      paint(ctx, p[0], p[1], rand.fork(`prop${u.toFixed(0)}${v.toFixed(0)}`));
    },
  });
}

export function paintBarrel(ctx: Ctx2D, x: number, y: number, _rand: Rng, wood = '#8a5f3a', size = 1): void {
  const r = 4.2 * size;
  const h = 9.6 * size;
  const body = (): void => {
    ctx.beginPath();
    ctx.moveTo(x - r, y - h);
    ctx.quadraticCurveTo(x - r * 1.4, y - h / 2, x - r, y - 1);
    ctx.quadraticCurveTo(x, y + r * 0.9, x + r, y - 1);
    ctx.quadraticCurveTo(x + r * 1.4, y - h / 2, x + r, y - h);
    ctx.closePath();
  };
  ellipse(ctx, x + 1.2, y - 0.4, r * 1.3, r * 0.5, { fill: rgba('#1d160c', 0.28) });
  body();
  ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [mix(wood, '#ffe6b0', 0.3), wood, mix(wood, '#1a1020', 0.45)]);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.95);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = rgba('#241a12', 0.55);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (const dx of [-r * 0.5, 0, r * 0.5]) {
    ctx.moveTo(x + dx, y - h + 1);
    ctx.quadraticCurveTo(x + dx * 1.25, y - h / 2, x + dx, y - 0.5 + Math.abs(dx) * 0.1);
  }
  ctx.stroke();
  for (const f of [0.22, 0.74]) {
    const yy = y - h * f;
    ctx.strokeStyle = '#3b3a3c';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - r * 1.22, yy);
    ctx.quadraticCurveTo(x, yy + r * 0.55, x + r * 1.22, yy);
    ctx.stroke();
  }
  ellipse(ctx, x, y - h, r, r * 0.45, { fill: mix(wood, '#e8c890', 0.25), stroke: rgba(INK, 0.9), width: 0.7 });
  ellipse(ctx, x, y - h, r * 0.7, r * 0.28, { fill: rgba('#1a1008', 0.35) });
}

export function paintCrate(ctx: Ctx2D, x: number, y: number, _rand: Rng, wood = '#a07a4a', size = 1): void {
  const s = 5.6 * size;
  const top: Vec2[] = [[x, y - s * 1.55], [x + s * 0.87, y - s * 1.1], [x, y - s * 0.65], [x - s * 0.87, y - s * 1.1]];
  const left: Vec2[] = [[x - s * 0.87, y - s * 1.1], [x, y - s * 0.65], [x, y + s * 0.2], [x - s * 0.87, y - s * 0.25]];
  const right: Vec2[] = [[x, y - s * 0.65], [x + s * 0.87, y - s * 1.1], [x + s * 0.87, y - s * 0.25], [x, y + s * 0.2]];
  ellipse(ctx, x + 1.5, y + 0.3, s * 1.1, s * 0.45, { fill: rgba('#1d160c', 0.25) });
  shape(ctx, left, { fill: mix(wood, '#fff0c0', 0.12), stroke: INK, width: 0.8 });
  shape(ctx, right, { fill: mix(wood, '#1a1020', 0.3), stroke: INK, width: 0.8 });
  shape(ctx, top, { fill: mix(wood, '#fff0c0', 0.3), stroke: INK, width: 0.8 });
  ctx.strokeStyle = rgba(INK, 0.55);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.87, y - s * 0.68);
  ctx.lineTo(x, y - s * 0.23);
  ctx.moveTo(x, y - s * 0.23);
  ctx.lineTo(x + s * 0.87, y - s * 0.68);
  ctx.stroke();
}

/** A pile of split logs seen from the corner: log ends on the left, long sides on the right. */
export function addWoodpile(rig: Rig, u: number, v: number, len: number, rand: Rng, rows = 4): void {
  const depth = 6;
  const hh = rows * 3.3;
  rig.add({
    box: { u0: u, u1: u + depth, v0: v, v1: v + len, z0: 0, z1: hh },
    paint(ctx, iso) {
      const rnd = rand.fork(`wood${u}${v}`);
      const left = makeWall(iso, 'left', u, v, depth, len, 0, hh);
      const right = makeWall(iso, 'right', u, v, depth, len, 0, hh);
      const wood = ['#b88b57', '#a67a48', '#c79a63', '#946a3f'];
      inPlane(ctx, left.plane, () => {
        ctx.fillStyle = '#2a1c10';
        ctx.fillRect(0, 0, len, hh);
        for (let r = 0; r < rows; r++) {
          for (let x = 1.6 + (r % 2) * 1.6; x < len - 0.8; x += 3.3) {
            ellipse(ctx, x, 1.7 + r * 3.1, 1.55, 1.55, { fill: rnd.pick(wood), stroke: rgba('#2a1a0c', 0.9), width: 0.45 });
            dot(ctx, x, 1.7 + r * 3.1, 0.45, rgba('#6b4a2b', 0.8));
          }
        }
      });
      inPlane(ctx, right.plane, () => {
        for (let r = 0; r < rows; r++) {
          ctx.fillStyle = rnd.pick(['#7f5a35', '#8d643b', '#74512f']);
          ctx.fillRect(0, r * 3.3, depth, 3.1);
          ctx.fillStyle = rgba('#1a1008', 0.45);
          ctx.fillRect(0, r * 3.3 + 3, depth, 0.4);
        }
      });
      shape(ctx, [iso(u, v, hh), iso(u + depth, v, hh), iso(u + depth, v + len, hh), iso(u, v + len, hh)], { fill: '#9d7447', stroke: INK, width: 0.8 });
    },
  });
}

/** Flower and grass tufts on the ground. */
export function paintPlants(ctx: Ctx2D, x: number, y: number, rand: Rng, n = 4, spread = 6, colors: readonly string[] = FLOWERS): void {
  for (let i = 0; i < n; i++) {
    const px = x + rand.range(-spread, spread);
    const py = y + rand.range(-spread * 0.3, spread * 0.3);
    tuft(ctx, px, py, rand.range(3, 5), rand.chance(0.5) ? '#5b8a3c' : '#6f9a44', rand);
    if (rand.chance(0.7)) dot(ctx, px + rand.range(-1, 1), py - rand.range(3, 5), 0.95, rand.pick(colors));
  }
}

export function paintBush(ctx: Ctx2D, x: number, y: number, rand: Rng, color = '#4f7d3a', r = 6): void {
  bush(ctx, x, y - r * 0.4, r, color, INK, rand);
}

/** Ivy crawling up a wall from the ground. */
export function paintIvy(ctx: Ctx2D, wall: Wall, from: number, to: number, reach: number, rand: Rng): void {
  const greens = ['#4f7a3a', '#3f6a30', '#5d8a40', '#355b2b'];
  inPlane(ctx, wall.plane, () => {
    const n = Math.max(2, Math.round((to - from) / 5));
    for (let k = 0; k < n; k++) {
      let x = from + ((to - from) * (k + rand.next() * 0.8)) / n;
      let y = 0;
      const top = wall.h * reach * rand.range(0.5, 1);
      ctx.strokeStyle = rgba('#2d2a18', 0.8);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      const pts: Vec2[] = [];
      while (y < top) {
        y += rand.range(1.6, 3.4);
        x += rand.range(-1.8, 1.8);
        ctx.lineTo(x, y);
        pts.push([x, y]);
      }
      ctx.stroke();
      for (const [px, py] of pts) {
        for (let j = 0; j < 3; j++) {
          ellipse(ctx, px + rand.range(-2.2, 2.2), py + rand.range(-1.6, 1.6), rand.range(1.2, 2), rand.range(0.9, 1.5), {
            fill: rand.pick(greens),
            rotation: rand.range(-1.4, 1.4),
            stroke: rgba('#16210f', 0.5),
            width: 0.3,
          });
        }
      }
    }
  });
}
