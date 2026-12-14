import { defineSymbol } from '../../kit/define';
import type { Vec2 } from '../../kit/types';
import { ROOF, WALL } from '../../parts/building';
import { addBox } from '../../parts/settle-castle';
import { addCottage, addFishBasket, addLanternPost, addNetHeap, addPots, addWalkway } from '../../parts/settle-fishing';
import { STONE, createStage } from '../../parts/settle-geom';
import type { Stage } from '../../parts/settle-geom';
import { addBoat, addPier, addSea } from '../../parts/settle-harbor';
import { addRoundHut } from '../../parts/settle-hut';
import { addBarrel, addCrate, addDirt, addRocks, addStall, addTree, addTufts } from '../../parts/settle-props';
import { addSmoke } from '../../parts/settle-ruin';
import { addLogPile, addPalm, addRack, addStilts } from '../../parts/settle-shore';
import { raised } from '../../parts/settle-town';
import { addUpturnedHull } from '../../parts/settle-upturned-hull';
import { addTimberBox } from '../../parts/settle-wood';

type Builder = (st: Stage) => void;

const SAND = '#d0bc8e';
const EARTH = '#a8926b';
const CANVAS = '#e8dcb8';
const BLUE = '#4d6fa0';
const DECK = 3.4;
const PIER_DECK = 3.2;
const NORTH_SEA = { deep: '#27607f', mid: '#33789b', shallow: '#78b9c4' };
const LAGOON_SEA = { mid: '#48a0bb', shallow: '#8fd3d6' };

const COVE: Vec2[] = [[-8, 3], [20, 1.5], [46, 0], [64, -4], [74, -16], [68, -30], [46, -38], [20, -38], [-2, -30], [-10, -14]];
const LAGOON: Vec2[] = [[-14, 2], [26, 3], [58, 2], [74, -4], [76, -22], [60, -38], [28, -44], [-8, -38], [-20, -20]];
const BEACH: Vec2[] = [[2, -10], [1.5, 22], [0, 44], [-4, 58], [-20, 62], [-34, 54], [-38, 30], [-34, 4], [-20, -8]];
const COAST: Vec2[] = [[-6, 2], [24, 1.5], [56, 1.5], [78, -2], [84, -14], [78, -28], [56, -38], [24, -40], [-2, -32], [-10, -14]];
const FJORD: Vec2[] = [[2, -8], [1.5, 20], [0, 42], [-6, 56], [-22, 60], [-36, 52], [-40, 28], [-36, 2], [-22, -10]];

/** A cove with a short jetty: rowing boats and a moored sailing boat, fish drying on racks and smoking chimneys. */
const bayHamlet: Builder = (st) => {
  addSea(st, COVE, { shore: { from: 0, count: 5 } });
  addDirt(st, 30, 6, 46, 8, SAND, 0.9);
  addDirt(st, 30, 23, 46, 12, EARTH, 0.45);
  addRack(st, { u: 2, v: 9, len: 15, hang: 'fish' });
  addRack(st, { u: 52, v: 9, len: 12, hang: 'net' });
  addCottage(st, -2, 19, 11, 9, { wallH: 7, roofH: 7.4, wall: WALL.timber, roof: ROOF.thatch, chimney: true });
  addCottage(st, 18, 23, 10, 10, { wallH: 6.6, roofH: 7.6, wall: WALL.plaster, roof: ROOF.thatch, hip: true });
  addCottage(st, 40, 20, 12, 9, { wallH: 7, roofH: 7, wall: WALL.white, roof: ROOF.thatch, chimney: true, ridge: 'y' });
  addPier(st, { u: 30, v: 2, len: 22, w: 4.4, lantern: true });
  addBoat(st, { u: 40, v: -10, dir: 'v', len: 14, beam: 4.8, bow: -1, hull: '#6f4f33', mast: { h: 14, sail: CANVAS, kind: 'lateen' } });
  addBoat(st, { u: 24, v: -7, dir: 'v', len: 9, beam: 3.6, bow: -1, hull: '#8a6a45', oars: 2 });
  addUpturnedHull(st, 9, 5, { len: 11, beam: 4.6, h: 3.2, hull: '#7c5a3c' });
  addNetHeap(st, 40, 7, 2.8);
  addFishBasket(st, 26, 6);
  addBarrel(st, 24, 8, 1.7, 3.4);
  addBarrel(st, 26.5, 9, 1.7, 3.4);
  addTree(st, 66, 30, { w: 14, h: 19 });
  addTree(st, -10, 26, { kind: 'pine', w: 13, h: 22 });
  addTufts(st, 30, 34, 4, 22);
};

