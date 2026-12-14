import { darken, lighten, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, rect, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, box, drawBox, strokeSegs, type Cam } from './town-regional';
import { door } from './town-regional-parts';

type Seg = [number, number, number, number];

/* Details of eastern buildings. The first group is painted in the plane of a wall (x along it, y up), the rest on the screen. */

/** A lacquered column with a stone foot and a gilded cap; `x` is its left edge. */
export function pillar(ctx: Ctx2D, x: number, h: number, color: string, gold: string, wd = 3.8): void {
  rect(ctx, x - 0.9, 0, wd + 1.8, 2.4, { fill: '#a39d90', stroke: rgba(INK, 0.7), width: 0.6 });
  rect(ctx, x, 2.4, wd, h - 2.4, { fill: linearGradient(ctx, x, 0, x + wd, 0, [lighten(color, 0.32), color, darken(color, 0.4)]), stroke: rgba(INK, 0.75), width: 0.7 });
  strokeSegs(ctx, [[x + wd * 0.26, 4.4, x + wd * 0.26, h - 4]], rgba('#ffffff', 0.34), 0.6);
  rect(ctx, x - 0.7, h - 3.8, wd + 1.4, 1.3, { fill: gold, stroke: rgba(INK, 0.6), width: 0.5 });
}

/** Painted tie beam under the eaves with a row of gilded studs. */
export function eaveBeam(ctx: Ctx2D, w: number, h: number, bh: number, color: string, panel: string, gold: string): void {
  rect(ctx, 0, h - bh, w, bh, { fill: linearGradient(ctx, 0, h - bh, 0, h, [darken(color, 0.12), lighten(color, 0.1)]), stroke: rgba(INK, 0.7), width: 0.7 });
  const n = Math.max(2, Math.round(w / 5.4));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    rect(ctx, i * step + 0.9, h - bh + 1.1, step - 1.8, Math.max(1, bh - 2.2), { fill: panel, stroke: rgba(INK, 0.4), width: 0.4 });
    dot(ctx, (i + 0.5) * step, h - bh / 2, Math.max(0.5, Math.min(1.1, bh * 0.17)), gold);
  }
}

/** A paper screen window with a wooden lattice. */
export function shoji(ctx: Ctx2D, x: number, y: number, w: number, h: number, frame: string, paper = '#f3ead0', glow = false): void {
  rect(ctx, x - 1.4, y - 1.4, w + 2.8, h + 2.8, { fill: frame, stroke: INK, width: 0.8 });
  const fill = glow ? linearGradient(ctx, x, y + h, x, y, ['#ffe9a6', '#f3c46a']) : linearGradient(ctx, x, y + h, x + w, y, [paper, darken(paper, 0.22)]);
  rect(ctx, x, y, w, h, { fill });
  const cols = Math.max(2, Math.round(w / 3.6));
  const rows = Math.max(2, Math.round(h / 3.6));
  const segs: Seg[] = [];
  for (let i = 1; i < cols; i++) segs.push([x + (i * w) / cols, y, x + (i * w) / cols, y + h]);
  for (let j = 1; j < rows; j++) segs.push([x, y + (j * h) / rows, x + w, y + (j * h) / rows]);
  strokeSegs(ctx, segs, frame, 0.8);
  rect(ctx, x - 2.2, y - 2.6, w + 4.4, 1.3, { fill: lighten(frame, 0.2), stroke: rgba(INK, 0.6), width: 0.5 });
}

/** A window with a diagonal lattice in front of a dark or glowing room. */
export function lattice(ctx: Ctx2D, x: number, y: number, w: number, h: number, frame: string, glow = false): void {
  rect(ctx, x - 1.4, y - 1.4, w + 2.8, h + 2.8, { fill: frame, stroke: INK, width: 0.8 });
  rect(ctx, x, y, w, h, { fill: glow ? linearGradient(ctx, x, y + h, x, y, ['#ffe29a', '#e69a45']) : linearGradient(ctx, x, y + h, x, y, ['#3b3028', '#17110b']) });
  clipped(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], () => {
    const segs: Seg[] = [];
    const st = 3.4;
    for (let k = -h; k < w + h; k += st) {
      segs.push([x + k, y, x + k + h, y + h]);
      segs.push([x + k + h, y, x + k, y + h]);
    }
    strokeSegs(ctx, segs, frame, 0.75);
  });
  rect(ctx, x - 2.2, y - 2.6, w + 4.4, 1.3, { fill: lighten(frame, 0.2), stroke: rgba(INK, 0.6), width: 0.5 });
}

