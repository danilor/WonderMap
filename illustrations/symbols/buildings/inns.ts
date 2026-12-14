import { addVolume, compose } from '../../parts/town-civic';
import type { FaceSpec, Site, WallSpec } from '../../parts/town-civic';
import { buildingSymbol, dormerRow, front, gableWindow } from '../../parts/town-civic-house';
import { awning, balcony, doorX, facade, levels, openBay, stoop } from '../../parts/town-civic-parts';
import type { WinOpts } from '../../parts/town-civic-parts';
import { dormers, frame } from '../../parts/town-civic-plan';
import type { PlanVolume } from '../../parts/town-civic-plan';
import { barrel, barrelStack, bench, cart, crate, fenceRun, hay, lampPost, shrub, signPost, table, treeAt, trough, woodpile } from '../../parts/town-civic-props';

const TILE = { kind: 'gable', rise: 25, color: '#b2503a', mat: 'tile', trim: '#5b3d2b' } as const;

function bale(f: Parameters<NonNullable<FaceSpec['paint']>>[0], x: number, z: number): void {
  const { ctx } = f;
  ctx.fillStyle = f.tone('#d6b95c');
  ctx.fillRect(x, z, 8, 4.4);
  ctx.strokeStyle = 'rgba(60,40,10,0.55)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x, z, 8, 4.4);
  ctx.beginPath();
  ctx.moveTo(x + 2.7, z);
  ctx.lineTo(x + 2.7, z + 4.4);
  ctx.moveTo(x + 5.3, z);
  ctx.lineTo(x + 5.3, z + 4.4);
  ctx.stroke();
}

function coachingInn(site: Site): void {
  const fr = frame('right', 104);
  const beam = '#5b3d2b';
  const wall: WallSpec = { kind: 'timber', color: '#eadbb6', trim: beam, plinth: 5, plinthColor: '#a9a395', floors: levels(40, 2), pattern: 'posts', bay: 12 };
  const win: WinOpts = { shutters: '#4f7a62', glow: 0.5, sill: true, mullion: 'cross' };
  const main: PlanVolume = {
    x: [0, 104],
    y: [0, 58],
    h: 40,
    wall,
    roof: TILE,
    front: front({ bay: 12, storeys: 2, col: 3, base: 4, win, door: { w: 10, h: 19, color: '#6b4226', arch: 'round', studs: true, lit: 0.55 }, sign: { icon: 'mug', board: 'round' }, lanterns: [-9] }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 86, y: 26, smoke: 5 }],
  };
  const dormer = { wall: { ...wall, kind: 'plaster' as const }, roof: { ...TILE, color: '#a4543d' }, win: { glow: 0.6, mullion: 'cross' as const } };
  addVolume(site, fr.volume({ x: [104, 148], y: [0, 40], h: 26, wall: { ...wall, floors: levels(26, 2) }, roof: { ...TILE, ridge: 'y', rise: 17, color: '#a4543d' }, front: facade({ bay: 12, storeys: 2, win }) }));
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([18, 42, 66], dormer))] }));
  stoop(site, fr.box(0, 104, 0, 58), fr.orient, doorX(104, 12, 3), 12, 6, 3);
  barrel(site, ...fr.at(62, -7));
  barrel(site, ...fr.at(67, -9));
  trough(site, ...fr.at(112, -12), fr.axis('x'), 14);
  cart(site, ...fr.at(132, -26), { dir: fr.axis('x'), load: 'hay' });
}

