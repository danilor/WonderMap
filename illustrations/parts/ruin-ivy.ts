import { rgba } from '../kit/colors';
import { ellipse, line } from '../kit/draw';
import { TAU, lerp } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import type { Stage } from './settle-geom';

const COLUMN_RADIUS = 2.6;
const PLINTH_HEIGHT = 2.2;
const LEAF_TONES = ['#4a6a2c', '#5f8a37', '#86a94a'] as const;
const LEAF_EDGE = '#2c4220';
const LEAF_EDGE_ALPHA = 0.85;
const LEAF_EDGE_GROWTH = 0.5;
const LEAF_LARGE = 2.3;
const LEAF_SMALL = 1.5;
const STEM = '#35441f';
const STEM_WIDTH = 0.8;
const VINE_SPREAD = 1.05;
const SAMPLES_PER_TURN = 9;
const STRAND_MIN = 5;
const STRAND_MAX = 10;
const STRAND_SWAY = 1.2;
const STRAND_LEAF_SPACING = 2.2;

interface Leaf {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  tone: string;
}

interface Foliage {
  stems: Vec2[][];
  leaves: Leaf[];
}

function leafAt(seed: Rng, x: number, y: number, size: number): Leaf {
  return { x, y, rx: size * seed.range(0.9, 1.3), ry: size * seed.range(0.5, 0.7), angle: seed.range(0, Math.PI), tone: seed.pick(LEAF_TONES) };
}

function paint(ctx: Ctx2D, f: Foliage): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of f.stems) line(ctx, s, STEM, STEM_WIDTH);
  for (const l of f.leaves) ellipse(ctx, l.x, l.y, l.rx + LEAF_EDGE_GROWTH, l.ry + LEAF_EDGE_GROWTH, { fill: rgba(LEAF_EDGE, LEAF_EDGE_ALPHA), rotation: l.angle });
  for (const l of f.leaves) ellipse(ctx, l.x, l.y, l.rx, l.ry, { fill: l.tone, rotation: l.angle });
  ctx.restore();
}

/** A strand of leaves hanging from `(x, y)`. */
function hang(seed: Rng, x: number, y: number, length: number, into: Foliage): void {
  const sway = seed.range(-STRAND_SWAY, STRAND_SWAY);
  const at = (t: number): Vec2 => [x + sway * Math.sin(t * Math.PI * 0.8), y + length * t];
  into.stems.push([0, 0.35, 0.7, 1].map(at));
  const n = Math.max(2, Math.round(length / STRAND_LEAF_SPACING));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const p = at(t);
    into.leaves.push(leafAt(seed, p[0] + seed.range(-0.7, 0.7), p[1], lerp(LEAF_LARGE, LEAF_SMALL, t)));
  }
}

export interface IvyOpts {
  /** Height the vine climbs to, in px above the plinth. */
  h: number;
  r?: number;
  turns?: number;
  phase?: number;
  /** Strands hanging from the top end of the vine. */
  strands?: number;
}

/** Ivy twining up a column (call it right after the column): only the half of the spiral facing the viewer is drawn. */
export function addIvy(st: Stage, u: number, v: number, o: IvyOpts): void {
  const { ctx, iso, scene, rand } = st;
  const seed = rand.fork(rand.int(0, 1e9));
  const r = o.r ?? COLUMN_RADIUS;
  const [x, y] = iso(u, v);
  const foot = y - PLINTH_HEIGHT;
  const turns = o.turns ?? 2.5;
  const samples = Math.round(turns * SAMPLES_PER_TURN);
  const foliage: Foliage = { stems: [], leaves: [] };
  let run: Vec2[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const a = (o.phase ?? 0) + TAU * turns * t;
    const facing = Math.cos(a) > 0;
    const p: Vec2 = [x + Math.sin(a) * r * VINE_SPREAD, foot - o.h * t];
    if (facing) {
      run.push(p);
      if (i % 2 === 0) foliage.leaves.push(leafAt(seed, p[0] + seed.range(-0.6, 0.6), p[1] + seed.range(-0.6, 0.6), lerp(LEAF_LARGE, LEAF_SMALL, t)));
    } else if (run.length) {
      foliage.stems.push(run);
      run = [];
    }
  }
  if (run.length) foliage.stems.push(run);
  for (let i = 0; i < (o.strands ?? 0); i++) hang(seed, x + seed.range(-r, r) * 0.8, foot - o.h + seed.range(0, 2), seed.range(STRAND_MIN, STRAND_MAX), foliage);
  scene.add(u + v, () => paint(ctx, foliage));
}

export interface VinesOpts {
  count: number;
  /** Painting depth (`u + v`): just in front of the beam the strands hang from. */
  depth: number;
  min?: number;
  max?: number;
}

/** Strands of ivy hanging at intervals from the edge of a beam running from `p` to `q` (grid points) at height `z`. */
export function addVines(st: Stage, p: Vec2, q: Vec2, z: number, o: VinesOpts): void {
  const { ctx, iso, scene, rand } = st;
  const seed = rand.fork(rand.int(0, 1e9));
  const foliage: Foliage = { stems: [], leaves: [] };
  for (let i = 0; i < o.count; i++) {
    const t = (i + seed.range(0.2, 0.8)) / o.count;
    const [x, y] = iso(lerp(p[0], q[0], t), lerp(p[1], q[1], t), z);
    hang(seed, x, y, seed.range(o.min ?? STRAND_MIN, o.max ?? STRAND_MAX), foliage);
  }
  scene.add(o.depth, () => paint(ctx, foliage));
}
