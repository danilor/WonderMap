import { darken, lighten, mix, rgba } from '../kit/colors';
import { defineTerrain } from '../kit/define';
import { clipped, line, linearGradient, shape, softBlob } from '../kit/draw';
import { blotches, noiseTile, speckles, wrapped } from '../kit/texture';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { layPavers } from '../parts/town-ground';
import type { Paver } from '../parts/town-ground';

const SLABS = ['#c6bfae', '#bdb6a5', '#cfc8b7', '#b6af9f', '#cbc1ab', '#c0bbad', '#d2ccbd', '#bab3a0'];

interface Slab {
  at: Paver;
  tone: string;
  outline: Vec2[];
  patches: { x: number; y: number; rx: number; ry: number; color: string; alpha: number }[];
  cracks: Vec2[][];
  lichen: { x: number; y: number; r: number; color: string }[];
}

/** Hand-cut edges: every side gets a nudged mid-point and some corners are chipped off. */
function cut(p: Paver, rand: Rng): Vec2[] {
  const n = p.pts.length;
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = p.pts[i]!;
    const b = p.pts[(i + 1) % n]!;
    const prev = p.pts[(i + n - 1) % n]!;
    if (rand.chance(0.22)) {
      const d0 = Math.hypot(prev[0] - a[0], prev[1] - a[1]) || 1;
      const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const c0 = rand.range(2.2, 5.5);
      const c1 = rand.range(2.2, 5.5);
      const u: Vec2 = [(prev[0] - a[0]) / d0, (prev[1] - a[1]) / d0];
      const v: Vec2 = [(b[0] - a[0]) / d1, (b[1] - a[1]) / d1];
      const k = rand.range(0.25, 0.5);
      out.push([a[0] + u[0] * c0, a[1] + u[1] * c0]);
      out.push([a[0] + (u[0] * c0 + v[0] * c1) * k, a[1] + (u[1] * c0 + v[1] * c1) * k]);
      out.push([a[0] + v[0] * c1, a[1] + v[1] * c1]);
    } else {
      out.push(a);
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = rand.range(0.35, 0.65);
    const o = rand.range(-0.6, 0.6);
    out.push([a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / len) * o, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / len) * o]);
  }
  return out;
}

/** Edges that face the light (top-left) get a pale line, the others a dark one. */
function bevel(ctx: Ctx2D, outline: readonly Vec2[]): void {
  const n = outline.length;
  const cx = outline.reduce((a, q) => a + q[0], 0) / n;
  const cy = outline.reduce((a, q) => a + q[1], 0) / n;
  const lit = new Path2D();
  const dim = new Path2D();
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % n]!;
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const to = nx + ny < 0 ? lit : dim;
    to.moveTo(a[0], a[1]);
    to.lineTo(b[0], b[1]);
  });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = rgba('#fff7e4', 0.5);
  ctx.stroke(lit);
  ctx.strokeStyle = rgba('#2c2418', 0.38);
  ctx.stroke(dim);
  ctx.restore();
}

function crack(p: Paver, rand: Rng): Vec2[] {
  const hw = p.w / 2;
  const hh = p.h / 2;
  const side = rand.int(0, 3);
  let x = side === 0 ? -hw : side === 1 ? hw : rand.range(-hw * 0.7, hw * 0.7);
  let y = side === 2 ? -hh : side === 3 ? hh : rand.range(-hh * 0.7, hh * 0.7);
  const aim = Math.atan2(-y + rand.range(-4, 4), -x + rand.range(-8, 8));
  const pts: Vec2[] = [[x, y]];
  const steps = rand.int(3, 5);
  for (let i = 0; i < steps; i++) {
    const a = aim + rand.range(-0.8, 0.8);
    const l = rand.range(2.5, 6);
    x += Math.cos(a) * l;
    y += Math.sin(a) * l;
    pts.push([x, y]);
  }
  return pts;
}

