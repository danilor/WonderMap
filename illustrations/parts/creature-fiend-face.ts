import { mix, rgba } from '../kit/colors';
import { ellipse, line, shades, shape, taper } from '../kit/draw';
import type { Bounds } from '../kit/math';
import { catmullRom } from '../kit/shapes';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { bump, eyeball, fringe, INK, LINE, paintPoly, scratches } from './creature-fiend-paint';
import { thorn } from './sea-creature';

/** The head of a giant or troll, three-quarter view facing right. */

/** Skull and jaw in head radii, centred on the middle of the head. */
const SKULL: readonly Vec2[] = [
  [-0.95, -0.12], [-0.84, -0.64], [-0.44, -0.97], [0.08, -1.05], [0.6, -0.92], [0.94, -0.6], [1.03, -0.3], [0.99, -0.02], [1.02, 0.28], [1, 0.55],
  [0.9, 0.84], [0.62, 1.04], [0.08, 1.06], [-0.46, 0.88], [-0.88, 0.48],
];

const NOSE: readonly Vec2[] = [[0.68, -0.2], [1, -0.22], [1.34, 0.04], [1.42, 0.24], [1.3, 0.44], [1.04, 0.5], [0.8, 0.38], [0.7, 0.12]];

const WARTS: readonly Vec2[] = [[0.6, -0.72], [0.22, 0.36], [1.2, 0.02], [0.02, -0.5], [0.74, 0.2]];

const TUSK = '#f1e6c4';

export interface HeadLook {
  skin: string;
  /** Hair colour; a bald head if omitted. */
  hair?: string;
  /** Beard colour and length in head radii. */
  beard?: { color: string; length: number };
  /** One big eye in the middle of the face. */
  cyclops?: boolean;
  /** Tusks rising from the lower jaw (default 2). */
  tusks?: number;
  /** Size of the nose (default 1). */
  nose?: number;
  /** Number of warts on the face. */
  warts?: number;
  /** A roaring open mouth instead of a closed grin. */
  roar?: boolean;
  /** Colour of the irises (default amber). */
  iris?: string;
  /** Colour of a crown of jagged ice or gold on the brow. */
  crown?: string;
  /** Texture painted over the skull: rock facets, bark. */
  marks?: (b: Bounds) => void;
}

/** The spiked circlet of a crown on a head, as a closed outline in head radii. */
const CROWN: readonly Vec2[] = [
  [-0.92, -0.55], [-1, -1.15], [-0.74, -0.98], [-0.62, -1.5], [-0.34, -1.1], [-0.08, -1.66], [0.2, -1.16], [0.48, -1.5], [0.66, -1.04], [0.92, -1.2],
  [0.95, -0.72], [0.5, -0.78], [0, -0.8], [-0.5, -0.74],
];

/** Shaggy hair over the top and back of the head, as a closed outline in head radii. */
function hairOutline(rand: Rng): Vec2[] {
  const j = (): number => rand.range(-0.05, 0.05);
  const top = catmullRom([[0.84, -0.62], [0.8 + j(), -1], [0.4, -1.28 + j()], [-0.2, -1.36], [-0.82 + j(), -1.14], [-1.28, -0.7 + j()], [-1.46, -0.1]], 5);
  return [
    ...top,
    ...fringe(rand, [-1.46, -0.1], [-0.8, 0.5], 3, 0.42, [-0.3, 1]),
    [-0.62, 0.1], [-0.5, -0.28],
    ...fringe(rand, [-0.34, -0.5], [0.8, -0.58], 4, 0.26, [0.05, 1]),
  ];
}

/** A beard hanging from the cheeks and chin, as a closed outline in head radii. */
function beardOutline(rand: Rng, len: number): Vec2[] {
  const tip: Vec2 = [0.45, 0.9 + len * 1.1];
  return [
    [-0.7, -0.05], [-0.74, 0.5],
    ...fringe(rand, [-0.56, 0.8 + len * 0.45], tip, len > 1 ? 4 : 3, 0.26 + len * 0.1, [0, 1]),
    ...fringe(rand, tip, [0.98, 0.8], 2, 0.18 + len * 0.08, [0, 1]).slice(1),
    [1.02, 0.7], [0.74, 0.74], [0.46, 0.72], [0.2, 0.5], [-0.15, 0.3], [-0.45, 0.05],
  ];
}

