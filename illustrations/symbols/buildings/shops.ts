import { darken } from '../../kit/colors';
import { addVolume, compose } from '../../parts/town-civic';
import type { RoofMat, RoofSpec, Site, WallSpec } from '../../parts/town-civic';
import { buildingSymbol, dormerRow, front, gableWindow } from '../../parts/town-civic-house';
import { awning, doorX, facade, hanging, levels, stoop } from '../../parts/town-civic-parts';
import type { WinOpts } from '../../parts/town-civic-parts';
import { dormers, frame } from '../../parts/town-civic-plan';
import type { Frame, PlanVolume } from '../../parts/town-civic-plan';
import { barrel, barrelStack, bed, bench, cart, crate, dirt, fenceRun, hay, lampPost, sacks, shrub, signPost, trough, woodpile } from '../../parts/town-civic-props';
import type { BedOpts } from '../../parts/town-civic-props';
import { anvil, coalPile, counter, displayWindow, forgeBay, glasshouse, ovenDome, toolRack } from '../../parts/town-civic-shop';
import type { Good } from '../../parts/town-civic-shop';

const roof = (mat: RoofMat, color: string, rise: number, kind: RoofSpec['kind'] = 'gable', o: Pick<RoofSpec, 'over' | 'rake'> = {}): Omit<RoofSpec, 'ridge'> => ({ kind, mat, color, rise, trim: darken(color, 0.45), ...o });

/** A counter with wares in front of the facade. */
function stall(site: Site, fr: Frame, x0: number, x1: number, goods: Good | readonly Good[], y0 = -9): void {
  const b = fr.box(x0, x1, y0, y0 + 5);
  counter(site, b.u, b.v, b.a, b.b, goods);
}

function yard(site: Site, fr: Frame, x0: number, x1: number, y0: number, y1: number): void {
  const b = fr.box(x0, x1, y0, y1);
  dirt(site, b.u, b.v, b.a, b.b, '#6f5c42', 0.5);
}

function logs(site: Site, fr: Frame, x0: number, x1: number, y0: number, y1: number, h = 7): void {
  const b = fr.box(x0, x1, y0, y1);
  woodpile(site, b.u, b.v, b.a, b.b, h);
}

function plot(site: Site, fr: Frame, x0: number, x1: number, y0: number, y1: number, o: BedOpts): void {
  const b = fr.box(x0, x1, y0, y1);
  bed(site, b.u, b.v, b.a, b.b, o);
}

function smithyStone(site: Site): void {
  const fr = frame('right', 64);
  const wall: WallSpec = { kind: 'stone', color: '#a29d92', trim: '#cfc9b9', quoins: true, bay: 8 };
  const main: PlanVolume = {
    x: [0, 64],
    y: [0, 40],
    h: 26,
    wall,
    roof: roof('slate', '#7d8591', 18),
    front: front({ bay: 13, storeys: 1, col: 4, cell: (_r, c) => (c < 3 ? null : c === 4 ? 'door' : { glow: 0.2, mullion: 'cross' }), door: { w: 11, h: 19, color: '#4a3524', studs: true }, sign: { icon: 'horseshoe', board: 'round', color: '#d8cdb0', dx: -12 }, paint: (f) => forgeBay(f, 3, 36, 19) }),
    end: compose({ paint: (f) => toolRack(f, 7, f.len - 7, 9) }, gableWindow(6, 7, { arch: 'round', glow: 0.1 })),
    chimneys: [{ x: 10, y: 17, w: 11, d: 11, kind: 'stone', color: '#605c54', up: 13, smoke: 7, sparks: true }],
  };
  yard(site, fr, -6, 66, -26, 0);
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 64, 0, 40), fr.orient, doorX(64, 13, 4), 11, 4, 2);
  anvil(site, ...fr.at(22, -11));
  barrel(site, ...fr.at(40, -9), { fill: '#4f7a92' });
  coalPile(site, ...fr.at(8, -9), 4.4);
  logs(site, fr, 68, 80, 4, 12, 6);
}

