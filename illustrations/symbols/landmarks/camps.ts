import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { addAntlerPost } from '../../parts/settle-antler-post';
import { addBedroll, addPack, addSack } from '../../parts/settle-baggage';
import { addPavilion, addTent } from '../../parts/settle-camp';
import { addCampGround } from '../../parts/settle-camp-ground';
import { addCookfire } from '../../parts/settle-cookfire';
import { addCoveredWagon } from '../../parts/settle-covered-wagon';
import { createStage } from '../../parts/settle-geom';
import type { Stage } from '../../parts/settle-geom';
import { addLeanTo } from '../../parts/settle-leanto';
import { addPeltRack } from '../../parts/settle-pelt-rack';
import { addBanner, addBarrel, addBush, addCrate, addPalisade, addRocks, addTree, addTufts } from '../../parts/settle-props';
import { addLogPile } from '../../parts/settle-shore';
import { addStump } from '../../parts/settle-stump';
import { addWeaponRack } from '../../parts/settle-weapon-rack';

type Builder = (st: Stage) => void;

const CANVAS = '#d9ccaa';
const PINE_CANVAS = '#7f9158';
const LEATHER = '#8a5a3a';
const RED = '#a8433a';
const BLUE = '#46688a';
const PAVILION = '#efe6d2';
const HUNTER_EARTH = '#94805a';
const AUTUMN = '#d39a3c';

/** Grass tufts at chosen spots: scattered ones would sprout on the tents. */
function tuftsAt(st: Stage, spots: readonly Vec2[]): void {
  for (const [u, v] of spots) addTufts(st, u, v, 1, 0);
}

/** A traveller's camp: one canvas tent, a pot over the fire, log seats, a bedroll and a pack. */
const travellers: Builder = (st) => {
  addCampGround(st, 0, 0, 34, { stretch: [1.15, 0.95] });
  addTree(st, 12, 32, { w: 28, h: 38 });
  addTent(st, 8, -17, { a: 24, b: 18, h: 17, color: CANVAS, trim: LEATHER, ridge: 'u' });
  addCookfire(st, -12, -4, { size: 1.35, rig: 'tripod', smoke: 'steam' });
  addLogPile(st, { u: -24, v: -8, len: 8, dir: 'v', layers: 1, r: 1.8 });
  addLogPile(st, { u: -14, v: -18, len: 8, dir: 'u', layers: 1, r: 1.8 });
  addBedroll(st, -14, 20, { dir: 'u', len: 12, width: 5.4 });
  addPack(st, -18, 12, 1.25);
  addRocks(st, 16, -30, 3, 3);
  addBush(st, 14, -34, 5);
  tuftsAt(st, [[-20, -23], [-30, -13], [-33, 8], [4, -31], [-2, -26]]);
};

/** An army camp: a commander's pavilion, rows of tents, a banner, a weapon rack and a stockade behind. */
const armyCamp: Builder = (st) => {
  addCampGround(st, 2, 2, 36, { stretch: [1.2, 1.05] });
  addPalisade(st, [42, -10], [42, 24], { h: 10 });
  addBanner(st, -2, 26, 27, RED);
  addPavilion(st, 8, 6, { s: 16, wallH: 6, roofH: 11, color: PAVILION, trim: RED, flag: RED });
  addTent(st, 20, -14, { a: 18, b: 14, h: 12, color: CANVAS, trim: RED, ridge: 'u' });
  addTent(st, -30, 6, { a: 18, b: 14, h: 12, color: CANVAS, trim: RED, ridge: 'v' });
  addWeaponRack(st, 4, -38, { len: 16, spears: 3, shields: [RED, BLUE], pennant: RED });
  addCookfire(st, -10, -8, { size: 1.15, rig: 'tripod', smoke: 'steam' });
  addBarrel(st, -25, -5, 2.4, 4.8);
  addBarrel(st, -29, -2, 2.4, 4.8);
  addCrate(st, -27, -10, 5, 4.4, 4.4);
  addCrate(st, -26, -9, 3.4, 3, 3, undefined, 4.4);
  addLogPile(st, { u: -2, v: -14, len: 8, dir: 'u', layers: 1, r: 1.6 });
  tuftsAt(st, [[-16, -22], [-34, -6]]);
};

