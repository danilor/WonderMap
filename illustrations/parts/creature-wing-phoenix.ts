import { mix, rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, radialGradient, shape } from '../kit/draw';
import { lerp2 } from '../kit/math';
import { ribbon } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { PRIMARIES, flightFeathers, paintFeather, paintFeatherWing } from './creature-wing-feather';
import type { Aim, FeatherPalette, FeatherWing } from './creature-wing-feather';
import { paintGlow, paintSpark, paintStreamer } from './creature-wing-flame';
import type { FlamePalette, Streamer } from './creature-wing-flame';

/** A firebird seen from above, flying to the right with its body centred on the origin. */

export interface PhoenixLook {
  /** Body feathers: lit, middle and shadowed tones. */
  body: readonly [string, string, string];
  /** The bright heart of the chest. */
  core: string;
  ink: string;
  beak: string;
  eye: string;
  /** Glow in the air around the bird. */
  glow: string;
  wing: FeatherPalette;
  flame: FlamePalette;
  /** Sparks drifting behind: embers, or glints for a cold bird. */
  star?: boolean;
}

/** A tail plume or crest feather: `lean` is the angle from straight back, positive towards the lower side of the sprite. */
interface Plume {
  lean: number;
  length: number;
  width: number;
  sway: number;
  curl: number;
  phase: number;
}

/** One wing as seen from above: x runs forward, y outward from the body, and angles sweep back from straight outward. */
interface WingShape {
  wrist: Vec2;
  outer: Aim;
  mid: Aim;
  inner: Aim;
  bow?: number;
}

export interface PhoenixPose {
  look: PhoenixLook;
  upper: WingShape;
  /** Defaults to a mirror image of the upper wing. */
  lower?: WingShape;
  tail: readonly Plume[];
  /** Turn of the head in radians, positive towards the lower side. */
  turn?: number;
  /** Radius of the glow around the bird. */
  glow: number;
  embers: number;
}

/** One row of a tail table: the lean, length, width and sway of a plume. */
type PlumeRow = readonly [lean: number, length: number, width: number, sway: number];

const FAN_PHASE = 0.37;

const SHOULDER: Vec2 = [6, 8];
const TAIL_BASE: Vec2 = [-22, 0];
const NECK: Vec2 = [20, 0];
const BODY_SPINE: readonly Vec2[] = [[22, 0], [14, 0], [4, 0], [-6, 0], [-16, 0], [-27, 0]];
const BODY_WIDTHS: readonly number[] = [9, 16, 21, 19, 13, 6];
const BODY_INK = 2;
const HEAD_INK = 1.8;
const CHEST: Vec2 = [6, 0];
const CREST: readonly Plume[] = [
  { lean: -0.5, length: 17, width: 6.5, sway: 0.8, curl: -0.08, phase: 0.1 },
  { lean: 0, length: 27, width: 7.5, sway: 1.5, curl: 0, phase: 0 },
  { lean: 0.5, length: 17, width: 6.5, sway: 0.8, curl: 0.08, phase: 0.1 },
];
const CREST_BASE: Vec2 = [3, 0];
/** Short feathers that cover the roots of the tail plumes: the lean, length and width of each. */
const COVERTS: readonly (readonly [number, number, number])[] = [[-0.55, 15, 8], [-0.28, 18, 8.5], [0, 20, 9], [0.28, 18, 8.5], [0.55, 15, 8]];
const COVERT_BASE: Vec2 = [-14, 0];
const SCALLOP_ROWS: readonly number[] = [-5.5, 0, 5.5];
const SCALLOP_STEP = 6.5;
const SCALLOP_WIDTH = 6.5;
const SCALLOP_LENGTH = 8;
const SCALLOP_RANGE: Vec2 = [14, -22];
const HEAD: Vec2 = [8, 0];
const HEAD_RADII: Vec2 = [8.5, 6.4];
const BEAK: readonly Vec2[] = [[13, -3.6], [20, -2.2], [27, 0], [20, 2.2], [13, 3.6]];
const BEAK_RIDGE: readonly Vec2[] = [[15, 0], [24, 0]];
const EYE: Vec2 = [10, 3.8];
const SHADOW_COLOR = '#1c2b3d';
const SHADOW_SHIFT: Vec2 = [7, 11];
const SHADOW_GROW: readonly number[] = [0, 1.5, 3, 4.5];
const SHADOW_ALPHA = 0.045;
const GLOW_ALPHA = 0.5;
const BEAK_SHADE = 0.45;
const EMBER_X: Vec2 = [-80, -42];
const EMBER_SPREAD = 36;
/** Flame wisps trailing from the primaries: where they start along the feather, then their length and width as multiples of the feather's width, their sway in px and their drift back. */
const WISP_START = 0.7;
const WISP_LENGTH = 3;
const WISP_WIDTH = 1.25;
const WISP_SWAY = 2;
const WISP_DRIFT = 0.3;

/** Plumes from a table, each swaying a little out of step with its neighbours; `curl` bends them all the same way. */
export function fan(rows: readonly PlumeRow[], curl = 0): Plume[] {
  return rows.map(([lean, length, width, sway], i) => ({ lean, length, width, sway, curl, phase: i * FAN_PHASE }));
}

function wingOf(wing: WingShape, side: 1 | -1): FeatherWing {
  const aim = ([sweep, length]: Aim): Aim => [side * (Math.PI / 2 + sweep), length];
  return {
    shoulder: [SHOULDER[0], side * SHOULDER[1]],
    wrist: [wing.wrist[0], side * wing.wrist[1]],
    outer: aim(wing.outer),
    mid: aim(wing.mid),
    inner: aim(wing.inner),
    bow: wing.bow,
  };
}

