import { gradeColor, rgba } from '../kit/colors';
import { linearGradient } from '../kit/draw';
import { clamp } from '../kit/math';
import type { PathDrawContext, Vec2 } from '../kit/types';
import { beam, darkWood, log } from './town-fortify-wood';
import type { Wood } from './town-fortify-wood';
import { facingOf, groundOf, railAt, railOf, runsOf, thicknessOf } from './upright';
import type { Rail, Run } from './upright';
import { SHADOW, castShadow } from './upright-draw';
import { gradedWood, rowOf } from './upright-row';

/**
 * A palisade laid along a path: sharpened logs standing side by side, each a little different, lashed together with
 * rails, with bigger posts where the line ends or bends. The logs are as thick as the path is wide (a little less).
 */

export interface PalisadeSpec {
  /** Tones of the timber before the theme grades it: every log is one of them. */
  woods: readonly Wood[];
  /** Height of a log (map px), and how much it varies from log to log. */
  height: number;
  jitter: number;
  /** Length of the sharpened point. */
  tip: number;
  /** Heights of the lashings, as shares of the height of the log. */
  lashings: readonly number[];
}

/** A run that shows less of its face than this (see `facingOf`) is seen from the end: the lashings are hidden. */
const LASHED = 0.3;
/** Diameter of a log is this share of the thickness of the line, and logs stand this close together (a share of the diameter). */
const LOG = 0.78;
const SNUG = 0.94;
/** How much bigger the post of a corner is. */
const POST = { w: 1.3, h: 1.12, tip: 1.25 };

export function drawPalisade(p: PathDrawContext, spec: PalisadeSpec): void {
  const g = groundOf(p);
  const runs = runsOf(g);
  if (runs.length === 0) return;
  const { ctx } = p;
  const woods = spec.woods.map((w) => gradedWood(w, p.theme.grade));
  const shade = gradeColor(SHADOW, p.theme.grade);
  const d = clamp(thicknessOf(p) * LOG, 3.5, 9.5);
  const pitch = d * SNUG;

  for (const run of runs) castShadow(ctx, g, run, facingOf(run), { height: spec.height * 0.9, half: d / 2, shade, strength: 0.3 });

  // The rail the lashings of a run follow, on the side of the logs that faces the viewer; none for a run that is seen from its end.
  const along = new Map<Run, Rail | null>();
  for (const run of runs) along.set(run, facingOf(run).shown >= LASHED ? railOf(run, d * 0.42) : null);
  const detail = p.scale >= 0.3;

  for (const s of rowOf(g, runs, pitch, d).stands) {
    const r = p.rand.fork(s.corner ? `c${Math.round(s.x)},${Math.round(s.y)}` : s.index);
    const post = s.corner;
    const w = (post ? POST.w : 1) * d;
    const h = spec.height * (post ? POST.h : 1) + (post ? 0 : r.range(-1, 1) * spec.jitter);
    const wood = r.pick(woods);
    log(ctx, s.x, s.y, s.y - h, w + 0.4, wood, { tip: spec.tip * (post ? POST.tip : 1), lean: r.range(-0.5, 0.5) });
    // The foot sits in the shade of the ground around it.
    ctx.fillStyle = linearGradient(ctx, 0, s.y - 7, 0, s.y, [[0, rgba(shade, 0)], [1, rgba(shade, 0.26)]]);
    ctx.fillRect(s.x - w / 2 + 0.5, s.y - 7, w - 1, 7);
    const line = along.get(s.run);
    if (!detail || (!post && !line)) continue;
    const bind = darkWood(wood);
    for (const z of spec.lashings) {
      // A post at a corner is bound straight across; the logs of a run are bound along it.
      const a: Vec2 = post || !line ? [s.x - w / 2, s.y - h * z] : railAt(line, s.u - pitch / 2 - 0.3, h * z);
      const b: Vec2 = post || !line ? [s.x + w / 2, s.y - h * z] : railAt(line, s.u + pitch / 2 + 0.3, h * z);
      beam(ctx, a[0], a[1], b[0], b[1], 1.6, bind);
    }
  }
}
