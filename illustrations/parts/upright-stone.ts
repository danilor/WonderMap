import { gradeColor, lighten, mix, rgba } from '../kit/colors';
import { linearGradient, tracePoly } from '../kit/draw';
import { clamp, smoothstep } from '../kit/math';
import type { Ctx2D, PathDrawContext, Rng, Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { faceTones, stoneOf } from './town-fortify';
import type { Stone } from './town-fortify';
import { SQUASH, between, facingOf, groundOf, lineRail, railAt, railBetween, railOf, runsOf, spansOn, thicknessOf } from './upright';
import type { Facing, Ground, Rail, Run, Span, Station } from './upright';
import { SHADOW, addLine, addPoly, castShadow, fillPoly, inkPoly, riseGradient } from './upright-draw';

/**
 * Masonry that stands on a path: the town wall, the garden wall. A face of stone with courses of blocks, merlons along
 * its front edge, a sunlit wall walk behind them, piers where it turns sharply and a cast shadow. The look is that of
 * the castle art (`town-fortify.ts`), laid along any polyline: everything vertical goes straight up the screen.
 */

export interface StoneWallSpec {
  /** Colour of the masonry, before the theme grades it. */
  stone: string;
  /** Height of the face (map px). */
  height: number;
  /** Merlons along the front edge, or `null` for a plain coping. */
  merlon: { readonly w: number; readonly gap: number; readonly h: number } | null;
  /** Height of a course and length of a block. */
  course: number;
  block: number;
  /** 0..1: how much single blocks differ in tone. */
  weather: number;
}

/** A run that shows less of its face than this (see `facingOf`) is seen edge-on: only its top is drawn. */
const EDGE_ON = 0.12;
/** A run that shows less of its face than this has a parapet on both edges of its walk. */
const BOTH_EDGES = 0.42;
/** `litness` of a face that looks straight at the viewer. */
const FRONT_LIT = 0.34;
/** Depth of a merlon on the ground (it looks a third less on the screen). */
const MERLON_DEPTH = 5;

interface Mason {
  ctx: Ctx2D;
  g: Ground;
  spec: StoneWallSpec;
  stone: Stone;
  rand: Rng;
  ink: string;
  shade: string;
  inkWidth: number;
  /** Half the thickness of the wall on the ground. */
  half: number;
  /** Draw the blocks, joints and small shadows (they vanish when the map is far away). */
  detail: boolean;
}

/** How brightly a face is lit: 0 in the shade, 1 in the sun. */
const litness = (nx: number, ny: number) => clamp(0.52 - 0.5 * nx - 0.18 * ny, 0, 1);

/** Top and bottom tone of a face that looks along the unit vector (nx, ny). */
function tonesFor(stone: Stone, nx: number, ny: number): [string, string] {
  const lit = litness(nx, ny);
  const front = faceTones(stone, 'front');
  const sunny = lit >= FRONT_LIT;
  const other = faceTones(stone, sunny ? 'lit' : 'shade');
  const f = sunny ? (lit - FRONT_LIT) / (1 - FRONT_LIT) : (FRONT_LIT - lit) / FRONT_LIT;
  return [mix(front[0], other[0], f), mix(front[1], other[1], f)];
}

/** Strokes an open polyline in the ink of the wall. */
function inkLine(m: Mason, pts: readonly Vec2[], width = m.inkWidth): void {
  inkPoly(m.ctx, m.ink, width, pts);
}

/** The top edge of a run with its merlons: along the rail at the height of the face, and up and over each merlon. */
function crenelled(top: Rail, spans: readonly Span[], rise: number): Vec2[] {
  const out: Vec2[] = [];
  let at = top.u[0]!;
  for (const s of spans) {
    if (s.a > at + 1e-6) out.push(...railBetween(top, at, s.a));
    out.push(...railBetween(top, s.a, s.b, rise));
    at = Math.max(at, s.b);
  }
  const end = top.u[top.u.length - 1]!;
  if (at < end - 1e-6) out.push(...railBetween(top, at, end));
  return out;
}

interface MasonryArea {
  /** The foot of the face: distances along it are `foot.u`. */
  foot: Rail;
  /** The stretch to cover, and the position along the whole wall of distance 0, so that neighbouring pieces lay the same blocks. */
  lo: number;
  hi: number;
  offset: number;
  /** Height of the masonry, merlons included. */
  top: number;
  rand: Rng;
}

/** Courses of blocks in running bond, tinted one by one, with the foot of the face darkened, inside `clip`. */
function paintMasonry(m: Mason, clip: Path2D, a: MasonryArea): void {
  const { ctx, spec, stone } = m;
  const { foot, lo, hi, offset, rand } = a;
  const course = spec.course;
  const block = spec.block;
  const rows = Math.ceil(a.top / course);
  const chance = 0.18 + spec.weather * 0.35;
  const dark = new Path2D();
  const light = new Path2D();
  const at = (u: number, lift: number): Vec2 => railAt(foot, u, lift);
  ctx.save();
  ctx.clip(clip);
  for (let k = 0; k < rows; k++) {
    const shift = (k % 2) * 0.5;
    const from = Math.floor((offset + lo) / block - shift);
    const to = Math.floor((offset + hi) / block - shift);
    for (let j = from; j <= to; j++) {
      const r = rand.fork(k * 100003 + j);
      const u = (j + shift) * block - offset;
      if (r.chance(chance)) {
        ctx.fillStyle = r.chance(0.5) ? rgba(stone.highlight, r.range(0.1, 0.22)) : rgba(stone.deep, r.range(0.07, 0.18) + spec.weather * 0.06);
        ctx.beginPath();
        tracePoly(ctx, [at(u, k * course), at(u + block, k * course), at(u + block, (k + 1) * course), at(u, (k + 1) * course)]);
        ctx.fill();
      }
      const x = u + r.range(-0.7, 0.7);
      const [x0, y0] = at(x, k * course);
      const [x1, y1] = at(x, (k + 1) * course);
      dark.moveTo(x0, y0);
      dark.lineTo(x1, y1);
      light.moveTo(x0 + 0.9, y0 - 0.5);
      light.lineTo(x1 + 0.9, y1 + 0.5);
    }
  }
  for (let k = 1; k <= rows; k++) {
    addLine(dark, railBetween(foot, lo, hi, k * course));
    addLine(light, railBetween(foot, lo, hi, k * course - 1));
  }
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba(stone.highlight, 0.34);
  ctx.stroke(light);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = rgba(stone.joint, 0.92);
  ctx.stroke(dark);
  fillPoly(ctx, between(railBetween(foot, lo, hi), railBetween(foot, lo, hi, 12)), riseGradient(ctx, foot, 12, [[0, rgba(m.shade, 0)], [1, rgba(m.shade, 0.24)]]));
  ctx.restore();
}

/** The shadow a run casts on the ground (see `castShadow` in `upright-draw.ts`). */
function shadowOf(m: Mason, run: Run, face: Facing): void {
  castShadow(m.ctx, m.g, run, face, { height: m.spec.height, half: m.half, shade: m.shade });
}

/** The sunlit top of the wall: paving with joints, a bright edge on the far side, the shadows of the merlons. */
function drawWalk(m: Mason, run: Run, spans: readonly Span[], face: Facing): void {
  const { ctx, g, spec, stone, half } = m;
  const H = spec.height;
  const near = railOf(run, half, H);
  const far = railOf(run, -half, H);
  const area = new Path2D();
  addPoly(area, between(near.pts, far.pts));
  const floor = mix(stone.top, stone.face, 0.12);
  // Which side is "near" can flip for a wall that runs straight up the screen: the tone across it fades out there.
  const across = smoothstep(0.1, 0.4, face.shown);
  const a = far.pts[far.pts.length >> 1]!;
  const b = near.pts[near.pts.length >> 1]!;
  ctx.fillStyle = linearGradient(ctx, a[0], a[1], b[0], b[1], [[0, mix(floor, stone.face, 0.4 * across)], [1, floor]]);
  ctx.fill(area);
  const u0 = run.u[0]!;
  const u1 = run.u[run.u.length - 1]!;
  if (m.detail) {
    ctx.save();
    ctx.clip(area);
    const joints = new Path2D();
    const step = spec.block * 1.6;
    for (let j = Math.ceil((g.offset + u0) / step); j * step <= g.offset + u1; j++) {
      const u = j * step - g.offset;
      addLine(joints, [railAt(near, u), railAt(far, u)]);
    }
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = rgba(stone.joint, 0.5);
    ctx.stroke(joints);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = rgba(stone.highlight, 0.55);
    ctx.beginPath();
    tracePoly(ctx, railOf(run, -half + 1.8, H).pts, false);
    ctx.stroke();
    if (spec.merlon) {
      // Each merlon throws a short shadow to its right across the walk.
      const deep = railOf(run, half - Math.min(2 * half, (spec.merlon.h + 3) / SQUASH), H);
      ctx.fillStyle = rgba(m.shade, 0.17);
      ctx.beginPath();
      for (const s of spans) {
        const [x0, x1] = run.side > 0 ? [s.b, s.b + 3.2] : [s.a - 3.2, s.a];
        tracePoly(ctx, [railAt(near, x0), railAt(near, x1), railAt(deep, x1), railAt(deep, x0)]);
      }
      ctx.fill();
    }
    ctx.restore();
  }
  inkLine(m, far.pts);
  if (run.start !== 'open') inkLine(m, [near.pts[0]!, far.pts[0]!]);
  if (run.end !== 'open') inkLine(m, [near.pts[near.pts.length - 1]!, far.pts[far.pts.length - 1]!]);
}

/** The face of a run that looks at the viewer, with the merlons standing on its top edge. */
function drawFace(m: Mason, run: Run, spans: readonly Span[], face: Facing): void {
  const { ctx, g, spec, stone, half } = m;
  const H = spec.height;
  const M = spec.merlon?.h ?? 0;
  const foot = railOf(run, half);
  const top = railOf(run, half, H);
  const body = new Path2D();
  addPoly(body, between(foot.pts, top.pts));
  for (const s of spans) addPoly(body, [railAt(top, s.a), railAt(top, s.b), railAt(top, s.b, M), railAt(top, s.a, M)]);
  const [light, dark] = tonesFor(stone, face.nx, face.ny);
  ctx.fillStyle = riseGradient(ctx, foot, H + M, [[0, light], [1, dark]]);
  ctx.fill(body);
  const u0 = run.u[0]!;
  const u1 = run.u[run.u.length - 1]!;
  // A merlon that is whole at an open end sticks out of the run: its blocks must be laid there too.
  const lo = spans.length > 0 ? Math.min(u0, spans[0]!.a) : u0;
  const hi = spans.length > 0 ? Math.max(u1, spans[spans.length - 1]!.b) : u1;
  if (m.detail) paintMasonry(m, body, { foot, lo, hi, offset: g.offset, top: H + M, rand: m.rand });
  const outline = crenelled(top, spans, M);
  inkLine(m, foot.pts);
  inkLine(m, outline);
  if (run.start !== 'open') inkLine(m, [foot.pts[0]!, outline[0]!]);
  if (run.end !== 'open') inkLine(m, [foot.pts[foot.pts.length - 1]!, outline[outline.length - 1]!]);
}

/**
 * The merlons along one edge of the walk: the sunlit tops, the ends that look at the viewer and, on the far edge, the
 * faces that look onto the walk. `edge` is 1 for the edge nearest the viewer and -1 for the far one.
 */
function drawParapet(m: Mason, run: Run, spans: readonly Span[], face: Facing, edge: 1 | -1): void {
  const { ctx, spec, stone, half } = m;
  const merlon = spec.merlon;
  if (!merlon) return;
  const top = railOf(run, edge * half, spec.height);
  const inner = railOf(run, edge * (half - MERLON_DEPTH), spec.height + merlon.h);
  const sign = face.ty > 0 ? 1 : -1;
  const [flank] = tonesFor(stone, face.tx * sign, face.ty * sign);
  const [inward] = tonesFor(stone, face.nx, face.ny);
  const capTone = lighten(stone.top, 0.1);
  const nearer = face.ty > 0 ? spans : [...spans].reverse();
  for (const s of nearer) {
    if (edge < 0) {
      const wall: Vec2[] = [railAt(inner, s.a, -merlon.h), railAt(inner, s.b, -merlon.h), railAt(inner, s.b), railAt(inner, s.a)];
      fillPoly(ctx, wall, inward);
      inkLine(m, [...wall, wall[0]!], m.inkWidth * 0.8);
    }
    if (Math.abs(face.ty) > 0.2) {
      const e = sign > 0 ? s.b : s.a;
      const end: Vec2[] = [railAt(top, e), railAt(top, e, merlon.h), railAt(inner, e), railAt(inner, e, -merlon.h)];
      fillPoly(ctx, end, flank);
      inkLine(m, [...end, end[0]!], m.inkWidth * 0.8);
    }
    const cap: Vec2[] = [railAt(top, s.a, merlon.h), railAt(top, s.b, merlon.h), railAt(inner, s.b), railAt(inner, s.a)];
    fillPoly(ctx, cap, capTone);
    inkLine(m, [...cap, cap[0]!], m.inkWidth * 0.8);
  }
}

/** A round pier where the wall turns sharply: it hides the join of the two faces. */
function drawPier(m: Mason, at: Station): void {
  const { ctx, spec, stone, half } = m;
  const H = spec.height;
  const rx = half;
  const ry = half * SQUASH;
  const { x, y } = at;
  const body = new Path2D();
  body.moveTo(x - rx, y - H);
  body.lineTo(x - rx, y);
  body.ellipse(x, y, rx, ry, 0, Math.PI, 0, true);
  body.lineTo(x + rx, y - H);
  body.ellipse(x, y - H, rx, ry, 0, 0, -Math.PI, true);
  body.closePath();
  const sunny = mix(stone.light, stone.highlight, 0.3);
  ctx.fillStyle = linearGradient(ctx, x - rx, y, x + rx, y, [[0, sunny], [0.4, stone.face], [1, stone.shade]]);
  ctx.fill(body);
  if (m.detail) {
    ctx.save();
    ctx.clip(body);
    const course = spec.course;
    const block = spec.block;
    const rows = Math.ceil(H / course);
    const joints = new Path2D();
    for (let k = 0; k < rows; k++) {
      const yk = y - k * course;
      joints.moveTo(x + rx, yk);
      joints.ellipse(x, yk, rx, ry, 0, 0, Math.PI);
      const step = block / rx;
      for (let t = (k % 2) * step * 0.5 + step * 0.5; t < Math.PI - 0.05; t += step) {
        joints.moveTo(x + rx * Math.cos(t), yk + ry * Math.sin(t));
        joints.lineTo(x + rx * Math.cos(t), yk - course + ry * Math.sin(t));
      }
    }
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = rgba(stone.joint, 0.9);
    ctx.stroke(joints);
    ctx.fillStyle = linearGradient(ctx, 0, y + ry - 14, 0, y + ry, [[0, rgba(m.shade, 0)], [1, rgba(m.shade, 0.3)]]);
    ctx.fillRect(x - rx, y + ry - 14, 2 * rx, 14);
    ctx.restore();
  }
  ctx.strokeStyle = m.ink;
  ctx.lineWidth = m.inkWidth;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  const floor = mix(stone.top, stone.face, 0.12);
  ctx.beginPath();
  ctx.ellipse(x, y - H, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fillStyle = floor;
  ctx.fill();
  ctx.stroke();
  const merlon = spec.merlon;
  if (merlon) {
    // Merlons all round the front of the rim.
    const step = (merlon.w + merlon.gap) / rx;
    for (let t = 0.12 + step * 0.2; t + merlon.w / rx < Math.PI - 0.05; t += step) {
      const t1 = t + merlon.w / rx;
      const p0: Vec2 = [x + rx * Math.cos(t1), y - H + ry * Math.sin(t1)];
      const p1: Vec2 = [x + rx * Math.cos(t), y - H + ry * Math.sin(t)];
      const block: Vec2[] = [p0, p1, [p1[0], p1[1] - merlon.h], [p0[0], p0[1] - merlon.h]];
      fillPoly(ctx, block, mix(stone.face, stone.light, 0.3));
      inkLine(m, [...block, block[0]!], m.inkWidth * 0.8);
      const cap: Vec2[] = [[p0[0], p0[1] - merlon.h], [p1[0], p1[1] - merlon.h], [p1[0], p1[1] - merlon.h - 2.4], [p0[0], p0[1] - merlon.h - 2.4]];
      fillPoly(ctx, cap, lighten(stone.top, 0.1));
      inkLine(m, [...cap, cap[0]!], m.inkWidth * 0.8);
    }
  }
}

/** The end of a wall that looks at the viewer: the cut across the masonry. */
function drawEnd(m: Mason, run: Run, at: 'start' | 'end'): void {
  const { ctx, spec, stone, half } = m;
  const station = at === 'start' ? run.stations[0]! : run.stations[run.stations.length - 1]!;
  const sign = at === 'start' ? -1 : 1;
  const ex = station.tx * sign;
  const ey = station.ty * sign;
  if (ey < EDGE_ON) return;
  const u = at === 'start' ? run.u[0]! : run.u[run.u.length - 1]!;
  const f = railAt(railOf(run, half), u);
  const b = railAt(railOf(run, -half), u);
  const foot = lineRail(f, b);
  const len = foot.u[1]!;
  if (len < 0.5) return;
  const top: Vec2[] = [f, b, [b[0], b[1] - spec.height], [f[0], f[1] - spec.height]];
  const [light, dark] = tonesFor(stone, ex, ey);
  fillPoly(ctx, top, riseGradient(ctx, foot, spec.height, [[0, light], [1, dark]]));
  if (m.detail) {
    const area = new Path2D();
    addPoly(area, top);
    paintMasonry(m, area, { foot, lo: 0, hi: len, offset: 0, top: spec.height, rand: m.rand.fork(at) });
  }
  inkLine(m, [...top, top[0]!]);
}

function drawRun(m: Mason, run: Run): void {
  const { g, spec } = m;
  const face = facingOf(run);
  const spans = spec.merlon ? spansOn(g, run, spec.merlon.w + spec.merlon.gap, spec.merlon.w) : [];
  drawWalk(m, run, spans, face);
  // A wall that runs up the screen shows its walk from above, with a parapet along both edges.
  if (face.shown < BOTH_EDGES) drawParapet(m, run, spans, face, -1);
  if (face.shown >= EDGE_ON) drawFace(m, run, spans, face);
  drawParapet(m, run, spans, face, 1);
}

/**
 * Draws one piece of a stone wall (or the whole line when it is not cut into pieces). The wall is as thick as the path
 * is wide.
 */
export function drawStoneWall(p: PathDrawContext, spec: StoneWallSpec): void {
  const g = groundOf(p);
  if (g.runs.length === 0) return;
  const tone = (c: string) => gradeColor(c, p.theme.grade);
  const m: Mason = {
    ctx: p.ctx,
    g,
    spec,
    stone: stoneOf(tone(spec.stone)),
    rand: p.rand,
    ink: tone(INK),
    shade: tone(SHADOW),
    inkWidth: Math.max(1.1, 0.9 / p.scale),
    half: thicknessOf(p) / 2,
    detail: p.scale >= 0.3,
  };
  // Runs that are no more than a sliver (the overlap with the next piece) are left to their neighbours, but their bends still get a pier.
  const runs = runsOf(g);
  for (const run of runs) shadowOf(m, run, facingOf(run));
  for (const run of runs) drawRun(m, run);
  for (const run of g.runs) if (run.start === 'bend') drawPier(m, run.stations[0]!);
  for (const run of runs) {
    if (run.start === 'cap') drawEnd(m, run, 'start');
    if (run.end === 'cap') drawEnd(m, run, 'end');
  }
}
