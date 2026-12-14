import { K } from '../../parts/settle-geom';
import type { Stage } from '../../parts/settle-geom';
import { landmark } from '../../parts/settle-land';
import { drawArrow, drawBow } from '../../parts/land-archery';
import { drawCrumpledCloth, drawFallenStandard, drawStandard } from '../../parts/land-banners';
import { drawCrow, drawFlyingCrow } from '../../parts/land-birds';
import { drawChurned } from '../../parts/land-earth';
import { drawGraveMound } from '../../parts/land-grave';
import { drawHelm } from '../../parts/land-helms';
import { drawLadder } from '../../parts/land-ladder';
import { drawShield } from '../../parts/land-shields';
import { drawTrebuchetWreck } from '../../parts/land-siege';
import { drawSmokeColumn } from '../../parts/land-smoke';
import { groundOn, propsOn } from '../../parts/land-stage';
import { drawWheel } from '../../parts/land-wheel';
import { drawAxe, drawSpear, drawSword, swordHeight } from '../../parts/land-weapons';
import { drawHumanSkull, drawLongBone } from '../../parts/nature-bones';
import { INK, pebble } from '../../parts/nature-common';
import { addBarrel } from '../../parts/settle-props';
import { addBeams, addEmbers, addScorch } from '../../parts/settle-ruin';

const SIZE = [132, 100] as const;
/** Ground line as a fraction of the height, also the anchor. */
const BASE = 0.78;
const SOIL = '#5a4429';
const STONE_SHOT = '#8d8478';
const CLOTH = { red: '#b8382c', blue: '#3f62a0', mustard: '#c9a03c', white: '#e3dccb', black: '#3a3636', green: '#4f7a3a' } as const;
/** Tent canvas that has been through a fire. */
const SCORCHED_CANVAS = '#a1947b';
const FEATHERS = ['#ece6d6', CLOTH.red, '#cfc7b0', '#2f2c30'] as const;
/** Things in the air go on top of everything standing on the ground. */
const SKY = 1e4;

/** Ground coordinates (u, v) of the point of the sprite at `x`,`y`, for the isometric helpers. */
function onGround(st: Stage, x: number, y: number): [number, number] {
  const [ox, oy] = st.iso(0, 0);
  const across = (x - ox) / K;
  const depth = (oy - y) * 2;
  return [(across + depth) / 2, (depth - across) / 2];
}

/** Planted spears and tattered banners over churned earth, with shields and helmets thrown down. */
function standing(st: Stage): void {
  const put = propsOn(st);
  groundOn(st, (ctx, rand) => drawChurned(ctx, rand, { x: 66, y: 80, rx: 57, ry: 17, soil: SOIL, puddles: 2, straw: 0.6 }));
  put(75, (ctx, rand) => drawStandard(ctx, rand, { x: 26, y: 75, height: 55, kind: 'hanging', cloth: CLOTH.red, trim: CLOTH.mustard, emblem: 'cross', torn: 0.6, lean: -0.05 }));
  put(74, (ctx) => drawSpear(ctx, { x: 40, y: 74, length: 44, lean: 0.3, pennon: CLOTH.red }));
  put(75, (ctx) => drawSpear(ctx, { x: 51, y: 75, length: 38, lean: -0.28, head: 'barbed' }));
  put(73, (ctx) => drawSpear(ctx, { x: 60, y: 73, length: 21, lean: 0.1, head: 'snapped' }));
  put(74, (ctx) => drawSpear(ctx, { x: 72, y: 74, length: 48, lean: 0.04, pennon: CLOTH.mustard }));
  put(75, (ctx) => drawSpear(ctx, { x: 81, y: 75, length: 36, lean: -0.42 }));
  put(74, (ctx) => drawSpear(ctx, { x: 90, y: 74, length: 40, lean: 0.22, head: 'barbed' }));
  put(75, (ctx, rand) => drawStandard(ctx, rand, { x: 102, y: 75, height: 52, kind: 'flag', cloth: CLOTH.blue, trim: CLOTH.white, emblem: 'band', torn: 0.5, lean: 0.05 }));
  put(82, (ctx) => drawSword(ctx, { x: 14, y: 82, blade: 17, lean: -0.1 }));
  put(86, (ctx, rand) => drawShield(ctx, rand, { x: 36, y: 86, r: 9, kind: 'round', pose: 'flat', turn: 0.3, field: CLOTH.red, charge: CLOTH.mustard, device: 'cross' }));
  put(82, (ctx, rand) => drawShield(ctx, rand, { x: 94, y: 82, r: 7, kind: 'kite', pose: 'upright', turn: 0.1, field: CLOTH.blue, charge: CLOTH.white, device: 'bend' }));
  put(80, (ctx) => drawHelm(ctx, { x: 66, y: 80, kind: 'kettle' }));
  put(87, (ctx) => drawHelm(ctx, { x: 115, y: 87, kind: 'kettle', tipped: 0.8, facing: -1 }));
  put(92, (ctx, rand) => drawShield(ctx, rand, { x: 57, y: 92, r: 8, kind: 'round', pose: 'flat', turn: -0.4, field: CLOTH.black, charge: CLOTH.white, device: 'split', broken: true }));
  put(94, (ctx) => drawHumanSkull(ctx, { cx: 81, cy: 87, s: 0.5, tilt: 0.3 }));
  put(95, (ctx) => drawLongBone(ctx, 88, 95, 100, 93, 2.2));
}

