import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { type Carriage, type Stride, beast } from './creature-beast-rig';
import { UNICORN_BUILD, UNICORN_LEGS, bulges } from './creature-beast-unicorn-build';
import { forelock, mane, tail } from './creature-beast-unicorn-hair';
import { HEAD_LEN, type UnicornColors, sparkle, unicornHead } from './creature-beast-unicorn-head';
import { rearing } from './creature-beast-unicorn-rear';
import { makePen } from './town-animals';
import { neckPoint } from './town-animals-rig';

interface Pose {
  stride: Stride;
  carriage: Carriage;
  /** Extra head pitch, positive lowers the nose. */
  pitch: number;
  /** The way the mane and the tail stream, and how long the locks of the mane are. */
  mane: Vec2;
  reach: number;
  tail: Vec2;
  /** How far the tail trails behind the rump. */
  trail: number;
}

const POSES = {
  proud: { stride: 'halt', carriage: 'fwd', pitch: 0.34, mane: [-1, -0.1], reach: 1, tail: [-0.32, 1], trail: 8 },
  trot: { stride: 'prance', carriage: 'fwd', pitch: 0.2, mane: [-1, -0.2], reach: 1, tail: [-1, 0.45], trail: 20 },
  drink: { stride: 'stand', carriage: 'graze', pitch: 0.1, mane: [0.2, 1], reach: 0.6, tail: [-0.3, 1], trail: 8 },
} as const satisfies Record<string, Pose>;

/** What one unicorn looks like: its colours and whether it stands, trots, drinks or rears. */
export interface UnicornLook extends UnicornColors {
  pose: keyof typeof POSES | 'rear';
}

/** One unicorn of a scene: where it stands, how big it is, and the glints of magic around it (local units). */
export interface UnicornScene {
  x: number;
  y: number;
  k: number;
  look: UnicornLook;
  glints: readonly (readonly [x: number, y: number, r: number])[];
}

/** Paints a unicorn. */
export function drawUnicorn(ctx: Ctx2D, rand: Rng, { x, y, k, look, glints }: UnicornScene): void {
  const p = makePen(ctx, rand.fork('unicorn'), { x, y, k, inkW: 1.5 });
  if (look.pose === 'rear') {
    rearing(p, look);
  } else {
    const pose = POSES[look.pose];
    beast(p, {
      build: UNICORN_BUILD,
      coat: look.coat,
      legs: { ...UNICORN_LEGS, hoof: look.hoof },
      stride: pose.stride,
      carriage: pose.carriage,
      pitch: pose.pitch,
      headLen: HEAD_LEN,
      tail: pose.trail,
      extra: bulges,
      under: (q, a) => tail(q, a.tailRoot, pose.tail, look.hair),
      front: (q, a) => mane(q, (t) => neckPoint(a, t), pose.mane, look.hair, pose.reach),
      head: (hp) => unicornHead(hp, look),
      after: (hp) => forelock(hp, look.hair),
    });
  }
  for (const [gx, gy, r] of glints) sparkle(p, gx, gy, r);
}
