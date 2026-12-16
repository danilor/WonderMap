import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, linearGradient, radialGradient, shades, shape, taper } from '../kit/draw';
import { catmullRom } from '../kit/shapes';
import type { Ctx2D, Vec2 } from '../kit/types';
import type { DragonSkin } from './dragon-skin';
import { INK } from './nature-common';

/** Side-profile dragon head for the standing dragons, facing +x with the back of the skull at the origin. */

type SideHorns = 'swept' | 'ram' | 'spikes' | 'crest';

export interface SideHead {
  /** 1 is a head about 38 px long. */
  size: number;
  /** Jaw opening in radians. */
  open: number;
  horns: SideHorns;
}

interface Horn {
  pts: readonly Vec2[];
  width: number;
  /** On the far side of the skull: smaller and darker. */
  far?: boolean;
}

const HORNS: Record<SideHorns, readonly Horn[]> = {
  swept: [
    { pts: [[3, -8], [-4, -13], [-12, -15], [-20, -12]], width: 4.4, far: true },
    { pts: [[7, -10], [-1, -16], [-11, -19], [-21, -17]], width: 5.4 },
  ],
  ram: [
    { pts: [[2, -7], [-6, -12], [-12, -8], [-10, 0]], width: 4.4, far: true },
    { pts: [[6, -10], [-3, -17], [-14, -13], [-15, -2], [-9, 5]], width: 6 },
  ],
  spikes: [
    { pts: [[2, -9], [-5, -14], [-12, -15]], width: 3.6, far: true },
    { pts: [[8, -11], [3, -17], [-4, -20]], width: 4.4 },
    { pts: [[4, -10], [-4, -15], [-12, -17]], width: 4.4 },
  ],
  crest: [],
};

/** The fan of fins behind the skull: [base along the head, base height, tip along, tip height]. */
const FINS: readonly (readonly [number, number, number, number])[] = [[3, -9, -10, -20], [0, -7, -14, -14], [-2, -4, -15, -7], [-3, -1, -14, 0]];

const SKULL: readonly Vec2[] = [[-7, -4], [-5, -9], [2, -12], [9, -12.5], [15, -9.5], [24, -7.6], [31, -6.4], [36, -4.6], [38, -1.4], [35, 1.8], [26, 3], [16, 3.4], [8, 4.2], [0, 5.4], [-6, 4]];
const JAW: readonly Vec2[] = [[-3, 3.6], [5, 9], [15, 10], [26, 8.2], [34, 4.8], [35.5, 2.4], [26, 3.8], [14, 4.4], [4, 4.4]];
const HINGE: Vec2 = [3, 3.6];
const UPPER_TEETH: readonly number[] = [12, 19, 26, 33];
const LOWER_TEETH: readonly number[] = [17, 24, 31];
const MAW = '#4d1a22';
const MAW_GLOWING = '#2b2440';
const GLOW_MAW = 0.18;
const TONGUE_COLOR = '#c9606b';
const TONGUE: readonly Vec2[] = [[4, 3.4], [14, 3], [26, 2.8], [32, 3.2], [26, 4.8], [14, 5.4], [4, 5.2]];
const FIN_FLOOR = 0.45;