function smithyShed(site: Site): void {
  const fr = frame('right', 50);
  const wall: WallSpec = { kind: 'timber', color: '#dccca4', trim: '#4a3426', plinth: 4, plinthColor: '#8e897d', floors: [], pattern: 'cross', bay: 12 };
  const win: WinOpts = { shutters: '#6a4a36', glow: 0.25, mullion: 'cross' };
  const main: PlanVolume = {
    x: [0, 50],
    y: [0, 36],
    h: 24,
    wall,
    roof: roof('shingle', '#7a5a3c', 17),
    front: front({ bay: 12, storeys: 1, col: 'mid', base: 2, win, door: { w: 10, h: 18, color: '#5a3a25', studs: true }, sign: { icon: 'horseshoe', board: 'shield', color: '#cfc4a4', dx: -10, z: 26 }, lanterns: [9] }),
    end: compose(facade({ bay: 14, storeys: 1, win }), gableWindow(6, 7)),
    chimneys: [{ x: 6, y: 14, w: 10, d: 10, kind: 'stone', color: '#5d5a53', up: 12, smoke: 7, sparks: true }],
  };
  const forge: PlanVolume = {
    x: [-34, 0],
    y: [0, 30],
    h: 17,
    wall: { kind: 'planks', color: '#7b6040', trim: '#4a3426', plinth: 3, plinthColor: '#8e897d' },
    roof: { ...roof('plank', '#6e5a44', 6, 'shed', { over: 2 }), ridge: 'y' },
    front: { paint: (f) => forgeBay(f, 3, f.len - 3, 14) },
    end: { paint: (f) => toolRack(f, 5, f.len - 5, 8) },
  };
  yard(site, fr, -42, 28, -28, 0);
  addVolume(site, fr.volume(main));
  addVolume(site, fr.volume(forge));
  stoop(site, fr.box(0, 50, 0, 36), fr.orient, doorX(50, 12, 'mid'), 11, 4, 2);
  anvil(site, ...fr.at(-18, -11));
  barrel(site, ...fr.at(-5, -9), { fill: '#4f7a92' });
  coalPile(site, ...fr.at(-40, -4), 4);
  logs(site, fr, 54, 66, 4, 11);
}

function smithyBrick(site: Site): void {
  const fr = frame('left', 46);
  const wall: WallSpec = { kind: 'brick', color: '#9a5a46', trim: '#d8cdb4', quoins: true, plinth: 4, plinthColor: '#7f7b72', floors: [] };
  const main: PlanVolume = {
    x: [0, 46],
    y: [0, 56],
    h: 24,
    wall,
    roof: roof('slate', '#6d7684', 20),
    front: compose(front({ bay: 12, storeys: 1, col: 3, cell: (_r, c) => (c < 2 ? null : c === 3 ? 'door' : { glow: 0.2, mullion: 'cross' }), door: { w: 10, h: 18, color: '#2f2f38', studs: true }, sign: { icon: 'anvil', board: 'shield', color: '#2f3846', rim: '#c9a24a', dx: -16, z: 29 }, paint: (f) => forgeBay(f, 3, 22, 17) }), gableWindow(8, 9, { arch: 'round', glow: 0.2 })),
    end: facade({ bay: 14, storeys: 1, win: { glow: 0.2, mullion: 'cross' } }),
    chimneys: [{ x: 28, y: 30, w: 9, d: 9, kind: 'brick', color: '#7e4a3a', up: 16, smoke: 8, sparks: true }],
  };
  yard(site, fr, -8, 56, -26, 0);
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 46, 0, 56), fr.orient, doorX(46, 12, 3), 10, 4, 2);
  anvil(site, ...fr.at(14, -12));
  barrel(site, ...fr.at(26, -9), { fill: '#4f7a92' });
  logs(site, fr, 50, 58, 8, 22);
  coalPile(site, ...fr.at(4, -8), 4);
  trough(site, ...fr.at(36, -14), fr.axis('x'), 12);
}

function smithyThatch(site: Site): void {
  const fr = frame('right', 58);
  const wall: WallSpec = { kind: 'timber', color: '#bda178', trim: '#3f2d20', plinth: 4, plinthColor: '#8a857a', floors: [], pattern: 'posts', bay: 10 };
  const main: PlanVolume = {
    x: [0, 58],
    y: [0, 34],
    h: 20,
    wall,
    roof: roof('thatch', '#a98f55', 22, 'gable', { over: 5, rake: 4 }),
    front: { paint: (f) => forgeBay(f, 4, f.len - 14, 15) },
    end: compose(facade({ bay: 16, storeys: 1, doorCol: 0, door: { w: 10, h: 17, color: '#4a3524' }, win: {} }), gableWindow(6, 7, { arch: 'round' })),
    chimneys: [{ x: 38, y: 12, w: 11, d: 11, kind: 'stone', color: '#585650', up: 13, smoke: 7, sparks: true }],
  };
  yard(site, fr, -8, 62, -26, 0);
  addVolume(site, fr.volume(main));
  anvil(site, ...fr.at(22, -10));
  barrel(site, ...fr.at(36, -9), { fill: '#4f7a92' });
  coalPile(site, ...fr.at(8, -8), 4.4);
  signPost(site, ...fr.at(-9, -14), 'horseshoe', { color: '#d8cdb0' });
  hay(site, ...fr.at(66, 6), 13, 11, 'dome');
  bench(site, ...fr.at(50, -9), fr.axis('x'), 11);
}

