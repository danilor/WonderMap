import { rgba } from '../kit/colors';
import { ellipse, line, linearGradient, shades, shape, softBlob } from '../kit/draw';
import { INK, WOOD } from './settle-geom';
import type { Stage } from './settle-geom';

/** A tree stump to sit on, with an optional axe sunk into the top. Positions are grid coordinates like the other `settle-*` parts. */

const BARK = '#7c5a3c';
const CUT = '#e0c28c';
const RING = '#a8845a';
const STEEL = '#aeb4b8';
const SHADOW = '#1d160c';

/** A cut stump; `axe` leaves a hatchet standing in it. */
export function addStump(st: Stage, u: number, v: number, o: { r?: number; h?: number; axe?: boolean } = {}): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  const r = o.r ?? 2.3;
  const h = o.h ?? 2.8;
  const ry = r * 0.4;
  scene.add(u + v, () => {
    const t = shades(BARK);
    softBlob(ctx, x + r * 0.6, y + 0.4, r * 1.5, ry * 1.2, SHADOW, 0.3);
    const side = new Path2D();
    side.moveTo(x - r, y - h);
    side.lineTo(x - r * 1.08, y);
    side.ellipse(x, y, r * 1.08, ry * 1.08, 0, Math.PI, 0, true);
    side.lineTo(x + r, y - h);
    side.closePath();
    ctx.fillStyle = linearGradient(ctx, x - r, 0, x + r, 0, [[0, t.light], [0.45, t.base], [1, t.deep]]);
    ctx.fill(side);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    ctx.stroke(side);
    line(ctx, [[x - r * 0.45, y - h * 0.85], [x - r * 0.5, y - h * 0.15]], rgba(t.deep, 0.8), 0.5);
    line(ctx, [[x + r * 0.35, y - h * 0.8], [x + r * 0.4, y - h * 0.2]], rgba(t.deep, 0.8), 0.5);
    ellipse(ctx, x, y - h, r, ry, { fill: CUT, stroke: INK, width: 0.8 });
    ellipse(ctx, x, y - h, r * 0.62, ry * 0.62, { stroke: RING, width: 0.45 });
    ellipse(ctx, x, y - h, r * 0.25, ry * 0.25, { stroke: RING, width: 0.45 });
    if (!o.axe) return;
    const top: [number, number] = [x + r * 0.35, y - h];
    const tip: [number, number] = [x + r * 0.95, y - h - 6.2];
    line(ctx, [top, tip], INK, 2);
    line(ctx, [top, tip], WOOD.light, 1);
    shape(ctx, [[tip[0] - 0.6, tip[1] - 0.8], [tip[0] + 2.6, tip[1] - 0.2], [tip[0] + 2.3, tip[1] + 2.2], [tip[0] - 0.6, tip[1] + 1.2]], { fill: STEEL, stroke: INK, width: 0.6 });
  });
}
