import { mix, rgba } from '../kit/colors';
import { groundShadow, radialGradient } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK, tuft } from './settle-geom';
import type { Stone } from './town-fortify';
import { IRON, TIMBER, archOpening, crack, hangingBanner, ivy, loop, moss, passage, pennant, shield, stains, torch, windowAt, type ArchKind, type Emblem } from './town-fortify-detail';
import { DEPTH, cone, drum, onSurface, ring, type RoofPattern } from './town-fortify-round';

type MarkKind =
  | { kind: 'door'; w?: number; h?: number; arch?: ArchKind; open?: boolean; gone?: boolean; portcullis?: 'up' | 'down'; ring?: number }
  | { kind: 'loop'; h?: number; cross?: boolean }
  | { kind: 'window'; glow?: string; dark?: boolean }
  | { kind: 'banner'; color: string; trim?: string; emblem?: Emblem; w?: number; h?: number }
  | { kind: 'shield'; color: string; trim?: string; emblem?: Emblem; w?: number; h?: number }
  | { kind: 'torch' }
  | { kind: 'gunport'; gun?: 'cannon' | 'ballista' | 'slit' }
  | { kind: 'ivy'; w: number; h: number; vines: number }
  | { kind: 'moss'; w: number; h: number; count: number }
  | { kind: 'crack'; len: number };

/**
 * Something on the wall of a tower or building. `theta` runs round a cylinder (0 faces the viewer, positive to the right);
 * `x` is the offset from the middle of a flat face; `z` is the height of its foot (of its top for a banner).
 */
export type Mark = MarkKind & { theta?: number; x?: number; z?: number };

const ON_STONE = new Set<Mark['kind']>(['ivy', 'moss', 'crack']);

/** An embrasure in a thick wall: a framed opening with a cannon's muzzle, the head of a ballista bolt or a bare slit. */
function gunport(ctx: Ctx2D, stone: Stone, gun: 'cannon' | 'ballista' | 'slit'): void {
  const w = gun === 'cannon' ? 9 : 4.4;
  const h = gun === 'cannon' ? 9 : 12;
  ctx.fillStyle = mix(stone.light, stone.highlight, 0.3);
  ctx.fillRect(-w / 2 - 2, -h - 2, w + 4, h + 2.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-w / 2 - 2, -h - 2, w + 4, h + 2.6);
  ctx.fillStyle = '#1f1710';
  ctx.fillRect(-w / 2, -h, w, h);
  if (gun === 'cannon') {
    const cy = -h / 2 + 0.6;
    ctx.beginPath();
    ctx.ellipse(0, cy, 3.7, 3.4, 0, 0, TAU);
    ctx.fillStyle = '#8a6a3a';
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, cy + 0.3, 1.9, 1.8, 0, 0, TAU);
    ctx.fillStyle = '#120d09';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, cy, 2.9, Math.PI * 1.1, Math.PI * 1.65);
    ctx.strokeStyle = '#e0bd70';
    ctx.stroke();
  } else if (gun === 'ballista') {
    ctx.fillStyle = TIMBER.base;
    ctx.fillRect(-0.8, -h + 1.4, 1.6, h * 0.5);
    ctx.fillStyle = '#a9a398';
    ctx.beginPath();
    ctx.moveTo(-1.7, -h * 0.5 - 0.4);
    ctx.lineTo(1.7, -h * 0.5 - 0.4);
    ctx.lineTo(0, -h * 0.5 + 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
}

/** Paint a mark at the origin of the current transform (y up is negative). */
export function drawMark(ctx: Ctx2D, stone: Stone, rand: Rng, m: Mark): void {
  if (m.kind === 'door') {
    const w = m.w ?? 11;
    const h = m.h ?? 17;
    archOpening(ctx, 0, w, h, {
      stone,
      kind: m.arch ?? 'round',
      ring: m.ring ?? 3,
      content: () => passage(ctx, 0, w, h, { doors: m.gone ? 'none' : m.open ? 'open' : 'closed', portcullis: m.portcullis ?? 'none' }),
    });
    ctx.fillStyle = stone.light;
    ctx.fillRect(-w / 2 - 3.5, -0.5, w + 7, 3);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(-w / 2 - 3.5, -0.5, w + 7, 3);
  } else if (m.kind === 'loop') loop(ctx, 0, 0, { stone, h: m.h ?? 13, cross: m.cross });
  else if (m.kind === 'window') windowAt(ctx, 0, 0, { stone, glow: m.glow, dark: m.dark });
  else if (m.kind === 'banner') hangingBanner(ctx, 0, 0, m.w ?? 12, m.h ?? 28, { color: m.color, trim: m.trim ?? '#e0b64a', emblem: m.emblem ?? 'stripe' });
  else if (m.kind === 'shield') shield(ctx, 0, -(m.h ?? 16), m.w ?? 13, m.h ?? 16, { color: m.color, trim: m.trim ?? '#e0b64a', emblem: m.emblem ?? 'chevron' });
  else if (m.kind === 'torch') torch(ctx, 0, 0);
  else if (m.kind === 'gunport') gunport(ctx, stone, m.gun ?? 'cannon');
  else if (m.kind === 'ivy') ivy(ctx, rand, -m.w / 2, 0, m.w, m.h, m.vines);
  else if (m.kind === 'moss') moss(ctx, rand, -m.w / 2, 0, m.w, m.h, m.count);
  else crack(ctx, rand, 0, 0, m.len, stone);
}

/** Marks on a flat face standing on the ground at `y`, centred on `cx`: weathering first (`stone`), openings and cloth after (`front`). */
export function faceMarks(ctx: Ctx2D, cx: number, y: number, stone: Stone, rand: Rng, marks: readonly Mark[], layer: 'stone' | 'front'): void {
  for (const m of marks) {
    if (ON_STONE.has(m.kind) !== (layer === 'stone')) continue;
    ctx.save();
    ctx.translate(cx + (m.x ?? 0), y - (m.z ?? 0));
    drawMark(ctx, stone, rand, m);
    ctx.restore();
  }
}

export type TowerTop =
  | { kind: 'cone'; color: string; height: number; pattern?: RoofPattern; flare?: number; over?: number; ball?: string; pennant?: string; pennantLen?: number }
  | { kind: 'ring'; pole?: string; poleLen?: number; brazier?: boolean; open?: boolean };

export interface RoundTowerOptions {
  /** Centre of the base on the ground. */
  x: number;
  y: number;
  r: number;
  h: number;
  stone: Stone;
  rand: Rng;
  top: TowerTop;
  marks?: readonly Mark[];
  weather?: number;
  k?: number;
  /** False when the tower stands on a roof or a platform: no ground shadow and no grass. */
  shadow?: boolean;
}

type Surface = { x: number; y: number; r: number; k: number; stone: Stone; rand: Rng };

/** Paint the marks that sit on a cylinder (`layer` as in `faceMarks`). */
export function surfaceMarks(ctx: Ctx2D, s: Surface, marks: readonly Mark[], layer: 'stone' | 'front'): void {
  for (const m of marks) {
    if (ON_STONE.has(m.kind) !== (layer === 'stone')) continue;
    onSurface(ctx, s, m.theta ?? 0, m.z ?? 0, () => drawMark(ctx, s.stone, s.rand, m));
  }
}

/** An iron fire basket on three legs, flames and glow: a beacon. */
export function brazier(ctx: Ctx2D, x: number, y: number, s = 1): void {
  ctx.fillStyle = radialGradient(ctx, x, y - 12 * s, 0, 26 * s, [[0, rgba('#ffd27a', 0.5)], [1, rgba('#ffd27a', 0)]]);
  ctx.fillRect(x - 26 * s, y - 38 * s, 52 * s, 52 * s);
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1.6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const dx of [-5.5, 0, 5.5]) {
    ctx.moveTo(x + dx * 0.8 * s, y - 7 * s);
    ctx.lineTo(x + dx * 1.3 * s, y);
  }
  ctx.stroke();
  ctx.fillStyle = IRON;
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 9.5 * s);
  ctx.ellipse(x, y - 9.5 * s, 8 * s, 3.4 * s, 0, Math.PI, 0, true);
  ctx.lineTo(x + 5 * s, y - 5.6 * s);
  ctx.lineTo(x - 5 * s, y - 5.6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.stroke();
  const flame = (dx: number, size: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + dx * s - 3.6 * size * s, y - 10 * s);
    ctx.quadraticCurveTo(x + dx * s - 4.4 * size * s, y - 15 * s * size, x + dx * s, y - (10 + 15 * size) * s);
    ctx.quadraticCurveTo(x + dx * s + 4.4 * size * s, y - 15 * s * size, x + dx * s + 3.6 * size * s, y - 10 * s);
    ctx.closePath();
    ctx.fill();
  };
  flame(-3.2, 0.72, '#d9622b');
  flame(3.4, 0.62, '#d9622b');
  flame(0, 1, '#ee8f2c');
  flame(0.4, 0.58, '#ffd45a');
}

