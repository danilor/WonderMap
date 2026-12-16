import { mix, rgba } from '../kit/colors';
import { ellipse, linearGradient, shades, shape } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { addBox, drawPrism } from './settle-castle';
import { INK, boxFootprint, inFace, leftFace, rightFace, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';
import { addColumn } from './settle-ruin';
import { raised } from './settle-town';

const DEFAULT_STONE = '#cfc8b6';
const DEFAULT_ROOF = '#a39d90';
const BODY_LENGTH = 15;
const BODY_WIDTH = 13;
const BODY_HEIGHT = 12;
const WALL_ROW = 4.8;
const PLINTH_MARGIN = 1.6;
const PLINTH_HEIGHT = 2.2;
const STEP_DEPTH = 2.2;
const STEP_HEIGHT = 1.1;
/** The porch columns stand this far in front of the door wall, each this fraction of the front's width away from the door. */
const PORCH_DEPTH = 1.4;
const COLUMN_SPREAD = 0.32;
const COLUMN_RADIUS = 1.1;
/** `addColumn` stands its shaft on a base and puts a capital on top of it. */
const COLUMN_BASE = 2.2;
const COLUMN_CAPITAL = 3.4;
/** The porch roof reaches this far past the columns' centres and sideways past the outer ones. */
const LINTEL_OVER = 1;
const LINTEL_PAD = 1.2;
const CORNICE_OVERHANG = 1;
const CORNICE_HEIGHT = 1.8;
/** The stepped roof: the height of each tier, and how far each one is set back from the one below. */
const TIERS = [2.4, 2.2, 2] as const;
const TIER_SETBACK = 1.9;
const URN_FOOT = 1.5;
const URN_HEIGHT = 4.4;
const URN_BELLY = 2;
const DOOR_WIDTH = 4.8;
const DOOR_HEIGHT = 9;
const DOOR_FRAME = 0.8;
const BARS = '#5e5a54';
const BARS_APART = 1.2;
const DOORWAY = '#1f1710';
/** The cornice shades the top of the walls below it. */
const EAVE_SHADE = 3.4;
const EAVE_COLOR = '#1d160c';
/** Decals are painted just after the box they sit on, which has the same depth. */
const DECAL_LIFT = 0.02;

export interface MausoleumOpts {
  /** Depth of the building along u, width of its front, and wall height. */
  a?: number;
  b?: number;
  h?: number;
  stone?: string;
  roof?: string;
}

function box(u: number, v: number, a: number, b: number): Vec2[] {
  return [[u, v], [u + a, v], [u + a, v + b], [u, v + b]];
}

/** A stone urn on a small foot, set on the top of the roof. */
function urn(ctx: Ctx2D, x: number, y: number, color: string): void {
  const t = shades(color);
  ellipse(ctx, x, y - 0.4, URN_FOOT, URN_FOOT * 0.5, { fill: t.base, stroke: INK, width: 0.8 });
  const belly = [[x - URN_FOOT * 0.6, y - 0.4], [x - URN_BELLY, y - URN_HEIGHT * 0.5], [x - URN_BELLY * 0.65, y - URN_HEIGHT], [x + URN_BELLY * 0.65, y - URN_HEIGHT], [x + URN_BELLY, y - URN_HEIGHT * 0.5], [x + URN_FOOT * 0.6, y - 0.4]] as const;
  shape(ctx, belly, { fill: linearGradient(ctx, x - URN_BELLY, 0, x + URN_BELLY, 0, [t.highlight, t.light, t.base, t.shade]), stroke: INK, width: 0.8, smooth: true });
  ellipse(ctx, x, y - URN_HEIGHT - 0.2, URN_BELLY * 0.85, URN_BELLY * 0.42, { fill: t.highlight, stroke: INK, width: 0.8 });
}

/** A round-headed doorway of iron bars in a stone surround, painted in a wall face's frame (x along the wall, y up). */
function cryptDoor(ctx: Ctx2D, s: number, surround: string): void {
  /* The face frame is y-up, so the arch is swept counter-clockwise to bulge upwards. */
  const arch = (w: number, h: number): void => {
    ctx.beginPath();
    ctx.moveTo(s - w / 2, 0);
    ctx.lineTo(s - w / 2, h - w / 2);
    ctx.arc(s, h - w / 2, w / 2, Math.PI, 0, true);
    ctx.lineTo(s + w / 2, 0);
    ctx.closePath();
  };
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = INK;
  arch(DOOR_WIDTH + DOOR_FRAME * 2, DOOR_HEIGHT + DOOR_FRAME);
  ctx.fillStyle = surround;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  arch(DOOR_WIDTH, DOOR_HEIGHT);
  ctx.fillStyle = DOORWAY;
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = BARS;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let x = s - DOOR_WIDTH / 2 + BARS_APART; x < s + DOOR_WIDTH / 2; x += BARS_APART) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, DOOR_HEIGHT);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  arch(DOOR_WIDTH, DOOR_HEIGHT);
  ctx.stroke();
}

