import { defineSymbol } from '../../kit/define';
import type { Ctx2D, Rng, SymbolDef } from '../../kit/types';
import { INK, bush, tuft } from '../../parts/settle-geom';
import { STONES, type Stone } from '../../parts/town-fortify';
import { brokenDrum, type BrokenDrumOptions } from '../../parts/town-fortify-broken';
import { rubble } from '../../parts/town-fortify-ruin';

type Painter = { ctx: Ctx2D; rand: Rng; variant: number };

const RUIN_BASE = 92;

interface RuinSpec extends Pick<BrokenDrumOptions, 'front' | 'back' | 'marks' | 'soot' | 'inner' | 'breach' | 'weather'> {
  stone: Stone;
  /** Fallen masonry at the foot: side (-1 left, 1 right) and size. */
  heap: { side: number; w: number; n: number };
  /** Bushes on the broken top. */
  bushes?: number;
}

const RUIN: readonly RuinSpec[] = [
  {
    stone: STONES.grey,
    front: [[0, 66], [0.3, 60], [0.55, 36], [0.78, 16], [1, 24]],
    back: [[0, 78], [0.35, 74], [0.62, 52], [1, 46]],
    marks: [
      { kind: 'ivy', theta: -0.62, w: 22, h: 54, vines: 4 },
      { kind: 'door', theta: 0.2, w: 12, h: 18, gone: true },
      { kind: 'loop', theta: -0.2, z: 40 },
    ],
    inner: [{ x: 8, z: 22, w: 8, h: 15, arch: true }],
    heap: { side: 1, w: 28, n: 7 },
    bushes: 1,
  },
  {
    stone: STONES.warm,
    front: [[0, 22], [0.25, 16], [0.5, 38], [0.75, 62], [1, 68]],
    back: [[0, 46], [0.4, 52], [0.7, 72], [1, 80]],
    marks: [
      { kind: 'window', theta: 0.45, z: 38, dark: true },
      { kind: 'moss', theta: -0.1, w: 24, h: 20, count: 8 },
      { kind: 'crack', theta: 0.6, z: 52, len: 22 },
      { kind: 'loop', theta: 0.05, z: 34 },
    ],
    inner: [{ x: -10, z: 24, w: 8, h: 14 }],
    heap: { side: -1, w: 28, n: 7 },
    weather: 0.6,
  },
  {
    stone: STONES.dark,
    front: [[0, 32], [0.3, 22], [0.6, 34], [1, 26]],
    back: [[0, 48], [0.3, 40], [0.7, 54], [1, 40]],
    marks: [
      { kind: 'ivy', theta: -0.2, w: 34, h: 28, vines: 5 },
      { kind: 'moss', theta: 0.5, w: 20, h: 14, count: 6 },
      { kind: 'door', theta: 0.05, w: 11, h: 15, arch: 'flat', gone: true },
    ],
    heap: { side: 1, w: 24, n: 6 },
    bushes: 3,
    weather: 0.7,
  },
  {
    stone: STONES.pale,
    front: [[0, 54], [0.3, 46], [0.55, 26], [1, 40]],
    back: [[0, 84], [0.5, 78], [1, 62]],
    marks: [
      { kind: 'door', theta: -0.1, w: 12, h: 17, gone: true },
      { kind: 'loop', theta: 0.5, z: 28 },
    ],
    inner: [{ x: -4, z: 30, w: 9, h: 20, arch: true }, { x: 14, z: 26, w: 6, h: 11 }],
    soot: true,
    heap: { side: 1, w: 26, n: 6 },
  },
  {
    stone: STONES.cool,
    front: [[0, 62], [0.5, 68], [1, 58]],
    back: [[0, 64], [0.5, 56], [1, 42]],
    marks: [
      { kind: 'ivy', theta: 0.5, w: 20, h: 46, vines: 4 },
      { kind: 'window', theta: -0.5, z: 38, dark: true },
      { kind: 'loop', theta: -0.1, z: 46 },
    ],
    breach: { x: 4, z: 3, w: 18, h: 30 },
    heap: { side: -1, w: 30, n: 8 },
    bushes: 1,
    weather: 0.55,
  },
];

function drawRuined({ ctx, rand, variant }: Painter): void {
  const s = RUIN[variant % RUIN.length]!;
  const x = 45;
  const y = RUIN_BASE;
  const { front } = brokenDrum(ctx, { x, y, r: 28, stone: s.stone, rand, front: s.front, back: s.back, marks: s.marks, soot: s.soot, inner: s.inner, breach: s.breach, weather: s.weather });
  for (let i = 0; i < (s.bushes ?? 0); i++) {
    const st = rand.pick(front.filter((f) => f.h > 18));
    bush(ctx, (st.x0 + st.x1) / 2 + rand.range(-2, 2), y - st.h - 2, rand.range(5, 7.5), '#5f8c43', INK, rand);
  }
  rubble(ctx, rand, x + s.heap.side * 27, y + 9, s.heap.w, 8, s.heap.n, s.stone);
  for (const dx of [-0.85, 0.2, 0.95]) tuft(ctx, x + dx * 28, y + rand.range(10, 13), rand.range(4, 6.5), '#5f8c43', rand);
}

const ruined = defineSymbol({
  id: 'wall.tower.ruined',
  name: 'Ruined Tower',
  category: 'walls',
  size: [90, 112],
  anchor: [0.5, RUIN_BASE / 112],
  variants: 5,
  order: 220,
  tags: ['tower', 'ruin', 'ruined', 'wall', 'town', 'broken', 'ivy', 'stone'],
  placement: 'land',
  draw: drawRuined,
});

export default [ruined] satisfies SymbolDef[];