function stoneInn(site: Site): void {
  const fr = frame('left', 100);
  const cream = '#dcd5c0';
  const wall: WallSpec = { kind: 'stone', color: '#aaa89f', trim: cream, quoins: true, floors: [22], bay: 9 };
  const slate = { kind: 'gable', rise: 22, color: '#5c6a7d', mat: 'slate', trim: '#39424f' } as const;
  const win: WinOpts = { hood: cream, sill: cream, glow: 0.4, shutters: '#6a4a2e', mullion: 'cross' };
  const main: PlanVolume = {
    x: [0, 100],
    y: [0, 52],
    h: 44,
    wall,
    roof: slate,
    front: front({ bay: 12, storeys: 2, col: 4, win, door: { w: 12, h: 21, arch: 'round', color: '#5a3a25', frame: cream, studs: true, lit: 0.4 }, sign: { icon: 'mug', board: 'shield', color: '#3b5f8c', rim: '#d9b34a', dx: 17 }, lanterns: [-11] }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow(7, 9, { arch: 'round' })),
    chimneys: [{ x: 14, y: 22, w: 7, d: 7, kind: 'stone', color: '#9a978c', smoke: 5 }, { x: 80, y: 22, w: 7, d: 7, kind: 'stone', color: '#9a978c' }],
  };
  const stable: FaceSpec = {
    paint: (f) => {
      openBay(f, 5, f.len - 5, 16, { glow: 0.1 });
      bale(f, 8, 0);
      bale(f, f.len - 16, 0);
      bale(f, f.len - 14, 4.4);
    },
  };
  addVolume(site, fr.volume({ x: [-46, 0], y: [0, 34], h: 20, wall: { kind: 'planks', color: '#8a6a45', plinth: 3, plinthColor: '#8f8a7c' }, roof: { ...slate, ridge: 'y', rise: 12 }, front: stable }));
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([24, 76], { wall, roof: slate, win: { glow: 0.5 } }))] }));
  stoop(site, fr.box(0, 100, 0, 52), fr.orient, doorX(100, 12, 4), 14, 6, 3);
  trough(site, ...fr.at(-24, -12), fr.axis('x'), 16);
  hay(site, ...fr.at(-46, -6), 15, 12, 'dome');
  fenceRun(site, ...fr.at(-60, -16), ...fr.at(-8, -16));
  barrel(site, ...fr.at(66, -8));
}

function thatchInn(site: Site): void {
  const fr = frame('right', 96);
  const dark = '#4a3a2b';
  const wall: WallSpec = { kind: 'timber', color: '#f1e8d2', trim: dark, plinth: 3, plinthColor: '#9b968a', floors: levels(32, 2), pattern: 'cross', bay: 12 };
  const thatch = { kind: 'hip', rise: 24, color: '#bd9b52', mat: 'thatch', over: 5, rake: 4 } as const;
  const win: WinOpts = { box: '#e45c7a', shutters: '#3c7a6a', glow: 0.4, mullion: 'lead' };
  const main: PlanVolume = {
    x: [0, 96],
    y: [0, 46],
    h: 32,
    wall,
    roof: thatch,
    front: front({ bay: 12, storeys: 2, col: 'mid', win, door: { w: 10, h: 18, arch: 'round', color: '#3d6b52', lit: 0.3 }, lanterns: [-9, 9] }),
    end: facade({ bay: 12, storeys: 2, win }),
    chimneys: [{ x: 8, y: 17, w: 8, d: 8, kind: 'stone', color: '#9a9488', up: 9, smoke: 6 }],
  };
  addVolume(site, fr.volume({ x: [96, 130], y: [0, 38], h: 32, wall: { ...wall, floors: levels(32, 2) }, roof: { ...thatch, kind: 'gable', ridge: 'y', rise: 19 }, front: facade({ bay: 12, storeys: 2, win }) }));
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([34, 62], { wall, roof: thatch, win: { glow: 0.5 }, w: 11 }))] }));
  stoop(site, fr.box(0, 96, 0, 46), fr.orient, doorX(96, 12, 'mid'), 12, 5, 2);
  signPost(site, ...fr.at(-8, -18), 'mug', { color: '#e8d9a8' });
  fenceRun(site, ...fr.at(8, -14), ...fr.at(36, -14));
  fenceRun(site, ...fr.at(60, -14), ...fr.at(90, -14));
  table(site, ...fr.at(112, -22), 14, 9, { mugs: 2 });
  bench(site, ...fr.at(112, -30), fr.axis('x'), 14);
}

