import { mix } from '../kit/colors';
import { softBlob } from '../kit/draw';
import { lerp2 } from '../kit/math';
import type { Ctx2D, Vec2 } from '../kit/types';
import { bodyWidths, makeSpine, paintBody, paintLeg, paintPlates, paintTailTip } from './dragon-body';
import type { Leg, TailTip, WidthProfile } from './dragon-body';
import { drawDragonHead } from './dragon-head';
import type { HornStyle } from './dragon-head';
import type { DragonSkin } from './dragon-skin';
import { drawWing, foldedBones } from './dragon-wing';
import { quadPts } from './nature-common';

export interface SleepingDragon {
  skin: DragonSkin;
  horns: HornStyle;
  tail: TailTip;
  /** Scale of the whole coil (1 = about 70 px long). */
  scale?: number;
}

/**
 * Spine from the tail tip to the neck, measured from the middle of the coil: the tail runs along the front,
 * the heavy body lies along the far side and the neck bends back down the left end to the head.
 */
const SPINE: readonly Vec2[] = [[-4, 19], [8, 17], [20, 12], [27, 3], [24, -6], [12, -12], [-2, -13], [-15, -11], [-23, -5], [-27, 3], [-31, 9], [-36, 12]];
/** A thin tail, a heavy body and a slim neck: [fraction of the spine, width in px]. */
const GIRTH: WidthProfile = [[0, 1], [0.12, 4], [0.3, 12], [0.45, 19], [0.65, 20], [0.8, 15], [0.92, 11.5], [1, 11]];
const HEAD_SIZE = 29;
const FORE_PAW: Leg = { root: [-21, -1], knee: [-29, 6], foot: [-26, 16], toes: [-0.45, 0.9], width: 4 };
const HIND_PAW: Leg = { root: [21, -3], knee: [30, 4], foot: [23, 12], toes: [-0.5, 0.85], width: 4.4 };
const FOLD_SCALLOP = 0.14;
const WING_BONE = 3.4;
const DEFAULT_SCALE = 0.9;
const SHADOW_COLOR = '#1d160c';
const SHADE_TINT = '#2b2552';
const SMOKE_COLOR = '#d9d4cc';

/** The wing on the far side of the back sits in the shade of the body. */
function shadowed(skin: DragonSkin): DragonSkin {
  return { ...skin, membrane: mix(skin.membrane, SHADE_TINT, 0.3), bone: mix(skin.bone, SHADE_TINT, 0.25) };
}

/** A thin wisp of smoke from a nostril. */
function wisp(ctx: Ctx2D, from: Vec2): void {
  const path = quadPts(from, [from[0] - 3, from[1] - 5], [from[0] - 1, from[1] - 11], 3);
  path.forEach((p, i) => softBlob(ctx, p[0], p[1], 2.4 + i * 1, 2.1 + i * 0.8, SMOKE_COLOR, 0.6 - i * 0.14));
}

/** A dragon asleep with its tail around its flank, its wings folded on its back and its chin on its paws. */
export function drawSleepingDragon(ctx: Ctx2D, at: Vec2, d: SleepingDragon): void {
  const k = d.scale ?? DEFAULT_SCALE;
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.scale(k, k);
  const origin: Vec2 = [0, 0];
  const sp = makeSpine(SPINE, origin);
  const widths = bodyWidths(sp, 1, GIRTH);
  const neck = sp.pts[sp.pts.length - 1]!;
  const dir = sp.dir[sp.dir.length - 1]!;

  softBlob(ctx, 2, 10, 46, 22, SHADOW_COLOR, 0.34);

  const far = foldedBones({ origin: [-5, -17], fwd: [-1, 0.1], out: [0.1, -1] }, { length: 27, rise: 14 });
  const near = foldedBones({ origin: [-18, -11], fwd: [-1, 0.1], out: [0.1, -1] }, { length: 31, rise: 14 });
  const hem = lerp2(near.tips[1]!, near.tips[2]!, 0.5);

  paintLeg(ctx, HIND_PAW, d.skin);
  paintTailTip(ctx, sp, d.tail, d.skin);
  drawWing(ctx, far, FOLD_SCALLOP, { skin: shadowed(d.skin), bone: WING_BONE, folded: true });
  paintBody(ctx, sp, widths, d.skin);
  paintPlates(ctx, sp, widths, d.skin);
  softBlob(ctx, hem[0], hem[1] + 2, 15, 4.5, SHADOW_COLOR, 0.3);
  drawWing(ctx, near, FOLD_SCALLOP, { skin: d.skin, bone: WING_BONE, folded: true });
  paintLeg(ctx, FORE_PAW, d.skin);
  drawDragonHead(ctx, neck, dir, d.skin, { horns: d.horns, size: HEAD_SIZE, asleep: true });
  wisp(ctx, [neck[0] + dir[0] * HEAD_SIZE * 0.9, neck[1] + dir[1] * HEAD_SIZE * 0.9]);
  ctx.restore();
}
