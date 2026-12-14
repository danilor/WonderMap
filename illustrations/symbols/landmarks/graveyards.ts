import { addGround, addRuinWall, ringPoints } from '../../parts/settle-castle';
import type { RuinWallOpts } from '../../parts/settle-castle';
import type { Stage } from '../../parts/settle-geom';
import { addObelisk, landmark } from '../../parts/settle-land';
import { addBush, addPath, addRocks, addTufts } from '../../parts/settle-props';
import { raised } from '../../parts/settle-town';
import { addChapel } from '../../parts/grave-chapel';
import { addWeepingAngel } from '../../parts/grave-angel';
import { addHeadstone } from '../../parts/grave-headstone';
import type { HeadstoneKind } from '../../parts/grave-headstone';
import { addIronFence } from '../../parts/grave-iron-fence';
import { addGraveLantern } from '../../parts/grave-lantern';
import { addGraveMound } from '../../parts/grave-mound';
import { addMausoleum } from '../../parts/grave-mausoleum';
import { addTomb } from '../../parts/grave-tomb';
import { addWoodCross } from '../../parts/grave-wood-cross';
import { addHill } from '../../parts/ground-hill';
import { addMist } from '../../parts/ground-mist';
import { addCypress } from '../../parts/tree-cypress';
import { addGnarledTree } from '../../parts/tree-gnarled';

const TURF = '#7f8f50';
const BOG_TURF = '#6c7c4a';
const GRAVEL = '#b9ab8c';
const WALL_STONE = '#a8a292';
const OLD_STONE = '#8f8b80';
const DARK_SHRUB = '#4a6a47';
const WEED = '#68863f';
const STONE_HEIGHT = 9;
const WALL_HEIGHT = 6.5;
/** A grave lies along u with its cross at the +u end, so its centre is this far behind the cross. */
const MOUND_SHIFT = 4;
const MOUND_LENGTH = 8.4;
const MOUND_WIDTH = 4;
const MOUND_HEIGHT = 2.6;
/** A low churchyard wall that is only slightly worn at the top. */
const WALL: Omit<RuinWallOpts, 'p' | 'q'> = { t: 2.2, h: WALL_HEIGHT, stone: WALL_STONE, broken: 0.12, moss: true, ends: [WALL_HEIGHT, WALL_HEIGHT] };

function pad(st: Stage, R: number, color = TURF, alpha = 0.55, cu = 0, cv = 0): void {
  addGround(st, ringPoints(cu, cv, R, 9, st.rand.range(0, 1)), color, alpha);
}

interface StoneField {
  /** Corner of the lattice, the number of stones along u and v and the spacing between them. */
  u: number;
  v: number;
  nu: number;
  nv: number;
  du: number;
  dv: number;
  h?: number;
  kinds?: readonly HeadstoneKind[];
  /** Random offset of each stone in grid units and the largest tilt in radians. */
  jitter?: number;
  lean?: number;
  stone?: string;
  /** Chance of a mossy stone. */
  moss?: number;
  skip?: (i: number, j: number) => boolean;
}

/** Headstones on a loose lattice: neat when `jitter` and `lean` are small, crooked when they are large. */
function stoneField(st: Stage, f: StoneField): void {
  const { rand } = st;
  const kinds = f.kinds ?? ['arch'];
  const jit = f.jitter ?? 0.6;
  const lean = f.lean ?? 0.05;
  for (let i = 0; i < f.nu; i++) {
    for (let j = 0; j < f.nv; j++) {
      if (f.skip?.(i, j)) continue;
      addHeadstone(st, f.u + i * f.du + rand.range(-jit, jit), f.v + j * f.dv + rand.range(-jit, jit), {
        kind: rand.pick(kinds),
        h: (f.h ?? STONE_HEIGHT) * rand.range(0.88, 1.12),
        lean: rand.range(-lean, lean),
        moss: rand.chance(f.moss ?? 0),
        ...(f.stone ? { stone: f.stone } : {}),
      });
    }
  }
}

/* ------------------------------------------------------------------------------------ */
/* Variants                                                                              */
/* ------------------------------------------------------------------------------------ */

function churchyard(st: Stage): void {
  pad(st, 29);
  addPath(st, [[-23, 12.5], [-3, 12.5]], 4.2, GRAVEL, 0.9);
  addRuinWall(st, { ...WALL, p: [-22, 22], q: [22, 22] });
  addRuinWall(st, { ...WALL, p: [22, -22], q: [22, 22] });
  addIronFence(st, [-22, -22], [-22, 22], { gate: [32.3, 36.7], arch: true });
  addIronFence(st, [-22, -22], [22, -22]);
  addChapel(st, -2, 7, { stone: '#aaa493' });
  addGnarledTree(st, -16, 18, { h: 30, w: 19 });
  addBush(st, -5, 8, 3.4, DARK_SHRUB);
  addBush(st, -5, 17, 3.4, DARK_SHRUB);
  stoneField(st, { u: -17, v: -17, nu: 5, nv: 3, du: 7.6, dv: 7.2, kinds: ['arch', 'arch', 'peak', 'square', 'cross'], moss: 0.15 });
  addTufts(st, 0, -4, 6, 16, WEED, 3.4);
}

