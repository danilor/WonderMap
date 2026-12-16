import { rgba } from '../kit/colors';
import { clipped, dot, ellipse, line, linearGradient, shades, shape, taper } from '../kit/draw';
import { dist, lerp } from '../kit/math';
import { catmullRom } from '../kit/shapes';
import type { Vec2 } from '../kit/types';
import { dorsalSpikes, paintBody, serpentHead } from './sea-creature';
import type { HeadOpts, Skin } from './sea-creature';
import { ripple } from './sea-fx';
import type { Pen } from './ship-parts';

/** The many-headed hydra of the marshes: a squat body in a pool of black water, with long necks rising out of it. */

export interface Neck {
  /** Where the neck meets the back of the skull, and where it leaves the body. */
  head: Vec2;
  root?: Vec2;
  /** The way the head looks: -1 left, 1 right. */
  facing: -1 | 1;
  /** How far the middle of the neck swings sideways. */
  bend?: number;
  /** How far the neck runs back from the skull, and how far it first drops there (negative: it rises first, like a swan's). */
  lean?: number;
  rise?: number;
  /** Width at the head and at the root. */
  width?: [number, number];
  look?: HeadOpts;
  /** Painted before the others, so that it sits behind them. */
  behind?: boolean;
  /** Branches off an earlier neck, `at` of the way down from its head (0) to its root (1), instead of leaving the body. */
  fork?: { of: number; at: number };
}

export interface HydraLook {
  skin: Skin;
  necks: Neck[];
  /** Size of the spikes along the necks, relative to their width; 0 for none. */
  spikes?: number;
  /** Turns the whole figure round. */
  mirror?: boolean;
  /** The tail, from the body out to the tip. */
  tail: Vec2[];
  /** Reeds standing around the pool: foot, height and lean. */
  reeds?: Array<{ at: Vec2; h: number; lean: number; tuft?: boolean }>;
}

const WATER = '#2c4a3d';
const WATER_LIGHT = '#4f7a62';
const MUD = '#6a5636';

/** The torso: a low hump, wider than tall, with the neck roots hidden behind its top edge. */
const TORSO: Vec2[] = [[24, 108], [22, 97], [32, 87], [52, 81], [76, 79], [100, 83], [117, 92], [127, 102], [121, 111], [98, 115], [70, 117], [42, 116]];
/** The pale belly, which runs off the bottom of the torso. */
const BELLY: Vec2[] = [[20, 106], [50, 103], [80, 104.5], [110, 106], [130, 110], [130, 125], [20, 125]];
/** The line of the back, a little inside the top edge of the torso. */
const RIDGE: Vec2[] = [[26, 95], [36, 87], [54, 82.5], [76, 80.5], [98, 84], [113, 91], [122, 100]];
/** Darker blotches on the hide: x, y, radii, rotation. */
const PATCHES: Array<[number, number, number, number, number]> = [[58, 93, 9, 4.6, -0.3], [92, 97, 8, 4.4, 0.4], [38, 101, 6, 3.4, 0.2], [112, 104, 5.4, 3, -0.3]];

function sampled(ctrl: readonly Vec2[]): Vec2[] {
  let len = 0;
  for (let i = 1; i < ctrl.length; i++) len += dist(ctrl[i - 1]!, ctrl[i]!);
  return catmullRom(ctrl, Math.max(4, Math.ceil(len / (ctrl.length - 1) / 1.8)));
}

/** Control points from the skull down to the root, bending like an S; a fork joins its parent and then runs down inside it. */
function neckPoints(n: Neck, parent?: readonly Vec2[]): Vec2[] {
  const [hx, hy] = n.head;
  const bend = n.bend ?? 0;
  const first: Vec2 = [hx - n.facing * (n.lean ?? 6), hy + (n.rise ?? 7)];
  if (n.fork && parent) {
    const k = Math.max(2, Math.min(parent.length - 8, Math.round((parent.length - 1) * n.fork.at)));
    const [px, py] = parent[k]!;
    const [qx, qy] = parent[k - 2]!;
    const len = dist([qx, qy], [px, py]) || 1;
    const away = 9 / len;
    return [n.head, first, [lerp(hx, px, 0.55) + bend, lerp(hy, py, 0.55)], [px - (px - qx) * away, py - (py - qy) * away], [px, py], parent[k + 4]!, parent[Math.min(parent.length - 1, k + 12)]!];
  }
  const [rx, ry] = n.root ?? n.head;
  if (!n.root) throw new Error('A hydra neck needs a root, or a fork to grow from');
  return [n.head, first, [lerp(hx, rx, 0.4) + bend, lerp(hy, ry, 0.4)], [lerp(hx, rx, 0.72) - bend * 0.7, lerp(hy, ry, 0.72)], n.root];
}