/** A field bristling with arrows: volleys, a shield pincushioned with them, a fallen standard and crows. */
function volleys(st: Stage): void {
  const put = propsOn(st);
  const rand = st.rand.fork('volleys');
  groundOn(st, (ctx, r) => drawChurned(ctx, r, { x: 66, y: 81, rx: 56, ry: 15, soil: '#5d4a30', puddles: 1, straw: 1.3 }));
  const volley = (cx: number, cy: number, count: number, spreadX: number, spreadY: number): void => {
    for (let i = 0; i < count; i++) {
      const x = cx + rand.range(-spreadX, spreadX);
      const y = cy + rand.range(-spreadY, spreadY);
      const length = rand.range(17, 26);
      const lean = rand.range(-0.46, -0.24);
      const vane = rand.pick(FEATHERS);
      put(y, (ctx) => drawArrow(ctx, { x, y, length, lean, vane }));
    }
  };
  volley(24, 77, 6, 11, 4);
  volley(60, 73, 6, 11, 3);
  volley(106, 77, 5, 9, 4);
  put(88, (ctx, r) => drawShield(ctx, r, { x: 74, y: 87, r: 11, kind: 'round', pose: 'flat', turn: 0.2, field: CLOTH.green, charge: CLOTH.white, device: 'chevron' }));
  for (const [x, y, lean] of [[68, 86, -0.3], [74, 89, -0.36], [80, 85, -0.26]] as const) put(91, (ctx) => drawArrow(ctx, { x, y, length: 22, lean, vane: CLOTH.red, bare: true }));
  put(91, (ctx, r) => drawShield(ctx, r, { x: 110, y: 90, r: 9, kind: 'kite', pose: 'flat', turn: 0.5, field: CLOTH.mustard, charge: CLOTH.red, device: 'chevron', broken: true }));
  put(85, (ctx) => drawHelm(ctx, { x: 42, y: 85, kind: 'kettle', tipped: 0.8 }));
  put(90.5, (ctx, r) => drawFallenStandard(ctx, r, { x: 12, y: 90.5, length: 40, angle: -0.1, cloth: CLOTH.blue, trim: CLOTH.white }));
  put(91, (ctx) => drawCrow(ctx, { x: 30, y: 88.2, s: 1.05 }));
  put(92, (ctx) => drawCrow(ctx, { x: 96, y: 93, facing: -1, pose: 'peck' }));
  put(SKY, (ctx) => drawFlyingCrow(ctx, { x: 40, y: 34, s: 1.1, wings: 'down' }));
  put(SKY, (ctx) => drawFlyingCrow(ctx, { x: 94, y: 26, s: 1, facing: -1, wings: 'up' }));
  put(SKY, (ctx) => drawFlyingCrow(ctx, { x: 66, y: 14, s: 0.85, facing: -1, wings: 'down' }));
}

/** The morning after at a besieging camp: a burnt trebuchet, scorched earth, smoke, embers and a collapsed tent. */
function wreck(st: Stage): void {
  const put = propsOn(st);
  groundOn(st, (ctx, r) => drawChurned(ctx, r, { x: 66, y: 82, rx: 56, ry: 15, soil: '#4a3a28', straw: 0.5 }));
  const at = (x: number, y: number): [number, number] => onGround(st, x, y);
  addScorch(st, ...at(60, 82), 40, 10, '#1f1a14', 0.6);
  addScorch(st, ...at(100, 90), 14, 5, '#1f1a14', 0.5);
  addScorch(st, ...at(26, 90), 12, 4, '#1f1a14', 0.5);
  put(80, (ctx, r) => drawTrebuchetWreck(ctx, r, { x: 60, y: 80 }));
  addEmbers(st, ...at(60, 82), 7, 13);
  addBeams(st, ...at(56, 92), 5, 12);
  addBarrel(st, ...at(112, 91), 3.6, 7, '#4b3a2b');
  put(92, (ctx, r) => drawCrumpledCloth(ctx, r, { x: 28, y: 91, rx: 14, ry: 5, cloth: SCORCHED_CANVAS }));
  put(80, (ctx) => drawSpear(ctx, { x: 113, y: 80, length: 38, lean: 0.12, pennon: CLOTH.red }));
  put(92, (ctx, r) => drawShield(ctx, r, { x: 84, y: 91, r: 8, kind: 'round', pose: 'flat', turn: -0.3, field: CLOTH.red, charge: CLOTH.mustard, device: 'cross', broken: true }));
  for (const [x, y, r] of [[102, 87, 2.8], [97, 93, 2.2], [47, 95, 2.4]] as const) put(y, (ctx, rand) => pebble(ctx, rand, x, y, r, STONE_SHOT, INK));
  put(SKY, (ctx, r) => drawSmokeColumn(ctx, r, { x: 69.6, y: 66, height: 36, width: 4, drift: 14, dark: true }));
  put(SKY, (ctx, r) => drawSmokeColumn(ctx, r, { x: 90, y: 70, height: 22, width: 2.6, drift: 7 }));
}

