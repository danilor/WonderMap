import { mix } from '../../kit/colors';
import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng } from '../../kit/types';
import { drawSongbird } from '../../parts/land-birds';
import { drawBracket, drawLantern } from '../../parts/land-lantern';
import { drawCairn, drawMilestone } from '../../parts/land-milestone';
import { drawMoss } from '../../parts/land-moss';
import { drawNoticeBoard } from '../../parts/land-notice';
import { boardFrame, drawBoard, drawPost, drawPostShadow, postAxis } from '../../parts/land-post';
import type { BoardStyle, PostStyle } from '../../parts/land-post';
import { drawRope } from '../../parts/land-rope';
import { drawTrodden } from '../../parts/land-trodden';
import { drawBeastSkull, drawLongBone } from '../../parts/nature-bones';
import { INK, drawTuft, pebble } from '../../parts/nature-common';
import { WOOD } from '../../parts/settle-geom';

/** Where on the canvas the post stands: its centre and the ground line. */
interface Spot {
  ctx: Ctx2D;
  rand: Rng;
  x: number;
  foot: number;
}

interface Palette {
  readonly dark: string;
  readonly base: string;
  readonly light: string;
}

/** A board nailed to a post, `t` being how far up the post (0 = foot, 1 = top) its axis crosses it. */
type RigBoard = Omit<BoardStyle, 'x' | 'y'> & { t: number };

interface Rig {
  post: PostStyle;
  boards: readonly RigBoard[];
}

const SIZE = [72, 92] as const;
/** Ground line as a fraction of the height, also the anchor. */
const FOOT = 0.9;
const EARTH = '#8a6a44';
const GRAVEL = '#9b8d73';
const SCORCHED = '#6e5a3e';
const GRASS: Palette = { dark: '#4c7c37', base: '#6e9f45', light: '#a6cf6b' };
const STRAW: Palette = { dark: '#6c5a34', base: '#a08a4c', light: '#cdb976' };
const STONES = ['#a79e8e', '#8f8878', '#b9b09e'] as const;
const AGED_WOOD = mix(WOOD.dark, WOOD.gray, 0.3);
const BURNT_WOOD = mix(WOOD.dark, '#2a2015', 0.4);
const GREY_WOOD = '#85796a';

interface TuftOptions {
  count?: number;
  palette?: Palette;
}

function tuftAt(s: Spot, dx: number, dy: number, h: number, o: TuftOptions = {}): void {
  drawTuft(s.ctx, s.rand, { x: s.x + dx, y: s.foot + dy, h, spread: h * 0.5, count: o.count ?? 5, ...(o.palette ?? GRASS), ink: INK });
}

function pebbleAt(s: Spot, dx: number, dy: number, r: number, tone: number): void {
  pebble(s.ctx, s.rand, s.x + dx, s.foot + dy, r, STONES[tone % STONES.length]!, INK);
}

/** Where a board's axis crosses its post. */
function boardAt(post: PostStyle, b: RigBoard): BoardStyle {
  const { t, ...style } = b;
  const [x, y] = postAxis(post, t);
  return { x, y, ...style };
}

/** The post's shadow first, then the post with each of its boards nailed on at its height. */
function drawRig(s: Spot, rig: Rig): BoardStyle[] {
  const boards = rig.boards.map((b) => boardAt(rig.post, b));
  drawPostShadow(s.ctx, rig.post);
  drawPost(s.ctx, s.rand, rig.post);
  for (const b of boards) drawBoard(s.ctx, s.rand, b, rig.post);
  return boards;
}