function reed(pen: Pen, at: Vec2, h: number, lean: number, tuft: boolean): void {
  const { ctx, ink, u } = pen;
  const tip: Vec2 = [at[0] + lean, at[1] - h];
  const stem = catmullRom([at, [at[0] + lean * 0.25, at[1] - h * 0.5], tip], 6);
  taper(ctx, stem, 2.6 + 1.6 * u, 0.5, ink);
  taper(ctx, stem, 2.6, 0.3, '#7d9540');
  if (tuft) {
    ellipse(ctx, tip[0] - lean * 0.06, tip[1] + 1.5, 2.1, 5, { fill: '#6b4a2b', stroke: ink, width: 1 * u });
    dot(ctx, tip[0] - 0.6, tip[1] - 1.5, 0.7, '#a07a4d');
  }
  for (const side of [-1, 1]) {
    const leaf = catmullRom([[at[0], at[1] - 1], [at[0] + side * h * 0.2 + lean * 0.2, at[1] - h * 0.42], [at[0] + side * h * 0.34 + lean * 0.4, at[1] - h * 0.62]], 6);
    taper(ctx, leaf, 2.2 + 1.4 * u, 0.4, ink);
    taper(ctx, leaf, 2.2, 0.3, '#8aa64b');
  }
}

function paintPool(pen: Pen, w: number, cx: number): void {
  const { ctx, ink, u } = pen;
  ellipse(ctx, cx, 115, 70, 12, { fill: MUD, stroke: ink, width: 1.6 * u });
  ellipse(ctx, cx, 116, 64, 9.6, { fill: linearGradient(ctx, 0, 105, w, 126, [WATER_LIGHT, WATER, '#1f362c']) });
  ripple(ctx, cx - 36, 117, 17, 3.4, { alpha: 0.4, rings: 2, color: '#c9e2cf' });
  ripple(ctx, cx + 38, 119, 13, 2.8, { alpha: 0.34, rings: 1, color: '#c9e2cf' });
}

/** Water in front of the body's base, so that the creature stands in the pool and not on it. */
function paintFront(pen: Pen, w: number, cx: number): void {
  const { ctx, rand, u } = pen;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 108, w, 30);
  ctx.clip();
  ellipse(ctx, cx, 116, 64, 9.6, { fill: rgba(WATER, 0.88) });
  ctx.restore();
  line(ctx, [[cx - 52, 112], [cx - 30, 109.5], [cx - 6, 111]], rgba('#c9e2cf', 0.45), 1.1 * u, { smooth: true, cap: 'round' });
  line(ctx, [[cx + 6, 111], [cx + 28, 109.6], [cx + 50, 112.5]], rgba('#c9e2cf', 0.45), 1.1 * u, { smooth: true, cap: 'round' });
  for (let i = 0; i < 4; i++) {
    const bx = cx - 40 + rand.range(0, 80);
    const by = 116 + rand.range(0, 7);
    const r = rand.range(0.8, 1.5);
    ellipse(ctx, bx, by, r, r, { fill: rgba('#d8efe0', 0.14), stroke: rgba('#d8efe0', 0.55), width: 0.7 * u });
  }
}