/** A mass grave: rows of earth mounds, each with a sword or spear planted in it and a helm hung on some, and a lone banner. */
function graves(st: Stage): void {
  const put = propsOn(st);
  groundOn(st, (ctx, r) => drawChurned(ctx, r, { x: 66, y: 79, rx: 58, ry: 20, soil: '#4f3c26', straw: 0.3 }));
  const mound = (x: number, y: number, w: number, h: number, marker: 'sword' | 'spear', helm: boolean, lean: number): void => {
    put(y, (ctx, r) => drawGraveMound(ctx, r, { x, y, w, h, soil: '#7a5b38' }));
    const top = y - h * 0.8;
    if (marker === 'sword') {
      const blade = 20;
      put(y + 0.5, (ctx) => drawSword(ctx, { x, y: top, blade, lean }));
      if (helm) put(y + 0.6, (ctx) => drawHelm(ctx, { x: x + Math.sin(lean) * swordHeight(blade), y: top - Math.cos(lean) * swordHeight(blade) + 2, kind: 'kettle', s: 0.8 }));
    } else {
      put(y + 0.5, (ctx) => drawSpear(ctx, { x, y: top, length: 38, lean, pennon: CLOTH.red }));
    }
  };
  mound(22, 68, 22, 8.5, 'sword', true, -0.06);
  mound(46, 69, 22, 8.5, 'spear', false, 0.08);
  mound(86, 69, 22, 8.5, 'sword', false, 0.05);
  mound(110, 68, 22, 8.5, 'sword', true, 0.08);
  mound(34, 88, 26, 10, 'sword', false, 0.07);
  mound(66, 90, 26, 10, 'sword', true, -0.05);
  mound(98, 88, 26, 10, 'spear', false, -0.08);
  put(72, (ctx, r) => drawStandard(ctx, r, { x: 66, y: 72, height: 58, kind: 'hanging', cloth: CLOTH.black, trim: CLOTH.white, emblem: 'disc', torn: 0.85, lean: 0.03 }));
  put(88, (ctx) => drawCrow(ctx, { x: 16, y: 87 }));
}

/** Broken standards, a siege ladder thrown down, a cart wheel and weapons scattered over rutted mud. */
function debris(st: Stage): void {
  const put = propsOn(st);
  groundOn(st, (ctx, r) => drawChurned(ctx, r, { x: 66, y: 80, rx: 57, ry: 18, soil: '#574229', ruts: 2, puddles: 2, straw: 0.9 }));
  put(72, (ctx, r) => drawStandard(ctx, r, { x: 15, y: 72, height: 38, kind: 'flag', cloth: CLOTH.red, trim: CLOTH.mustard, emblem: 'band', torn: 0.8, snapped: true }));
  put(77, (ctx, r) => drawStandard(ctx, r, { x: 112, y: 77, height: 58, kind: 'hanging', cloth: CLOTH.mustard, trim: CLOTH.black, emblem: 'cross', torn: 0.9, lean: 0.12 }));
  put(82, (ctx) => drawWheel(ctx, { x: 86, y: 82, r: 11, pose: 'upright', tilt: 0.14, missing: [1, 4], gap: [2.2, 2.8] }));
  put(88, (ctx) => drawLadder(ctx, { x: 24, y: 90, length: 40, width: 11, angle: -0.95, rungs: 6, broken: true, hooks: true }));
  put(84, (ctx, r) => drawShield(ctx, r, { x: 62, y: 84, r: 8, kind: 'kite', pose: 'flat', turn: -0.6, field: CLOTH.blue, charge: CLOTH.white, device: 'bend', broken: true }));
  put(94, (ctx) => drawSword(ctx, { x: 70, y: 94, blade: 15, lean: 1.3, lying: true }));
  put(94, (ctx) => drawBow(ctx, { x: 46, y: 94, length: 22, angle: -0.1, snapped: true }));
  put(88, (ctx) => drawHelm(ctx, { x: 76, y: 89, kind: 'cone' }));
  put(94, (ctx) => drawAxe(ctx, { x: 96, y: 94, length: 18, lean: 1.3, lying: true }));
  put(92, (ctx) => drawArrow(ctx, { x: 102, y: 87, length: 15, lean: -1.2, lying: true }));
}

const BUILDERS = [standing, volleys, wreck, graves, debris];

/** The aftermath of a battle: planted spears and banners, shields and helmets, arrows, siege wrecks and graves. */
export default landmark({
  id: 'landmark.battlefield',
  name: 'Battlefield',
  size: SIZE,
  base: BASE,
  order: 160,
  tags: ['battlefield', 'battle', 'war', 'warfare', 'spears', 'banners', 'shields', 'fallen', 'siege', 'landmark'],
  placement: 'land',
  builders: BUILDERS,
  variants: BUILDERS.length,
});
