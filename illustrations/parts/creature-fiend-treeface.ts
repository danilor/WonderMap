import { mix, rgba } from '../kit/colors';
import { dot, ellipse, line, radialGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawStrands } from './creature-fiend-bark';
import { INK, tube } from './creature-fiend-paint';

/** The face of a treant, carved into the upper trunk: sunken glowing eyes, bark brows, a knot of a nose and a gash of a mouth. */

export interface TreeFace {
  bark: string;
  /** Colour of the glowing eyes. */
  eye: string;
  /** Slant of the brows: positive frowns, negative looks kind and sad. */
  frown: number;
  /** Curve of the mouth: positive smiles, negative sulks. */
  smile: number;
  /** How far the mouth is open, in px. */
  gape: number;
  /** Colour of a beard of strands hanging from the chin. */
  beard?: string;
}

const MOUTH_INSIDE = '#4a1d14';

/** Paints the face with the middle of the eyes at `(cx, cy)`; it is about 38 px wide and 40 px tall. */
export function drawTreeFace(ctx: Ctx2D, rand: Rng, cx: number, cy: number, f: TreeFace): void {
  const t = shades(f.bark);
  const socket = mix(t.deep, INK, 0.8);
  for (const s of [-1, 1] as const) {
    const ex = cx + s * 10.5;
    ellipse(ctx, ex, cy + 0.9, 7.8, 6.4, { fill: rgba(t.highlight, 0.55), rotation: -s * 0.2 });
    ellipse(ctx, ex, cy, 7.2, 5.8, { fill: socket, stroke: INK, width: 1, rotation: -s * 0.2 });
    ellipse(ctx, ex, cy, 12, 10, { fill: radialGradient(ctx, ex, cy, 1, 12, [[0, rgba(f.eye, 0.55)], [1, rgba(f.eye, 0)]]) });
    ellipse(ctx, ex, cy + 0.2, 4.4, 3.7, { fill: radialGradient(ctx, ex, cy + 0.2, 0.4, 4.6, [[0, '#fffbe6'], [0.5, f.eye], [1, mix(f.eye, INK, 0.5)]]) });
    ellipse(ctx, ex, cy + 0.3, 1.3, 1.9, { fill: INK });
    dot(ctx, ex - 1.3, cy - 0.9, 0.7, '#ffffff');
    const inner = cy - 7 + f.frown * 4;
    const outer = cy - 5 - f.frown * 2.5;
    tube(ctx, [[ex + s * 10.5, outer], [ex + s * 0.5, cy - 8.5 + f.frown], [ex - s * 9, inner]], [5, 7, 5.5], f.bark, { relief: 0.9, line: 1.3 });
  }
  tube(ctx, [[cx, cy - 2], [cx + 0.6, cy + 7], [cx + 0.4, cy + 12.5]], [6.4, 8.4, 10], f.bark, { relief: 0.9, line: 1.3 });
  for (const s of [-1, 1] as const) ellipse(ctx, cx + s * 2.4, cy + 15, 1.3, 1, { fill: INK });
  for (const s of [-1, 1] as const) line(ctx, [[cx + s * 7, cy + 11], [cx + s * 11, cy + 17], [cx + s * 13, cy + 24 - f.smile * 3]], rgba(t.deep, 0.55), 1.1, { smooth: true });

  const my = cy + 24;
  const w = 11.5;
  const corner = my - f.smile * 3;
  const mouth: Vec2[] = [[cx - w, corner], [cx - w * 0.5, my + 0.4], [cx, my + 0.9], [cx + w * 0.5, my + 0.4], [cx + w, corner], [cx + w * 0.58, my + f.gape + 1], [cx, my + f.gape * 1.3 + 1.6], [cx - w * 0.58, my + f.gape + 1]];
  shape(ctx, mouth, { fill: MOUTH_INSIDE, stroke: INK, width: 1.4, smooth: true });
  line(ctx, [[cx - w * 1.05, corner - 1.4], [cx, my - 1.4], [cx + w * 1.05, corner - 1.4]], rgba(t.highlight, 0.6), 1.1, { smooth: true });
  if (f.beard) {
    const chin = my + f.gape + 5;
    drawStrands(ctx, rand, [-13, -8, -4, 0, 4, 8, 13].map((dx): Vec2 => [cx + dx, chin - Math.abs(dx) * 0.25]), f.beard, [10, 20]);
  }
}