/** Thatched stilt huts in a shallow lagoon, joined by plank walkways, with canoes and nets between them. */
const stiltVillage: Builder = (st) => {
  addSea(st, LAGOON, { shore: { from: 0, count: 5 }, colors: LAGOON_SEA });
  addDirt(st, 24, 9, 42, 8, SAND, 0.9);
  addDirt(st, 24, 22, 40, 10, EARTH, 0.35);
  addWalkway(st, { u: 7.4, v: -9, len: 12.5, dir: 'v', base: 'water' });
  addWalkway(st, { u: 14, v: -14.4, len: 14, dir: 'u', base: 'water' });
  addWalkway(st, { u: 38, v: -14.4, len: 14, dir: 'u', base: 'water' });
  addWalkway(st, { u: 31.4, v: -29, len: 11, dir: 'v', base: 'water' });
  const houses: [number, number, number, number, boolean, 'x' | 'y'][] = [[4, -18, 10, 9, false, 'x'], [28, -18, 10, 9, false, 'y'], [28, -38, 10, 9, true, 'x'], [52, -18, 10, 9, true, 'x']];
  for (const [u, v, a, b, hip, ridge] of houses) {
    addStilts(st, { u, v, a, b, h: DECK, base: 'water' });
    addCottage(raised(st, DECK), u, v, a, b, { wallH: 6.4, roofH: 7.4, wall: WALL.timber, roof: ROOF.thatch, chimney: !hip, hip, ridge });
  }
  addBoat(st, { u: 18, v: -30, dir: 'u', len: 8, beam: 2.4, sheer: 1, hull: '#8a6a45' });
  addBoat(st, { u: 50, v: -36, dir: 'v', len: 10, beam: 2.8, sheer: 1.4, bow: -1, hull: '#7c5a3c', mast: { h: 9, sail: CANVAS, kind: 'lateen' } });
  addRack(st, { u: 44, v: -30, len: 8, dir: 'u', hang: 'net' });
  addCottage(st, 14, 14, 10, 9, { wallH: 6, roofH: 7, wall: WALL.plaster, roof: ROOF.thatch, chimney: true });
  addPalm(st, -4, 12, { h: 17 });
  addPalm(st, 44, 14, { h: 19, lean: 3 });
  addNetHeap(st, 6, 4, 2.6);
  addFishBasket(st, 26, 6);
  addTufts(st, 30, 20, 4, 22);
};

/** A beach village: round thatched huts with their doors to the sea, hulls turned over on the sand and long drying racks. */
const beachVillage: Builder = (st) => {
  addSea(st, BEACH, { shore: { from: 0, count: 4 } });
  addDirt(st, 14, 24, 17, 36, SAND, 0.9);
  addDirt(st, 40, 28, 20, 32, EARTH, 0.4);
  addUpturnedHull(st, 12, 6, { len: 12, beam: 4.8, h: 3.4, hull: '#6f4f33' });
  addUpturnedHull(st, 10, 40, { len: 11, beam: 4.6, h: 3.2, hull: '#8a6a45' });
  addBoat(st, { u: -12, v: 14, dir: 'v', len: 13, beam: 4.6, bow: 1, hull: '#6f4f33', mast: { h: 13, sail: CANVAS, kind: 'lateen' } });
  addRack(st, { u: 24, v: -2, len: 20, dir: 'v', hang: 'fish' });
  addRack(st, { u: 26, v: 28, len: 12, dir: 'v', hang: 'net' });
  addRoundHut(st, 38, 8, { r: 4.8, h: 5.6, wall: '#d6bf92', smoke: true });
  addRoundHut(st, 36, 24, { r: 5.4, h: 6, wall: '#c9a67a' });
  addRoundHut(st, 40, 40, { r: 4.8, h: 5.6, wall: '#e0cfa4', smoke: true });
  addTimberBox(st, { u: 44, v: 52, a: 12, b: 14, h: 8, wood: '#8a6a45', planks: 'vertical', roof: { kind: 'gable', color: ROOF.thatch, h: 8.5, ridge: 'v', over: 1.4 }, door: { face: 'u', w: 8, h: 6.4, at: 0.5 } });
  addNetHeap(st, 30, 16, 2.8);
  addFishBasket(st, 29, 4);
  addFishBasket(st, 29, 6.6, 2);
  addPots(st, 30, 38, 3);
  addBarrel(st, 31, 46, 1.7, 3.4);
  addBarrel(st, 33, 47.5, 1.7, 3.4);
  addPalm(st, 54, 20, { h: 19, lean: 3 });
  addPalm(st, 58, 46, { h: 18, lean: -3 });
  addTufts(st, 54, 32, 4, 18);
};