function smithyFarrier(site: Site): void {
  const fr = frame('left', 58);
  const wall: WallSpec = { kind: 'planks', color: '#7d6448', trim: '#3f2d20', plinth: 5, plinthColor: '#8a857a', floors: [14] };
  const main: PlanVolume = {
    x: [0, 58],
    y: [0, 38],
    h: 22,
    wall,
    roof: roof('shingle', '#8a6f52', 16),
    front: front({ bay: 12, storeys: 1, col: 3, cell: (_r, c) => (c < 2 ? null : c === 3 ? 'door' : { glow: 0.25 }), door: { w: 10, h: 17, color: '#3f2d20', studs: true }, paint: (f) => forgeBay(f, 3, 21, 15) }),
    end: compose(facade({ bay: 14, storeys: 1, win: { shutters: '#4a3a2a' } }), gableWindow(6, 7)),
    chimneys: [{ x: 38, y: 14, w: 9, d: 9, kind: 'stone', color: '#5d5a53', up: 12, smoke: 6, sparks: true }],
  };
  yard(site, fr, -8, 66, -30, 0);
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 58, 0, 38), fr.orient, doorX(58, 12, 3), 10, 4, 2);
  anvil(site, ...fr.at(14, -12));
  barrel(site, ...fr.at(32, -9), { fill: '#4f7a92' });
  fenceRun(site, ...fr.at(6, -26), ...fr.at(54, -26), { h: 4.6, gap: 12 });
  hay(site, ...fr.at(64, -8), 13, 11, 'dome');
  trough(site, ...fr.at(44, -20), fr.axis('x'), 12);
  signPost(site, ...fr.at(60, -20), 'horseshoe', { color: '#d8cdb0' });
}

function bakeryBrick(site: Site): void {
  const fr = frame('right', 48);
  const cream = '#e4dcc6';
  const win: WinOpts = { hood: cream, sill: cream, glow: 0.4, mullion: 'cross' };
  const main: PlanVolume = {
    x: [0, 48],
    y: [0, 36],
    h: 34,
    wall: { kind: 'brick', color: '#b0644c', trim: cream, quoins: true, plinth: 4, plinthColor: '#8a867c', floors: levels(34, 2) },
    roof: roof('tile', '#b8553a', 20),
    front: front({ bay: 12, storeys: 2, col: 3, base: 3, cell: (r, c) => (r === 0 && c < 2 ? null : r === 0 && c === 3 ? 'door' : { ...win }), win, door: { w: 10, h: 18, color: '#5a3a25', frame: cream, studs: true, window: true }, sign: { icon: 'pretzel', board: 'round', color: '#e9d7a2', dx: 16, z: 32 }, lanterns: [-8], paint: (f) => displayWindow(f, 4, 6, 17, 13, { goods: ['loaf', 'loaf', 'pretzel' as Good], shelves: 2, frame: cream }) }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 34, y: 14, w: 9, d: 9, color: '#9a523f', up: 11, smoke: 7 }],
  };
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([14], { wall: { kind: 'plaster', color: cream }, roof: roof('tile', '#a4543d', 8), win: { glow: 0.6 } }))] }));
  stoop(site, fr.box(0, 48, 0, 36), fr.orient, doorX(48, 12, 3), 11, 4, 2);
  sacks(site, ...fr.at(56, -6), 3, '#ece3c8');
  crate(site, ...fr.at(8, -10), 8, 6, { produce: ['#d9a652', '#c88f3e'] });
  bench(site, ...fr.at(28, -9), fr.axis('x'), 12);
  barrel(site, ...fr.at(52, -12));
}

