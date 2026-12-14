import { mix, rgba } from '../kit/colors';
import { ellipse, shades } from '../kit/draw';
import type { Rng, Vec2 } from '../kit/types';
import { MOSS } from './ruin-wear';
import { drawPrism } from './settle-castle';
import { shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_STONE = '#e0d8c4';
const ARCHITRAVE_HEIGHT = 4.6;
const ARCHITRAVE_WIDTH = 5.6;
const BLOCK_LENGTH = 9;
const BREAK_MIN = 0.8;
const BREAK_MAX = 2.8;
const SHADOW_SHARE = 0.8;
const SHADOW_REACH = 0.5;
const PATCH_ALPHA = 0.5;

export interface BeamOpts {
  /** Height of the underside above the ground. */
  z: number;
  stone?: string;
  /** Which ends are snapped off raggedly. */
  ragged?: { start?: boolean; end?: boolean };
  /** Moss patches on the top. */
  moss?: number;
  /** Painting depth (`u + v`); it has to be smaller than that of every column carrying the beam. Defaults to the nearer end. */
  depth?: number;
  width?: number;
}

type Ragged = NonNullable<BeamOpts['ragged']>;

/** Ground coordinates along (`s`) and across (`w`) a beam running from `p` to `q`. */
function beamFrame(p: Vec2, q: Vec2): { length: number; at: (s: number, w: number) => Vec2 } {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const d: Vec2 = [(q[0] - p[0]) / length, (q[1] - p[1]) / length];
  return { length, at: (s, w) => [p[0] + d[0] * s - d[1] * w, p[1] + d[1] * s + d[0] * w] };
}

/** The outline of a beam, with jagged breaks at the ragged ends. */
function beamOutline(frame: ReturnType<typeof beamFrame>, half: number, ragged: Ragged, rand: Rng): Vec2[] {
  const { at } = frame;
  const cut = (on: boolean | undefined): number => (on ? rand.range(0, BREAK_MAX) : 0);
  const snap = (): number => rand.range(BREAK_MIN, BREAK_MAX);
  const end = frame.length;
  const out: Vec2[] = [at(cut(ragged.start), -half), at(end - cut(ragged.end), -half)];
  if (ragged.end) for (const f of [0.33, 0.66]) out.push(at(end - snap(), -half + 2 * half * f));
  out.push(at(end - cut(ragged.end), half), at(cut(ragged.start), half));
  if (ragged.start) for (const f of [0.66, 0.33]) out.push(at(snap(), -half + 2 * half * f));
  return out;
}

/** A stone architrave or lintel resting on columns (or lying on the ground), optionally snapped off raggedly at an end. */
export function addBeam(st: Stage, p: Vec2, q: Vec2, o: BeamOpts): void {
  const { ctx, iso, scene, rand } = st;
  const stone = o.stone ?? DEFAULT_STONE;
  const half = (o.width ?? ARCHITRAVE_WIDTH) / 2;
  const seed = rand.fork(rand.int(0, 1e9));
  const frame = beamFrame(p, q);
  const body = beamOutline(frame, half, o.ragged ?? {}, rand);
  const top = o.z + ARCHITRAVE_HEIGHT;
  const patches = Array.from({ length: o.moss ?? 0 }, () => {
    const g = frame.at(seed.range(0.1, 0.9) * frame.length, seed.range(-0.5, 0.5) * half);
    return { at: iso(g[0], g[1], top), rx: seed.range(1.6, 3.2) };
  });
  scene.shadow(shadowOf(body.map((g): Vec2 => iso(g[0], g[1])), top * SHADOW_SHARE, SHADOW_REACH));
  scene.add(o.depth ?? Math.min(p[0] + p[1], q[0] + q[1]), () => {
    const tones = shades(stone);
    drawPrism(ctx, iso, { poly: body, z0: o.z, h: ARCHITRAVE_HEIGHT, stone, tones, rand: seed, row: ARCHITRAVE_HEIGHT + 1, block: BLOCK_LENGTH, top: mix(tones.highlight, tones.light, 0.4) });
    for (const m of patches) ellipse(ctx, m.at[0], m.at[1], m.rx, m.rx * 0.5, { fill: rgba(MOSS.base, PATCH_ALPHA) });
  });
}
