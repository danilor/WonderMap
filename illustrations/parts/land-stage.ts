import type { Ctx2D, Rng } from '../kit/types';
import type { Stage } from './settle-geom';

/** Depth of the churned earth the props stand on: painted before every decal and every prop. */
const GROUND_DEPTH = 1e6 + 3;
/** One unit of isometric depth is half a pixel of height. */
const DEPTH_PER_PIXEL = 2;

export type PropPainter = (ctx: Ctx2D, rand: Rng) => void;

/**
 * Registers hand-drawn 2D props on an isometric stage. A prop is sorted with the isometric helpers by its ground line
 * (the `y` it stands on) and gets a random stream of its own, so adding one never changes how the others look.
 */
export function propsOn(st: Stage): (y: number, paint: PropPainter) => void {
  const horizon = st.iso(0, 0)[1];
  let count = 0;
  return (y, paint) => {
    const rand = st.rand.fork(`prop${count++}`);
    st.scene.add(DEPTH_PER_PIXEL * (horizon - y), () => paint(st.ctx, rand));
  };
}

/** Registers the ground that everything else stands on. */
export function groundOn(st: Stage, paint: PropPainter): void {
  const rand = st.rand.fork('ground');
  st.scene.add(GROUND_DEPTH, () => paint(st.ctx, rand));
}