function bakeryOven(site: Site): void {
  const fr = frame('left', 44);
  const wall: WallSpec = { kind: 'timber', color: '#efe3c4', trim: '#5a3d2a', plinth: 4, plinthColor: '#9a958a', floors: levels(30, 2), pattern: 'cross', bay: 11 };
  const win: WinOpts = { shutters: '#7a4a3a', glow: 0.5, mullion: 'lead', box: '#e8607e' };
  const main: PlanVolume = {
    x: [0, 44],
    y: [0, 34],
    h: 30,
    wall,
    roof: roof('thatch', '#c2a35e', 21, 'hip', { over: 5 }),
    front: front({ bay: 11, storeys: 2, col: 1, base: 3, win, door: { w: 10, h: 18, color: '#7a4a2e', arch: 'round', lit: 0.4 }, sign: { icon: 'loaf', board: 'arch', color: '#e9dcc0', dx: 15, z: 30 }, lanterns: [-8] }),
    end: facade({ bay: 11, storeys: 2, win }),
    chimneys: [{ x: 28, y: 12, w: 8, d: 8, kind: 'stone', color: '#928d82', up: 9, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 44, 0, 34), fr.orient, doorX(44, 11, 1), 11, 4, 2);
  ovenDome(site, ...fr.at(58, 14), 7.5);
  logs(site, fr, 52, 62, 26, 32);
  sacks(site, ...fr.at(30, -8), 3, '#ece3c8');
  barrel(site, ...fr.at(8, -8));
  shrub(site, ...fr.at(-8, -4), 5, '#6f9a4a');
}

function bakeryAwning(site: Site): void {
  const fr = frame('right', 46);
  const wall: WallSpec = { kind: 'plaster', color: '#e9dcc0', trim: '#c9b28a', plinth: 5, plinthColor: '#9a958a', floors: [] };
  const win: WinOpts = { shutters: '#8a5a32', glow: 0.35, mullion: 'cross', sill: true };
  const main: PlanVolume = {
    x: [0, 46],
    y: [0, 36],
    h: 30,
    wall: { ...wall, kind: 'stone', color: '#c9b894', quoins: true, bay: 8, trim: '#e9dcc0', floors: [15] },
    roof: roof('slate', '#8a7a78', 18),
    front: front({ bay: 12, storeys: 2, col: 3, base: 3, win, door: { w: 10, h: 18, color: '#6a4226', studs: true }, sign: { icon: 'wheat', board: 'round', color: '#e9d7a2', dx: 16, z: 34 }, lanterns: [9], after: (f) => awning(f, { x0: 2, x1: 26, z: 20, depth: 10, drop: 4, colors: ['#8a5a32', '#efe3c4'], stripe: 4 }) }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 6, y: 14, w: 8, d: 8, color: '#a65a43', up: 10, smoke: 6 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 46, 0, 36), fr.orient, doorX(46, 12, 3), 11, 4, 2);
  stall(site, fr, 4, 24, ['loaf', 'loaf', 'jar']);
  sacks(site, ...fr.at(56, -6), 3, '#ece3c8');
  barrelStack(site, ...fr.at(34, -10), 2);
  cart(site, ...fr.at(-24, -22), { dir: fr.axis('x'), load: 'sacks' });
}

function bakeryTall(site: Site): void {
  const fr = frame('left', 36);
  const cream = '#e4dcc6';
  const win: WinOpts = { frame: '#5a3d2a', shutters: '#4f7a62', glow: 0.5, mullion: 'cross', sill: true };
  const main: PlanVolume = {
    x: [0, 36],
    y: [0, 40],
    h: 44,
    wall: { kind: 'plaster', color: '#e0b878', trim: cream, plinth: 5, plinthColor: '#8a867c', floors: levels(44, 3) },
    roof: roof('tile', '#a14b3a', 20, 'hip'),
    front: front({ bay: 12, storeys: 3, col: 'mid', base: 3, cell: (r, c, n) => (r === 0 && c !== Math.floor(n / 2) ? null : r === 0 ? 'door' : { ...win }), win, door: { w: 10, h: 18, color: '#4a6a82', arch: 'round', lit: 0.3 }, sign: { icon: 'pretzel', board: 'round', color: '#efe3c4', dx: -14, z: 34 }, lanterns: [9], paint: (f) => displayWindow(f, 3, 6, 12, 13, { goods: 'loaf', shelves: 2, frame: '#5a3d2a' }) }),
    end: facade({ bay: 12, storeys: 3, win }),
    chimneys: [{ x: 22, y: 14, w: 9, d: 9, color: '#9a523f', up: 12, smoke: 7 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 36, 0, 40), fr.orient, doorX(36, 12, 'mid'), 11, 4, 2);
  lampPost(site, ...fr.at(42, -10), 22);
  sacks(site, ...fr.at(6, -8), 3, '#ece3c8');
  crate(site, ...fr.at(30, -9), 8, 6, { produce: ['#d9a652', '#c88f3e'] });
}

function shopGeneral(site: Site): void {
  const fr = frame('right', 48);
  const wall: WallSpec = { kind: 'timber', color: '#e8dcc0', trim: '#5a3d2a', plinth: 4, plinthColor: '#98938a', floors: levels(32, 2), pattern: 'posts', bay: 12 };
  const win: WinOpts = { shutters: '#3f6a5a', glow: 0.4, mullion: 'cross', sill: true };
  const main: PlanVolume = {
    x: [0, 48],
    y: [0, 36],
    h: 32,
    wall,
    roof: roof('tile', '#b5573c', 20),
    front: front({ bay: 12, storeys: 2, col: 3, base: 3, win, door: { w: 10, h: 18, color: '#6a4226', studs: true, window: true }, sign: { icon: 'scales', board: 'rect', color: '#e9d7a2', dx: 17, z: 30 }, lanterns: [-8], after: (f) => awning(f, { x0: 2, x1: 28, z: 20, depth: 10, drop: 4, colors: ['#c8493b', '#f1e6cf'], stripe: 4.3 }) }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 36, y: 14, w: 8, d: 8, color: '#9a523f', up: 10, smoke: 5 }],
  };
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([14, 34], { wall: { ...wall, kind: 'plaster' }, roof: roof('tile', '#a4543d', 8), win: { glow: 0.6 } }))] }));
  stoop(site, fr.box(0, 48, 0, 36), fr.orient, doorX(48, 12, 3), 11, 4, 2);
  stall(site, fr, 4, 26, ['fruit', 'sack', 'jar']);
  barrel(site, ...fr.at(34, -9));
  sacks(site, ...fr.at(54, -6), 3);
  crate(site, ...fr.at(40, -10), 7, 6, { produce: ['#8bb04a', '#d8553f'] });
}

