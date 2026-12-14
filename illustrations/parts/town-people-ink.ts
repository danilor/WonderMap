import { darken, lighten, mix, rgba } from '../kit/colors';
import { linearGradient, radialGradient, shades } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import type { Gfx } from './town-people-types';

/** Add a polygon whose corners are rounded by `r`. */
export function roundPath(ctx: Ctx2D, pts: readonly Vec2[], r: number): void {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const a = pts[(i + n - 1) % n]!;
    const b = pts[(i + 1) % n]!;
    const d1 = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1;
    const d2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const r1 = Math.min(r, d1 / 2);
    const r2 = Math.min(r, d2 / 2);
    const sx = p[0] + ((a[0] - p[0]) * r1) / d1;
    const sy = p[1] + ((a[1] - p[1]) * r1) / d1;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
    ctx.quadraticCurveTo(p[0], p[1], p[0] + ((b[0] - p[0]) * r2) / d2, p[1] + ((b[1] - p[1]) * r2) / d2);
  }
  ctx.closePath();
}

/** Cloth shading: lit on the left, shaded on the right. */
export function sideFill(ctx: Ctx2D, color: string, x0: number, x1: number): CanvasGradient {
  const t = shades(color);
  return linearGradient(ctx, x0, 0, x1, 0, [[0, t.light], [0.42, t.base], [1, t.shade]]);
}

/** Filled, inked polygon with rounded corners. */
export function inkPoly(g: Gfx, pts: readonly Vec2[], fill: string | CanvasGradient, r = 1, width = g.lw): void {
  const { ctx } = g;
  ctx.beginPath();
  roundPath(ctx, pts, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = g.ink;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** A garment piece: the polygon gets cloth shading across its own width. */
export function clothPoly(g: Gfx, pts: readonly Vec2[], color: string, r = 1): void {
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const p of pts) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
  }
  inkPoly(g, pts, sideFill(g.ctx, color, x0, x1), r);
}

export function inkEllipse(g: Gfx, cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient, rotation = 0, width = g.lw): void {
  const { ctx } = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.05, rx), Math.max(0.05, ry), rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = g.ink;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** A ball of colour with a lit upper-left: heads, fruit, orbs. */
export function litBall(g: Gfx, cx: number, cy: number, rx: number, ry: number, color: string, rotation = 0): void {
  const t = shades(color);
  const m = Math.max(rx, ry);
  inkEllipse(g, cx, cy, rx, ry, radialGradient(g.ctx, cx, cy, m * 0.08, m * 1.25, [[0, t.highlight], [0.38, t.light], [0.72, t.base], [1, t.shade]], cx - rx * 0.4, cy - ry * 0.45), rotation);
}

/** A stroked polyline with an ink edge: arms, poles, ropes. `w` is the outer width including the ink. */
export function inkLine(g: Gfx, pts: readonly Vec2[], w: number, color: string, o: { shade?: boolean; edge?: number } = {}): void {
  const { ctx } = g;
  const edge = o.edge ?? g.lw;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0]![0], pts[0]![1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  trace();
  ctx.strokeStyle = g.ink;
  ctx.lineWidth = w;
  ctx.stroke();
  const core = Math.max(0.3, w - edge * 2);
  trace();
  ctx.strokeStyle = color;
  ctx.lineWidth = core;
  ctx.stroke();
  if (o.shade !== false && core > 0.9) {
    ctx.save();
    ctx.translate(-core * 0.22, -core * 0.18);
    trace();
    ctx.strokeStyle = rgba(lighten(color, 0.45), 0.6);
    ctx.lineWidth = core * 0.32;
    ctx.stroke();
    ctx.restore();
  }
}

/** A straight line of plain colour (stitches, folds, strings). */
export function thin(g: Gfx, pts: readonly Vec2[], color: string, width = 0.35, alpha = 1): void {
  const { ctx } = g;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A fold or seam in cloth: a soft darker stroke. */
export function fold(g: Gfx, pts: readonly Vec2[], color: string, alpha = 0.4): void {
  thin(g, pts, darken(color, 0.4), 0.5, alpha);
}

export function disc(g: Gfx, x: number, y: number, r: number, color: string): void {
  const { ctx } = g;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.05, r), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Rotate a point of prop-local space (x right, y down) by `a` radians around the origin and move it to `at`. */
export function place(at: Vec2, a: number, x: number, y: number): Vec2 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [at[0] + x * c - y * s, at[1] + x * s + y * c];
}

export { darken, lighten, mix, rgba, shades };
