import { INK } from './settle-geom';
import type { Stage } from './settle-geom';
import { BARK, drawDeadTree } from './tree';

const DEFAULT_WIDTH = 17;
const DEFAULT_HEIGHT = 26;
const DEFAULT_DEPTH = 3;

export interface GnarledTreeOpts {
  w?: number;
  h?: number;
  /** Bark colour; the stock dead tree is grey, graveyards want it darker. */
  bark?: string;
  /** Levels of branching. */
  depth?: number;
}

/** A bare, twisted tree with dark bark. */
export function addGnarledTree(st: Stage, u: number, v: number, o: GnarledTreeOpts = {}): void {
  const { ctx, rand } = st;
  const [x, y] = st.iso(u, v);
  const w = o.w ?? DEFAULT_WIDTH;
  const h = o.h ?? DEFAULT_HEIGHT;
  st.scene.add(u + v, () => drawDeadTree(ctx, { cx: x, baseY: y, w, h, leaf: BARK.dark, ink: INK, trunk: o.bark ?? BARK.dark, rand, depth: o.depth ?? DEFAULT_DEPTH }));
}
