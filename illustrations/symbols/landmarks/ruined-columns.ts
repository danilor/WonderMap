import { TAU } from '../../kit/math';
import type { Vec2 } from '../../kit/types';
import { addGround, addRuinRing, ringPoints } from '../../parts/settle-castle';
import type { Stage } from '../../parts/settle-geom';
import { landmark } from '../../parts/settle-land';
import { addBush, addRocks, addRubble, addTufts } from '../../parts/settle-props';
import { addColumn } from '../../parts/settle-ruin';
import { raised } from '../../parts/settle-town';
import { addFallenCapital } from '../../parts/ruin-capital';
import { addDrums } from '../../parts/ruin-drum';
import { addBeam } from '../../parts/ruin-entablature';
import { addIvy, addVines } from '../../parts/ruin-ivy';
import { addSteps } from '../../parts/ruin-platform';
import { addColumnWear } from '../../parts/ruin-wear';
import { addCypress } from '../../parts/tree-cypress';

const MARBLE = '#e2dac6';
const STEP_STONE = '#d4cab4';
const GRASS = '#8ea05f';
const SHRUB = '#6f8a45';
const TUFT = '#7d9a48';
const COLUMN_RADIUS = 3;
/** Height of the top of a column's capital above the top of its shaft. */
const CAPITAL = 5.6;
const SEAM_SPACING = 11;
const MOSS_SHARE = 0.22;
const STEP_RISE = 2.6;
const STEP_INSET = 2.4;
const LAWN_SIDES = 14;
const LAWN_WOBBLE = 0.07;
const QUARTER = Math.PI / 2;
const TALL = 30;

interface Shaft {
  h: number;
  /** 0 = intact; otherwise how ragged the break is. */
  broken?: number;
  moss?: number;
  r?: number;
}

type Post = readonly [number, Shaft];

/** A weathered marble column. */
function column(st: Stage, u: number, v: number, s: Shaft): void {
  const r = s.r ?? COLUMN_RADIUS;
  addColumn(st, u, v, { h: s.h, r, stone: MARBLE, broken: s.broken });
  addColumnWear(st, u, v, { h: s.h, r, stone: MARBLE, broken: s.broken, moss: s.moss ?? MOSS_SHARE, joints: Math.floor(s.h / SEAM_SPACING), cracks: s.broken ? 0 : 1 });
}

/** A soft, slightly irregular grass patch under a ruin. */
function lawn(st: Stage, a: number, b: number): void {
  const turn = st.rand.range(0, 1);
  const edge = Array.from({ length: LAWN_SIDES }, (_, i): Vec2 => {
    const t = turn + (i / LAWN_SIDES) * TAU;
    const wobble = 1 + st.rand.range(-LAWN_WOBBLE, LAWN_WOBBLE);
    return [Math.cos(t) * a * wobble, Math.sin(t) * b * wobble];
  });
  addGround(st, edge, GRASS, 0.55);
}

const COLONNADE_FRONT: readonly Post[] = [
  [-24, { h: 8, broken: 0.9 }],
  [-12, { h: TALL }],
  [0, { h: TALL }],
  [12, { h: 21, broken: 0.55 }],
  [24, { h: TALL }],
];
const COLONNADE_BACK: readonly Post[] = [
  [-24, { h: 6, broken: 1 }],
  [-12, { h: 22, broken: 0.5 }],
  [0, { h: TALL }],
  [12, { h: 9, broken: 0.9 }],
  [24, { h: 14, broken: 0.7 }],
];
const ROW = 5;

/** A colonnade on a stepped platform: columns of every height, a stretch of architrave and a fallen shaft. */
function colonnade(st: Stage): void {
  lawn(st, 22, 38);
  const rise = addSteps(st, { kind: 'rect', u0: -12.5, v0: -32, u1: 12.5, v1: 32 }, { steps: 2, rise: STEP_RISE, inset: STEP_INSET, tufts: 8, moss: 5, stone: STEP_STONE });
  const top = raised(st, rise);
  for (const [v, s] of COLONNADE_BACK) column(top, ROW, v, s);
  for (const [v, s] of COLONNADE_FRONT) column(top, -ROW, v, s);
  addBeam(top, [-ROW, -15.5], [-ROW, 4], { z: TALL + CAPITAL, ragged: { end: true }, moss: 2 });
  addRubble(top, -2, -19, 4, 3, STEP_STONE);
  const { far } = addDrums(st, -19.5, -20, { angle: QUARTER, len: 22, count: 3, moss: 1 });
  addFallenCapital(st, far[0], far[1] + 0.8, { angle: QUARTER, plate: 'far' });
  addBush(st, 6, -38, 4.5, SHRUB);
  addBush(st, -14, 37, 4, SHRUB);
  addTufts(st, 0, 0, 10, 40, TUFT, 3.4);
  addCypress(st, 4, 44, { h: 34 });
}

