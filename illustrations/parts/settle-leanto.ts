import { mix, rgba } from '../kit/colors';
import { clipped, ellipse, line, linearGradient, shades, shape } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { INK, WOOD, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

/** A hunter's shelter of stitched hides. Positions are grid coordinates like the other `settle-*` parts. */

const HIDES = ['#c8a374', '#a4744a', '#dccaa4', '#8e6644'] as const;
const FUR = '#e8dcc0';
const SPOT = '#5a3d27';
const INTERIOR_TOP = '#1c130c';
const INTERIOR_FLOOR = '#4a3623';
const ROPE = '#c9b283';
const PATCH_CUTS = [0.34, 0.66] as const;
const SPOTS_PER_PATCH = 3;
const FRINGE_STEP = 2.1;
const FRINGE_DROP = 1.9;
const STITCH_DASH = [1.1, 0.9] as const;
const POST_INK = 3.3;
const POST_WOOD = 1.9;
const BEAM_OVERHANG = 0.9;
const PEG_REACH = 3;

export interface LeanToOpts {
  /** Depth along u, width along v, and the height of the open front and of the low back. */
  a?: number;
  b?: number;
  h?: number;
  h0?: number;
  hides?: readonly string[];
}

/** A lean-to: one sloping roof of patched hides, closed on the shaded side, open towards -u and lined with furs. */
export function addLeanTo(st: Stage, u: number, v: number, o: LeanToOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const a = o.a ?? 18;
  const b = o.b ?? 20;
  const h = o.h ?? 13.5;
  const h0 = o.h0 ?? 8;
  const hides = o.hides ?? HIDES;
  const seed = rand.fork(rand.int(0, 1e9));
  const phase = seed.int(0, hides.length - 1);
  const P = (s: number, t: number, z = 0): Vec2 => iso(u + s, v + t, z);
  const roofZ = (s: number): number => h - ((h - h0) * s) / a;
  const cuts = [0, ...PATCH_CUTS.map((c) => c * a), a];
  const patches = cuts.slice(0, -1).map((s0, i) => ({ s0, s1: cuts[i + 1]!, color: hides[(i + phase) % hides.length]! }));
  const spots = patches.map(() => Array.from({ length: SPOTS_PER_PATCH }, () => ({ s: seed.range(0.2, 0.8), t: seed.range(0.15, 0.85), r: seed.range(0.9, 1.6), rot: seed.range(0, TAU) })));
  scene.shadow(shadowOf([P(0, 0), P(a, 0), P(a, b), P(0, b)], h * 0.7, 0.5));
  scene.add(u + v + (a + b) / 2, () => {
    const opening = [P(0, 0), P(0, b), P(0, b, h), P(0, 0, h)];
    const topY = Math.min(...opening.map((p) => p[1]));
    const botY = Math.max(...opening.map((p) => p[1]));
    shape(ctx, opening, { fill: linearGradient(ctx, 0, topY, 0, botY, [[0, INTERIOR_TOP], [1, INTERIOR_FLOOR]]), stroke: INK, width: 0.9 });
    clipped(ctx, opening, () => {
      const bed = [[a * 0.2, b * 0.3, 5.6], [a * 0.28, b * 0.62, 4.8], [a * 0.12, b * 0.78, 4]] as const;
      for (const [s, t, r] of bed) {
        const [x, y] = P(s, t, 0.8);
        ellipse(ctx, x, y, r, r * 0.46, { fill: mix(FUR, INTERIOR_TOP, 0.3), stroke: rgba(INK, 0.7), width: 0.6 });
        ellipse(ctx, x - r * 0.25, y - r * 0.1, r * 0.55, r * 0.22, { fill: rgba('#fff3d6', 0.45) });
      }
    });
    // The shaded side wall, one hide per patch.
    for (const p of patches) {
      const tone = shades(p.color);
      const wall = [P(p.s0, 0), P(p.s1, 0), P(p.s1, 0, roofZ(p.s1)), P(p.s0, 0, roofZ(p.s0))];
      const y0 = Math.min(...wall.map((q) => q[1]));
      const y1 = Math.max(...wall.map((q) => q[1]));
      shape(ctx, wall, { fill: linearGradient(ctx, 0, y0, 0, y1, [[0, tone.base], [1, tone.shade]]), stroke: rgba(INK, 0.85), width: 0.8 });
    }
    for (const s of PATCH_CUTS) line(ctx, [P(s * a, 0, 0.4), P(s * a, 0, roofZ(s * a) - 0.4)], rgba(INK, 0.5), 0.6, { dash: STITCH_DASH });
    // The roof, lit from above.
    patches.forEach((p, i) => {
      const tone = shades(p.color);
      const roof = [P(p.s0, 0, roofZ(p.s0)), P(p.s1, 0, roofZ(p.s1)), P(p.s1, b, roofZ(p.s1)), P(p.s0, b, roofZ(p.s0))];
      const y0 = Math.min(...roof.map((q) => q[1]));
      const y1 = Math.max(...roof.map((q) => q[1]));
      shape(ctx, roof, { fill: linearGradient(ctx, 0, y0, 0, y1, [[0, tone.highlight], [1, tone.light]]), stroke: rgba(INK, 0.85), width: 0.8 });
      clipped(ctx, roof, () => {
        for (const sp of spots[i]!) {
          const s = p.s0 + (p.s1 - p.s0) * sp.s;
          const [x, y] = P(s, b * sp.t, roofZ(s));
          ellipse(ctx, x, y, sp.r, sp.r * 0.55, { fill: rgba(SPOT, 0.45), rotation: sp.rot });
        }
      });
    });
    for (const s of PATCH_CUTS) line(ctx, [P(s * a, 0, roofZ(s * a)), P(s * a, b, roofZ(s * a))], rgba(INK, 0.55), 0.6, { dash: STITCH_DASH });
    // A shaggy fringe hangs from the front edge.
    const first = shades(patches[0]!.color);
    for (let t = 0; t < b; t += FRINGE_STEP) {
      const t1 = Math.min(b, t + FRINGE_STEP);
      shape(ctx, [P(0, t, h), P(0, t1, h), P(0, (t + t1) / 2, h - FRINGE_DROP)], { fill: first.base, stroke: rgba(INK, 0.8), width: 0.5 });
    }
    // Front frame: two posts under a stout beam.
    const beam = [P(0, -BEAM_OVERHANG, h), P(0, b + BEAM_OVERHANG, h)];
    for (const t of [0, b]) {
      const post = [P(0, t, 0), P(0, t, h)];
      line(ctx, post, INK, POST_INK);
      line(ctx, post, WOOD.base, POST_WOOD);
    }
    line(ctx, beam, INK, POST_INK);
    line(ctx, beam, WOOD.base, POST_WOOD);
    line(ctx, [P(0, 0.4, h + 0.2), P(0, b - 0.4, h + 0.2)], rgba(WOOD.light, 0.7), 0.5);
    // A guy rope from the low back corner to a peg.
    const tie = [P(a, 0, h0), P(a + PEG_REACH, -PEG_REACH, 0)];
    line(ctx, tie, INK, 1.5);
    line(ctx, tie, ROPE, 0.7);
    line(ctx, [tie[1]!, [tie[1]![0], tie[1]![1] - 1.8]], INK, 1.4);
  });
}
