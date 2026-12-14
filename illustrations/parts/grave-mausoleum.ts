import { line } from '../kit/draw';
import { addBox } from './settle-castle';
import { INK, gateway, inFace, leftFace } from './settle-geom';
import type { Stage } from './settle-geom';
import { raised } from './settle-town';

const DEFAULT_STONE = '#cfc8b6';
const DEFAULT_ROOF = '#7f8287';
const BODY_LENGTH = 15;
const BODY_WIDTH = 13;
const BODY_HEIGHT = 11.5;
const ROOF_HEIGHT = 7.5;
const ROOF_OVERHANG = 1.2;
const PLINTH_MARGIN = 1.6;
const PLINTH_HEIGHT = 2.2;
const STEP_DEPTH = 2.2;
const STEP_WIDTH = 10;
const STEP_HEIGHT = 1.1;
const DOOR_WIDTH = 5.4;
const DOOR_HEIGHT = 8.4;
const BARS = '#5e5a54';
const CROSS_HEIGHT = 4.6;
const CROSS_ARM = 1.5;
/** A small cross carved into the gable, as fractions of the roof height. */
const EMBLEM_AT = 0.3;
const EMBLEM_SIZE = 3.4;

export interface MausoleumOpts {
  /** Length along the ridge, width of the gabled front, and wall height. */
  a?: number;
  b?: number;
  h?: number;
  stone?: string;
  roof?: string;
}

/** A pale stone tomb house: stepped plinth, a gabled front with a barred iron door and a cross on the ridge. */
export function addMausoleum(st: Stage, u: number, v: number, o: MausoleumOpts = {}): void {
  const a = o.a ?? BODY_LENGTH;
  const b = o.b ?? BODY_WIDTH;
  const h = o.h ?? BODY_HEIGHT;
  const stone = o.stone ?? DEFAULT_STONE;
  const roof = o.roof ?? DEFAULT_ROOF;
  const base = { stone, windows: false, plain: true, top: 'flat', noShadow: true } as const;
  const body = raised(st, PLINTH_HEIGHT);
  const { ctx, iso, scene } = body;

  addBox(st, { ...base, u: u - PLINTH_MARGIN, v: v - PLINTH_MARGIN, a: a + PLINTH_MARGIN * 2, b: b + PLINTH_MARGIN * 2, h: PLINTH_HEIGHT });
  addBox(body, { u, v, a, b, h, stone, windows: false, roof: { kind: 'gable', color: roof, h: ROOF_HEIGHT, ridge: 'u', over: ROOF_OVERHANG } });
  scene.add(u + v + (a + b) / 2 - 0.02, () => {
    const front = leftFace(iso, u, v, b);
    gateway(ctx, front, b / 2, DOOR_WIDTH, DOOR_HEIGHT, { wood: BARS });
    const z = h + ROOF_HEIGHT * EMBLEM_AT;
    inFace(ctx, front, () => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(b / 2, z);
      ctx.lineTo(b / 2, z + EMBLEM_SIZE);
      ctx.moveTo(b / 2 - EMBLEM_SIZE * 0.35, z + EMBLEM_SIZE * 0.62);
      ctx.lineTo(b / 2 + EMBLEM_SIZE * 0.35, z + EMBLEM_SIZE * 0.62);
      ctx.stroke();
    });
    const [rx, ry] = iso(u - ROOF_OVERHANG, v + b / 2, h + ROOF_HEIGHT);
    line(ctx, [[rx, ry], [rx, ry - CROSS_HEIGHT]], INK, 1.3);
    line(ctx, [[rx - CROSS_ARM, ry - CROSS_HEIGHT * 0.66], [rx + CROSS_ARM, ry - CROSS_HEIGHT * 0.66]], INK, 1.3);
  });
  addBox(st, { ...base, u: u - PLINTH_MARGIN - STEP_DEPTH, v: v + b / 2 - STEP_WIDTH / 2, a: STEP_DEPTH, b: STEP_WIDTH, h: STEP_HEIGHT });
}
