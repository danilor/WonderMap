import { mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, shades, shape } from '../kit/draw';
import type { Shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { inPlaneClip, planePoly } from './town-houses-geom';
import type { Wall } from './town-houses-geom';

/** Wall materials. Everything is painted in the local frame of a face (x along the wall, y up). */

export type WallKind = 'plaster' | 'stone' | 'brick' | 'timber' | 'planks' | 'wattle' | 'logs' | 'hedge';
export type FramePattern = 'studs' | 'cross' | 'diamond' | 'herring' | 'brace';

export interface WallStyle {
  kind: WallKind;
  color: string;
  /** Colour of the timber frame (kind `timber`). */
  frame?: string;
  pattern?: FramePattern;
  /** Colour of a low stone foot. */
  plinth?: string;
  /** Pale dressed stones on the corners. */
  quoins?: boolean;
  /** Timber: height of the middle rail as a fraction of the wall (0.5 by default), `false` for none. */
  rail?: number | false;
  /** 0..1: stains, cracks and bare patches. */
  wear?: number;
}

export interface WallOptions {
  /** Bays of the face: timber posts stand between them. */
  cells?: number;
  /** Height of the shadow the eave throws on the top of the face. */
  eave?: number;
  /** Shadow along the slanted roof edges of a gable. */
  rake?: boolean;
}

export const PLASTER = {
  cream: '#e6d6ae',
  white: '#eee6d2',
  ochre: '#d8b574',
  butter: '#e9d08a',
  rose: '#dcb09b',
  sage: '#b9c5a0',
  sky: '#a9bcc8',
  clay: '#cf9b74',
} as const;

export const STONES = { gray: '#aaa69c', warm: '#bba98b', brown: '#9b8671', slate: '#8c9094', pale: '#cfc5ad' } as const;
export const BRICKS = { red: '#ad553e', orange: '#c26d41', brown: '#8a5a45', buff: '#cba972' } as const;
export const TIMBER = { dark: '#4a3526', brown: '#5f4430', gray: '#6d5f50', oak: '#7a5a3a' } as const;

interface Surface {
  len: number;
  h: number;
  /** Highest point of the face (taller than `h` under a gable). */
  top: number;
  lit: boolean;
  tone: Shades;
  st: WallStyle;
  rand: Rng;
  cells: number;
}

const shadeHi = (s: Surface) => (s.lit ? s.tone.highlight : s.tone.base);

function beam(ctx: Ctx2D, a: Vec2, b: Vec2, w: number, color: string, lit: boolean): void {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (-(b[1] - a[1]) / d) * (w / 2);
  const ny = ((b[0] - a[0]) / d) * (w / 2);
  shape(ctx, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], {
    fill: color,
    stroke: rgba('#140d07', 0.6),
    width: 0.45,
  });
  if (lit) shape(ctx, [[a[0] + nx * 0.55, a[1] + ny * 0.55], [b[0] + nx * 0.55, b[1] + ny * 0.55]], { stroke: rgba('#e8c79a', 0.28), width: 0.5, closed: false });
}

function mottle(ctx: Ctx2D, s: Surface, density: number): void {
  const n = Math.round((s.len * s.top) / density);
  for (let i = 0; i < n; i++) {
    const w = s.rand.range(3.5, 10);
    const hh = s.rand.range(2, 5.5);
    const c = s.rand.chance(0.5) ? rgba(shadeHi(s), 0.2) : rgba(s.tone.deep, 0.13);
    ellipse(ctx, s.rand.range(0, s.len), s.rand.range(0, s.top), w / 2, hh / 2, { fill: c });
  }
}

function crack(ctx: Ctx2D, s: Surface): void {
  let x = s.rand.range(2, s.len - 2);
  let y = s.rand.range(s.h * 0.35, s.h);
  const pts: Vec2[] = [[x, y]];
  for (let i = 0; i < 4; i++) {
    x += s.rand.range(-2.2, 2.2);
    y -= s.rand.range(2, 4.2);
    pts.push([x, y]);
  }
  shape(ctx, pts, { stroke: rgba(s.tone.deep, 0.55), width: 0.5, closed: false });
}