function shopGrocer(site: Site): void {
  const fr = frame('left', 44);
  const wall: WallSpec = { kind: 'brick', color: '#a8644c', trim: '#ded3b6', quoins: true, plinth: 4, plinthColor: '#85817a', floors: levels(32, 2) };
  const win: WinOpts = { hood: '#ded3b6', sill: '#ded3b6', glow: 0.4, mullion: 'grid', shutters: '#3e5f46' };
  const main: PlanVolume = {
    x: [0, 44],
    y: [0, 36],
    h: 32,
    wall,
    roof: roof('slate', '#7a8290', 19),
    front: front({ bay: 11, storeys: 2, col: 2, base: 3, win, door: { w: 10, h: 18, color: '#3e5f46', frame: '#ded3b6', studs: true, window: true }, sign: { icon: 'apple', board: 'round', color: '#efe6cf', dx: 15, z: 30 }, after: (f, dx) => { awning(f, { x0: dx - 10, x1: dx + 18, z: 20, depth: 10, drop: 4, colors: ['#3f7a4a', '#efe6cf'], stripe: 4.7 }); hanging(f, dx - 8, dx + 16, 18, 'onion'); } }),
    end: compose(facade({ bay: 11, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 8, y: 14, w: 7, d: 7, color: '#8f4f3c', up: 10, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 44, 0, 36), fr.orient, doorX(44, 11, 2), 11, 4, 2);
  stall(site, fr, 22, 40, ['fruit', 'fruit', 'jar']);
  crate(site, ...fr.at(8, -10), 7, 6, { produce: ['#d8553f', '#e0b84a', '#8bb04a'] });
  crate(site, ...fr.at(16, -9), 6, 5, { produce: ['#8bb04a', '#a8c45a'] });
  barrel(site, ...fr.at(48, -8), { fill: '#d8553f' });
}

function shopTailor(site: Site): void {
  const fr = frame('right', 46);
  const wall: WallSpec = { kind: 'plaster', color: '#d9d2e6', trim: '#6a5a8a', plinth: 4, plinthColor: '#8e8a94', floors: levels(32, 2) };
  const win: WinOpts = { glow: 0.45, mullion: 'cross', sill: true, frame: '#5a4a7a', curtain: '#c8493b' };
  const main: PlanVolume = {
    x: [0, 46],
    y: [0, 36],
    h: 32,
    wall,
    roof: roof('slate', '#5f6a86', 19),
    front: front({ bay: 12, storeys: 2, col: 3, base: 3, cell: (r, c) => (r === 0 && c < 2 ? null : r === 0 && c === 3 ? 'door' : { ...win }), win, door: { w: 10, h: 18, color: '#5a4a7a', studs: true, window: true }, sign: { icon: 'spool', board: 'shield', color: '#efe3c4', rim: '#6a5a8a', dx: 16, z: 30 }, paint: (f) => displayWindow(f, 3.5, 6, 17, 13, { goods: 'cloth', shelves: 1, frame: '#5a4a7a' }), after: (f) => awning(f, { x0: 1, x1: 23, z: 21, depth: 9, drop: 4, colors: ['#3f6fa8', '#efe3c4'], stripe: 4.4 }) }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 32, y: 14, w: 8, d: 8, color: '#9a523f', up: 10, smoke: 4 }],
  };
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([12, 32], { wall, roof: roof('slate', '#5f6a86', 8), win: { glow: 0.6 } }))] }));
  stoop(site, fr.box(0, 46, 0, 36), fr.orient, doorX(46, 12, 3), 11, 4, 2);
  stall(site, fr, 4, 22, 'cloth');
  barrel(site, ...fr.at(34, -9));
  shrub(site, ...fr.at(54, -6), 5, '#6f9a4a');
}