/** Wedge-shaped dragon head: horns or fins behind, brow ridge, slit eye, fangs and a jaw that swings open. */
export function drawSideHead(ctx: Ctx2D, at: Vec2, angle: number, skin: DragonSkin, h: SideHead): void {
  const T = shades(skin.body);
  const bone = shades(skin.horn);
  const k = 1 / h.size;
  const open = h.open;
  const rot = (p: Vec2): Vec2 => {
    const dx = p[0] - HINGE[0];
    const dy = p[1] - HINGE[1];
    return [HINGE[0] + dx * Math.cos(open) - dy * Math.sin(open), HINGE[1] + dx * Math.sin(open) + dy * Math.cos(open)];
  };
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(angle);
  ctx.scale(h.size, h.size);

  for (const horn of HORNS[h.horns]) {
    const path = catmullRom(horn.pts, 5);
    const color = horn.far ? mix(skin.horn, T.deep, 0.35) : skin.horn;
    taper(ctx, path, horn.width + 1.8 * k, 1.2 * k, INK);
    taper(ctx, path, horn.width, 0.4, color);
    if (!horn.far) taper(ctx, path.slice(0, -2), horn.width * 0.34, 0.3, rgba(bone.highlight, 0.7));
  }
  if (h.horns === 'crest') {
    FINS.forEach(([bx, by, tx, ty], i) => {
      const fin: Vec2[] = [[bx + 3, by + 3], [bx - 1, by - 2.4], [tx, ty], [tx + 2, ty + 5 + i]];
      shape(ctx, fin, { fill: linearGradient(ctx, bx, by, tx, ty, [mix(skin.membrane, T.deep, 0.15), skin.membrane, mix(skin.membrane, bone.light, FIN_FLOOR)]), stroke: INK, width: 1.1 * k, smooth: true });
    });
  }

  // Lower jaw, swung open about the hinge.
  ctx.save();
  ctx.translate(HINGE[0], HINGE[1]);
  ctx.rotate(open);
  ctx.translate(-HINGE[0], -HINGE[1]);
  shape(ctx, JAW, { fill: linearGradient(ctx, 0, 3, 0, 10, [mix(skin.body, skin.belly, 0.55), mix(skin.body, T.shade, 0.4)]), stroke: INK, width: 1.3 * k, smooth: true });
  for (const x of LOWER_TEETH) shape(ctx, [[x - 1.1, 4.6], [x + 1.1, 4.6], [x + 0.2, 1.4]], { fill: skin.horn, stroke: INK, width: 0.6 * k });
  ctx.restore();

  if (open > 0.05) {
    // The front edge is pulled back so the open mouth reads as a wedge, not a box.
    const maw: Vec2[] = [[-2, 3], [14, 2.4], [35, 1.8], rot([27, 3.6]), rot([14, 4.4]), rot([3, 4.2])];
    shape(ctx, maw, { fill: skin.glow ? mix(MAW_GLOWING, skin.glow, GLOW_MAW) : MAW, smooth: true });
    if (skin.glow) shape(ctx, maw, { fill: radialGradient(ctx, 6, 3, 1, 22, [rgba(skin.glow, 0.85), rgba(skin.glow, 0)]), smooth: true });
    shape(ctx, TONGUE.map(rot), { fill: TONGUE_COLOR, smooth: true });
  }

  shape(ctx, SKULL, { fill: linearGradient(ctx, -4, -12, 6, 5, [T.light, skin.body, T.shade]), stroke: INK, width: 1.4 * k, smooth: true });
  shape(ctx, [[-6, -3], [-3, -8.5], [3, -11], [10, -11.4], [12, -9], [4, -8], [-2, -5]], { fill: rgba(T.highlight, 0.4), smooth: true });
  line(ctx, [[-6.5, -1], [-3.6, 2.6], [-2, 5]], rgba(T.deep, 0.55), 0.9 * k);
  for (const x of UPPER_TEETH) shape(ctx, [[x - 1.2, 2.6], [x + 1.2, 2.6], [x + 0.3, x > 30 ? 7.4 : 6]], { fill: skin.horn, stroke: INK, width: 0.6 * k });

  // Eye, brow and nostril.
  ellipse(ctx, 10, -5.2, 2.6, 2.2, { fill: skin.eye, stroke: INK, width: 0.9 * k, rotation: 0.15 });
  ellipse(ctx, 10.3, -5.2, 0.65, 1.8, { fill: INK });
  dot(ctx, 9.2, -6.1, 0.6, '#ffffff');
  line(ctx, [[3.4, -9.4], [10, -8.6], [16, -5.4]], INK, 2.3 * k);
  line(ctx, [[3.8, -9.8], [10, -9], [14.6, -6.4]], rgba(T.highlight, 0.7), 0.7 * k);
  ellipse(ctx, 33.4, -3.4, 1.3, 0.9, { fill: INK, rotation: -0.4 });
  ctx.restore();
}