function mausoleum(st: Stage): void {
  pad(st, 29);
  addMausoleum(st, -4, 3, { a: 13, b: 16 });
  addObelisk(st, -6, 22, { a: 4.4, h: 20 });
  addObelisk(st, 20, 0, { a: 4.4, h: 20 });
  addCypress(st, 8, 22, { h: 38 });
  addCypress(st, 22, 12, { h: 34 });
  addIronFence(st, [-20, -18], [-20, 20], { gate: [24.8, 29.2], arch: true });
  addIronFence(st, [-20, -18], [20, -18]);
  addPath(st, [[-23, 11], [-5.5, 11]], 4.2, GRAVEL, 0.9);
  stoneField(st, { u: -15, v: -14, nu: 4, nv: 2, du: 8, dv: 7.5, kinds: ['arch', 'cross', 'peak'], moss: 0.2 });
  addTufts(st, 0, -6, 5, 16, WEED, 3.4);
}

/** Crooked stones of the overgrown cemetery: position, kind and tilt. */
const OLD_STONES: readonly (readonly [number, number, HeadstoneKind, number])[] = [
  [-20, 6, 'arch', 0.28],
  [-13, 12, 'cross', -0.3],
  [-5, 15, 'broken', 0.2],
  [-14, -1, 'celtic', -0.22],
  [-7, 6, 'arch', 0.3],
  [3, 10, 'peak', -0.25],
  [7, 1, 'cross', 0.28],
  [-1, -1, 'arch', -0.18],
  [-17, -12, 'arch', 0.22],
  [-9, -15, 'broken', -0.3],
  [16, -1, 'peak', -0.2],
  [-23, -6, 'cross', 0.25],
  [-12, 18, 'arch', -0.25],
];

function overgrown(st: Stage): void {
  pad(st, 29, BOG_TURF, 0.6);
  addGnarledTree(st, -16, 18, { h: 34, w: 22 });
  addGnarledTree(st, 17, 8, { h: 27, w: 18 });
  for (const [u, v, kind, lean] of OLD_STONES) {
    addHeadstone(st, u, v, { kind, lean, h: STONE_HEIGHT * st.rand.range(0.9, 1.15), stone: OLD_STONE, moss: st.rand.chance(0.6) });
  }
  addTomb(st, 5, -11, { stone: OLD_STONE, a: 10, b: 5 });
  addGraveLantern(st, -5, -2);
  addBush(st, 12, -17, 3.8, DARK_SHRUB);
  addBush(st, -21, -3, 3.6, DARK_SHRUB);
  addMist(st, 0, 12, { a: 26, b: 3, puffs: 9, size: 14, alpha: 0.38 });
  addMist(st, -2, -1, { a: 28, b: 4, puffs: 10, size: 14, alpha: 0.42 });
  addMist(st, 2, -15, { a: 24, b: 3, puffs: 8, size: 13, alpha: 0.38 });
  addTufts(st, 0, 0, 8, 22, WEED, 3.6);
  addRocks(st, 22, -12, 3, 3, OLD_STONE);
}

/** Crosses on the knoll as offsets from its centre, with their tilt. Each grave lies along u, with its cross at the +u end. */
const CROSSES = [[-6, 9.5, -0.08], [7.5, 8.5, 0.07], [-10, 0.5, 0.06], [3, -0.5, -0.1], [15, 1, 0.1], [-4, -9, -0.06], [10, -9.5, 0.08]] as const;

function hillside(st: Stage): void {
  pad(st, 30, TURF, 0.45);
  const rise = addHill(st, 0, 0, { r: 22, h: 10, color: '#98ad62', tufts: 8 });
  const on = (du: number, dv: number): Stage => raised(st, rise(du, dv));
  addGnarledTree(on(0, 14), 0, 14, { h: 30, w: 19 });
  CROSSES.forEach(([du, dv, lean], i) => {
    const mu = du - MOUND_SHIFT;
    addGraveMound(on(mu, dv), mu, dv, { len: MOUND_LENGTH, wid: MOUND_WIDTH, h: MOUND_HEIGHT, angle: 0, ...(i % 2 ? { turf: TURF } : {}) });
    addWoodCross(on(du, dv), du, dv, { h: 10, lean });
  });
  addRocks(st, -23, 6, 3, 4);
  addRocks(st, 22, -12, 2, 3);
  addTufts(st, 0, -20, 8, 14, WEED, 3.6);
}

function angel(st: Stage): void {
  pad(st, 29, '#76865a', 0.55);
  addGround(st, ringPoints(0, 0, 11, 12, st.rand.range(0, 1)), GRAVEL, 0.85);
  addCypress(st, -16, 17, { h: 38 });
  addCypress(st, 3, 22, { h: 34 });
  addCypress(st, 19, 10, { h: 37 });
  addCypress(st, -23, 2, { h: 30 });
  addWeepingAngel(st, 0, 0);
  addIronFence(st, [-17, -21], [21, -21], { gate: [17, 21.4], arch: true });
  stoneField(st, { u: -18, v: -16, nu: 3, nv: 3, du: 8, dv: 8, kinds: ['arch', 'peak', 'cross'], skip: (i, j) => i === 1 && j === 1 });
  addTufts(st, 0, -8, 6, 16, WEED, 3.4);
}

export default landmark({
  id: 'landmark.graveyard',
  name: 'Graveyard',
  size: [120, 96],
  base: 0.7,
  order: 120,
  tags: ['graveyard', 'cemetery', 'churchyard', 'graves', 'tombs', 'crypt', 'burial', 'undead', 'landmark'],
  builders: [churchyard, mausoleum, overgrown, hillside, angel],
});