function brickInn(site: Site): void {
  const fr = frame('left', 84);
  const cream = '#d9cfb8';
  const wall: WallSpec = { kind: 'brick', color: '#a65a43', trim: cream, quoins: true, plinth: 5, plinthColor: '#8e8a82', floors: levels(54, 3) };
  const slate = { kind: 'hip', rise: 20, color: '#515b69', mat: 'slate', trim: '#323943' } as const;
  const win: WinOpts = { hood: cream, sill: cream, glow: 0.45, mullion: 'grid' };
  const main: PlanVolume = {
    x: [0, 84],
    y: [0, 52],
    h: 54,
    wall,
    roof: slate,
    front: front({ bay: 12, storeys: 3, col: 'mid', base: 4, win, door: { w: 14, h: 22, arch: 'round', leaves: 2, color: '#3d3a52', frame: cream, studs: true }, sign: { icon: 'mug', board: 'shield', color: '#7a2f2f', rim: '#e0b84a', dx: 20, z: 36 }, lanterns: [-12, 12] }),
    end: facade({ bay: 12, storeys: 3, win }),
    chimneys: [{ x: 22, y: 24, smoke: 5 }, { x: 56, y: 24 }],
  };
  addVolume(site, fr.volume({ x: [-34, 0], y: [0, 40], h: 34, wall: { ...wall, floors: levels(34, 2) }, roof: { ...slate, kind: 'gable', ridge: 'y', rise: 16 }, front: compose(facade({ bay: 12, storeys: 2, win }), gableWindow(6, 8)) }));
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 84, 0, 52), fr.orient, doorX(84, 12, 'mid'), 18, 6, 3);
  lampPost(site, ...fr.at(14, -14), 24);
  crate(site, ...fr.at(66, -9), 7, 7, { produce: ['#d8553f', '#8bb04a'] });
  barrel(site, ...fr.at(76, -8));
}

function logLodge(site: Site): void {
  const fr = frame('right', 92);
  const wall: WallSpec = { kind: 'logs', color: '#9b6b3c', plinth: 4, plinthColor: '#8d877a' };
  const planks = { kind: 'gable', rise: 20, color: '#8d6c47', mat: 'plank', trim: '#4a3722' } as const;
  const win: WinOpts = { shutters: '#3e5a3a', glow: 0.6, sill: true, mullion: 'bar' };
  const main: PlanVolume = {
    x: [0, 92],
    y: [0, 46],
    h: 34,
    wall,
    roof: planks,
    front: front({ bay: 14, storeys: 2, col: 'mid', win, door: { w: 11, h: 19, color: '#5e3d22', studs: true, lit: 0.45 }, sign: { icon: 'mug', board: 'arch', dx: 21, z: 36 }, after: (f, dx) => awning(f, { x0: dx - 14, x1: dx + 14, z: 25, depth: 10, drop: 4, colors: ['#9b7a52', '#7d5e3c'], stripe: 7 }) }),
    end: facade({ bay: 14, storeys: 2, win }),
    chimneys: [{ x: 2, y: 17, w: 9, d: 12, kind: 'stone', color: '#8a867b', up: 9, smoke: 6 }],
  };
  addVolume(site, fr.volume({ x: [92, 122], y: [0, 32], h: 24, wall, roof: { ...planks, ridge: 'y', rise: 14 }, front: facade({ bay: 14, storeys: 1, win }) }));
  addVolume(site, fr.volume(main));
  woodpile(site, ...fr.at(100, -10), 22, 7, 8);
  bench(site, ...fr.at(30, -16), fr.axis('x'), 16);
  barrel(site, ...fr.at(66, -16));
  trough(site, ...fr.at(8, -16), fr.axis('x'), 14);
}

function harborInn(site: Site): void {
  const fr = frame('left', 88);
  const white = '#f0ece0';
  const wall: WallSpec = { kind: 'planks', color: '#86a3ad', trim: white, plinth: 5, plinthColor: '#8a8a82', floors: [20] };
  const roof = { kind: 'gable', rise: 22, color: '#3f7a82', mat: 'tile', trim: white } as const;
  const win: WinOpts = { frame: white, shutters: '#2f5b6a', glow: 0.5, sill: white, mullion: 'cross' };
  const main: PlanVolume = {
    x: [0, 88],
    y: [0, 46],
    h: 40,
    wall,
    roof,
    front: front({
      bay: 12,
      storeys: 2,
      col: 3,
      base: 3,
      win,
      cell: (row, col) => (row === 0 && col === 3 ? 'door' : row === 1 && col === 3 ? { arch: 'rect', w: 8, h: 13, dy: -3, glow: 0.7, frame: white } : { ...win }),
      door: { w: 11, h: 19, color: '#a8473a', frame: white, studs: true },
      sign: { icon: 'fish', board: 'round', color: '#e9dcc0', dx: 24, z: 34 },
      lanterns: [-9],
      after: (f, dx) => balcony(f, dx - 9, dx + 9, 21, { depth: 8, color: '#f0ece0' }),
    }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 66, y: 22, smoke: 4 }],
  };
  addVolume(site, fr.volume({ x: [-30, 0], y: [0, 30], h: 16, wall, roof: { ...roof, ridge: 'y', rise: 9 }, front: facade({ bay: 12, storeys: 1, win }) }));
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 88, 0, 46), fr.orient, doorX(88, 12, 3), 13, 5, 2);
  crate(site, ...fr.at(66, -9), 7, 6, { produce: ['#9fb4c0', '#c9d6dd'] });
  barrel(site, ...fr.at(74, -8));
  cart(site, ...fr.at(-12, -22), { dir: fr.axis('x'), load: 'barrels' });
}