/** A tall post at a crossroads with three arrow boards, a trampled patch and a few stones. */
function crossroads(s: Spot): void {
  const { ctx, rand, x, foot } = s;
  drawTrodden(ctx, rand, { x, y: foot + 1, rx: 27, ry: 7.5, earth: EARTH, tracks: true });
  tuftAt(s, -23, 3, 7);
  pebbleAt(s, -10, 3.2, 2.6, 0);
  pebbleAt(s, 9, 4.2, 3.2, 1);
  pebbleAt(s, 14.5, 2.4, 1.9, 2);
  drawRig(s, {
    post: { x, foot, height: 66, width: 5.6, lean: 0.6, wood: WOOD.base },
    boards: [
      { t: 0.54, length: 22, height: 8, dir: 1, tilt: 0.07, wood: WOOD.light },
      { t: 0.7, length: 28, height: 9, dir: -1, tilt: 0.04, wood: WOOD.base },
      { t: 0.88, length: 31, height: 9.4, dir: 1, tilt: -0.05, wood: WOOD.light },
    ],
  });
  tuftAt(s, 19, 5, 8);
}

/** A leaning post with one big board and a lantern on a bracket, propped with stones. */
function lanternSign(s: Spot): void {
  const { ctx, rand, x, foot } = s;
  const post: PostStyle = { x: x - 5, foot, height: 64, width: 5.8, lean: 9, wood: AGED_WOOD };
  drawTrodden(ctx, rand, { x: x + 2, y: foot + 1.5, rx: 21, ry: 5.8, earth: EARTH });
  tuftAt(s, -21, 2, 8);
  pebbleAt(s, 6, 2.2, 4.4, 1);
  drawRig(s, { post, boards: [{ t: 0.6, length: 33, height: 10.5, dir: -1, tilt: 0.12, wood: WOOD.base }] });
  pebbleAt(s, 12, 3.6, 3.2, 0);
  pebbleAt(s, 1, 4.4, 2.2, 2);
  const [bx, by] = postAxis(post, 0.88);
  const hook = drawBracket(ctx, { x: bx + 1, y: by, reach: 15, drop: 8, wood: AGED_WOOD });
  drawLantern(ctx, { x: hook[0], y: hook[1] });
  tuftAt(s, 22, 4, 7);
}

/** A tapering stone waymarker with an arrow cut into it, and a cairn of stacked stones beside it. */
function waymarker(s: Spot): void {
  const { ctx, rand, x, foot } = s;
  drawTrodden(ctx, rand, { x: x + 2, y: foot + 1.5, rx: 31, ry: 7.2, earth: GRAVEL });
  tuftAt(s, -27, 3, 8);
  pebbleAt(s, -2, 5, 2.4, 2);
  drawMilestone(ctx, rand, { x: x - 9, foot, w: 16, h: 47, stone: '#a8a193' });
  drawCairn(ctx, rand, { x: x + 15, foot: foot + 1, w: 26 });
  pebbleAt(s, 29, 5, 2.2, 1);
  tuftAt(s, 31, 4, 7);
}

/** A fresh post with two arrow boards and a notice board nailed on, papers pinned to it. */
function noticePost(s: Spot): void {
  const { ctx, rand, x, foot } = s;
  const note = { x: x - 0.2, y: foot - 24, w: 19, h: 21, wood: WOOD.dark, tilt: -0.03 };
  drawTrodden(ctx, rand, { x, y: foot + 1.2, rx: 23, ry: 6.2, earth: EARTH });
  tuftAt(s, -21, 3, 7);
  pebbleAt(s, 12, 4, 2.4, 0);
  drawRig(s, {
    post: { x, foot, height: 62, width: 5.4, lean: -0.5, wood: WOOD.light },
    boards: [
      { t: 0.92, length: 29, height: 8.4, dir: 1, tilt: -0.04, wood: WOOD.base },
      { t: 0.73, length: 25, height: 8.4, dir: -1, tilt: 0.05, wood: WOOD.light },
    ],
  });
  drawNoticeBoard(ctx, rand, note);
  tuftAt(s, 19, 4, 8);
}