/** A hunters' camp: a lean-to of hides, a roast on the spit, a rack of pelts, a trophy post and a woodpile. */
const huntersCamp: Builder = (st) => {
  addCampGround(st, 2, 2, 31, { stretch: [1.1, 1], color: HUNTER_EARTH });
  addTree(st, 16, 38, { kind: 'pine', w: 16, h: 34 });
  addTree(st, 40, 8, { kind: 'pine', w: 15, h: 30 });
  addTree(st, 34, 20, { kind: 'pine', w: 13, h: 24 });
  addLeanTo(st, 6, -8, { a: 18, b: 20, h: 13.5, h0: 8 });
  addCookfire(st, -10, 2, { size: 1.2, rig: 'spit' });
  addPeltRack(st, -14, 14, { len: 16, dir: 'v', h: 10 });
  addAntlerPost(st, -4, -16, 8);
  addStump(st, -18, -8, { r: 2.6, h: 3.2, axe: true });
  addLogPile(st, { u: 28, v: -14, len: 9, dir: 'v', layers: 3, r: 1.6 });
  tuftsAt(st, [[-22, -16], [10, -26], [-26, 4]]);
};

/** A merchants' camp: a canvas wagon, a striped pavilion, a fire and the stock piled up around them. */
const wagonCamp: Builder = (st) => {
  addCampGround(st, 0, 0, 33, { stretch: [1.2, 0.95] });
  addTree(st, 14, 34, { w: 26, h: 36, leaf: AUTUMN });
  addCoveredWagon(st, 8, -6, { len: 26, width: 12, tongue: 8 });
  addPavilion(st, -32, 14, { s: 14, wallH: 5.5, roofH: 10, color: PAVILION, trim: BLUE, flag: BLUE });
  addCookfire(st, -22, -6, { size: 1.15, rig: 'tripod', smoke: 'steam' });
  addBarrel(st, 36, -4, 2.3, 4.6);
  addBarrel(st, 33, -10, 2.3, 4.6);
  addCrate(st, 8, -19, 5, 4.4, 4.4);
  addCrate(st, 8.5, -18.5, 3.4, 3, 3, undefined, 4.4);
  addSack(st, 26, -16, '#d4c08c', 1.2);
  addSack(st, 29, -18, '#c9b078', 1.1);
  tuftsAt(st, [[-6, -24], [-28, -14], [6, -28]]);
};

/** Among the pines: a small tent, a stack of firewood, a stump with an axe and a long plume of smoke. */
const pineWoods: Builder = (st) => {
  addCampGround(st, 0, 0, 28);
  addTree(st, -6, 28, { kind: 'pine', w: 14, h: 30 });
  addTree(st, 24, 28, { kind: 'pine', w: 15, h: 32 });
  addTree(st, 30, -22, { kind: 'pine', w: 13, h: 27 });
  addTent(st, 2, 0, { a: 22, b: 17, h: 16, color: PINE_CANVAS, trim: LEATHER, ridge: 'v' });
  addCookfire(st, 10, -16, { size: 1.35, smoke: 'plume' });
  addLogPile(st, { u: -8, v: 6, len: 10, dir: 'v', layers: 3, r: 1.7 });
  addStump(st, -14, -8, { r: 2.6, h: 3.2, axe: true });
  tuftsAt(st, [[-4, -22], [20, -22], [-20, 2]]);
};

const BUILDERS: Builder[] = [travellers, armyCamp, huntersCamp, wagonCamp, pineWoods];
const BASE = [0.7, 0.7, 0.7, 0.7, 0.7];
const SHIFT = [-5, 0, 0, 0, -4];

/** Camps: tents, fires and the things people leave around them. */
export default defineSymbol({
  id: 'landmark.camp',
  name: 'Camp',
  category: 'landmarks',
  size: [112, 92],
  anchor: [0.5, 0.7],
  order: 110,
  tags: ['camp', 'campsite', 'campfire', 'tent', 'tents', 'bivouac', 'army', 'travellers', 'hunters', 'landmark'],
  placement: 'land',
  variants: 5,
  draw(d) {
    const { ctx, w, h, rand, variant } = d;
    const i = variant % BUILDERS.length;
    const stage = createStage(ctx, rand, w / 2 + SHIFT[i]!, h * BASE[i]!);
    BUILDERS[i]!(stage);
    stage.scene.render(ctx);
  },
});