const THOLOS_RADIUS = 17;
/** Columns of the ring as an angle in degrees (225 faces the viewer) and a state. */
const THOLOS: readonly Post[] = [
  [45, { h: TALL }],
  [85, { h: TALL }],
  [125, { h: 20, broken: 0.55 }],
  [165, { h: 8, broken: 0.9 }],
  [205, { h: 14, broken: 0.7 }],
  [245, { h: 6, broken: 1 }],
  [285, { h: 22, broken: 0.5 }],
  [325, { h: TALL }],
  [365, { h: TALL }],
];

/** Remains of a round temple: a ring of columns, a broken ring beam and the stumps of the inner wall on a round stepped base. */
function tholos(st: Stage): void {
  lawn(st, 31, 31);
  const rise = addSteps(st, { kind: 'ring', u: 0, v: 0, r: 25 }, { steps: 2, rise: STEP_RISE, inset: 2.6, tufts: 6, moss: 4, stone: STEP_STONE });
  const top = raised(st, rise);
  addRuinRing(top, ringPoints(0, 0, 10, 10, 0.3), { stone: MARBLE, h: 12, t: 2.2, broken: 0.5, moss: true, skip: [5, 6] });
  const at = (deg: number): Vec2 => [Math.cos((deg * Math.PI) / 180) * THOLOS_RADIUS, Math.sin((deg * Math.PI) / 180) * THOLOS_RADIUS];
  for (const [deg, s] of THOLOS) column(top, ...at(deg), s);
  const z = TALL + CAPITAL;
  addBeam(top, at(325), at(365), { z, ragged: { start: true }, moss: 1 });
  addBeam(top, at(365), at(405), { z, moss: 1 });
  addBeam(top, at(405), at(445), { z, ragged: { end: true } });
  addDrums(st, 18, -31, { angle: QUARTER, len: 9, count: 2, moss: 1 });
  addRubble(st, -22, 14, 4, 3, STEP_STONE);
  addBush(st, 24, 18, 4, SHRUB);
  addTufts(st, 0, 0, 8, 30, TUFT, 3.4);
  addCypress(st, 8, 37, { h: 34 });
}

const PORTAL_RADIUS = 3.4;
const PORTAL_HEIGHT = 32;
const PORTAL_SPAN = 9.5;

/** A free-standing portal: two columns and a lintel on a small stepped base, with ivy and fallen stone. */
function portal(st: Stage): void {
  lawn(st, 16, 28);
  const rise = addSteps(st, { kind: 'rect', u0: -10, v0: -21, u1: 10, v1: 21 }, { steps: 2, rise: STEP_RISE, inset: STEP_INSET, tufts: 6, moss: 3, stone: STEP_STONE });
  const top = raised(st, rise);
  const column3 = (v: number, moss: number): void => column(top, 0, v, { h: PORTAL_HEIGHT, r: PORTAL_RADIUS, moss });
  column3(-PORTAL_SPAN, MOSS_SHARE);
  column3(PORTAL_SPAN, 0.1);
  addIvy(top, 0, PORTAL_SPAN, { h: 27, r: PORTAL_RADIUS, turns: 2.4, strands: 3 });
  const z = PORTAL_HEIGHT + CAPITAL;
  addBeam(top, [0, -14], [0, 14], { z, ragged: { end: true }, moss: 2, width: 6 });
  addVines(top, [0, -10], [0, 7], z, { count: 6, depth: -14.2, min: 4, max: 12 });
  addBeam(st, [-17, 2], [-17, 13], { z: 0, ragged: { start: true, end: true }, moss: 1 });
  addDrums(st, -16, -22, { angle: QUARTER, len: 11, count: 2, moss: 1 });
  addRubble(st, -13, -9, 5, 4, STEP_STONE);
  addBush(st, 3, 29, 4.5, SHRUB);
  addTufts(st, 0, 0, 8, 28, TUFT, 3.4);
}