function plaster(ctx: Ctx2D, s: Surface): void {
  const wear = s.st.wear ?? 0.25;
  mottle(ctx, s, 80 - 40 * wear);
  for (let i = 0; i < Math.round(wear * 3); i++) crack(ctx, s);
  if (wear > 0.45) {
    // Bare lath and brick where the plaster has fallen off.
    const x = s.rand.range(2, s.len - 9);
    const patch: Vec2[] = [[x, 0.5], [x + 3, 4.8], [x + 8, 5.8], [x + 9, 0.5]];
    shape(ctx, patch, { fill: mix(BRICKS.brown, s.tone.shade, 0.25), stroke: rgba(s.tone.deep, 0.5), width: 0.5, smooth: true });
  }
}

function rubble(ctx: Ctx2D, s: Surface): void {
  const { len, top, rand, tone } = s;
  const pal = s.lit
    ? [tone.highlight, tone.light, tone.light, tone.base, mix(tone.base, tone.shade, 0.5)]
    : [mix(tone.base, tone.shade, 0.45), tone.shade, tone.shade, tone.deep, mix(tone.shade, tone.base, 0.5)];
  ctx.fillStyle = mix(tone.deep, '#1c140d', 0.5);
  ctx.fillRect(0, 0, len, top);
  const j = () => rand.range(-0.55, 0.55);
  ctx.beginPath();
  for (let y = 0; y < top; ) {
    const rh = rand.range(3.9, 5.7);
    for (let x = -rand.range(0, 5); x < len; ) {
      const sw = rand.range(4.8, 10.5);
      const x0 = x + 0.45;
      const x1 = x + sw - 0.45;
      const y0 = y + 0.4;
      const y1 = y + rh - 0.4;
      shape(ctx, [[x0 + j(), y0 + j()], [(x0 + x1) / 2, y0 + j()], [x1 + j(), y0 + j()], [x1 + j(), y1 + j()], [(x0 + x1) / 2, y1 + j()], [x0 + j(), y1 + j()]], {
        fill: rand.pick(pal),
        smooth: true,
      });
      if (s.lit) {
        ctx.moveTo(x0 + 1.2, y1 - 0.2);
        ctx.lineTo(x1 - 1.2, y1 - 0.2);
      }
      x += sw;
    }
    y += rh;
  }
  ctx.strokeStyle = rgba(tone.highlight, 0.4);
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

function brick(ctx: Ctx2D, s: Surface): void {
  const { len, top, rand, tone } = s;
  ctx.fillStyle = s.lit ? mix(tone.light, '#efe5c8', 0.5) : mix(tone.shade, '#b9ad94', 0.4);
  ctx.fillRect(0, 0, len, top);
  const rh = 3.2;
  const bl = 6.8;
  for (let y = 0, r = 0; y < top; y += rh, r++) {
    for (let x = -(r % 2) * bl * 0.5; x < len; x += bl) {
      const c = rand.chance(0.18) ? (s.lit ? tone.highlight : tone.light) : rand.chance(0.18) ? tone.deep : s.lit ? tone.base : tone.shade;
      ctx.fillStyle = mix(c, '#7a3a28', rand.range(0, 0.18));
      ctx.fillRect(x + 0.35, y + 0.35, bl - 0.7, rh - 0.7);
    }
  }
}

function beams(ctx: Ctx2D, s: Surface): void {
  const { len, h, cells, st } = s;
  const col = st.frame ?? TIMBER.dark;
  const foot = st.plinth ? 3.2 : 0;
  const xs = Array.from({ length: cells + 1 }, (_, i) => (i * len) / cells);
  const rail = foot + (h - foot) * (st.rail === false ? 0.5 : (st.rail ?? 0.5));
  const pattern = st.pattern ?? 'cross';
  const panel = (x0: number, x1: number): void => {
    const lo = foot + 1.1;
    const hi = h - 1.2;
    if (pattern === 'studs') {
      for (let x = x0 + 4.2; x < x1 - 1.5; x += 4.4) beam(ctx, [x, lo], [x, hi], 1.3, col, s.lit);
    } else if (pattern === 'cross') {
      beam(ctx, [x0 + 1, lo], [x1 - 1, hi], 1.5, col, s.lit);
      beam(ctx, [x0 + 1, hi], [x1 - 1, lo], 1.5, col, s.lit);
    } else if (pattern === 'diamond') {
      const n = Math.max(2, Math.round((x1 - x0) / 7));
      for (let i = 0; i < n; i++) {
        const a = x0 + ((x1 - x0) * i) / n;
        const b = x0 + ((x1 - x0) * (i + 1)) / n;
        beam(ctx, [a, rail], [(a + b) / 2, hi], 1.2, col, s.lit);
        beam(ctx, [(a + b) / 2, hi], [b, rail], 1.2, col, s.lit);
        beam(ctx, [a, rail], [(a + b) / 2, lo], 1.2, col, s.lit);
        beam(ctx, [(a + b) / 2, lo], [b, rail], 1.2, col, s.lit);
      }
    } else if (pattern === 'herring') {
      const n = Math.max(2, Math.round((x1 - x0) / 3.6));
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
        const flip = i % 2 === 0 ? 1 : -1;
        beam(ctx, [x - 1.5 * flip, lo], [x + 1.5 * flip, rail - 0.5], 0.9, col, false);
        beam(ctx, [x - 1.5 * flip, rail + 0.5], [x + 1.5 * flip, hi], 0.9, col, false);
      }
    } else {
      beam(ctx, [x0 + 0.5, hi - 6], [x0 + 6, hi], 1.5, col, s.lit);
      beam(ctx, [x1 - 0.5, hi - 6], [x1 - 6, hi], 1.5, col, s.lit);
      beam(ctx, [(x0 + x1) / 2, lo], [(x0 + x1) / 2, hi], 1.2, col, s.lit);
    }
  };
  for (let i = 0; i < cells; i++) panel(xs[i]!, xs[i + 1]!);
  beam(ctx, [0, foot + 1.2], [len, foot + 1.2], 2.4, col, s.lit);
  beam(ctx, [0, h - 1.3], [len, h - 1.3], 2.6, col, s.lit);
  if (st.rail !== false) beam(ctx, [0, rail], [len, rail], 1.7, col, s.lit);
  for (const x of xs) beam(ctx, [x, foot], [x, h], x === 0 || x === len ? 2.8 : 2.2, col, s.lit);
}

