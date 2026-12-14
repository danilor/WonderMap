import { line } from '../kit/draw';
import { addBox } from './settle-castle';
import type { Stage } from './settle-geom';
import { raised } from './settle-town';

const DEFAULT_STONE = '#a7a296';
const DEFAULT_LENGTH = 9;
const DEFAULT_WIDTH = 4.6;
const PLINTH_HEIGHT = 1.4;
const PLINTH_MARGIN = 0.9;
const CHEST_HEIGHT = 3.4;
const LID_HEIGHT = 1.3;
const LID_OVERHANG = 0.5;
/** The cross cut into the lid: its long bar lies along the chest, with the head towards +u. */
const CROSS_FOOT = 2.8;
const CROSS_HEAD = 1.6;
const CROSS_ARM_AT = 0.7;
const CROSS_ARM = 1;
const CROSS_LINE = 0.9;
const CUT = '#5b564c';

export interface TombOpts {
  /** Footprint of the chest in grid units; it lies along u. */
  a?: number;
  b?: number;
  stone?: string;
}

/** A chest tomb: a low plinth, a plain chest and an overhanging lid with a cross cut into it. */
export function addTomb(st: Stage, u: number, v: number, o: TombOpts = {}): void {
  const { ctx, iso, scene } = st;
  const a = o.a ?? DEFAULT_LENGTH;
  const b = o.b ?? DEFAULT_WIDTH;
  const stone = o.stone ?? DEFAULT_STONE;
  const base = { stone, windows: false, plain: true, top: 'flat', noShadow: true } as const;
  const chest = raised(st, PLINTH_HEIGHT);
  const lid = raised(st, PLINTH_HEIGHT + CHEST_HEIGHT);
  const top = PLINTH_HEIGHT + CHEST_HEIGHT + LID_HEIGHT;

  addBox(st, { ...base, u: u - PLINTH_MARGIN, v: v - PLINTH_MARGIN, a: a + PLINTH_MARGIN * 2, b: b + PLINTH_MARGIN * 2, h: PLINTH_HEIGHT, noShadow: false });
  addBox(chest, { ...base, u, v, a, b, h: CHEST_HEIGHT });
  addBox(lid, { ...base, u: u - LID_OVERHANG, v: v - LID_OVERHANG, a: a + LID_OVERHANG * 2, b: b + LID_OVERHANG * 2, h: LID_HEIGHT });
  // Same painting depth as the lid, registered after it.
  scene.add(u + v + (a + b) / 2, () => {
    const cu = u + a / 2;
    const cv = v + b / 2;
    line(ctx, [iso(cu - CROSS_FOOT, cv, top), iso(cu + CROSS_HEAD, cv, top)], CUT, CROSS_LINE);
    line(ctx, [iso(cu + CROSS_ARM_AT, cv - CROSS_ARM, top), iso(cu + CROSS_ARM_AT, cv + CROSS_ARM, top)], CUT, CROSS_LINE);
  });
}