function tavernTimber(site: Site): void {
  const fr = frame('right', 72);
  const wall: WallSpec = { kind: 'timber', color: '#ecdfb8', trim: '#6a4528', plinth: 4, plinthColor: '#a39d90', floors: levels(30, 2), pattern: 'diag', bay: 12 };
  const shingle = { kind: 'gable', rise: 19, color: '#9a6a44', mat: 'shingle', trim: '#4e3320' } as const;
  const win: WinOpts = { shutters: '#7a3f3f', glow: 0.5, mullion: 'cross', sill: true };
  const main: PlanVolume = {
    x: [0, 72],
    y: [0, 38],
    h: 30,
    wall,
    roof: shingle,
    front: front({ bay: 12, storeys: 2, col: 2, base: 3, win, door: { w: 10, h: 18, arch: 'round', color: '#5a3a25', studs: true, lit: 0.5 }, sign: { icon: 'mug', board: 'rect', color: '#e9d7a2', dx: 17 }, lanterns: [-8] }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 54, y: 16, smoke: 5 }],
  };
  const shed: WallSpec = { kind: 'planks', color: '#a07a4c', plinth: 3, plinthColor: '#a39d90' };
  addVolume(site, fr.volume({ x: [72, 92], y: [0, 28], h: 16, wall: shed, roof: { ...shingle, ridge: 'y', rise: 10 }, front: facade({ bay: 12, storeys: 1, win }) }));
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([26, 54], { wall: { ...wall, kind: 'plaster' }, roof: shingle, win: { glow: 0.6 } }))] }));
  stoop(site, fr.box(0, 72, 0, 38), fr.orient, doorX(72, 12, 2), 11, 5, 2);
  barrelStack(site, ...fr.at(8, -9), 2);
  barrel(site, ...fr.at(17, -8));
  bench(site, ...fr.at(52, -10), fr.axis('x'), 14);
  table(site, ...fr.at(64, -19), 14, 9, { mugs: 2 });
}

function tavernStone(site: Site): void {
  const fr = frame('left', 66);
  const cream = '#d9d0b8';
  const wall: WallSpec = { kind: 'stone', color: '#a39a88', trim: cream, quoins: true, plinth: 3, floors: levels(28, 2), bay: 9 };
  const slate = { kind: 'gable', rise: 18, color: '#8a766c', mat: 'slate', trim: '#4a3f3a' } as const;
  const win: WinOpts = { hood: cream, sill: cream, glow: 0.45, shutters: '#3f5f7a', mullion: 'cross' };
  const main: PlanVolume = {
    x: [0, 66],
    y: [0, 40],
    h: 28,
    wall,
    roof: slate,
    front: front({ bay: 12, storeys: 2, col: 'mid', win, door: { w: 11, h: 19, arch: 'point', color: '#4f3422', frame: cream, studs: true, lit: 0.35 }, sign: { icon: 'mug', board: 'shield', color: '#3f7a52', rim: '#d9b34a', dx: 17 }, lanterns: [-10] }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow(6, 8, { arch: 'point' })),
    chimneys: [{ x: 52, y: 16, w: 7, d: 7, kind: 'stone', color: '#9a978c', smoke: 5 }],
  };
  addVolume(site, fr.volume({ x: [-26, 0], y: [0, 26], h: 14, wall: { kind: 'planks', color: '#8a6a45', plinth: 3, plinthColor: '#8f8a7c' }, roof: { ...slate, ridge: 'y', rise: 9 }, front: facade({ bay: 12, storeys: 1, win }) }));
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 66, 0, 40), fr.orient, doorX(66, 12, 'mid'), 13, 5, 2);
  table(site, ...fr.at(18, -20), 12, 8, { mugs: 2 });
  bench(site, ...fr.at(18, -28), fr.axis('x'), 12);
  table(site, ...fr.at(44, -22), 12, 8, { mugs: 1 });
  barrelStack(site, ...fr.at(60, -9), 2);
  treeAt(site, ...fr.at(84, 30), 30, 36, '#6b9a45');
}