function streamerOf(plume: Plume, base: Vec2): Streamer {
  return { ...plume, base, angle: Math.PI - plume.lean };
}

/** The soft shadow on the ground, offset from the bird and following its body and wings. */
function castShadow(ctx: Ctx2D, wings: readonly FeatherWing[]): void {
  const fill = rgba(SHADOW_COLOR, SHADOW_ALPHA);
  ctx.save();
  ctx.translate(SHADOW_SHIFT[0], SHADOW_SHIFT[1]);
  for (const grow of SHADOW_GROW) {
    ellipse(ctx, -10, 0, 40 + grow, 10 + grow, { fill });
    for (const w of wings) shape(ctx, [w.shoulder, w.wrist, ...flightFeathers(w).map((f) => f.tip)], { fill, stroke: fill, width: grow * 2 });
  }
  ctx.restore();
}

function paintBody(ctx: Ctx2D, look: PhoenixLook): void {
  const outline = ribbon(BODY_SPINE, BODY_WIDTHS);
  const [lit, mid, shade] = look.body;
  shape(ctx, outline, { fill: look.ink, stroke: look.ink, width: BODY_INK, smooth: true });
  shape(ctx, outline, { fill: linearGradient(ctx, 0, -11, 0, 11, [lit, mid, shade]), smooth: true });
  clipped(ctx, outline, () => {
    for (const y of SCALLOP_ROWS) {
      for (let x = SCALLOP_RANGE[0]; x > SCALLOP_RANGE[1]; x -= SCALLOP_STEP) {
        paintFeather(ctx, [x + (y === 0 ? 0 : SCALLOP_STEP / 2), y], [x - SCALLOP_LENGTH, y], SCALLOP_WIDTH, [lit, mid], { point: 0.7, ink: rgba(shade, 0.7), lineWidth: 0.8 });
      }
    }
  }, true);
  ellipse(ctx, CHEST[0], CHEST[1], 15, 8, { fill: radialGradient(ctx, CHEST[0], CHEST[1], 0, 14, [rgba(look.core, 0.85), rgba(look.core, 0)]) });
}

function paintHead(ctx: Ctx2D, look: PhoenixLook, turn: number): void {
  const [lit, mid, shade] = look.body;
  ctx.save();
  ctx.translate(NECK[0], NECK[1]);
  ctx.rotate(turn);
  for (const c of CREST) paintStreamer(ctx, streamerOf(c, CREST_BASE), look.flame);
  ellipse(ctx, HEAD[0], HEAD[1], HEAD_RADII[0], HEAD_RADII[1], { fill: linearGradient(ctx, 0, -6, 0, 7, [lit, mid, shade]), stroke: look.ink, width: HEAD_INK });
  shape(ctx, BEAK, { fill: linearGradient(ctx, 13, -3, 13, 3, [look.beak, mix(look.beak, look.ink, BEAK_SHADE)]), stroke: look.ink, width: 1.4, smooth: true });
  line(ctx, BEAK_RIDGE, rgba('#ffffff', 0.5), 0.8);
  for (const side of [-1, 1]) {
    dot(ctx, EYE[0], side * EYE[1], 1.8, look.eye);
    dot(ctx, EYE[0] - 0.5, side * EYE[1] - 0.5, 0.6, '#ffffff');
  }
  ctx.restore();
}

/** A wing whose primaries end in flames that trail back from the feather tips. */
function paintWing(ctx: Ctx2D, wing: FeatherWing, side: 1 | -1, look: PhoenixLook): void {
  flightFeathers(wing).slice(0, PRIMARIES).forEach((f, i) => {
    const wisp: Streamer = {
      base: lerp2(f.base, f.tip, WISP_START),
      angle: Math.atan2(f.tip[1] - f.base[1], f.tip[0] - f.base[0]),
      length: f.width * WISP_LENGTH,
      width: f.width * WISP_WIDTH,
      sway: WISP_SWAY,
      curl: side * WISP_DRIFT,
      phase: i * FAN_PHASE,
    };
    paintStreamer(ctx, wisp, look.flame);
  });
  paintFeatherWing(ctx, wing, { ...look.wing, ink: look.ink });
}

/** Draws the phoenix: glow and shadow, tail plumes, both wings, then the body, crest and head. */
export function drawPhoenix(ctx: Ctx2D, pose: PhoenixPose, rand: Rng): void {
  const { look } = pose;
  const wings = [wingOf(pose.upper, -1), wingOf(pose.lower ?? pose.upper, 1)] as const;
  paintGlow(ctx, [0, 0], pose.glow, look.glow, GLOW_ALPHA);
  castShadow(ctx, wings);
  for (const plume of pose.tail) paintStreamer(ctx, streamerOf(plume, TAIL_BASE), look.flame);
  const embers = rand.fork('embers');
  for (let i = 0; i < pose.embers; i++) {
    paintSpark(ctx, [embers.range(EMBER_X[0], EMBER_X[1]), embers.gauss() * EMBER_SPREAD], embers.range(0.8, 1.8), look.glow, look.star === true);
  }
  paintWing(ctx, wings[0], -1, look);
  paintWing(ctx, wings[1], 1, look);
  for (const [lean, length, width] of COVERTS) {
    const tip: Vec2 = [COVERT_BASE[0] - Math.cos(lean) * length, COVERT_BASE[1] + Math.sin(lean) * length];
    paintFeather(ctx, COVERT_BASE, tip, width, [look.body[0], look.body[1]], { point: 0.6, ink: look.flame.edge, lineWidth: 0.9 });
  }
  paintBody(ctx, look);
  paintHead(ctx, look, pose.turn ?? 0);
}