/** A charred post topped with a horned skull, crossed planks lashed with rope, and bones at its foot. */
function warning(s: Spot): void {
  const { ctx, rand, x, foot } = s;
  const post: PostStyle = { x, foot, height: 56, width: 5.8, lean: -0.8, wood: BURNT_WOOD, top: 'flat' };
  drawTrodden(ctx, rand, { x, y: foot + 1.5, rx: 25, ry: 6.5, earth: SCORCHED });
  tuftAt(s, -22, 3, 7, { palette: STRAW });
  drawLongBone(ctx, x + 6, foot + 5.4, x + 19, foot + 2.8, 2.3);
  pebbleAt(s, -9, 4, 2.6, 1);
  const cross = { length: 21, back: 21, height: 4.8, dir: 1, tip: 'plank', carved: false } as const;
  const boards = drawRig(s, {
    post,
    boards: [
      { ...cross, t: 0.6, tilt: 0.62, wood: WOOD.gray },
      { ...cross, t: 0.6, tilt: -0.62, wood: WOOD.base },
    ],
  });
  const [cx, cy] = [boards[0]!.x, boards[0]!.y];
  drawRope(ctx, [[cx - 4, cy - 2.8], [cx + 3.4, cy - 0.8], [cx - 3.6, cy + 1.4], [cx + 3.6, cy + 3.4]], 1.7);
  drawRope(ctx, [[cx + 3.6, cy + 3.2], [cx + 6.4, cy + 9], [cx + 4.6, cy + 15], [cx + 6.8, cy + 19.5]], 1.8);
  const [tx, ty] = postAxis(post, 1);
  drawBeastSkull(ctx, { cx: tx, cy: ty - 8.4, s: 0.52, horns: 'bull' });
  tuftAt(s, 17, 5, 6, { palette: STRAW });
}

/** A weathered grey post with a broken board, a hanging one, moss and a robin, lost in tall grass. */
function mossy(s: Spot): void {
  const { ctx, rand, x, foot } = s;
  const post: PostStyle = { x, foot, height: 60, width: 6.2, lean: 2.4, wood: WOOD.gray, top: 'broken' };
  tuftAt(s, -16, -1, 25, { count: 8 });
  tuftAt(s, 17, -1, 27, { count: 8 });
  tuftAt(s, -5, 1, 20, { count: 7 });
  const [left, right] = drawRig(s, {
    post,
    boards: [
      { t: 0.8, length: 26, height: 9, dir: -1, tilt: 0.05, tip: 'broken', wood: GREY_WOOD },
      { t: 0.5, length: 24, height: 8.4, dir: 1, back: 1.8, tilt: 0.66, wood: '#7d7261' },
    ],
  });
  const [lx, ly] = boardFrame(left!)(9, -4.4);
  drawMoss(ctx, rand, lx, ly + 0.8, 6, 2.4);
  const [rx, ry] = boardFrame(right!)(11, -4);
  drawMoss(ctx, rand, rx, ry + 0.8, 5, 2);
  drawMoss(ctx, rand, x - 1.5, foot - 0.4, 8, 3);
  const [tx, ty] = postAxis(post, 1);
  drawSongbird(ctx, { x: tx + 0.4, y: ty + 0.6, s: 1.05, facing: -1, body: '#8c6a45', belly: '#e0813a', wing: '#5b4630' });
  tuftAt(s, -9, 6, 19, { count: 7 });
  tuftAt(s, 10, 7, 16, { count: 6 });
}

const PAINTERS: readonly ((s: Spot) => void)[] = [crossroads, lanternSign, waymarker, noticePost, warning, mossy];

/** Wayside signposts: arrow boards on a post at a crossroads, a lantern sign, a milestone, a notice, a warning and an old mossy one. */
export default defineSymbol({
  id: 'landmark.signpost',
  name: 'Signpost',
  category: 'landmarks',
  size: [SIZE[0], SIZE[1]],
  anchor: [0.5, FOOT],
  order: 150,
  tags: ['signpost', 'sign', 'waymarker', 'crossroads', 'milestone', 'direction', 'road', 'trail', 'landmark'],
  placement: 'land',
  variants: 6,
  draw({ ctx, w, h, rand, variant }) {
    PAINTERS[variant % PAINTERS.length]!({ ctx, rand, x: w / 2, foot: Math.round(h * FOOT) });
  },
});