/** Grass tufts round the front of a round base. */
export function footTufts(ctx: Ctx2D, rand: Rng, x: number, y: number, r: number, k = DEPTH, n = 5): void {
  for (let i = 0; i < n; i++) {
    const a = rand.range(0.08, 0.92) * Math.PI;
    tuft(ctx, x - r * 1.03 * Math.cos(a), y + r * k * 1.06 * Math.sin(a) + 1, rand.range(4, 6.5), '#5f8c43', rand);
  }
}

/** A cylindrical tower seen from the front: body, things on its wall, then a conical roof or a crenellated top. Returns the centre of the top. */
export function roundTower(ctx: Ctx2D, o: RoundTowerOptions): Vec2 {
  const { x, y, r, h, stone, rand, top } = o;
  const k = o.k ?? DEPTH;
  const s: Surface = { x, y, r, k, stone, rand };
  const marks = o.marks ?? [];
  if (o.shadow !== false) groundShadow(ctx, x + r * 0.3, y + r * k * 0.45, r * 1.5, r * k * 1.45, 0.36);
  drum(ctx, {
    x,
    y,
    r,
    h,
    stone,
    rand,
    k,
    weather: o.weather,
    overlay: () => {
      stains(ctx, rand, x - r * 0.8, x + r * 0.8, y - h, 3, stone);
      surfaceMarks(ctx, s, marks, 'stone');
    },
  });
  if (o.shadow !== false) footTufts(ctx, rand, x, y, r, k);
  surfaceMarks(ctx, s, marks, 'front');

  const topY = y - h;
  if (top.kind === 'cone') {
    const tip = cone(ctx, { x, y: topY + 1, e: r + (top.over ?? 3), h: top.height, color: top.color, k, pattern: top.pattern, flare: top.flare, ball: top.ball });
    if (top.pennant) pennant(ctx, tip[0], tip[1] + 2, top.pennantLen ?? 18, top.pennant, 1);
    return tip;
  }
  ring(ctx, { x, y: topY, r, stone, rand, k, open: top.open });
  if (top.brazier) brazier(ctx, x, topY + 3);
  if (top.pole) pennant(ctx, x, topY + 2, top.poleLen ?? 26, top.pole, 1);
  return [x, topY];
}