export default defineTerrain({
  id: 'flagstone',
  name: 'Flagstones',
  swatch: '#b9b3a4',
  order: 140,
  group: 'land',
  blurb: 'Big pale paving slabs in a running bond, for plazas and courtyards',
  colors: { base: '#b9b2a2', light: '#d2ccbd', dark: '#8f8878' },
  tileSize: 192,
  beach: false,
  maps: ['town'],
  texture({ ctx, size, rand, seed, colors }) {
    const joint = darken(colors.dark, 0.34);
    noiseTile(ctx, size, { colors: { base: joint, light: darken(colors.dark, 0.1), dark: darken(joint, 0.3) }, seed, cells: 6, contrast: 1, grain: 0.45 });

    const slabs: Slab[] = layPavers(size, rand, { rows: 8, sway: 1.3, width: [36, 58], gap: 0.8, jitter: 0.6 }).map((at) => {
      const patches = Array.from({ length: rand.int(2, 4) }, () => ({
        x: rand.range(-at.w / 2, at.w / 2),
        y: rand.range(-at.h / 2, at.h / 2),
        rx: rand.range(8, 18),
        ry: rand.range(4, 8),
        color: rand.chance(0.5) ? '#fff6e0' : '#6d6455',
        alpha: rand.range(0.1, 0.22),
      }));
      const lichen = rand.chance(0.3)
        ? Array.from({ length: rand.int(4, 8) }, () => ({ r: rand.range(0.5, 1.5), color: rand.pick(['#a5a45c', '#8f9a62', '#b3b070', '#7f8f6b']), x: 0, y: 0 }))
        : [];
      const cx = rand.range(-at.w * 0.35, at.w * 0.35);
      const cy = rand.range(-at.h * 0.3, at.h * 0.3);
      for (const l of lichen) {
        l.x = cx + rand.range(-5, 5);
        l.y = cy + rand.range(-3, 3);
      }
      return {
        at,
        tone: mix(rand.pick(SLABS), rand.chance(0.5) ? '#fff2d8' : '#3a3228', rand.range(0.02, 0.1)),
        outline: cut(at, rand),
        patches,
        cracks: rand.chance(0.4) ? [crack(at, rand)] : [],
        lichen,
      };
    });

    const each = (s: Slab, draw: (x: number, y: number) => void) => wrapped(size, s.at.x, s.at.y, Math.max(s.at.w, s.at.h) / 2 + 3, draw);

    for (const s of slabs) {
      each(s, (x, y) => {
        ctx.save();
        ctx.translate(x + 0.8, y + 1);
        shape(ctx, s.outline, { fill: rgba('#1b150e', 0.4) });
        ctx.restore();
      });
    }
    for (const s of slabs) {
      each(s, (x, y) => {
        ctx.save();
        ctx.translate(x, y);
        const { w, h } = s.at;
        const body = linearGradient(ctx, -w * 0.4, -h * 0.6, w * 0.4, h * 0.6, [lighten(s.tone, 0.07), s.tone, darken(s.tone, 0.08)]);
        shape(ctx, s.outline, { fill: body });
        clipped(ctx, s.outline, () => {
          for (const q of s.patches) softBlob(ctx, q.x, q.y, q.rx, q.ry, q.color, q.alpha);
          for (const c of s.cracks) {
            line(ctx, c, rgba('#2a2116', 0.55), 0.6);
            ctx.save();
            ctx.translate(0.5, 0.6);
            line(ctx, c, rgba('#fff4dc', 0.35), 0.5);
            ctx.restore();
          }
          for (const l of s.lichen) {
            ctx.fillStyle = rgba(l.color, 0.6);
            ctx.beginPath();
            ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        bevel(ctx, s.outline);
        shape(ctx, s.outline, { stroke: rgba('#2c2418', 0.3), width: 0.6 });
        ctx.restore();
      });
    }
    blotches(ctx, size, rand, { count: 14, color: '#7b7260', radius: [12, 28], alpha: 0.08, squash: 0.7 });
    speckles(ctx, size, rand, { count: 220, color: lighten(colors.light, 0.3), radius: [0.4, 0.8], alpha: 0.4 });
    speckles(ctx, size, rand, { count: 180, color: darken(colors.dark, 0.3), radius: [0.4, 0.8], alpha: 0.32 });
  },
});