function tavernThatch(site: Site): void {
  const fr = frame('right', 66);
  const wall: WallSpec = { kind: 'timber', color: '#f3ebd6', trim: '#4f3a2a', plinth: 3, plinthColor: '#9a9488', floors: [], pattern: 'posts', bay: 11 };
  const thatch = { kind: 'gable', rise: 23, color: '#c9a95c', mat: 'thatch', over: 5, rake: 4 } as const;
  const win: WinOpts = { box: '#e8607e', shutters: '#2f6a58', glow: 0.45, mullion: 'lead' };
  const main: PlanVolume = {
    x: [0, 66],
    y: [0, 40],
    h: 22,
    wall,
    roof: thatch,
    front: front({ bay: 11, storeys: 1, col: 3, win, door: { w: 10, h: 17, arch: 'round', color: '#2f6a58', lit: 0.3 }, ww: 0.55, wh: 0.5, lanterns: [-8] }),
    end: compose(facade({ bay: 11, storeys: 1, win }), gableWindow(7, 8, { arch: 'round' })),
    chimneys: [{ x: 46, y: 14, w: 8, d: 8, kind: 'stone', color: '#9a9488', up: 8, smoke: 6 }],
  };
  addVolume(site, fr.volume({ ...main, extras: [dormers(site.rand, fr, main, dormerRow([22], { wall, roof: thatch, win: { glow: 0.6 }, w: 11, inset: 3 }))] }));
  stoop(site, fr.box(0, 66, 0, 40), fr.orient, doorX(66, 11, 3), 11, 4, 2);
  signPost(site, ...fr.at(-10, -16), 'mug', { color: '#e8d9a8' });
  fenceRun(site, ...fr.at(-2, -12), ...fr.at(24, -12));
  fenceRun(site, ...fr.at(48, -12), ...fr.at(72, -12));
  shrub(site, ...fr.at(74, -4), 6, '#6f9a4a');
  bench(site, ...fr.at(60, -10), fr.axis('x'), 12);
  barrel(site, ...fr.at(30, -8));
}

