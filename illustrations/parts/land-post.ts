import { rgba } from '../kit/colors';
import { clipped, dot, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, quadPts } from './nature-common';

/** Thickness of the ink outline on the wayside art. */
export const INK_W = 1.1;
/** Width of the top of a post relative to its foot. */
const POST_TAPER = 0.82;
/** Height of the little roof that keeps rain out of the end grain. */
const CAP_RISE = 3.8;
/** How far a board's flat end reaches past the post's axis. */
const BOARD_BACK = 3.2;
/** Offset of the board's thickness, the darker slab seen behind its face. */
const SLAB: Vec2 = [1, 1.7];
/** Length of an arrow tip relative to the board height. */
const TIP_RATIO = 0.62;
/** Spacing range between carved marks along a board. */
const MARK_GAP: Vec2 = [2.3, 3.5];
/** Extra gap between two carved "words". */
const WORD_GAP = 2.6;
/** The shadow stretches this far to the right per unit of post height... */
const SHADOW_REACH = 0.3;
/** ...and this much of that again downwards (the light comes from the upper left). */
const SHADOW_DROP = 0.3;
const SHADOW_ALPHA = 0.3;
/** Soft blobs the shadow is built from, and how much the last one shrinks. */
const SHADOW_STEPS = 5;
const SHADOW_FADE = 0.4;

export interface PostStyle {
  /** Centre of the foot. */
  x: number;
  /** Ground contact (y). */
  foot: number;
  height: number;
  /** Width at the foot; the top is a little slimmer. */
  width: number;
  /** Horizontal drift of the top, positive to the right. */
  lean?: number;
  wood: string;
  /** What finishes the top: a little pitched cap (default), a sawn flat top or a splintered break. */
  top?: 'cap' | 'flat' | 'broken';
}

/** The point at `t` (0 = foot, 1 = top) on the axis of a post. */
export function postAxis(o: Pick<PostStyle, 'x' | 'foot' | 'height' | 'lean'>, t: number): Vec2 {
  return [o.x + (o.lean ?? 0) * t, o.foot - o.height * t];
}

/** Silhouette of a post, clockwise from the left foot. */
export function postOutline(o: PostStyle): Vec2[] {
  const lean = o.lean ?? 0;
  const half = o.width / 2;
  const topHalf = half * POST_TAPER;
  const midHalf = (half + topHalf) / 2;
  const top = o.foot - o.height;
  const left = o.x - topHalf + lean;
  const right = o.x + topHalf + lean;
  const cx = o.x + lean;
  const edge: Vec2[] =
    o.top === 'broken'
      ? [[left, top + 1], [cx - topHalf * 0.4, top - 3.4], [cx + topHalf * 0.1, top + 0.8], [cx + topHalf * 0.55, top - 4.8], [right, top - 0.6]]
      : [[left, top], [right, top]];
  const midY = o.foot - o.height / 2;
  return [[o.x - half, o.foot], [o.x - midHalf + lean * 0.5, midY], ...edge, [o.x + midHalf + lean * 0.5, midY], [o.x + half, o.foot]];
}