function shopButcher(site: Site): void {
  const fr = frame('left', 42);
  const wall: WallSpec = { kind: 'stone', color: '#b8b0a0', trim: '#ebe3d0', quoins: true, plinth: 3, floors: levels(28, 2), bay: 8 };
  const win: WinOpts = { sill: '#ebe3d0', glow: 0.35, mullion: 'bar', shutters: '#7a2f2f' };
  const main: PlanVolume = {
    x: [0, 42],
    y: [0, 34],
    h: 28,
    wall,
    roof: roof('tile', '#a8503a', 18),
    front: front({ bay: 14, storeys: 2, col: 2, base: 2, win, door: { w: 11, h: 18, color: '#7a2f2f', studs: true }, sign: { icon: 'ham', board: 'shield', color: '#efe3c4', rim: '#7a2f2f', dx: 17, z: 28 }, after: (f, dx) => { awning(f, { x0: dx - 22, x1: dx + 8, z: 19, depth: 9, drop: 4, colors: ['#9a2f2f', '#efe3c4'], stripe: 5 }); hanging(f, dx - 19, dx + 5, 17, 'ham', 4.2); } }),
    end: compose(facade({ bay: 14, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 28, y: 12, w: 7, d: 7, kind: 'stone', color: '#9a978c', up: 9, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 42, 0, 34), fr.orient, doorX(42, 14, 2), 11, 4, 2);
  stall(site, fr, 4, 22, 'meat');
  barrel(site, ...fr.at(46, -8));
  crate(site, ...fr.at(34, -9), 7, 6, { produce: ['#c4585a'] });
}

function shopCheese(site: Site): void {
  const fr = frame('right', 44);
  const wall: WallSpec = { kind: 'timber', color: '#f0e4be', trim: '#4a6a82', plinth: 4, plinthColor: '#96918a', floors: levels(30, 2), pattern: 'diag', bay: 11 };
  const win: WinOpts = { shutters: '#4a6a82', glow: 0.4, mullion: 'cross', box: '#e8c75a' };
  const main: PlanVolume = {
    x: [0, 44],
    y: [0, 34],
    h: 30,
    wall,
    roof: roof('shingle', '#8a6a4a', 19),
    front: front({ bay: 11, storeys: 2, col: 2, base: 3, win, door: { w: 10, h: 18, color: '#4a6a82', arch: 'round', studs: true }, sign: { icon: 'cheese', board: 'round', color: '#efe3c4', dx: 15, z: 30 }, lanterns: [-8], after: (f) => awning(f, { x0: 23, x1: 43, z: 20, depth: 9, drop: 4, colors: ['#4a6a82', '#efe3c4'], stripe: 4 }) }),
    end: compose(facade({ bay: 11, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 8, y: 13, w: 8, d: 8, kind: 'stone', color: '#928d82', up: 9, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 44, 0, 34), fr.orient, doorX(44, 11, 2), 11, 4, 2);
  stall(site, fr, 26, 42, 'cheese');
  barrelStack(site, ...fr.at(8, -10), 2);
  cart(site, ...fr.at(60, -26), { dir: fr.axis('x'), load: 'barrels' });
}

function shopFish(site: Site): void {
  const fr = frame('left', 42);
  const wall: WallSpec = { kind: 'planks', color: '#7f9aa6', trim: '#ebe6d6', plinth: 5, plinthColor: '#85857e', floors: [15] };
  const win: WinOpts = { frame: '#ebe6d6', shutters: '#2f5b6a', glow: 0.4, mullion: 'bar', sill: '#ebe6d6' };
  const main: PlanVolume = {
    x: [0, 42],
    y: [0, 34],
    h: 28,
    wall,
    roof: roof('shingle', '#55687a', 17),
    front: front({ bay: 14, storeys: 2, col: 1, base: 3, win, door: { w: 11, h: 18, color: '#a8473a', frame: '#ebe6d6', studs: true }, sign: { icon: 'fish', board: 'round', color: '#ebe6d6', dx: 17, z: 28 }, lanterns: [-9], after: (f) => awning(f, { x0: 18, x1: 41, z: 19, depth: 9, drop: 4, colors: ['#2f5b6a', '#ebe6d6'], stripe: 4.6 }) }),
    end: compose(facade({ bay: 14, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 28, y: 12, w: 7, d: 7, kind: 'stone', color: '#928d82', up: 9, smoke: 4 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 42, 0, 34), fr.orient, doorX(42, 14, 1), 12, 4, 2);
  stall(site, fr, 18, 38, 'fish');
  barrel(site, ...fr.at(8, -9), { fill: '#c9d8e0' });
  crate(site, ...fr.at(44, -10), 7, 6, { produce: ['#c9d8e0', '#8fa6b8'] });
  trough(site, ...fr.at(8, -20), fr.axis('x'), 13);
}

function apothecaryCottage(site: Site): void {
  const fr = frame('right', 44);
  const wall: WallSpec = { kind: 'timber', color: '#e9dfc2', trim: '#5a3d2a', plinth: 4, plinthColor: '#98938a', floors: levels(32, 2), pattern: 'cross', bay: 11 };
  const win: WinOpts = { shutters: '#4a7a52', glow: 0.5, mullion: 'lead', box: '#b07ad0' };
  const main: PlanVolume = {
    x: [0, 44],
    y: [0, 34],
    h: 32,
    wall,
    roof: roof('tile', '#8f5a48', 20),
    front: front({ bay: 11, storeys: 2, col: 2, base: 3, win, door: { w: 10, h: 18, color: '#3f7a50', arch: 'round', studs: true, lit: 0.2 }, sign: { icon: 'bottle', board: 'round', color: '#efe3c4', dx: 15, z: 30 }, lanterns: [-8], after: (f, dx) => hanging(f, dx - 20, dx + 8, 25, 'herbs') }),
    end: compose(facade({ bay: 11, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 30, y: 13, w: 8, d: 8, kind: 'stone', color: '#928d82', up: 9, smoke: 5 }],
  };
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([10], { wall: { ...wall, kind: 'plaster' }, roof: roof('tile', '#8f5a48', 8), win: { glow: 0.6 } }))] }));
  stoop(site, fr.box(0, 44, 0, 34), fr.orient, doorX(44, 11, 2), 11, 4, 2);
  plot(site, fr, 2, 20, -17, -8, { plants: ['#5d9a4a', '#7fae52', '#8a6aa8', '#c9b24a'], kind: 'herb' });
  barrel(site, ...fr.at(38, -9), { fill: '#6d9fb4' });
  shrub(site, ...fr.at(52, -6), 5, '#6f9a4a');
}

function apothecaryAlchemist(site: Site): void {
  const fr = frame('left', 34);
  const wall: WallSpec = { kind: 'stone', color: '#a9a4b4', trim: '#d7d3e0', quoins: true, plinth: 4, floors: levels(46, 3), bay: 8 };
  const win: WinOpts = { arch: 'round', sill: '#d7d3e0', glow: 0.55, mullion: 'cross', frame: '#4a4466' };
  const main: PlanVolume = {
    x: [0, 34],
    y: [0, 34],
    h: 46,
    wall,
    roof: roof('copper', '#5f8f86', 24, 'hip'),
    front: front({ bay: 11, storeys: 3, col: 'mid', base: 3, win, door: { w: 10, h: 19, color: '#3f7a50', arch: 'point', frame: '#d7d3e0', studs: true, lit: 0.2 }, sign: { icon: 'moon', board: 'round', color: '#2f3a6a', rim: '#e0c85a', dx: -14, z: 36 }, lanterns: [9], after: (f, dx) => hanging(f, dx + 4, dx + 15, 24, 'herbs') }),
    end: facade({ bay: 11, storeys: 3, win }),
    chimneys: [{ x: 22, y: 10, w: 7, d: 7, kind: 'stone', color: '#928d82', up: 8, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 34, 0, 34), fr.orient, doorX(34, 11, 'mid'), 11, 4, 2);
  lampPost(site, ...fr.at(40, -10), 22);
  plot(site, fr, -8, 8, -16, -8, { plants: ['#8a6aa8', '#5d9a4a', '#b07ad0'], kind: 'flower' });
  barrel(site, ...fr.at(22, -9), { fill: '#7a5ab0' });
}

function apothecaryStone(site: Site): void {
  const fr = frame('right', 46);
  const win: WinOpts = { shutters: '#4a7a52', glow: 0.45, mullion: 'cross', sill: '#d4cdb8' };
  const main: PlanVolume = {
    x: [0, 46],
    y: [0, 36],
    h: 30,
    wall: { kind: 'stone', color: '#b3ab98', trim: '#d4cdb8', quoins: true, plinth: 3, floors: [15], bay: 9 },
    roof: roof('slate', '#6f7886', 18),
    front: front({ bay: 12, storeys: 2, col: 3, base: 2, cell: (r, c) => (r === 0 && c < 2 ? null : r === 0 && c === 3 ? 'door' : { ...win }), win, door: { w: 10, h: 18, color: '#3f7a50', studs: true, window: true }, sign: { icon: 'mortar', board: 'shield', color: '#efe3c4', rim: '#3f7a50', dx: 16, z: 30 }, lanterns: [-8], paint: (f) => displayWindow(f, 3.5, 5, 17, 13, { goods: 'bottle', shelves: 2, frame: '#3f7a50' }), after: (f) => hanging(f, 2, 24, 26, 'herbs') }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 32, y: 14, w: 8, d: 8, kind: 'stone', color: '#9a978c', up: 9, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 46, 0, 36), fr.orient, doorX(46, 12, 3), 11, 4, 2);
  bench(site, ...fr.at(12, -9), fr.axis('x'), 12);
  plot(site, fr, 52, 66, -14, -6, { plants: ['#5d9a4a', '#7fae52', '#c9b24a'], kind: 'herb' });
  crate(site, ...fr.at(36, -9), 7, 6, { produce: ['#5d9a4a', '#7fae52'] });
}

function apothecaryGreenhouse(site: Site): void {
  const fr = frame('left', 40);
  const win: WinOpts = { shutters: '#4a7a52', glow: 0.5, mullion: 'cross', sill: true };
  const main: PlanVolume = {
    x: [0, 40],
    y: [0, 34],
    h: 30,
    wall: { kind: 'plaster', color: '#e6d9b8', trim: '#8f7a52', plinth: 4, plinthColor: '#98938a', floors: [15] },
    roof: roof('tile', '#a4543d', 19),
    front: front({ bay: 10, storeys: 2, col: 1, base: 3, win, door: { w: 9, h: 18, color: '#3f7a50', studs: true, lit: 0.2 }, sign: { icon: 'leaf', board: 'arch', color: '#efe3c4', dx: 14, z: 30 }, lanterns: [-7] }),
    end: compose(facade({ bay: 11, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 28, y: 12, w: 7, d: 7, color: '#9a523f', up: 9, smoke: 5 }],
  };
  const glassHouse: PlanVolume = {
    x: [40, 74],
    y: [0, 28],
    h: 18,
    wall: { kind: 'timber', color: '#d8ece6', trim: '#f1ece0', plinth: 4, plinthColor: '#98938a', floors: [], pattern: 'posts', bay: 6 },
    roof: { ...roof('copper', '#b4dcd4', 8, 'shed', { over: 1.5 }), ridge: 'y' },
    front: glasshouse,
    end: glasshouse,
  };
  addVolume(site, fr.volume(main));
  addVolume(site, fr.volume(glassHouse));
  stoop(site, fr.box(0, 40, 0, 34), fr.orient, doorX(40, 10, 1), 10, 4, 2);
  plot(site, fr, 2, 24, -18, -9, { plants: ['#5d9a4a', '#7fae52', '#8a6aa8'], kind: 'herb' });
  plot(site, fr, 44, 66, -16, -8, { plants: ['#e8607e', '#e8c75a', '#b07ad0'], kind: 'flower' });
  barrel(site, ...fr.at(30, -9), { fill: '#6d9fb4' });
}

function apothecaryThatch(site: Site): void {
  const fr = frame('right', 40);
  const wall: WallSpec = { kind: 'timber', color: '#f0e6cc', trim: '#4f3a2a', plinth: 3, plinthColor: '#9a9488', floors: [], pattern: 'posts', bay: 10 };
  const win: WinOpts = { shutters: '#3f7a50', glow: 0.45, mullion: 'lead', box: '#e8607e' };
  const main: PlanVolume = {
    x: [0, 40],
    y: [0, 34],
    h: 22,
    wall,
    roof: roof('thatch', '#bfa05a', 23, 'hip', { over: 5 }),
    front: front({ bay: 10, storeys: 1, col: 2, win, door: { w: 9, h: 17, color: '#3f7a50', arch: 'round', lit: 0.25 }, sign: { icon: 'bottle', board: 'round', color: '#efe3c4', dx: 14, z: 23 }, ww: 0.55, wh: 0.5, after: (f, dx) => hanging(f, dx - 18, dx + 16, 19, 'herbs', 3) }),
    end: facade({ bay: 11, storeys: 1, win }),
    chimneys: [{ x: 28, y: 12, w: 7, d: 7, kind: 'stone', color: '#928d82', up: 8, smoke: 6 }],
  };
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([12], { wall, roof: roof('thatch', '#bfa05a', 8), win: { glow: 0.6 }, w: 10, inset: 3 }))] }));
  stoop(site, fr.box(0, 40, 0, 34), fr.orient, doorX(40, 10, 2), 10, 4, 2);
  plot(site, fr, 0, 18, -18, -9, { plants: ['#e8607e', '#e8c75a', '#8a6aa8'], kind: 'flower' });
  plot(site, fr, 24, 42, -18, -9, { plants: ['#5d9a4a', '#7fae52'], kind: 'herb' });
  barrel(site, ...fr.at(48, -8), { fill: '#6d9fb4' });
  fenceRun(site, ...fr.at(-8, -24), ...fr.at(50, -24));
}

