import { shades } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { addDrums } from './ruin-drum';
import { drawPrism } from './settle-castle';
import { shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_RADIUS = 3;
const DEFAULT_STONE = '#d9d0bd';
const ECHINUS_SWELL = 1.05;
const ECHINUS_LENGTH = 3.4;
const ABACUS_THICKNESS = 2;
const ABACUS_MARGIN = 0.8;
const ABACUS_SINK = 0.4;
const SHADOW_REACH = 0.5;

export interface CapitalOpts {
  /** Direction of the lying piece on the ground in radians, as for `addDrums`. */
  angle: number;
  r?: number;
  stone?: string;
  /** Which end of the piece carries the square abacus plate: the one facing the viewer or the one turned away. */
  plate?: 'near' | 'far';
}

/** A column capital that tumbled off its shaft and lies on its side: a short round echinus with a square plate at one end. */
export function addFallenCapital(st: Stage, u: number, v: number, o: CapitalOpts): void {
  const { ctx, iso, scene } = st;
  const r = (o.r ?? DEFAULT_RADIUS) * ECHINUS_SWELL;
  const stone = o.stone ?? DEFAULT_STONE;
  const dir: Vec2 = [Math.cos(o.angle), Math.sin(o.angle)];
  const across: Vec2 = [-dir[1], dir[0]];
  const span = r * 2 + ABACUS_MARGIN;
  const height = span - ABACUS_SINK;
  const plateFirst = o.plate === 'near';
  const echinusAt = plateFirst ? ABACUS_THICKNESS : 0;
  const plateAt = plateFirst ? 0 : ECHINUS_LENGTH;
  addDrums(st, u + dir[0] * echinusAt, v + dir[1] * echinusAt, { angle: o.angle, len: ECHINUS_LENGTH, count: 1, r, stone, drift: 0, moss: 1 });

  const at = (s: number, w: number): Vec2 => [u + dir[0] * (plateAt + s) + across[0] * w, v + dir[1] * (plateAt + s) + across[1] * w];
  const poly = [at(0, -span / 2), at(ABACUS_THICKNESS, -span / 2), at(ABACUS_THICKNESS, span / 2), at(0, span / 2)];
  const middle = at(ABACUS_THICKNESS / 2, 0);
  scene.shadow(shadowOf(poly.map((g): Vec2 => iso(g[0], g[1])), height, SHADOW_REACH));
  scene.add(middle[0] + middle[1], () => {
    const tones = shades(stone);
    drawPrism(ctx, iso, { poly, h: height, stone, tones, top: tones.light });
  });
}