/** A hewn wooden post: lit on the left, shaded on the right, with grain, a knot and a little cap. */
export function drawPost(ctx: Ctx2D, rand: Rng, o: PostStyle): void {
  const tones = shades(o.wood);
  const lean = o.lean ?? 0;
  const half = o.width / 2;
  const topHalf = half * POST_TAPER;
  const top = o.foot - o.height;
  const body = postOutline(o);

  softBlob(ctx, o.x, o.foot, o.width * 1.5, 2.2, '#2a1c0e', 0.5);
  shape(ctx, body, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, body, {
    fill: linearGradient(ctx, o.x - half, 0, o.x + half, 0, [[0, tones.highlight], [0.28, tones.light], [0.64, tones.base], [1, tones.shade]]),
  });
  for (const f of [-0.14, 0.34]) {
    const a: Vec2 = [o.x + f * o.width, o.foot - 3];
    const b: Vec2 = [o.x + f * o.width * POST_TAPER + lean, top + 4];
    line(ctx, quadPts(a, [(a[0] + b[0]) / 2 + rand.range(-0.8, 0.8), (a[1] + b[1]) / 2], b, 6), rgba(tones.deep, 0.4), 0.7);
  }
  line(ctx, [[o.x - half * 0.62, o.foot - 3], [o.x - topHalf * 0.62 + lean, top + 3]], rgba(tones.highlight, 0.65), 0.9);

  const knot = postAxis(o, rand.range(0.28, 0.42));
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(knot[0] + o.width * 0.12, knot[1], o.width * 0.15, o.width * 0.26, 0, 0, TAU);
  ctx.fillStyle = rgba(tones.deep, 0.35);
  ctx.fill();
  ctx.strokeStyle = rgba(tones.deep, 0.65);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.restore();

  if ((o.top ?? 'cap') === 'cap') {
    const cx = o.x + lean;
    const roof: Vec2[] = [[cx - topHalf - 0.9, top + 0.8], [cx, top - CAP_RISE], [cx + topHalf + 0.9, top + 0.8]];
    shape(ctx, roof, { fill: INK, stroke: INK, width: INK_W * 2 });
    shape(ctx, roof, { fill: linearGradient(ctx, cx - topHalf, 0, cx + topHalf, 0, [[0, tones.light], [0.5, tones.base], [1, tones.deep]]) });
    line(ctx, [[cx, top - CAP_RISE + 0.6], [cx, top + 0.6]], rgba(tones.deep, 0.6), 0.7);
  }
}

export interface BoardStyle {
  /** Where the board's axis crosses the post. */
  x: number;
  y: number;
  /** From the post's axis to the tip. */
  length: number;
  height: number;
  /** +1 points to the right, -1 to the left. */
  dir: 1 | -1;
  /** Droop of the tip in radians (positive = the tip hangs lower, whichever way it points). */
  tilt?: number;
  wood: string;
  /** Pointed like an arrow (default), cut square like a plank, or splintered where the tip broke off. */
  tip?: 'arrow' | 'plank' | 'broken';
  /** How far the flat end reaches back past the post. */
  back?: number;
  /** Carve strokes along the board that read as lettering (default), or leave it blank. */
  carved?: boolean;
}

/** Maps board coordinates (along the board, across it) to the canvas. */
export function boardFrame(o: Pick<BoardStyle, 'x' | 'y' | 'dir' | 'tilt'>): (along: number, across: number) => Vec2 {
  const t = o.tilt ?? 0;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return (along, across) => [o.x + o.dir * (c * along - s * across), o.y + s * along + c * across];
}