function timberFrame(ctx: Ctx2D, s: Surface): void {
  plaster(ctx, s);
  beams(ctx, s);
}

function planks(ctx: Ctx2D, s: Surface): void {
  const { len, top, rand, tone } = s;
  const wear = s.st.wear ?? 0.3;
  for (let x = 0; x < len; ) {
    const bw = rand.range(3.4, 4.9);
    const c = mix(s.lit ? tone.base : tone.shade, rand.chance(0.5) ? tone.highlight : tone.deep, rand.range(0, 0.3));
    ctx.fillStyle = c;
    ctx.fillRect(x, 0, bw, top);
    ctx.fillStyle = rgba(tone.deep, 0.75);
    ctx.fillRect(x, 0, 0.55, top);
    const gx = x + bw * rand.range(0.3, 0.7);
    const gy = rand.range(0, top - 8);
    shape(ctx, [[gx, gy], [gx + rand.range(-0.4, 0.4), gy + rand.range(5, 12)]], { stroke: rgba(tone.deep, 0.32), width: 0.45, closed: false });
    if (rand.chance(wear * 0.5)) {
      const gap = rand.range(2, 6);
      ctx.fillStyle = rgba('#17110b', 0.8);
      ctx.fillRect(x + 0.6, rand.range(0, top - gap), bw - 1.2, gap);
    }
    x += bw;
  }
  ctx.fillStyle = rgba(tone.deep, 0.5);
  for (let x = 1.8; x < len; x += 9) {
    for (const y of [2.2, s.h * 0.5, s.h - 2.2]) ctx.fillRect(x + rand.range(-0.5, 0.5), y, 0.7, 0.7);
  }
  if (wear > 0.6) ramshackle(ctx, s);
}