function tavernWayside(site: Site): void {
  const fr = frame('left', 64);
  const wall: WallSpec = { kind: 'planks', color: '#a77f50', trim: '#5a3d26', plinth: 3, plinthColor: '#8a8478', floors: [16] };
  const shingle = { kind: 'gable', rise: 17, color: '#7a6a58', mat: 'shingle', trim: '#3f2e20' } as const;
  const win: WinOpts = { shutters: '#5d7a4a', glow: 0.5, sill: true, mullion: 'bar' };
  const main: PlanVolume = {
    x: [0, 64],
    y: [0, 40],
    h: 30,
    wall: { ...wall, floors: [15] },
    roof: shingle,
    front: front({ bay: 12, storeys: 2, col: 'mid', win, door: { w: 10, h: 18, color: '#4a331f', lit: 0.45 }, sign: { icon: 'mug', board: 'arch', color: '#d8b36a', dx: 18, z: 34 }, after: (f, dx) => awning(f, { x0: dx - 12, x1: dx + 12, z: 21, depth: 9, drop: 4, colors: ['#8a6a45', '#a98558'], stripe: 6 }) }),
    end: compose(facade({ bay: 12, storeys: 2, win }), gableWindow()),
    chimneys: [{ x: 8, y: 16, w: 7, d: 7, kind: 'stone', color: '#8f8a7e', smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  fenceRun(site, ...fr.at(4, -26), ...fr.at(60, -26), { gap: 14, h: 5 });
  trough(site, ...fr.at(14, -22), fr.axis('x'), 14);
  cart(site, ...fr.at(66, -36), { dir: fr.axis('x'), load: 'barrels' });
  barrelStack(site, ...fr.at(54, -8), 2);
  bench(site, ...fr.at(30, -9), fr.axis('x'), 12);
}

function tavernBrick(site: Site): void {
  const fr = frame('right', 58);
  const cream = '#d9cfb8';
  const wall: WallSpec = { kind: 'brick', color: '#b0614a', trim: cream, quoins: true, plinth: 4, plinthColor: '#85817a', floors: levels(42, 3) };
  const roof = { kind: 'hip', rise: 17, color: '#5a6677', mat: 'slate', trim: '#343b47' } as const;
  const win: WinOpts = { hood: cream, sill: cream, glow: 0.5, mullion: 'grid', shutters: '#2e5b4a' };
  const main: PlanVolume = {
    x: [0, 58],
    y: [0, 38],
    h: 42,
    wall,
    roof,
    front: front({ bay: 12, storeys: 3, col: 1, base: 3, win, door: { w: 11, h: 19, arch: 'round', color: '#2f4a3c', frame: cream, studs: true }, sign: { icon: 'mug', board: 'shield', color: '#8a3030', rim: '#e0b84a', dx: 19, z: 30 }, lanterns: [-9, 9] }),
    end: facade({ bay: 12, storeys: 3, win }),
    chimneys: [{ x: 12, y: 16 }, { x: 40, y: 16, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 58, 0, 38), fr.orient, doorX(58, 12, 1), 13, 5, 2);
  lampPost(site, ...fr.at(62, -12), 24);
  crate(site, ...fr.at(40, -8), 7, 6, { produce: ['#d8553f', '#e0b84a', '#8bb04a'] });
  barrel(site, ...fr.at(48, -8));
  bench(site, ...fr.at(8, -8), fr.axis('x'), 12);
}

function tavernGable(site: Site): void {
  const fr = frame('left', 48);
  const wall: WallSpec = { kind: 'timber', color: '#e8d7ac', trim: '#4a3426', plinth: 4, plinthColor: '#9f9a8d', floors: levels(32, 2), pattern: 'cross', bay: 12 };
  const tile = { kind: 'gable', rise: 22, color: '#c97b4a', mat: 'tile', trim: '#4e3320' } as const;
  const win: WinOpts = { shutters: '#35606e', glow: 0.5, mullion: 'cross', sill: true, box: '#f0b04a' };
  const main: PlanVolume = {
    x: [0, 48],
    y: [0, 62],
    h: 32,
    wall,
    roof: { ...tile, ridge: 'y' },
    front: compose(front({ bay: 12, storeys: 2, col: 'mid', base: 3, win, door: { w: 10, h: 18, arch: 'round', color: '#6a4226', studs: true, lit: 0.5 }, sign: { icon: 'mug', board: 'round', color: '#e9dcc0', dx: 15, z: 34 }, lanterns: [-8] }), gableWindow(8, 10, { arch: 'round' })),
    end: facade({ bay: 12, storeys: 2, win }),
    chimneys: [{ x: 36, y: 40, smoke: 5 }],
  };
  addVolume(site, fr.volume(main));
  stoop(site, fr.box(0, 48, 0, 62), fr.orient, doorX(48, 12, 'mid'), 11, 5, 2);
  barrelStack(site, ...fr.at(6, -9), 3);
  table(site, ...fr.at(66, -14), 13, 9, { mugs: 2 });
  bench(site, ...fr.at(66, -23), fr.axis('x'), 13);
  bench(site, ...fr.at(30, -9), fr.axis('x'), 11);
}

export default [
  buildingSymbol(
    { id: 'building.inn', name: 'Inn', size: [190, 150], order: 10, tags: ['inn', 'hotel', 'lodging', 'pub', 'coaching inn', 'hostel', 'guesthouse'] },
    [coachingInn, stoneInn, thatchInn, brickInn, logLodge, harborInn],
  ),
  buildingSymbol(
    { id: 'building.tavern', name: 'Tavern', size: [150, 120], order: 20, tags: ['tavern', 'pub', 'alehouse', 'bar', 'drink', 'taproom'] },
    [tavernTimber, tavernStone, tavernThatch, tavernWayside, tavernBrick, tavernGable],
  ),
];