/** Carved strokes that read as lettering without spelling anything: slanted cuts, dots, dashes and hooks. */
function carveMarks(ctx: Ctx2D, rand: Rng, place: (a: number, b: number) => Vec2, from: number, to: number, h: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let at = from;
  let run = 0;
  let word = rand.int(2, 4);
  while (at < to) {
    const kind = rand.int(0, 5);
    const half = h * rand.range(0.14, 0.3);
    const slant = rand.range(-0.9, 0.9);
    if (kind <= 1) {
      const p = place(at - slant, -half);
      const q = place(at + slant, half);
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    } else if (kind === 2) {
      const p = place(at, half * rand.range(-0.5, 0.5));
      ctx.moveTo(p[0] + 0.5, p[1]);
      ctx.arc(p[0], p[1], 0.5, 0, TAU);
    } else if (kind === 3) {
      const p = place(at - 1.1, half * slant * 0.3);
      const q = place(at + 1.1, 0);
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    } else {
      const p = place(at - 0.8, -half * 0.8);
      const c = place(at + 1.3, -half * 0.3);
      const q = place(at - 0.4, half * 0.7);
      ctx.moveTo(p[0], p[1]);
      ctx.quadraticCurveTo(c[0], c[1], q[0], q[1]);
    }
    at += rand.range(MARK_GAP[0], MARK_GAP[1]);
    run++;
    if (run >= word) {
      at += WORD_GAP;
      run = 0;
      word = rand.int(2, 4);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** The outline of a board in canvas coordinates; `jitter` adds the slight wobble of hand-cut edges. */
function boardPolygon(o: BoardStyle, jitter: () => number): Vec2[] {
  const place = boardFrame(o);
  const hh = o.height / 2;
  const tl = o.height * TIP_RATIO;
  const back = o.back ?? BOARD_BACK;
  const j = jitter;
  const tip = o.tip ?? 'arrow';
  const local: Vec2[] =
    tip === 'arrow'
      ? [[-back, -hh + j()], [o.length - tl, -hh + j()], [o.length, j()], [o.length - tl, hh + j()], [-back, hh + j()]]
      : tip === 'plank'
        ? [[-back, -hh], [o.length, -hh + j()], [o.length - 0.8, hh + j()], [-back, hh]]
        : [[-back, -hh], [o.length - tl, -hh], [o.length - tl * 0.45, -hh * 0.25], [o.length - tl * 0.95, hh * 0.3], [o.length - tl * 0.5, hh], [-back, hh]];
  return local.map(([a, b]) => place(a, b));
}

/** A soft shadow smeared from the foot of a post towards the lower right, longer for taller posts. */
export function drawPostShadow(ctx: Ctx2D, o: Pick<PostStyle, 'x' | 'foot' | 'height' | 'width'>): void {
  const length = o.height * SHADOW_REACH;
  for (let i = 0; i < SHADOW_STEPS; i++) {
    const t = i / (SHADOW_STEPS - 1);
    const fade = 1 - t * SHADOW_FADE;
    softBlob(ctx, o.x + t * length, o.foot + t * length * SHADOW_DROP, (o.width * 1.1 + 1.5) * fade, (o.width * 0.42 + 0.8) * fade, '#1d160c', SHADOW_ALPHA * (1 - t * 0.55));
  }
}

/** A board nailed to a post: pointed like an arrow, with its thickness, grain, nails and carved marks. */
export function drawBoard(ctx: Ctx2D, rand: Rng, o: BoardStyle, post?: PostStyle): void {
  const tones = shades(o.wood);
  const place = boardFrame(o);
  const hh = o.height / 2;
  const tl = o.height * TIP_RATIO;
  const back = o.back ?? BOARD_BACK;
  const tip = o.tip ?? 'arrow';
  const face = boardPolygon(o, () => rand.range(-0.3, 0.3));
  const slab = face.map(([x, y]): Vec2 => [x + SLAB[0], y + SLAB[1]]);
  const ys = face.map((p) => p[1]);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const usable = o.length - (tip === 'arrow' ? tl : tl * 0.5) - 1;

  if (post) {
    const [bx, by] = place(0, hh);
    clipped(ctx, postOutline(post), () => softBlob(ctx, bx + 1.2, by + 2.6, post.width * 0.9, 2.6, '#1d160c', 0.45));
  }
  shape(ctx, slab, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, face, { fill: INK, stroke: INK, width: INK_W * 2 });
  shape(ctx, slab, { fill: tones.deep });
  shape(ctx, face, { fill: linearGradient(ctx, 0, top, 0, bottom, [[0, tones.light], [0.5, tones.base], [1, tones.shade]]) });
  line(ctx, [place(-back + 0.7, -hh + 0.9), place(usable, -hh + 0.9)], rgba(tones.highlight, 0.8), 0.85);
  line(ctx, [place(-back + 0.7, hh - 0.9), place(usable, hh - 0.9)], rgba(tones.deep, 0.45), 0.7);
  for (const f of [-0.3, 0.28]) {
    const a = place(0.5, hh * f);
    const b = place(usable * rand.range(0.7, 1), hh * f + rand.range(-0.5, 0.5));
    line(ctx, quadPts(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + rand.range(-0.6, 0.6)], b, 5), rgba(tones.deep, 0.3), 0.6);
  }
  if (o.carved !== false) carveMarks(ctx, rand, place, Math.max(3, back + 1.4), usable - 1, o.height, rgba(tones.deep, 0.8));
  for (const across of [-hh * 0.48, hh * 0.48]) {
    const [nx, ny] = place(0.4, across);
    dot(ctx, nx, ny, 0.68, INK);
    dot(ctx, nx - 0.2, ny - 0.2, 0.26, rgba(tones.highlight, 0.9));
  }
}