/** Odd boards, a diagonal brace and a nailed patch: the look of a shack that was mended many times. */
function ramshackle(ctx: Ctx2D, s: Surface): void {
  const { len, top, rand, tone } = s;
  const base = s.lit ? tone.base : tone.shade;
  for (let i = 0; i < Math.round(len / 6); i++) {
    const bw = rand.range(3.4, 4.6);
    const x = rand.range(0, len - bw);
    const y = rand.range(0, top * 0.55);
    const hh = Math.min(rand.range(top * 0.35, top), top - y);
    ctx.fillStyle = mix(base, rand.pick(['#b79c6a', '#6e6a64', '#946a43', '#c2b497']), rand.range(0.35, 0.65));
    ctx.fillRect(x, y, bw, hh);
    ctx.fillStyle = rgba(tone.deep, 0.75);
    ctx.fillRect(x, y, 0.55, hh);
  }
  const bx = rand.range(1, len * 0.35);
  const bl = len * rand.range(0.4, 0.55);
  const brace: Vec2[] = [[bx, 1.5], [bx + 2.6, 1.5], [bx + bl + 2.6, top - 1.5], [bx + bl, top - 1.5]];
  shape(ctx, brace, { fill: mix(base, '#4a3526', 0.35), stroke: rgba('#140d07', 0.7), width: 0.5 });
  for (const [x, y] of [[bx + 1.3, 2.5], [bx + bl + 1.3, top - 2.5]] as const) ctx.fillRect(x - 0.4, y - 0.4, 0.9, 0.9);
  const px = rand.range(len * 0.45, Math.max(len * 0.45 + 1, len - 12));
  const py = rand.range(top * 0.15, top * 0.45);
  ctx.fillStyle = mix(base, '#c7b48a', 0.4);
  ctx.fillRect(px, py, 8, 6);
  ctx.strokeStyle = rgba('#140d07', 0.7);
  ctx.lineWidth = 0.5;
  ctx.strokeRect(px, py, 8, 6);
  ctx.fillStyle = rgba(tone.deep, 0.8);
  for (const [dx, dy] of [[1, 1], [7, 1], [1, 5], [7, 5]] as const) ctx.fillRect(px + dx - 0.4, py + dy - 0.4, 0.9, 0.9);
}

function wattle(ctx: Ctx2D, s: Surface): void {
  plaster(ctx, { ...s, st: { ...s.st, wear: 0.3 } });
  const { len, top, rand, tone } = s;
  const stick = mix(tone.deep, '#6a4a2a', 0.5);
  const patches = Math.max(1, Math.round(len / 22));
  for (let i = 0; i < patches; i++) {
    const w = rand.range(10, 18);
    const x = rand.range(0, len - w);
    const y = rand.range(1, Math.max(2, top - 14));
    const hh = rand.range(9, 14);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + hh / 2, w / 2, hh / 2, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = mix(stick, tone.base, 0.25);
    ctx.fillRect(x, y, w, hh);
    ctx.strokeStyle = rgba('#2a1a0c', 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let sx = x + 1; sx < x + w; sx += 3.4) {
      ctx.moveTo(sx, y);
      ctx.lineTo(sx, y + hh);
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(tone.highlight, 0.6);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let wy = y + 1; wy < y + hh; wy += 2.3) {
      ctx.moveTo(x, wy);
      ctx.quadraticCurveTo(x + w * 0.25, wy + 0.8, x + w * 0.5, wy);
      ctx.quadraticCurveTo(x + w * 0.75, wy - 0.8, x + w, wy);
    }
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, x + w / 2, y + hh / 2, w / 2, hh / 2, { stroke: rgba('#2a1a0c', 0.5), width: 0.5 });
  }
}

function logs(ctx: Ctx2D, s: Surface): void {
  const { len, top, rand, tone } = s;
  const rh = 4.8;
  ctx.fillStyle = tone.deep;
  ctx.fillRect(0, 0, len, top);
  for (let y = 0; y < top; y += rh) {
    const g = linearGradient(ctx, 0, y, 0, y + rh, s.lit ? [tone.highlight, tone.base, tone.shade] : [tone.base, tone.shade, tone.deep]);
    shape(ctx, [[-1, y + 0.3], [len + 1, y + 0.3], [len + 1, y + rh - 0.3], [-1, y + rh - 0.3]], { fill: g, stroke: rgba('#1a120a', 0.7), width: 0.5 });
    for (let x = rand.range(0, 6); x < len; x += rand.range(7, 14)) {
      shape(ctx, [[x, y + rh * 0.55], [x + rand.range(2, 5), y + rh * 0.5]], { stroke: rgba(tone.deep, 0.45), width: 0.45, closed: false });
    }
  }
}

function hedge(ctx: Ctx2D, s: Surface): void {
  const { len, top, rand, tone } = s;
  ctx.fillStyle = s.lit ? tone.base : tone.shade;
  ctx.fillRect(0, 0, len, top);
  const pal = s.lit ? [tone.highlight, tone.light, tone.light, tone.base] : [tone.base, tone.shade, tone.deep, tone.light];
  for (let i = 0; i < Math.round((len * top) / 3.4); i++) {
    ellipse(ctx, rand.range(0, len), rand.range(0, top), rand.range(1.1, 2.3), rand.range(0.9, 1.8), { fill: rand.pick(pal), rotation: rand.range(-1, 1) });
  }
  ctx.fillStyle = rgba(tone.deep, 0.35);
  ctx.fillRect(0, 0, len, 1.6);
}

