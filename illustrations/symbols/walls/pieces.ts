import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng, SymbolDef } from '../../kit/types';
import { INK, bush, tuft } from '../../parts/settle-geom';
import { FRONT, STONES, WALK, WALL_H, onFace, walkway, wallRun, type Stone } from '../../parts/town-fortify';
import { CLOTH, crack, hangingBanner, ivy, loop, moss, stains, torch } from '../../parts/town-fortify-detail';
import { rubble, ruinTop, walkShape, type Cut } from '../../parts/town-fortify-ruin';

/** A straight piece of the town wall, drawn the way the `wall.stone` path style draws it. It tiles every 130 px. */
const W = 130;
const BASE = 80;
const PERIOD = W / 7;
const MERLONS = { w: 10.4, gap: PERIOD - 10.4, phase: -5.2 } as const;

type Deco = 'plain' | 'slits' | 'ivy' | 'banner' | 'moss' | 'torch';

const SEGMENTS: ReadonlyArray<{ stone: Stone; weather: number; deco: Deco }> = [
  { stone: STONES.grey, weather: 0.3, deco: 'plain' },
  { stone: STONES.grey, weather: 0.4, deco: 'slits' },
  { stone: STONES.grey, weather: 0.5, deco: 'ivy' },
  { stone: STONES.warm, weather: 0.35, deco: 'banner' },
  { stone: STONES.cool, weather: 0.6, deco: 'moss' },
  { stone: STONES.grey, weather: 0.35, deco: 'torch' },
];

function inFace(ctx: Ctx2D, fn: () => void): void {
  onFace(ctx, [0, BASE], FRONT, fn);
}

function paintOnFace(ctx: Ctx2D, rand: Rng, stone: Stone, deco: Deco): void {
  stains(ctx, rand, 8, W - 12, -52, deco === 'plain' ? 5 : 3, stone);
  if (deco === 'slits') for (const x of [24, 65, 106]) loop(ctx, x + rand.range(-1.5, 1.5), -17, { stone, h: 13, cross: x === 65 });
  if (deco === 'moss') {
    moss(ctx, rand, 6, -2, W - 12, 18, 9);
    crack(ctx, rand, rand.range(40, 90), -50, 30, stone);
  }
  if (deco === 'torch') torch(ctx, 65, -28);
}

function drawSegment({ ctx, rand, variant }: { ctx: Ctx2D; rand: Rng; variant: number }): void {
  const s = SEGMENTS[variant % SEGMENTS.length]!;
  wallRun(ctx, 0, W, {
    stone: s.stone,
    rand,
    y: BASE,
    block: W / 9,
    merlons: MERLONS,
    weather: s.weather,
    overlay: () => paintOnFace(ctx, rand, s.stone, s.deco),
  });
  inFace(ctx, () => {
    if (s.deco === 'ivy') ivy(ctx, rand, 20, 0, 40, 40, 4);
    if (s.deco === 'banner') hangingBanner(ctx, 65, -46, 13, 30, { color: CLOTH.red, trim: '#e0b64a', emblem: 'chevron' });
  });
  for (let i = 0; i < 3; i++) tuft(ctx, rand.range(14, W - 14), BASE + rand.range(1, 5), rand.range(4, 6.5), '#5f8c43', rand);
}

const segment = defineSymbol({
  id: 'wall.segment',
  name: 'Wall Piece',
  category: 'walls',
  size: [W, 90],
  anchor: [0.5, 0.89],
  variants: 6,
  order: 100,
  tags: ['wall', 'town', 'stone', 'straight', 'curtain', 'rampart', 'fortification'],
  placement: 'land',
  draw: drawSegment,
});

const RUIN_BASE = 72;

interface RuinSpec {
  stone: Stone;
  cuts: Cut[];
  weather: number;
  growth: 'ivy' | 'moss' | 'bush' | 'none';
}

const RUINS: readonly RuinSpec[] = [
  { stone: STONES.grey, cuts: [{ x0: 42, x1: 90, low: 12, amp: 10 }], weather: 0.5, growth: 'ivy' },
  { stone: STONES.warm, cuts: [{ x0: 0, x1: 70, low: 20, amp: 10 }], weather: 0.5, growth: 'moss' },
  { stone: STONES.cool, cuts: [{ x0: 58, x1: 130, low: 16, amp: 8 }], weather: 0.6, growth: 'ivy' },
  { stone: STONES.grey, cuts: [{ x0: 16, x1: 46, low: 26, amp: 8 }, { x0: 80, x1: 112, low: 12, amp: 8 }], weather: 0.5, growth: 'moss' },
  { stone: STONES.dark, cuts: [{ x0: 0, x1: 130, low: 24, amp: 16 }], weather: 0.7, growth: 'bush' },
  { stone: STONES.pale, cuts: [{ x0: 30, x1: 100, low: 6, amp: 6 }], weather: 0.5, growth: 'bush' },
];

function drawRuined({ ctx, rand, variant }: { ctx: Ctx2D; rand: Rng; variant: number }): void {
  const s = RUINS[variant % RUINS.length]!;
  const { top, merlons, standing } = ruinTop(W, rand, s.cuts, MERLONS);
  const front = RUIN_BASE - WALL_H;
  const walk = walkShape(front, standing, W, rand);
  ctx.save();
  ctx.clip(walk.fill);
  walkway(ctx, 0, W, front, WALK, s.stone, { open: true });
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke(walk.edge);

  wallRun(ctx, 0, W, {
    stone: s.stone,
    rand,
    y: RUIN_BASE,
    block: W / 9,
    outline: { top, merlons },
    walk: false,
    weather: s.weather,
    overlay: () => {
      stains(ctx, rand, 6, W - 10, -WALL_H, 3, s.stone);
      if (s.growth === 'moss') moss(ctx, rand, 4, -2, W - 8, 22, 8);
      crack(ctx, rand, rand.range(10, 120), -WALL_H, 22, s.stone);
    },
  });

  for (const c of s.cuts) {
    const mid = (c.x0 + c.x1) / 2;
    const width = Math.min((c.x1 - c.x0) * 0.8, 2 * Math.min(mid - 6, W - 6 - mid));
    rubble(ctx, rand, mid, RUIN_BASE + 1, width, Math.min(c.low + 6, 24), Math.round(width / 3.4), s.stone);
  }
  onFace(ctx, [0, RUIN_BASE], FRONT, () => {
    if (s.growth === 'ivy') ivy(ctx, rand, 10, 0, 28, 36, 3);
    if (s.growth === 'bush') bush(ctx, rand.range(30, 100), 3, rand.range(7, 10), '#5f8c43', INK, rand);
  });
  for (let i = 0; i < 4; i++) tuft(ctx, rand.range(8, W - 8), RUIN_BASE + rand.range(2, 7), rand.range(4, 6.5), '#5f8c43', rand);
}

const ruined = defineSymbol({
  id: 'wall.segment.ruined',
  name: 'Ruined Wall Piece',
  category: 'walls',
  size: [W, 80],
  anchor: [0.5, 0.9],
  variants: 6,
  order: 110,
  tags: ['wall', 'ruin', 'ruined', 'broken', 'crumbled', 'breach', 'town', 'stone'],
  placement: 'land',
  draw: drawRuined,
});

export default [segment, ruined] satisfies SymbolDef[];