/** A small wooden harbour: a comb of jetties with moored boats, a lantern, crates, a net-mender's hut and a fish stall. */
const pierVillage: Builder = (st) => {
  addSea(st, COAST, { shore: { from: 0, count: 5 } });
  addDirt(st, 36, 6, 50, 8, SAND, 0.9);
  addDirt(st, 36, 22, 50, 12, EARTH, 0.45);
  addPier(st, { u: 10, v: 2, len: 16, w: 4.4 });
  addPier(st, { u: 34, v: 2, len: 24, w: 4.8, lantern: true });
  addPier(st, { u: 60, v: 2, len: 14, w: 4.4 });
  addBoat(st, { u: 22, v: -10, dir: 'v', len: 13, beam: 4.6, bow: -1, hull: '#6f4f33', mast: { h: 13, sail: CANVAS, stripe: BLUE, kind: 'lateen' } });
  addBoat(st, { u: 48, v: -12, dir: 'v', len: 9, beam: 3.6, bow: -1, hull: '#8a6a45', oars: 2 });
  addBoat(st, { u: 54, v: -9, dir: 'v', len: 10, beam: 4, bow: -1, hull: '#7c5a3c', cargo: 'fish' });
  addBoat(st, { u: 70, v: -8, dir: 'v', len: 9, beam: 3.6, bow: -1, hull: '#9a6f45', oars: 2 });
  addCrate(st, 35, -6, 3.4, 3, 3, '#c9a06a', PIER_DECK);
  addCrate(st, 37, -7, 3, 3, 2.6, '#b8904f', PIER_DECK);
  addBarrel(raised(st, PIER_DECK), 11.5, -3, 1.7, 3.4);
  addTimberBox(st, { u: 8, v: 16, a: 12, b: 10, h: 7, wood: '#8a6a45', planks: 'vertical', roof: { kind: 'gable', color: ROOF.thatch, h: 8, ridge: 'u', over: 1.4 }, door: { face: 'v', w: 4.4, h: 5.6, at: 0.4 }, windows: 1 });
  addSmoke(st, 12, 20, 12, 4, 2.6);
  addRack(st, { u: -2, v: 10, len: 12, dir: 'u', hang: 'net' });
  addCottage(st, 30, 20, 11, 9, { wallH: 7, roofH: 7.4, wall: WALL.plaster, roof: ROOF.thatch, chimney: true });
  addCottage(st, 52, 22, 10, 9, { wallH: 7, roofH: 7, wall: WALL.timber, roof: ROOF.thatch, hip: true });
  addStall(st, 48, 8, BLUE, '#cfd6cc');
  addLanternPost(st, 29, 6, 11);
  addTree(st, 74, 24, { w: 14, h: 19 });
};

/** A northern fjord hamlet: low stone huts, a smoking rack for cod and a longship at anchor. */
const northHamlet: Builder = (st) => {
  addSea(st, FJORD, { shore: { from: 0, count: 4 }, colors: NORTH_SEA });
  addDirt(st, 14, 24, 17, 36, '#b9ae92', 0.8);
  addDirt(st, 36, 26, 22, 30, '#8f8a78', 0.4);
  addBoat(st, { u: -14, v: 22, dir: 'v', len: 22, beam: 6.4, bow: 1, hull: '#5b4630', trim: '#d9c28a', sheer: 4.2, prow: 'dragon', mast: { h: 18, sail: '#e8dcb8', stripe: '#b2503a', kind: 'furled' }, shields: ['#b2503a', '#4d6fa0', '#d9a441', '#b2503a'] });
  addRack(st, { u: 18, v: 8, len: 16, dir: 'v', hang: 'fish', h: 8 });
  addBox(st, { u: 34, v: 0, a: 9, b: 16, h: 6, stone: STONE.gray, plain: true, row: 3.4, roof: { kind: 'gable', color: '#6d7f46', h: 6, ridge: 'v', over: 1.2 }, gate: { face: 'u', w: 3.6, h: 4.4 } });
  addBox(st, { u: 38, v: 24, a: 9, b: 8, h: 5.4, stone: STONE.gray, plain: true, row: 3.4, roof: { kind: 'gable', color: '#6b5a45', h: 5.6, ridge: 'u', over: 1.2 }, gate: { face: 'v', w: 3.2, h: 4 } });
  addBox(st, { u: 34, v: 38, a: 8, b: 8, h: 5.4, stone: STONE.gray, plain: true, row: 3.4, roof: { kind: 'pyramid', color: '#6d7f46', h: 6, over: 1.2 }, gate: { face: 'u', w: 3.2, h: 4 } });
  addSmoke(st, 38, 42, 11, 4, 2.8);
  addLogPile(st, { u: 30, v: 20, len: 7, dir: 'v', layers: 3 });
  addRocks(st, 12, 52, 4, 6);
  addTree(st, 56, 12, { kind: 'pine', w: 14, h: 26 });
  addTree(st, 58, 30, { kind: 'pine', w: 13, h: 23 });
  addTree(st, 52, 48, { kind: 'pine', w: 14, h: 25 });
};

const BUILDERS: Builder[] = [bayHamlet, stiltVillage, beachVillage, pierVillage, northHamlet];
const BASE = [0.78, 0.8, 0.8, 0.8, 0.8];
const SHIFT = [-26, -20, 10, -28, 14];

/** Fishing villages: thatched cottages with boats, nets and fish drying in the sun. */
export default defineSymbol({
  id: 'settlement.fishing-village',
  name: 'Fishing Village',
  category: 'settlements',
  size: [150, 112],
  anchor: [0.5, 0.66],
  order: 24,
  tags: ['settlement', 'fishing', 'fisher', 'village', 'boats', 'nets', 'harbor', 'harbour', 'coast', 'hamlet'],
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
