import { mix, rgba } from '../kit/colors';
import { line, linearGradient, shape, softBlob } from '../kit/draw';
import { INK, WOOD } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_HEIGHT = 15;
const DEFAULT_GLOW = '#ffc766';
/** Light spills over everything near it, so the halo is painted after the whole scene. */
const HALO_DEPTH = -60;
const HALO_RADIUS = 9;
const HALO_ALPHA = 0.36;
const POST_WIDTH = 1.5;
const CROOK_REACH = 3.4;
const CASE_WIDTH = 3.6;
const CASE_HEIGHT = 4.6;

export interface LanternOpts {
  h?: number;
  glow?: string;
}

/** A wooden lantern post with a candle lantern hanging from a crook. */
export function addGraveLantern(st: Stage, u: number, v: number, o: LanternOpts = {}): void {
  const { ctx, iso, scene } = st;
  const [x, y] = iso(u, v);
  const h = o.h ?? DEFAULT_HEIGHT;
  const glow = o.glow ?? DEFAULT_GLOW;
  const lx = x + CROOK_REACH;
  const ly = y - h + CASE_HEIGHT * 0.6;
  scene.add(u + v, () => {
    ctx.save();
    softBlob(ctx, x + 2.4, y + 0.4, 4.5, 1.5, '#1d160c', 0.3);
    const crook = [[x, y - h], [x + 0.4, y - h - 2.6], [lx, y - h - 2.2], [lx, y - h - 0.2]] as const;
    line(ctx, [[x, y], [x, y - h]], INK, POST_WIDTH + 1.3);
    line(ctx, crook, INK, 1.9, { smooth: true });
    line(ctx, [[x, y], [x, y - h]], WOOD.base, POST_WIDTH);
    line(ctx, crook, WOOD.base, 0.9, { smooth: true });
    const body = [[lx - CASE_WIDTH / 2, ly - CASE_HEIGHT / 2], [lx + CASE_WIDTH / 2, ly - CASE_HEIGHT / 2], [lx + CASE_WIDTH * 0.42, ly + CASE_HEIGHT / 2], [lx - CASE_WIDTH * 0.42, ly + CASE_HEIGHT / 2]] as const;
    shape(ctx, body, { fill: linearGradient(ctx, lx - CASE_WIDTH / 2, 0, lx + CASE_WIDTH / 2, 0, [mix(glow, '#fff6d8', 0.6), glow, mix(glow, '#8a4b1a', 0.4)]), stroke: INK, width: 0.9 });
    line(ctx, [[lx, ly - CASE_HEIGHT / 2], [lx, ly + CASE_HEIGHT / 2]], rgba(INK, 0.55), 0.5);
    shape(ctx, [[lx - CASE_WIDTH * 0.62, ly - CASE_HEIGHT / 2], [lx, ly - CASE_HEIGHT / 2 - 1.8], [lx + CASE_WIDTH * 0.62, ly - CASE_HEIGHT / 2]], { fill: INK, stroke: INK, width: 0.8 });
    ctx.restore();
  });
  scene.add(HALO_DEPTH, () => softBlob(ctx, lx, ly, HALO_RADIUS, HALO_RADIUS * 0.9, glow, HALO_ALPHA));
}
