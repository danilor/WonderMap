import { rgba } from '../kit/colors';
import { line, linearGradient, shades, shape } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { INK, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

/** A boat hauled up the beach and turned keel up. Positions are grid coordinates like the other `settle-*` parts. */

const HULL = '#7c5a3c';
const KEEL = '#d9b886';
const SAMPLES = 14;
// Both ends are pointed: the beam and the dome fall off with a power of the sine along the keel.
const BEAM_CURVE = 0.6;
const DOME_CURVE = 0.55;
// Cross-section positions of the strake lines and of the highlight, as a share of the half beam (-1 is the gunwale on the sand).
const STRAKES = [-0.42, -0.74] as const;
const SHEEN = -0.2;
const KEEL_WIDTH = 1.2;
const SHADOW_REACH = 0.5;

export interface UpturnedHullOpts {
  len?: number;
  beam?: number;
  /** Height of the crest of the dome. */
  h?: number;
  /** Axis the keel runs along. */
  dir?: 'u' | 'v';
  hull?: string;
}

/** A hull turned over on the sand: a planked dome with a keel strip along its crest; `(u, v)` is its centre. */
export function addUpturnedHull(st: Stage, u: number, v: number, o: UpturnedHullOpts = {}): void {
  const { ctx, iso, scene } = st;
  const len = o.len ?? 13;
  const beam = o.beam ?? 5.2;
  const dome = o.h ?? 3.4;
  const alongU = (o.dir ?? 'u') === 'u';
  const tone = shades(o.hull ?? HULL);
  const ss = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  // `x` runs across the hull from -1 (the near gunwale) through 0 (the keel) to 1 (the far gunwale).
  const at = (s: number, x: number): Vec2 => {
    const wave = Math.sin(Math.PI * s);
    const along = (s - 0.5) * len;
    const across = x * (beam / 2) * Math.pow(wave, BEAM_CURVE);
    const z = dome * Math.pow(wave, DOME_CURVE) * Math.sqrt(1 - x * x);
    return alongU ? iso(u + along, v + across, z) : iso(u + across, v + along, z);
  };
  const along = (x: number): Vec2[] => ss.map((s) => at(s, x));
  const rim = along(-1);
  const keel = along(0);
  scene.shadow(shadowOf([...rim, ...along(1)], dome, SHADOW_REACH));
  scene.add(u + v, () => {
    const flank = [...rim, ...keel.slice().reverse()];
    const ys = flank.map((p) => p[1]);
    shape(ctx, flank, { fill: linearGradient(ctx, 0, Math.min(...ys), 0, Math.max(...ys), [[0, tone.light], [0.5, tone.base], [1, tone.shade]]), stroke: INK, width: 0.9 });
    for (const x of STRAKES) line(ctx, along(x), rgba(INK, 0.4), 0.6);
    line(ctx, along(SHEEN), rgba(tone.highlight, 0.5), 1);
    line(ctx, keel, INK, KEEL_WIDTH + 1.1);
    line(ctx, keel, KEEL, KEEL_WIDTH);
  });
}