const SURFACES: Record<Exclude<WallStyle['kind'], 'stone'> | 'rubble', (ctx: Ctx2D, s: Surface) => void> = {
  plaster,
  rubble,
  brick,
  timber: timberFrame,
  planks,
  wattle,
  logs,
  hedge,
};

function foot(ctx: Ctx2D, s: Surface): void {
  const { len, rand } = s;
  const color = s.st.plinth!;
  const tone = shades(color);
  const hh = 3.4;
  ctx.fillStyle = s.lit ? tone.light : tone.shade;
  ctx.fillRect(0, 0, len, hh);
  ctx.strokeStyle = rgba(tone.deep, 0.6);
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(0, hh);
  ctx.lineTo(len, hh);
  for (let x = rand.range(0, 4); x < len; x += rand.range(4.5, 8.5)) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, hh);
  }
  ctx.stroke();
}

function quoins(ctx: Ctx2D, s: Surface): void {
  const light = s.lit ? mix(s.tone.highlight, '#fff6dc', 0.4) : mix(s.tone.light, s.tone.shade, 0.3);
  const z0 = s.st.plinth ? 3.4 : 0;
  for (const edge of [0, 1]) {
    let k = 0;
    for (let y = z0; y < s.h - 1; y += 4.8, k++) {
      const w = k % 2 ? 4.2 : 6.2;
      const x = edge === 0 ? 0 : s.len - w;
      shape(ctx, [[x, y + 0.25], [x + w, y + 0.25], [x + w, y + 4.55], [x, y + 4.55]], { fill: light, stroke: rgba(s.tone.deep, 0.45), width: 0.45 });
    }
  }
}

/** Wall surface (without openings and outline). `outline` is the face polygon in local coordinates. */
export function paintWall(ctx: Ctx2D, wall: Wall, outline: readonly Vec2[], st: WallStyle, rand: Rng, o: WallOptions = {}): void {
  const top = Math.max(...outline.map((p) => p[1]));
  const tone = shades(st.color);
  const s: Surface = { len: wall.len, h: wall.h, top, lit: wall.lit, tone, st, rand, cells: Math.max(1, o.cells ?? 1) };
  inPlaneClip(ctx, wall.plane, outline, () => {
    ctx.fillStyle = linearGradient(ctx, 0, 0, wall.len, 0, wall.lit ? [tone.light, tone.base] : [tone.shade, tone.deep]);
    ctx.fillRect(-1, -1, wall.len + 2, top + 2);
    SURFACES[st.kind === 'stone' ? 'rubble' : st.kind](ctx, s);
    if (st.plinth) foot(ctx, s);
    if (st.quoins) quoins(ctx, s);
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 8, [[0, rgba('#1d160c', 0.3)], [1, rgba('#1d160c', 0)]]);
    ctx.fillRect(0, 0, wall.len, 8);
    if ((st.wear ?? 0.2) > 0.15 && st.kind !== 'logs') {
      ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 10, [[0, rgba('#3f4a26', 0.2 * (st.wear ?? 0.2))], [1, rgba('#3f4a26', 0)]]);
      ctx.fillRect(0, 0, wall.len, 10);
    }
    const eave = o.eave ?? 0;
    if (eave > 0) {
      ctx.fillStyle = linearGradient(ctx, 0, wall.h, 0, wall.h - eave, [[0, rgba('#1b1410', wall.lit ? 0.38 : 0.3)], [1, rgba('#1b1410', 0)]]);
      ctx.fillRect(0, wall.h - eave, wall.len, eave);
    }
    if (o.rake) {
      ctx.strokeStyle = rgba('#1b1410', 0.14);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, wall.h);
      ctx.lineTo(wall.len / 2, top);
      ctx.lineTo(wall.len, wall.h);
      ctx.stroke();
    }
  });
}

/** Ink outline of a face. */
export function outlineWall(ctx: Ctx2D, wall: Wall, outline: readonly Vec2[], width = 1): void {
  shape(ctx, planePoly(wall.plane, outline), { stroke: INK, width, join: 'round' });
}
