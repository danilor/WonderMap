import { darken, lighten, rgba } from '../kit/colors';
import { dot, ellipse, line, shape, softBlob } from '../kit/draw';
import { lerp } from '../kit/math';
import { catmullRom } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { bodyOutline, fillBody, IVORY, legThrough, paintLeg, paintMark, tube } from './creature-spider';
import type { Pen } from './ship-parts';

/** A giant spider seen from the front, sitting in the middle of its web, which is slung between two dead twigs. */

export interface WebLook {
  head: string;
  body: string;
  leg: string;
  eye: string;
  /** The pale spots on the abdomen. */
  spot: string;
}

const WOOD = '#5a4530';
const THREAD = '#f6f3e8';
const HUB: Vec2 = [68, 46];
/** The outer thread of the web. */
const FRAME: Vec2[] = [[28, 10], [68, 5], [110, 11], [124, 46], [108, 82], [68, 88], [28, 82], [12, 46]];
const RINGS = [0.2, 0.36, 0.52, 0.68, 0.84];

/** The head and thorax centre, from which the legs start; each leg is its root, its knee and its foot, for the left side. */
const THORAX: Vec2 = [68, 54];
const LEGS: Array<[Vec2, Vec2, Vec2]> = [
  [[-8, -5], [-22, -31], [-47, -26]],
  [[-10, -2], [-32, -17], [-56, -7]],
  [[-10, 2], [-34, 0], [-55, 17]],
  [[-8, 6], [-24, 21], [-38, 33]],
];

interface Strand {
  pts: Vec2[];
  smooth?: boolean;
}

function webStrands(): Strand[] {
  const out: Strand[] = [];
  const n = FRAME.length;
  for (let i = 0; i < n; i++) {
    const a = FRAME[i]!;
    const b = FRAME[(i + 1) % n]!;
    const mid: Vec2 = [lerp(lerp(a[0], b[0], 0.5), HUB[0], 0.05), lerp(lerp(a[1], b[1], 0.5), HUB[1], 0.05)];
    out.push({ pts: [HUB, a] });
    out.push({ pts: [a, mid, b], smooth: true });
    // a spoke between two frame points, which starts a little way out
    const m: Vec2 = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)];
    out.push({ pts: [[lerp(HUB[0], m[0], 0.3), lerp(HUB[1], m[1], 0.3)], m] });
  }
  for (const s of RINGS) {
    const ring = FRAME.map((v): Vec2 => [lerp(HUB[0], v[0], s), lerp(HUB[1], v[1], s)]);
    for (let i = 0; i < n; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % n]!;
      const mid: Vec2 = [lerp(lerp(a[0], b[0], 0.5), HUB[0], 0.1), lerp(lerp(a[1], b[1], 0.5), HUB[1], 0.1)];
      out.push({ pts: [a, mid, b], smooth: true });
    }
  }
  return out;
}

/** A twig: a smooth stroke that thins out towards its tip. */
function twig(pen: Pen, ctrl: readonly Vec2[], w0: number, w1: number): void {
  const pts = catmullRom(ctrl, 5);
  const widths = pts.slice(1).map((_, i) => lerp(w0, w1, i / Math.max(1, pts.length - 2)));
  tube(pen, pts, widths, WOOD);
  line(pen.ctx, pts.map(([x, y], i): Vec2 => [x - 0.2 - widths[Math.min(i, widths.length - 1)]! * 0.18, y]).slice(2, -2), lighten(WOOD, 0.3), 0.9, { alpha: 0.7 });
}

export function drawWebSpider(pen: Pen, look: WebLook): void {
  const { ctx, ink } = pen;
  const [tx, ty] = THORAX;

  softBlob(ctx, 68, 91, 58, 6, '#1d160c', 0.32);

  twig(pen, [[19, 95], [16, 76], [20, 56], [14, 34], [23, 10]], 6.4, 2.4);
  twig(pen, [[20, 60], [28, 52], [31, 44]], 2.6, 1.4);
  twig(pen, [[117, 95], [121, 74], [116, 54], [123, 32], [112, 9]], 6.4, 2.4);
  twig(pen, [[117, 58], [109, 50], [106, 43]], 2.6, 1.4);

  // the web: a faint dark edge below every white thread so that it shows on pale ground too
  const strands = webStrands();
  for (const s of strands) line(ctx, s.pts, rgba(ink, 0.3), 2.2, { smooth: s.smooth });
  for (const s of strands) line(ctx, s.pts, THREAD, 1, { smooth: s.smooth, alpha: 0.95 });

  const legs = LEGS.flatMap(([r, k, f]) => [1, -1].map((side): Vec2[] => legThrough([tx + r[0] * -side, ty + r[1]], [tx + k[0] * -side, ty + k[1]], [tx + f[0] * -side, ty + f[1]])));
  for (const pts of legs) paintLeg(pen, pts, { fill: look.leg, width: 3.6 }, 1);

  const abdomen = bodyOutline(68, 36, 13.5, 16.5, 0, 0);
  fillBody(pen, abdomen, 68, 36, 13.5, 16.5, look.body, 1);
  paintMark(pen, abdomen, { kind: 'spots', color: look.spot }, 68, 36, 13.5, 16.5, 0);
  shape(ctx, abdomen, { stroke: ink, width: 2, smooth: true });

  const thorax = bodyOutline(tx, ty, 12.5, 10.5, 0, 0);
  fillBody(pen, thorax, tx, ty, 12.5, 10.5, look.head, 1);
  shape(ctx, thorax, { stroke: ink, width: 2, smooth: true });

  const palp = darken(look.head, 0.1);
  for (const side of [-1, 1]) {
    tube(pen, [[tx + side * 11, ty + 4], [tx + side * 15, ty + 8], [tx + side * 14, ty + 12]], [3, 2.6, 2.2], palp);
    const jaw: Vec2 = [tx + side * 4, ty + 5.5];
    ellipse(ctx, jaw[0], jaw[1], 3.6, 3.5, { fill: darken(look.head, 0.28), stroke: ink, width: 1.5 });
    tube(pen, [[jaw[0], jaw[1] + 2], [jaw[0] - side * 0.8, jaw[1] + 6], [jaw[0] + side * 1.6, jaw[1] + 11]], [2.8, 2, 1], IVORY);
  }

  const eyes: Array<[number, number, number]> = [[-5, -2.8, 3], [5, -2.8, 3], [-2.2, -7.4, 1.9], [2.2, -7.4, 1.9], [-9, -4.8, 1.4], [9, -4.8, 1.4], [-7.2, -8.2, 1.1], [7.2, -8.2, 1.1]];
  for (const [x, y, r] of eyes.slice(0, 4)) softBlob(ctx, tx + x, ty + y, r * 2.6, r * 2.6, look.eye, 0.4);
  for (const [x, y, r] of eyes) {
    dot(ctx, tx + x, ty + y, r + 0.85, ink);
    dot(ctx, tx + x, ty + y, r, look.eye);
    dot(ctx, tx + x - r * 0.32, ty + y - r * 0.34, Math.max(0.5, r * 0.34), '#ffffff');
  }
}
