import type { Vec2 } from '../kit/types';
import { ARMS_PROPS } from './town-people-arms';
import { GOODS_PROPS } from './town-people-goods';
import { TOOL_PROPS } from './town-people-tools';
import type { PropFn } from './town-people-tools';
import type { Gfx, PropKind, PropSpec, Rig } from './town-people-types';

const PROPS: Partial<Record<PropKind, PropFn>> = { ...TOOL_PROPS, ...GOODS_PROPS, ...ARMS_PROPS };

/** Drawn before the body: the quiver on the back. */
export const BEHIND_PROPS: ReadonlySet<PropKind> = new Set<PropKind>(['quiver']);

/** Drawn after the head, with their hand: things held to the mouth or face. */
export const FRONT_PROPS: ReadonlySet<PropKind> = new Set<PropKind>(['flute']);

/** Paint a prop with its grip at `at` (the hand, the belt or the shoulder); `tilt` turns it clockwise. */
export function paintProp(g: Gfx, p: PropSpec, at: Vec2, rig: Rig): void {
  const fn = PROPS[p.kind];
  if (!fn) return;
  const { ctx } = g;
  ctx.save();
  ctx.translate(at[0], at[1]);
  if (p.tilt) ctx.rotate(p.tilt);
  fn(g, p, rig);
  ctx.restore();
}
