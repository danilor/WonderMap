import { rgba } from '../kit/colors';
import { line, softBlob, tracePoly } from '../kit/draw';
import { jagged } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawClawMarks } from './claw-marks';
import { INK } from './nature-common';
import { drawCaveMouth, drawOutcrop } from './relief-cave';
import { LAVA } from './relief-fire';

export interface LairMouth {
  /** Where the opening sits across the crag, in half-widths from the middle. */
  at: number;
  w: number;
  h: number;
  glow?: string;
  eyes?: string;
  floor?: string;
  arch?: number;
  teeth?: number;
  inside?: () => void;
}

export interface LairCragOptions {
  cx: number;
  /** Ground line at the front of the foot. */
  baseY: number;
  w: number;
  h: number;
  rock: string;
  boxy?: number;
  lean?: number;
  ledges?: number;
  mouth: LairMouth;
  /** Tongues of soot licking up the rock from the opening. */
  soot?: number;
  /** Cracks in the rock that glow with lava. */
  cracks?: number;
  /** Sets of claw gouges scored into the rock face. */
  claws?: number;
}

export interface LairCrag {
  polygon: Vec2[];
  at: (u: number, v: number) => Vec2;
  /** Middle of the opening on the ground line, and its half-width and height. */
  mouth: { x: number; y: number; hw: number; hh: number };
}

export const SOOT = '#140d08';
const SOOT_STEPS = 5;
const SOOT_ALPHA = 0.24;
const SOOT_REACH = [0.55, 1.15] as const;
const CRACK_STEPS = 5;
const CRACK_REACH = [12, 26] as const;
const CLAW_LENGTH = [11, 16] as const;
const CLAW_SLANT = [0.95, 1.25] as const;

/** A tongue of soot: soft dark blobs that narrow and thin out as they climb. */
export function sootTongue(ctx: Ctx2D, x: number, y: number, len: number, width: number): void {
  for (let k = 0; k < SOOT_STEPS; k++) {
    const t = k / SOOT_STEPS;
    softBlob(ctx, x, y - len * t * 0.8, width * (1 - 0.6 * t), (len / SOOT_STEPS) * 1.5, SOOT, SOOT_ALPHA);
  }
}

/** Clips to the crag but leaves the dark opening alone. */
function aroundOpening(ctx: Ctx2D, crag: readonly Vec2[], opening: readonly Vec2[], fn: () => void): void {
  ctx.save();
  ctx.beginPath();
  tracePoly(ctx, crag);
  tracePoly(ctx, opening);
  ctx.clip('evenodd');
  fn();
  ctx.restore();
}

/** A scorched crag of rock with a cave mouth: the kind of place something large and hot lives in. */
export function drawLairCrag(ctx: Ctx2D, rand: Rng, o: LairCragOptions): LairCrag {
  const crag = drawOutcrop(ctx, { cx: o.cx, baseY: o.baseY, w: o.w, h: o.h, rock: o.rock, ink: INK, rand, boxy: o.boxy, lean: o.lean, ledges: o.ledges });

  const mx = o.cx + o.mouth.at * (o.w / 2);
  const my = o.baseY - 1;
  const hw = o.mouth.w / 2;
  const hh = o.mouth.h;

  ctx.save();
  ctx.beginPath();
  tracePoly(ctx, crag.polygon);
  ctx.clip();
  for (let i = 0; i < (o.cracks ?? 0); i++) {
    const from = crag.at(rand.range(-0.85, 0.85), rand.range(0.1, 0.55));
    const reach = rand.range(CRACK_REACH[0], CRACK_REACH[1]);
    const path = jagged(rand, from, [from[0] + rand.range(-0.6, 0.6) * reach, from[1] - reach], CRACK_STEPS, 2.6);
    line(ctx, path, rgba(LAVA.glow, 0.3), 4.6);
    line(ctx, path, LAVA.mid, 2);
    line(ctx, path, LAVA.core, 0.8);
  }
  for (let i = 0; i < (o.claws ?? 0); i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const from = crag.at(side * rand.range(0.45, 0.8), rand.range(0.5, 0.8));
    drawClawMarks(ctx, { x: from[0], y: from[1], length: rand.range(CLAW_LENGTH[0], CLAW_LENGTH[1]), angle: rand.range(CLAW_SLANT[0], CLAW_SLANT[1]) });
  }
  ctx.restore();

  const mouth = drawCaveMouth(ctx, { cx: mx, baseY: my, w: o.mouth.w, h: hh, rock: o.rock, ink: INK, rand, arch: o.mouth.arch, teeth: o.mouth.teeth, eyes: o.mouth.eyes, glow: o.mouth.glow, floor: o.mouth.floor, inside: o.mouth.inside });

  const tongues = o.soot ?? 0;
  if (tongues > 0) {
    aroundOpening(ctx, crag.polygon, mouth.poly, () => {
      softBlob(ctx, mx, my - hh * 0.8, hw * 1.5, hh * 0.9, SOOT, 0.4);
      for (let i = 0; i < tongues; i++) {
        const u = tongues === 1 ? 0 : (i / (tongues - 1)) * 2 - 1;
        const x = mx + u * hw * 0.8 + rand.range(-1.5, 1.5);
        const roof = my - hh * Math.sqrt(Math.max(0, 1 - u * u * 0.64)) * 0.9;
        sootTongue(ctx, x, roof, hh * rand.range(SOOT_REACH[0], SOOT_REACH[1]) * (1 - 0.3 * Math.abs(u)), hw * 0.4);
      }
    });
  }

  return { polygon: crag.polygon, at: crag.at, mouth: { x: mx, y: my, hw, hh } };
}