export default [
  buildingSymbol(
    { id: 'building.smithy', name: 'Smithy', size: [120, 100], order: 30, tags: ['smithy', 'forge', 'blacksmith', 'smith', 'anvil', 'farrier', 'workshop'] },
    [smithyStone, smithyShed, smithyBrick, smithyThatch, smithyFarrier],
  ),
  buildingSymbol(
    { id: 'building.bakery', name: 'Bakery', size: [100, 100], order: 40, tags: ['bakery', 'baker', 'bread', 'oven', 'pastry', 'shop'] },
    [bakeryBrick, bakeryOven, bakeryAwning, bakeryTall],
  ),
  buildingSymbol(
    { id: 'building.shop', name: 'General Shop', size: [100, 110], order: 50, tags: ['shop', 'store', 'general store', 'grocer', 'tailor', 'butcher', 'market stall', 'merchant'] },
    [shopGeneral, shopGrocer, shopTailor, shopButcher, shopCheese, shopFish],
  ),
  buildingSymbol(
    { id: 'building.apothecary', name: 'Apothecary', size: [100, 110], order: 60, tags: ['apothecary', 'herbalist', 'alchemist', 'potion', 'chemist', 'healer', 'pharmacy'] },
    [apothecaryCottage, apothecaryAlchemist, apothecaryStone, apothecaryGreenhouse, apothecaryThatch],
  ),
];