/** A column that fell forward: where its foot came to rest at the front of the platform, which way it lay down and how it broke. */
interface Fallen {
  /** Where the end of the shaft nearest to the platform lies, in grid units; the front edge of the platform is at u = 5. */
  foot: Vec2;
  /** Direction of the shaft on the ground, as for `addDrums`. */
  angle: number;
  len: number;
  count: number;
  drift: number;
  /** The capital lies this far beyond the near end of the shaft, off its line and turned from it. Without one it was lost. */
  capital?: { ahead: number; aside: number; turn: number; plate: 'near' | 'far' };
}

const FALLEN: readonly Fallen[] = [
  { foot: [3, -24], angle: 0.36, len: 22, count: 4, drift: 1.4, capital: { ahead: 5.4, aside: 0.4, turn: 0.2, plate: 'near' } },
  { foot: [1.5, -12], angle: 0.08, len: 17, count: 3, drift: 0.8 },
  { foot: [2.5, 0], angle: -0.22, len: 13, count: 2, drift: 1, capital: { ahead: 7, aside: 1.5, turn: 0.45, plate: 'far' } },
  { foot: [3.5, 12], angle: -0.55, len: 21, count: 3, drift: 1.3, capital: { ahead: 5.6, aside: -0.6, turn: 0.15, plate: 'near' } },
];
const TOPPLED_SLIDE = -6;

/** The same stage slid sideways on the screen: the move along (1, -1) in grid space leaves the painting depth `u + v` unchanged. */
function slid(st: Stage, d: number): Stage {
  return { ...st, iso: (u, v, z) => st.iso(u + d, v - d, z) };
}

/** A temple that collapsed forward like dominoes: stumps on a broken base and their shafts lying in a fan. */
function toppled(base: Stage): void {
  const st = slid(base, TOPPLED_SLIDE);
  lawn(st, 30, 40);
  const high = addSteps(st, { kind: 'rect', u0: 5, v0: -32, u1: 23, v1: 12 }, { steps: 2, rise: STEP_RISE, inset: STEP_INSET, tufts: 6, moss: 4, stone: STEP_STONE });
  const low = addSteps(st, { kind: 'rect', u0: 5, v0: 12, u1: 23, v1: 32 }, { steps: 1, rise: STEP_RISE, inset: STEP_INSET, tufts: 4, moss: 2, stone: STEP_STONE });
  const onHigh = raised(st, high);
  const onLow = raised(st, low);
  column(onHigh, 14, -24, { h: 9, broken: 1 });
  column(onHigh, 14, -12, { h: 7, broken: 1 });
  column(onHigh, 14, 0, { h: 10, broken: 1 });
  column(onLow, 14, 24, { h: 26, broken: 0.35 });
  for (const f of FALLEN) {
    const { near } = addDrums(st, f.foot[0] - f.len * Math.cos(f.angle), f.foot[1] - f.len * Math.sin(f.angle), { angle: f.angle, len: f.len, count: f.count, drift: f.drift, moss: 1 });
    if (!f.capital) continue;
    const { ahead, aside, turn, plate } = f.capital;
    const angle = f.angle + turn;
    addFallenCapital(st, near[0] - Math.cos(angle) * ahead - Math.sin(angle) * aside, near[1] - Math.sin(angle) * ahead + Math.cos(angle) * aside, { angle, plate });
  }
  addRubble(st, 1, 20, 4, 4, STEP_STONE);
  addRocks(st, -4, 34, 2, 3);
  addTufts(st, 0, 0, 12, 40, TUFT, 3.4);
}

export default landmark({
  id: 'landmark.ruined-columns',
  name: 'Ruined Columns',
  size: [128, 100],
  base: 0.7,
  order: 130,
  tags: ['ruins', 'ruined', 'columns', 'pillars', 'colonnade', 'temple', 'classical', 'ancient', 'landmark'],
  builders: [colonnade, tholos, portal, toppled],
});