/** A moon window: a round opening with spokes. */
export function moonWin(ctx: Ctx2D, cx: number, cy: number, r: number, frame: string, glow = false): void {
  ellipse(ctx, cx, cy, r + 1.8, r + 1.8, { fill: frame, stroke: INK, width: 0.9 });
  ellipse(ctx, cx, cy, r, r, { fill: linearGradient(ctx, cx - r, cy + r, cx + r, cy - r, glow ? ['#ffeaa8', '#e6a24a'] : ['#2f2820', '#0f0b07']), stroke: rgba(INK, 0.7), width: 0.6 });
  const spokes: Seg[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.4;
    spokes.push([cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  strokeSegs(ctx, spokes, frame, 0.8);
  ellipse(ctx, cx, cy, r * 0.5, r * 0.5, { stroke: frame, width: 0.7 });
}

/** A double door with gilded studs, a seam, ring handles and a lintel board. */
export function eastDoor(ctx: Ctx2D, x: number, w: number, h: number, color: string, gold: string): void {
  door(ctx, x, w, h, { color, studs: gold, frame: darken(color, 0.45) });
  strokeSegs(ctx, [[x + w / 2, 0.4, x + w / 2, h]], rgba(INK, 0.85), 1);
  for (const k of [-1, 1]) ellipse(ctx, x + w / 2 + k * 1.9, h * 0.46, 1, 1.25, { stroke: gold, width: 0.7 });
  rect(ctx, x - 3.4, h + 1.9, w + 6.8, 2.4, { fill: linearGradient(ctx, 0, h + 4.3, 0, h + 1.9, [darken(color, 0.3), lighten(color, 0.1)]), stroke: rgba(INK, 0.8), width: 0.7 });
  dot(ctx, x + w / 2, h + 3.1, 0.8, gold);
}

/** A flight of stone steps in front of a wall: `(u, v)` is the foot of the wall, the steps run towards the viewer. */
export function stairs(ctx: Ctx2D, c: Cam, rand: Rng, u: number, v: number, wd: number, steps: number, rise: number, depth: number, color: string, lid: string): void {
  const wall = { kind: 'stone', color, course: 4 } as const;
  for (let i = 0; i < steps; i++) {
    const bx = box(u - (i + 1) * depth, v, depth, wd, rise * (steps - i));
    drawBox(ctx, c, bx, rand, { left: { wall }, right: { wall }, top: lid });
  }
}

/** A stone garden lantern; `(x, y)` is the centre of its foot. */
export function stoneLantern(ctx: Ctx2D, x: number, y: number, s = 1, glow = true): void {
  const stone = '#a8a296';
  const g = (x0: number, x1: number): CanvasGradient => linearGradient(ctx, x0, 0, x1, 0, [lighten(stone, 0.28), stone, darken(stone, 0.4)]);
  const sk = { stroke: INK, width: 0.8 } as const;
  shape(ctx, [[x - 4.6 * s, y], [x + 4.6 * s, y], [x + 3.6 * s, y - 2.4 * s], [x - 3.6 * s, y - 2.4 * s]], { fill: g(x - 4.6 * s, x + 4.6 * s), ...sk });
  rect(ctx, x - 1.4 * s, y - 8.4 * s, 2.8 * s, 6.2 * s, { fill: g(x - 1.4 * s, x + 1.4 * s), ...sk });
  shape(ctx, [[x - 4 * s, y - 8.4 * s], [x + 4 * s, y - 8.4 * s], [x + 3 * s, y - 9.8 * s], [x - 3 * s, y - 9.8 * s]], { fill: g(x - 4 * s, x + 4 * s), ...sk });
  rect(ctx, x - 3 * s, y - 14.2 * s, 6 * s, 4.4 * s, { fill: g(x - 3 * s, x + 3 * s), ...sk });
  rect(ctx, x - 1.5 * s, y - 13.4 * s, 3 * s, 2.8 * s, { fill: glow ? '#ffd978' : '#2b2118', stroke: rgba(INK, 0.8), width: 0.5 });
  shape(ctx, [[x - 5.4 * s, y - 14.2 * s], [x + 5.4 * s, y - 14.2 * s], [x + 2.4 * s, y - 17.8 * s], [x - 2.4 * s, y - 17.8 * s]], { fill: g(x - 5.4 * s, x + 5.4 * s), ...sk });
  dot(ctx, x, y - 18.6 * s, 1.3 * s, stone);
  ellipse(ctx, x, y - 12 * s, 6 * s, 6 * s, { fill: rgba('#ffd978', glow ? 0.16 : 0) });
}

/** A clump of bamboo; `(x, y)` is the middle of its foot. */
export function bambooClump(ctx: Ctx2D, rand: Rng, x: number, y: number, n: number, hgt: number): void {
  const stalks: Array<{ x: number; top: Vec2; h: number }> = [];
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * 3.4 + rand.range(-1, 1);
    const h = hgt * rand.range(0.72, 1);
    stalks.push({ x: bx, h, top: [bx + rand.range(-3, 3), y - h] });
  }
  stalks.sort((a, b) => a.h - b.h);
  for (const [i, st] of stalks.entries()) {
    const col = i % 2 ? '#86b04c' : '#6f9e3e';
    const base: Vec2 = [st.x, y + (i % 2) * 1.4];
    line(ctx, [base, st.top], INK, 3.2);
    line(ctx, [base, st.top], col, 1.9);
    strokeSegs(ctx, [[base[0] - 0.4, base[1] - 2, st.top[0] - 0.4, st.top[1] + 2]], rgba('#ffffff', 0.3), 0.6);
    const nodes: Seg[] = [];
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      const nx = base[0] + (st.top[0] - base[0]) * t;
      const ny = base[1] + (st.top[1] - base[1]) * t;
      nodes.push([nx - 1.6, ny, nx + 1.6, ny]);
    }
    strokeSegs(ctx, nodes, darken(col, 0.45), 0.9);
  }
  for (const st of stalks) {
    for (let l = 0; l < 3; l++) {
      const d = l === 1 ? 0.2 : l === 0 ? -1 : 1;
      const tx = st.top[0];
      const ty = st.top[1] + 6 + l * 3.4;
      const tip: Vec2 = [tx + d * 8 + rand.range(-1, 1), ty + 4.5 + rand.range(0, 2)];
      shape(ctx, [[tx, ty], [tx + d * 4, ty - 2.2], tip, [tx + d * 3.6, ty + 0.4]], { fill: l % 2 ? '#5f9034' : '#7aa83f', stroke: rgba(INK, 0.7), width: 0.6, smooth: true });
    }
  }
}

/** A potted pine, trimmed small. */
export function bonsai(ctx: Ctx2D, x: number, y: number, s = 1): void {
  shape(ctx, [[x - 4.4 * s, y - 5 * s], [x + 4.4 * s, y - 5 * s], [x + 3.2 * s, y], [x - 3.2 * s, y]], { fill: linearGradient(ctx, x - 4.4 * s, 0, x + 4.4 * s, 0, ['#b9835a', '#8d5a3a', '#5e3a24']), stroke: INK, width: 0.8 });
  line(ctx, [[x, y - 5 * s], [x - 1 * s, y - 9 * s], [x + 1.4 * s, y - 12 * s]], INK, 2.6 * s, { smooth: true });
  line(ctx, [[x, y - 5 * s], [x - 1 * s, y - 9 * s], [x + 1.4 * s, y - 12 * s]], '#6a4a2c', 1.4 * s, { smooth: true });
  for (const [dx, dy, r] of [[-4.4, -10.4, 3.8], [3.8, -13, 4.2], [-0.4, -15.4, 3.4]] as const) {
    ellipse(ctx, x + dx * s, y + dy * s, r * s * 1.25, r * s * 0.75, { fill: '#4f8a3e', stroke: INK, width: 0.8 });
    ellipse(ctx, x + (dx - 0.8) * s, y + (dy - 0.8) * s, r * s * 0.8, r * s * 0.4, { fill: '#7db24f' });
  }
}

/** A gilded spire for the top of a roof; `(x, y)` is the apex. */
export function finial(ctx: Ctx2D, x: number, y: number, s: number, gold: string): void {
  const body = linearGradient(ctx, x - 2.6 * s, 0, x + 2.6 * s, 0, [lighten(gold, 0.4), gold, darken(gold, 0.35)]);
  rect(ctx, x - 1 * s, y - 4.6 * s, 2 * s, 5, { fill: body, stroke: INK, width: 0.7 });
  ellipse(ctx, x, y - 2.4 * s, 3.4 * s, 2.8 * s, { fill: body, stroke: INK, width: 0.8 });
  ellipse(ctx, x, y - 6.6 * s, 2.8 * s, 1 * s, { fill: body, stroke: INK, width: 0.7 });
  shape(ctx, [[x - 1.7 * s, y - 7 * s], [x + 1.7 * s, y - 7 * s], [x, y - 14.4 * s]], { fill: body, stroke: INK, width: 0.8 });
  dot(ctx, x, y - 15.2 * s, 1.1 * s, lighten(gold, 0.3));
}

/** A hanging scroll-like flag on a short pole with the cloth fluttering sideways: no lettering, only a stripe pattern. */
export function streamer(ctx: Ctx2D, x: number, y: number, hgt: number, color: string, trim: string, dir = 1): void {
  const top = y - hgt;
  line(ctx, [[x, y], [x, top]], INK, 2.4);
  line(ctx, [[x, y], [x, top]], '#8b6a45', 1.2);
  dot(ctx, x, top - 0.6, 1.5, trim);
  const w = 5.4;
  const len = hgt * 0.62;
  const pts: Vec2[] = [[x + dir * 1, top + 1.6], [x + dir * (1 + w), top + 1.6]];
  for (let i = 1; i <= 6; i++) pts.push([x + dir * (1 + w + Math.sin(i * 1.1) * 1.6), top + 1.6 + (len * i) / 6]);
  pts.push([x + dir * (1 + w * 0.5), top + 1.6 + len + 3], [x + dir * 1, top + 1.6 + len]);
  shape(ctx, pts, { fill: linearGradient(ctx, x, top, x + dir * w, top + len, [lighten(color, 0.2), color, darken(color, 0.25)]), stroke: INK, width: 0.8 });
  line(ctx, [[x + dir * 1.6, top + 3.4], [x + dir * (w + 0.4), top + 3.4]], trim, 0.9);
  const stripe: Seg[] = [];
  for (let i = 0; i < 3; i++) stripe.push([x + dir * 1.6, top + 6 + i * 4, x + dir * (w + 0.4), top + 6 + i * 4]);
  strokeSegs(ctx, stripe, rgba(trim, 0.7), 0.8);
}