/** Draws a head centred at `(cx, cy)` with radius `r`: skull, hair, beard, ear, nose, eyes, brow, mouth and tusks. */
export function drawHead(ctx: Ctx2D, rand: Rng, cx: number, cy: number, r: number, look: HeadLook): void {
  const at = (x: number, y: number): Vec2 => [cx + x * r, cy + y * r];
  const map = (pts: readonly Vec2[]): Vec2[] => pts.map(([x, y]) => at(x, y));
  const t = shades(look.skin);
  const lw = LINE * 0.9;
  const sockets = rgba(t.deep, 0.45);

  paintPoly(ctx, map(SKULL), look.skin, {
    line: lw,
    marks: look.marks,
    detail: () => {
      if (look.cyclops) ellipse(ctx, ...at(0.55, -0.1), r * 0.5, r * 0.42, { fill: sockets });
      else {
        ellipse(ctx, ...at(0.24, -0.12), r * 0.3, r * 0.22, { fill: sockets });
        ellipse(ctx, ...at(0.7, -0.14), r * 0.22, r * 0.2, { fill: sockets });
      }
      ellipse(ctx, ...at(0.4, 0.3), r * 0.2, r * 0.11, { fill: rgba('#d98f78', 0.32) });
    },
  });

  if (look.hair) {
    const tone = shades(look.hair);
    const box = { minX: cx - r * 1.4, maxX: cx + r * 0.2, minY: cy - r * 1.3, maxY: cy + r * 0.3, w: r * 1.6, h: r * 1.6 };
    paintPoly(ctx, map(hairOutline(rand)), look.hair, {
      line: lw,
      sharp: true,
      detail: () => scratches(ctx, rand, box, 12, r * 0.7, 2.3, rgba(tone.deep, 0.55), 0.8),
    });
  }
  if (look.beard) {
    const tone = shades(look.beard.color);
    const len = look.beard.length;
    const box = { minX: cx - r * 0.7, maxX: cx + r, minY: cy + r * 0.3, maxY: cy + r * (1 + len), w: r * 1.7, h: r * (0.7 + len) };
    paintPoly(ctx, map(beardOutline(rand, len)), look.beard.color, {
      line: lw,
      sharp: true,
      detail: () => scratches(ctx, rand, box, 10 + Math.round(len * 6), r * 0.6, 1.7, rgba(tone.deep, 0.5), 0.8),
    });
  }

  paintPoly(ctx, map([[-0.42, -0.36], [-1, -0.78], [-1.2, -0.72], [-1, -0.3], [-0.62, 0.22], [-0.38, 0.06]]), look.skin, {
    line: lw * 0.85,
    detail: () => shape(ctx, map([[-0.5, -0.28], [-0.92, -0.6], [-0.8, -0.2], [-0.55, 0.05]]), { fill: rgba(t.deep, 0.35) }),
  });

  if (look.crown) {
    const c = shades(look.crown);
    paintPoly(ctx, map(CROWN), look.crown, {
      line: lw * 0.9,
      sharp: true,
      detail: () => {
        shape(ctx, map([[-0.62, -1.5], [-0.74, -0.98], [-0.46, -0.9], [-0.34, -1.1]]), { fill: rgba(c.highlight, 0.6) });
        shape(ctx, map([[-0.08, -1.66], [-0.34, -1.1], [0, -0.9], [0.2, -1.16]]), { fill: rgba(c.deep, 0.3) });
      },
    });
  }

  const nose = look.nose ?? 1;
  const pivot = at(0.8, 0.12);
  const noseShape = map(NOSE).map(([x, y]): Vec2 => [pivot[0] + (x - pivot[0]) * nose, pivot[1] + (y - pivot[1]) * nose]);
  paintPoly(ctx, noseShape, look.skin, { line: lw });
  const [nx, ny] = at(1.17 + (nose - 1) * 0.2, 0.3);
  ellipse(ctx, nx, ny, r * 0.075 * nose, r * 0.05 * nose, { fill: rgba(INK, 0.85) });

  if (look.roar) {
    shape(ctx, map([[0.38, 0.46], [0.62, 0.42], [0.96, 0.5], [0.88, 0.84], [0.6, 0.92], [0.42, 0.74]]), { fill: '#4a1d1d', stroke: INK, width: lw, smooth: true });
    shape(ctx, map([[0.5, 0.82], [0.62, 0.76], [0.78, 0.8], [0.68, 0.9]]), { fill: '#c4605a', smooth: true });
  } else {
    line(ctx, [at(0.34, 0.5), at(0.56, 0.66), at(0.8, 0.66), at(0.98, 0.54)], INK, lw * 0.95, { smooth: true });
  }
  const tusks = look.tusks ?? 2;
  if (tusks > 0) thorn(ctx, at(0.5, 0.66), at(0.65, 0.68), at(0.58, 0.26), 0.2, TUSK, INK, lw * 0.8);
  if (tusks > 1) thorn(ctx, at(0.8, 0.66), at(0.93, 0.62), at(0.94, 0.3), 0.2, TUSK, INK, lw * 0.8);

  const lid = mix(look.skin, '#2a2015', 0.2);
  const brow = look.hair ? mix(look.hair, INK, 0.45) : mix(look.skin, INK, 0.6);
  const iris = look.iris ?? '#c79a2c';
  if (look.cyclops) {
    eyeball(ctx, ...at(0.56, -0.08), r * 0.36, { lid, iris, irisSize: 0.84, droop: 0.2, tilt: 0.1 });
    taper(ctx, [at(0.1, -0.52), at(0.5, -0.58), at(1, -0.44)], r * 0.22, r * 0.12, brow);
  } else {
    eyeball(ctx, ...at(0.24, -0.12), r * 0.17, { lid, iris, droop: 0.34, tilt: 0.28 });
    eyeball(ctx, ...at(0.7, -0.14), r * 0.13, { lid, iris, droop: 0.34, tilt: 0.22 });
    taper(ctx, [at(-0.06, -0.46), at(0.26, -0.4), at(0.52, -0.3)], r * 0.19, r * 0.1, brow);
    taper(ctx, [at(0.56, -0.34), at(0.8, -0.42), at(1, -0.44)], r * 0.15, r * 0.08, brow);
  }

  WARTS.slice(0, look.warts ?? 0).forEach(([u, v], i) => {
    const [wx, wy] = at(u, v);
    bump(ctx, wx, wy, r * (0.08 + (i % 2) * 0.025), mix(look.skin, '#c88a5a', 0.3));
  });
}