/**
 * A pale stone tomb: a windowless cella with a barred crypt door behind a two-column porch, a heavy cornice and a
 * stepped stone roof topped by an urn. The door faces -u, towards the viewer's left.
 */
export function addMausoleum(st: Stage, u: number, v: number, o: MausoleumOpts = {}): void {
  const a = o.a ?? BODY_LENGTH;
  const b = o.b ?? BODY_WIDTH;
  const h = o.h ?? BODY_HEIGHT;
  const stone = o.stone ?? DEFAULT_STONE;
  const roof = o.roof ?? DEFAULT_ROOF;
  const body = raised(st, PLINTH_HEIGHT);
  const { ctx, iso, scene, rand } = body;
  const depth = u + v + (a + b) / 2;
  const tiersHeight = TIERS.reduce((sum, t) => sum + t, 0);
  const top = h + CORNICE_HEIGHT + tiersHeight;

  /* The porch stands in front of the wall, so seen from the viewer's side it is drawn shifted along -v to look centred on the door. */
  const axis = v + b / 2 - PORCH_DEPTH;
  const reach = Math.min(b * COLUMN_SPREAD, b / 2 - PORCH_DEPTH - LINTEL_PAD - 0.1);
  const columns = [axis - reach, axis + reach];
  const columnU = u - PORCH_DEPTH;
  const cornice = box(u - CORNICE_OVERHANG, v - CORNICE_OVERHANG, a + CORNICE_OVERHANG * 2, b + CORNICE_OVERHANG * 2);

  scene.shadow(shadowOf(boxFootprint(iso, u - CORNICE_OVERHANG, v - CORNICE_OVERHANG, a + CORNICE_OVERHANG * 2, b + CORNICE_OVERHANG * 2), h + CORNICE_HEIGHT + tiersHeight * 0.6, 0.5));
  scene.add(depth, () => {
    const tones = shades(stone);
    const plinth = box(u - PLINTH_MARGIN - PORCH_DEPTH, v - PLINTH_MARGIN, a + PLINTH_MARGIN * 2 + PORCH_DEPTH, b + PLINTH_MARGIN * 2);
    drawPrism(ctx, iso, { poly: plinth, z0: -PLINTH_HEIGHT, h: PLINTH_HEIGHT, stone, tones, top: mix(tones.highlight, tones.light, 0.45) });
    drawPrism(ctx, iso, { poly: box(u, v, a, b), h, stone, tones, rand, row: WALL_ROW, top: false });
    let z = h;
    drawPrism(ctx, iso, { poly: cornice, z0: z, h: CORNICE_HEIGHT, stone: roof });
    z += CORNICE_HEIGHT;
    TIERS.forEach((tier, i) => {
      const k = TIER_SETBACK * (i + 1);
      drawPrism(ctx, iso, { poly: box(cornice[0]![0] + k, cornice[0]![1] + k, a + CORNICE_OVERHANG * 2 - k * 2, b + CORNICE_OVERHANG * 2 - k * 2), z0: z, h: tier, stone: roof });
      z += tier;
    });
    const [x, y] = iso(u + a / 2, v + b / 2, top);
    urn(ctx, x, y, roof);
  });

  scene.add(depth - DECAL_LIFT, () => {
    const tones = shades(stone);
    const front = leftFace(iso, u, v, b);
    inFace(ctx, front, () => {
      ctx.fillStyle = linearGradient(ctx, 0, h, 0, h - EAVE_SHADE, [rgba(EAVE_COLOR, 0.34), rgba(EAVE_COLOR, 0)]);
      ctx.fillRect(0, h - EAVE_SHADE, b, EAVE_SHADE);
      cryptDoor(ctx, b / 2, tones.highlight);
    });
    inFace(ctx, rightFace(iso, u, v), () => {
      ctx.fillStyle = linearGradient(ctx, 0, h, 0, h - EAVE_SHADE, [rgba(EAVE_COLOR, 0.26), rgba(EAVE_COLOR, 0)]);
      ctx.fillRect(0, h - EAVE_SHADE, a, EAVE_SHADE);
    });
  });

  const shaft = h - COLUMN_BASE - COLUMN_CAPITAL;
  for (const c of columns) addColumn(body, columnU, c, { h: shaft, r: COLUMN_RADIUS, stone });
  const lintelU = columnU - LINTEL_OVER;
  const lintelV = columns[0]! - LINTEL_PAD;
  scene.add(columnU + columns[0]! - 0.5, () => {
    const poly = box(lintelU, lintelV, u - CORNICE_OVERHANG - lintelU, columns[1]! + LINTEL_PAD - lintelV);
    drawPrism(ctx, iso, { poly, z0: h, h: CORNICE_HEIGHT, stone: roof });
  });

  const stepWidth = reach * 2 + LINTEL_PAD * 2;
  addBox(st, { stone, windows: false, plain: true, top: 'flat', noShadow: true, u: u - PLINTH_MARGIN - PORCH_DEPTH - STEP_DEPTH, v: axis - stepWidth / 2, a: STEP_DEPTH, b: stepWidth, h: STEP_HEIGHT });
}
