import { shape } from '../kit/draw';
import { ROOF, WALL } from './building';
import { addTower } from './settle-castle';
import { INK } from './settle-geom';
import type { Stage } from './settle-geom';
import { addSmoke } from './settle-ruin';

/** Small round huts for shore and forest villages. */

const DOOR = '#3b2a1c';
const DOOR_HALF_WIDTH = 0.34;
const DOOR_HEIGHT = 0.62;
const DOOR_ARCH = 0.7;
const RING_SQUASH = 0.36;
const DOOR_DEPTH_BIAS = 4.6;
const SMOKE_PUFFS = 3;
const SMOKE_SIZE = 2.4;

export interface RoundHutOpts {
  r?: number;
  h?: number;
  wall?: string;
  roof?: string;
  roofH?: number;
  /** Where the doorway sits on the wall ring, in radians: PI/2 faces the viewer, larger turns it towards the lit left side. */
  door?: number;
  /** A thread of smoke from the roof peak. */
  smoke?: boolean;
}

/** A round hut with a conical thatched roof and an arched doorway. */
export function addRoundHut(st: Stage, u: number, v: number, o: RoundHutOpts = {}): void {
  const { ctx, iso, scene } = st;
  const r = o.r ?? 5;
  const h = o.h ?? 6;
  const roofH = o.roofH ?? r * 1.7;
  addTower(st, { u, v, r, h, stone: o.wall ?? WALL.plaster, top: 'cone', roof: o.roof ?? ROOF.thatch, roofH });
  const [cx, cy] = iso(u, v);
  const th = o.door ?? Math.PI * 0.62;
  const bx = cx + Math.cos(th) * r;
  const hw = r * DOOR_HALF_WIDTH;
  const ring = (x: number): number => cy + Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2)) * r * RING_SQUASH;
  const dh = h * DOOR_HEIGHT;
  const yl = ring(bx - hw);
  const yr = ring(bx + hw);
  scene.add(u + v - DOOR_DEPTH_BIAS - 0.1, () => {
    shape(ctx, [[bx - hw, yl], [bx - hw, yl - dh + hw * DOOR_ARCH], [bx, ring(bx) - dh], [bx + hw, yr - dh + hw * DOOR_ARCH], [bx + hw, yr]], { fill: DOOR, stroke: INK, width: 0.7 });
  });
  if (o.smoke) addSmoke(st, u, v, h + roofH + 0.5, SMOKE_PUFFS, SMOKE_SIZE);
}