function paintTorso(pen: Pen, o: HydraLook, M: (p: Vec2) => Vec2): void {
  const { ctx, ink, u } = pen;
  const T = shades(o.skin.base);
  const outline = TORSO.map(M);
  shape(ctx, outline, { fill: linearGradient(ctx, M([24, 79])[0], 79, M([127, 79])[0], 117, [T.highlight, T.light, o.skin.base, T.shade]), stroke: ink, width: 2.2 * u, smooth: true, join: 'round' });
  clipped(
    ctx,
    outline,
    () => {
      shape(ctx, BELLY.map(M), { fill: rgba(o.skin.belly, 0.55), smooth: true });
      for (let row = 0; row < 4; row++) {
        const y = 86 + row * 7.2;
        for (let x = 30 + (row % 2) * 5; x < 124; x += 10) {
          const [px, py] = M([x, y]);
          shape(ctx, [[px - 2.6, py - 1.4], [px, py + 1.3], [px + 2.6, py - 1.4]], { stroke: rgba(T.deep, 0.5), width: 0.8 * u, closed: false, smooth: true });
        }
      }
      line(ctx, [M([30, 92]), M([52, 84.5]), M([78, 82.5])], rgba(T.highlight, 0.55), 2.2 * u, { smooth: true, cap: 'round' });
      for (const [x, y, rx, ry, rot] of PATCHES) ellipse(ctx, ...M([x, y]), rx, ry, { fill: rgba(T.deep, 0.2), rotation: o.mirror ? -rot : rot });
    },
    true,
  );
}

/** A crest of spikes along the back, left out where a neck rises. */
function paintRidge(pen: Pen, o: HydraLook, M: (p: Vec2) => Vec2, roots: readonly number[]): void {
  const spine = sampled(RIDGE.map(M));
  const last = spine.length - 1;
  dorsalSpikes(
    pen,
    spine,
    spine.map(() => 7),
    o.skin,
    {
      belly: o.mirror ? -1 : 1,
      every: 4,
      sweep: 0.5,
      size: (i) => (roots.some((r) => Math.abs(r - spine[i]![0]) < 8) ? 0 : 6.5 * Math.min(1, i / 4, (last - i) / 4)),
    },
  );
}

export function drawHydra(pen: Pen, w: number, o: HydraLook): void {
  const { skin } = o;
  const M = (p: Vec2): Vec2 => (o.mirror ? [w - p[0], p[1]] : p);
  const cx = w / 2;

  paintPool(pen, w, cx);
  for (const r of o.reeds ?? []) reed(pen, M(r.at), r.h, o.mirror ? -r.lean : r.lean, !!r.tuft);

  const tail = sampled(o.tail.map(M));
  const tailW = tail.map((_, i) => lerp(20, 1.6, (i / (tail.length - 1)) ** 0.8));
  paintBody(pen, tail, tailW, skin, { belly: o.mirror ? -1 : 1 });

  const spines: Vec2[][] = [];
  for (const n of o.necks) spines.push(sampled(neckPoints(n, n.fork ? spines[n.fork.of] : undefined)));
  const order = o.necks.map((_, i) => i);
  const heads: Array<() => void> = [];
  for (const i of [...order.filter((j) => o.necks[j]!.behind), ...order.filter((j) => !o.necks[j]!.behind)]) {
    const n = o.necks[i]!;
    const facing: -1 | 1 = o.mirror ? (n.facing === 1 ? -1 : 1) : n.facing;
    const spine = spines[i]!.map(M);
    const [w0, w1] = n.width ?? [5.5, 11];
    const widths = spine.map((_, j) => lerp(w0, w1, (j / (spine.length - 1)) ** 1.15));
    const belly: 1 | -1 = facing === -1 ? 1 : -1;
    const count = spine.length;
    if ((o.spikes ?? 0) > 0) dorsalSpikes(pen, spine, widths, skin, { belly, every: 4, sweep: 0.5, size: (j) => (j < 6 || j > count - 8 ? 0 : o.spikes! * widths[j]!) });
    paintBody(pen, spine, widths, skin, { belly });
    const s = n.look?.size ?? 0.5;
    const [hx, hy] = M(n.head);
    heads.push(() => serpentHead(pen, hx + facing * 4 * s, hy + 2.5 * s, facing, skin, { size: s, tongue: true, ...n.look }));
  }

  paintRidge(
    pen,
    o,
    M,
    o.necks.flatMap((n) => (n.root ? [M(n.root)[0]] : [])),
  );
  paintTorso(pen, o, M);
  for (const head of heads) head();
  paintFront(pen, w, cx);
}
