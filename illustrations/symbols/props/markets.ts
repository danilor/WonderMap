import { mix, rgba } from '../../kit/colors';
import { defineSymbol } from '../../kit/define';
import { clipped, dot, ellipse, groundShadow, line, linearGradient, shades, shape } from '../../kit/draw';
import { TAU } from '../../kit/math';
import type { Ctx2D, Rng, Vec2 } from '../../kit/types';
import { ROOF } from '../../parts/building';
import { makeIso } from '../../parts/settle-geom';
import { CLOTHS, INK, LEAF, METALS, STONES, TIMBER, beam, flowers, grassClump, ivy, leaf, mossPatch, post } from '../../parts/town-props';
import { orb } from '../../parts/town-props-figures';
import { gableRoof } from '../../parts/town-props-roof';
import { column, cylinder, obelisk, slab, stoneBox } from '../../parts/town-props-stone';

/* ------------------------------------------------------------------------------------ */
/* Market cross                                                                          */
/* ------------------------------------------------------------------------------------ */

type CrossKind = 'latin' | 'celtic' | 'obelisk' | 'canopy' | 'timber' | 'spire' | 'pillar';

interface CrossSpec {
  kind: CrossKind;
  stone: string;
  steps: number;
  moss: number;
  ivy?: boolean;
  roof?: string;
}

const CROSSES: readonly CrossSpec[] = [
  { kind: 'latin', stone: STONES.gray, steps: 3, moss: 0.35 },
  { kind: 'celtic', stone: STONES.warm, steps: 3, moss: 0.1 },
  { kind: 'obelisk', stone: STONES.pale, steps: 3, moss: 0 },
  { kind: 'canopy', stone: STONES.gray, steps: 2, moss: 0.15, roof: ROOF.red },
  { kind: 'timber', stone: STONES.cold, steps: 2, moss: 0.4, ivy: true },
  { kind: 'spire', stone: STONES.slate, steps: 3, moss: 0.1 },
  { kind: 'pillar', stone: STONES.marble, steps: 3, moss: 0 },
];

interface CrossShape {
  w0: number;
  w1: number;
  armY: number;
  armH: number;
  armW: number;
  top: number;
  flare?: number;
}

/** Outline of an upright cross standing on (bx, by). */
function crossPts(bx: number, by: number, o: CrossShape): Vec2[] {
  const f = o.flare ?? 0;
  const yA = by + o.armY;
  const yB = yA - o.armH;
  const h1 = o.w1 / 2;
  const yT = by + o.top;
  return [
    [bx - o.w0 / 2, by],
    [bx - h1, yA],
    [bx - o.armW, yA + f],
    [bx - o.armW, yB - f],
    [bx - h1, yB],
    [bx - h1 - f, yT],
    [bx + h1 + f, yT],
    [bx + h1, yB],
    [bx + o.armW, yB - f],
    [bx + o.armW, yA + f],
    [bx + h1, yA],
    [bx + o.w0 / 2, by],
  ];
}

function drawMarketCross(ctx: Ctx2D, rand: Rng, s: CrossSpec): void {
  const cx = 35;
  const cy = 67;
  const iso = makeIso(cx, cy);
  const t = shades(s.stone);
  groundShadow(ctx, cx + 4, cy + 4, 31, 11, 0.3);
  grassClump(ctx, rand, cx - 26, cy + 8, 5, 6);
  let z = 0;
  const a0 = s.kind === 'canopy' ? 16 : 17.5;
  for (let i = 0; i < s.steps; i++) {
    const a = a0 - i * 3;
    stoneBox(ctx, iso, { a, b: a, h: 3.4, z0: z, color: s.stone, rand, row: 3.4, block: 15 });
    z += 3.4;
  }
  const spot = (u: number, v: number, zz: number): Vec2 => iso(u, v, zz);

  switch (s.kind) {
    case 'latin':
    case 'celtic': {
      stoneBox(ctx, iso, { a: 6.5, b: 6.5, h: 7, z0: z, color: s.stone, rand, row: 3.5, block: 8 });
      stoneBox(ctx, iso, { a: 5, b: 5, h: 2.4, z0: z + 7, color: s.stone, rand, row: 2.4, block: 8, top: t.highlight });
      const [bx, by] = spot(0, 0, z + 9.4);
      const celtic = s.kind === 'celtic';
      const pts = crossPts(bx, by + 1.5, celtic ? { w0: 5.6, w1: 4.6, armY: -22, armH: 5, armW: 10.5, top: -36, flare: 1.4 } : { w0: 5, w1: 4, armY: -24, armH: 4.8, armW: 9.5, top: -38 });
      if (celtic) {
        const ry = -22 - 2.5 + 1.5;
        for (let i = 4; i >= 0; i--) {
          const o = (i / 4) * 3.4;
          ellipse(ctx, bx + o * 0.866, by + ry - o * 0.5, 9, 9, { stroke: INK, width: 3.7 });
        }
        for (let i = 4; i >= 1; i--) {
          const o = (i / 4) * 3.4;
          ellipse(ctx, bx + o * 0.866, by + ry - o * 0.5, 9, 9, { stroke: t.shade, width: 2.3 });
        }
        ellipse(ctx, bx, by + ry, 9, 9, { stroke: INK, width: 3.7 });
        ellipse(ctx, bx, by + ry, 9, 9, { stroke: mix(t.base, t.light, 0.4), width: 2.4 });
        ellipse(ctx, bx - 0.5, by + ry - 0.5, 9, 9, { stroke: rgba(t.highlight, 0.7), width: 0.6 });
      }
      slab(ctx, pts, { thick: 3.4, color: s.stone, rand, wear: 0.45 + s.moss });
      clipped(ctx, pts, () => {
        const eng = rgba(t.deep, 0.5);
        line(ctx, [[bx - 0.3, by - 1], [bx - 0.3, by + (celtic ? -33 : -35)]], eng, 0.5);
        if (celtic) {
          for (let i = 0; i < 5; i++) {
            const y = by - 3 - i * 3.1;
            line(ctx, [[bx - 1.7, y], [bx, y - 1.5], [bx + 1.7, y], [bx, y + 1.4], [bx - 1.7, y]], eng, 0.5);
          }
          for (const sx of [-1, 1]) line(ctx, [[bx + sx * 6, by - 22.5], [bx + sx * 7.5, by - 22.5], [bx + sx * 8.6, by - 20.5]], eng, 0.5);
        } else {
          ellipse(ctx, bx, by - 23, 2.1, 2.1, { stroke: eng, width: 0.5 });
          line(ctx, [[bx - 7, by - 24.5], [bx + 7, by - 24.5]], rgba(t.highlight, 0.5), 0.5);
        }
        if (s.moss > 0.2) for (let i = 0; i < 3; i++) mossPatch(ctx, rand, bx + rand.range(-3, 3), by - rand.range(2, 12), rand.range(1.6, 3), rand.range(1, 1.8));
      });
      break;
    }
    case 'obelisk': {
      stoneBox(ctx, iso, { a: 7.5, b: 7.5, h: 6, z0: z, color: s.stone, rand, row: 3, block: 8 });
      stoneBox(ctx, iso, { a: 6.2, b: 6.2, h: 2.2, z0: z + 6, color: s.stone, rand, row: 2.2, block: 9, top: t.highlight });
      const apex = obelisk(ctx, iso, { a0: 4.9, a1: 2.9, h: 40, tip: 8, color: s.stone, rand, z0: z + 8.2 });
      orb(ctx, apex[0], apex[1] - 1.6, 1.9, METALS.gold);
      break;
    }
    case 'canopy': {
      const q = 8.4;
      const zc = z;
      const colH = 25;
      const col = (u: number, v: number): void => {
        const [px, py] = spot(u, v, zc);
        cylinder(ctx, { cx: px, cy: py, r: 2, r1: 1.9, h: colH, color: s.stone, rand, courses: 5, cap: s.stone });
        cylinder(ctx, { cx: px, cy: py, r: 2.9, h: 2.2, color: s.stone, rand, courses: 1 });
      };
      col(q, q);
      stoneBox(ctx, iso, { a: 3.2, b: 3.2, h: colH, z0: zc, color: s.stone, rand, row: 4, block: 6 });
      col(-q, q);
      col(q, -q);
      col(-q, -q);
      gableRoof(ctx, iso, { u: 14, w: 12.5, zEave: zc + colH, rise: 12, kind: 'tile', color: s.roof ?? ROOF.red, rand, gable: TIMBER.dark, trim: TIMBER.dark });
      const top = spot(0, 0, zc + colH + 12);
      orb(ctx, top[0], top[1] - 1.6, 1.8, METALS.gold);
      break;
    }
    case 'timber': {
      stoneBox(ctx, iso, { a: 5.5, b: 5.5, h: 3.6, z0: z, color: s.stone, rand, row: 3.6, block: 8 });
      const [bx, by] = spot(0, 0, z + 3.6);
      post(ctx, bx, by + 2, by - 44, 5.2, TIMBER.oak, { rand });
      beam(ctx, [bx - 11.5, by - 31], [bx + 11.5, by - 31], 4.4, TIMBER.oak, { rand });
      for (const sx of [-1, 1]) {
        beam(ctx, [bx + sx * 2.2, by - 24.5], [bx + sx * 7.5, by - 29.5], 2.2, TIMBER.dark, { rand, inkW: 0.7 });
        dot(ctx, bx + sx * 10.3, by - 31, 0.7, METALS.iron);
        dot(ctx, bx + sx * 6.3, by - 31, 0.7, METALS.iron);
      }
      shape(ctx, [[bx - 4.6, by - 44.5], [bx + 4.6, by - 44.5], [bx, by - 52]], { fill: TIMBER.red, stroke: INK, width: 1 });
      line(ctx, [[bx - 3.4, by - 45.4], [bx, by - 50.6]], rgba('#ffffff', 0.35), 0.5);
      if (s.ivy) {
        ivy(ctx, rand, [[bx - 2.6, by + 1], [bx + 1.2, by - 8], [bx - 1.6, by - 17], [bx + 1.8, by - 26], [bx - 0.6, by - 33]], 1.7);
        ivy(ctx, rand, [[bx + 5, by - 31.5], [bx + 9, by - 29.5], [bx + 12, by - 28.5]], 1.4);
      }
      flowers(ctx, rand, bx + 2, by + 2, 8, 2.5, 5, ['#e9e4d8', '#e7b8c8', '#f2d45c'], 0.9);
      break;
    }
    case 'spire': {
      stoneBox(ctx, iso, { a: 8.6, b: 8.6, h: 6, z0: z, color: s.stone, rand, row: 3, block: 8 });
      const zA = z + 6;
      stoneBox(ctx, iso, { a: 7, b: 7, h: 11, z0: zA, color: s.stone, rand, row: 3.7, block: 7 });
      for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) {
        const [px, py] = spot(u * 7, v * 7, zA + 11);
        obelisk(ctx, makeIso(px, py), { a0: 1.6, a1: 1.1, h: 3.5, tip: 4.6, color: s.stone, rand });
      }
      const zB = zA + 11;
      stoneBox(ctx, iso, { a: 5.4, b: 5.4, h: 12, z0: zB, color: s.stone, rand, row: 4, block: 6 });
      stoneBox(ctx, iso, { a: 6.4, b: 6.4, h: 2, z0: zB + 12, color: s.stone, rand, row: 2, block: 9, top: t.highlight });
      const apex = obelisk(ctx, iso, { a0: 4.1, a1: 1.5, h: 9, tip: 11, color: s.stone, rand, z0: zB + 14 });
      line(ctx, [[apex[0], apex[1] + 0.5], [apex[0], apex[1] - 5]], INK, 2.4);
      line(ctx, [[apex[0] - 2.4, apex[1] - 2.6], [apex[0] + 2.4, apex[1] - 2.6]], INK, 2.4);
      line(ctx, [[apex[0], apex[1] + 0.2], [apex[0], apex[1] - 4.6]], METALS.gold, 1.1);
      line(ctx, [[apex[0] - 2, apex[1] - 2.6], [apex[0] + 2, apex[1] - 2.6]], METALS.gold, 1.1);
      break;
    }
    case 'pillar': {
      stoneBox(ctx, iso, { a: 7.2, b: 7.2, h: 6, z0: z, color: s.stone, rand, row: 3, block: 8 });
      const [px, py] = spot(0, 0, z + 6);
      const topDisc = column(ctx, { cx: px, cy: py, r: 3.9, h: 40, color: s.stone, rand, fluted: true, ends: true });
      const ty = topDisc.cy;
      ellipse(ctx, px, ty - 1.2, 6, 3, { fill: INK });
      ellipse(ctx, px, ty - 1.6, 5.6, 2.8, { fill: shades(s.stone).light });
      orb(ctx, px, ty - 5.4, 4.2, METALS.gold);
      line(ctx, [[px, ty - 9.4], [px, ty - 14]], INK, 2);
      line(ctx, [[px, ty - 9.6], [px, ty - 13.6]], METALS.gold, 0.9);
      break;
    }
  }
  if (s.moss > 0.2) {
    grassClump(ctx, rand, cx + 24, cy + 5, 4, 5);
    grassClump(ctx, rand, cx - 3, cy + 17, 3.5, 4);
  }
}

/* ------------------------------------------------------------------------------------ */
/* Maypole                                                                               */
/* ------------------------------------------------------------------------------------ */

type PoleKind = 'classic' | 'hoops' | 'birch' | 'spiral' | 'harvest' | 'yule' | 'maibaum';

interface PoleSpec {
  kind: PoleKind;
  wood: string;
  stripes?: [string, string];
  ribbons: string[];
  crown: string[];
}

const POLES: readonly PoleSpec[] = [
  { kind: 'classic', wood: TIMBER.pine, ribbons: [CLOTHS.red, CLOTHS.gold, CLOTHS.blue, CLOTHS.white, CLOTHS.green, CLOTHS.purple], crown: ['#f4e9d0', '#e7b8c8', '#f2d45c', '#d9534f'] },
  { kind: 'hoops', wood: TIMBER.oak, ribbons: [CLOTHS.blue, CLOTHS.gold, CLOTHS.white, CLOTHS.gold], crown: ['#f2d45c', '#f4e9d0', '#6aa5d8', '#e7b8c8'] },
  { kind: 'birch', wood: TIMBER.birch, ribbons: ['#e8b4c0', '#b9d3a8', '#f0dc8c', '#b6c8e8', '#e8d2f0'], crown: ['#f4e9d0', '#ffffff', '#f0dc8c'] },
  { kind: 'spiral', wood: TIMBER.pine, stripes: ['#b8352c', '#efe6d2'], ribbons: [CLOTHS.red, CLOTHS.white, CLOTHS.red, CLOTHS.gold], crown: ['#f4e9d0'] },
  { kind: 'harvest', wood: TIMBER.oak, ribbons: [CLOTHS.orange, CLOTHS.gold, '#8a5a34', CLOTHS.red, CLOTHS.gold], crown: ['#e0a63a', '#d9772c', '#b5532e'] },
  { kind: 'yule', wood: TIMBER.dark, ribbons: [CLOTHS.red, CLOTHS.white, CLOTHS.red, CLOTHS.green], crown: ['#d94a3d', '#f4e9d0'] },
  { kind: 'maibaum', wood: TIMBER.pine, stripes: ['#4f7fb8', '#efe6d2'], ribbons: [CLOTHS.blue, CLOTHS.white, CLOTHS.blue, CLOTHS.white], crown: ['#f4e9d0'] },
];

function ribbonLine(ctx: Ctx2D, pts: Vec2[], color: string, w: number): void {
  const t = shades(color);
  line(ctx, pts, INK, w + 1.2, { smooth: true });
  line(ctx, pts, color, w, { smooth: true });
  line(ctx, pts.map(([x, y]): Vec2 => [x - w * 0.2, y - w * 0.14]), rgba(t.highlight, 0.7), 0.5, { smooth: true });
}

function wreathArc(ctx: Ctx2D, rand: Rng, cx: number, cy: number, rx: number, ry: number, front: boolean, blooms: readonly string[], n: number, greens: readonly string[] = [LEAF.dark, LEAF.base, LEAF.light]): void {
  const items: Array<{ x: number; y: number; k: number }> = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand.range(-0.1, 0.1);
    if (Math.sin(a) > 0 !== front) continue;
    items.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, k: i });
  }
  for (const p of items) leaf(ctx, p.x + rand.range(-0.6, 0.6), p.y + rand.range(-0.6, 0.6), rand.range(1.7, 2.5), rand.range(0, TAU), greens[p.k % greens.length]!);
  for (const p of items) {
    if (p.k % 2) continue;
    const c = blooms[p.k % blooms.length]!;
    for (let k = 0; k < 5; k++) dot(ctx, p.x + Math.cos(k * 1.256) * 1.1, p.y + Math.sin(k * 1.256) * 0.9, 0.85, c);
    dot(ctx, p.x, p.y, 0.6, '#f2d45c');
  }
}

function drawMaypole(ctx: Ctx2D, rand: Rng, s: PoleSpec): void {
  const cx = 30;
  const gy = 116;
  const top = s.kind === 'maibaum' ? 22 : 12;
  const w0 = 4.6;
  const w1 = 3.4;
  const tp = shades(s.wood);
  groundShadow(ctx, cx + 5, gy + 3, 25, 7, 0.28);

  // Root mound with stones.
  ellipse(ctx, cx, gy + 1, 9.5, 3.8, { fill: INK });
  ellipse(ctx, cx, gy, 9, 3.4, { fill: '#7a6a4a' });
  ellipse(ctx, cx - 1, gy - 0.6, 7, 2.4, { fill: '#9a8a62' });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    ellipse(ctx, cx + Math.cos(a) * 7, gy + 0.5 + Math.sin(a) * 2.6, 2.5, 1.7, { fill: shades(STONES.gray).base, stroke: INK, width: 0.7 });
  }

  const ends: Vec2[] = [];
  const nRib = s.ribbons.length;
  const small = s.kind === 'maibaum';
  const wrapTop = top + { classic: 11, hoops: 13, birch: 15, spiral: 17, harvest: 25, yule: 20, maibaum: 8 }[s.kind];
  const wrapBot = wrapTop + (small ? 11 : 21);
  for (let i = 0; i < nRib; i++) {
    const th = (i / nRib) * TAU + 0.45;
    const reach = (small ? 16 : 23) + rand.range(-3, 3);
    ends.push([cx + Math.cos(th) * reach, gy - 2 + Math.sin(th) * reach * 0.5]);
  }
  const ribbonPts = (end: Vec2, k: number): Vec2[] => {
    const out: Vec2[] = [];
    const sag = rand.range(-2, 3);
    const phase = rand.range(0, TAU);
    const amp = small ? 0.8 : 1.5;
    const x0 = cx + (end[0] - cx) * 0.1;
    for (let j = 0; j <= 9; j++) {
      const f = j / 9;
      const x = x0 + (end[0] - x0) * Math.pow(f, 0.8) + Math.sin(f * 7 + phase) * amp * f;
      const y = wrapBot + (end[1] - wrapBot) * f + Math.sin(f * Math.PI) * sag;
      out.push([x, y + (k % 2) * 0.3]);
    }
    return out;
  };
  const drawRibbons = (front: boolean): void => {
    ends.forEach((e, i) => {
      if (e[1] > gy - 2 !== front) return;
      ribbonLine(ctx, ribbonPts(e, i), s.ribbons[i]!, small ? 1.9 : 2.4);
    });
  };
  drawRibbons(false);

  // Pole.
  const poleShape: Vec2[] = [[cx - w0 / 2, gy], [cx - w1 / 2, top], [cx + w1 / 2, top], [cx + w0 / 2, gy]];
  shape(ctx, poleShape, { fill: linearGradient(ctx, cx - w0 / 2, 0, cx + w0 / 2, 0, [[0, tp.highlight], [0.3, tp.light], [0.65, tp.base], [1, tp.shade]]), stroke: INK, width: 1, join: 'miter' });
  clipped(ctx, poleShape, () => {
    if (s.stripes) {
      for (let y = gy + 6; y > top - 6; y -= 8) {
        shape(ctx, [[cx - 4, y], [cx + 4, y - 5], [cx + 4, y - 8.5], [cx - 4, y - 3.5]], { fill: rgba(s.stripes![0], 0.92) });
        shape(ctx, [[cx - 4, y - 3.5], [cx + 4, y - 8.5], [cx + 4, y - 12], [cx - 4, y - 7]], { fill: rgba(s.stripes![1], 0.92) });
      }
      ctx.fillStyle = linearGradient(ctx, cx - 2.3, 0, cx + 2.3, 0, [rgba('#ffffff', 0.25), 'rgba(255,255,255,0)', rgba(INK, 0.25)]);
      ctx.fillRect(cx - 3, top, 6, gy - top);
    } else if (s.kind === 'birch') {
      for (let i = 0; i < 16; i++) {
        const y = rand.range(top + 6, gy - 3);
        const x = cx + rand.range(-1.5, 1);
        line(ctx, [[x, y], [x + rand.range(0.6, 1.4), y + rand.range(-0.2, 0.2)]], rgba('#2a2015', 0.75), rand.range(0.4, 0.8));
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const x = cx + rand.range(-1.6, 1.6);
        const y = rand.range(top + 4, gy - 8);
        line(ctx, [[x, y], [x + rand.range(-0.2, 0.2), y + rand.range(5, 14)]], rgba(tp.deep, 0.4), 0.4);
      }
    }
  });
  line(ctx, [[cx - w0 * 0.3, gy - 2], [cx - w1 * 0.3, top + 2]], rgba(tp.highlight, 0.45), 0.5);

  drawRibbons(true);

  // Ribbons wound round the upper pole before they fan out.
  const rows = Math.round((wrapBot - wrapTop) / 2.5);
  for (let k = 0; k < rows; k++) {
    const y = wrapTop + k * 2.5;
    const c = s.ribbons[k % nRib]!;
    const t = shades(c);
    line(ctx, [[cx - 3.4, y + 1.5], [cx + 3.4, y - 1.2]], INK, 3.1);
    line(ctx, [[cx - 3.1, y + 1.5], [cx + 3.1, y - 1.2]], c, 2);
    line(ctx, [[cx - 2.7, y + 0.9], [cx + 1.2, y - 0.4]], rgba(t.highlight, 0.7), 0.5);
  }
  line(ctx, [[cx - 3.4, wrapBot + 1.2], [cx + 3.4, wrapBot - 1.5]], INK, 1);

  const crownY = top + (s.kind === 'maibaum' ? 0 : 6);
  switch (s.kind) {
    case 'classic': {
      wreathArc(ctx, rand, cx, crownY + 1, 10, 4.2, false, s.crown, 14);
      wreathArc(ctx, rand, cx, crownY + 1, 10, 4.2, true, s.crown, 14);
      line(ctx, [[cx, top + 3], [cx, top - 5]], INK, 1.8);
      shape(ctx, [[cx + 0.5, top - 5], [cx + 9.5, top - 3.3], [cx + 0.5, top - 0.8]], { fill: CLOTHS.red, stroke: INK, width: 0.9 });
      dot(ctx, cx, top - 5.6, 1.5, METALS.gold);
      break;
    }
    case 'hoops': {
      const barY = top + 9;
      beam(ctx, [cx - 15, barY], [cx + 15, barY], 2.6, TIMBER.dark, { rand, inkW: 0.8 });
      for (const sx of [-1, 1]) {
        const hx = cx + sx * 14;
        line(ctx, [[hx, barY], [hx, barY + 3]], INK, 1);
        const hy = barY + 11;
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * TAU;
          leaf(ctx, hx + Math.cos(a) * 7.4, hy + Math.sin(a) * 7.4, rand.range(1.7, 2.3), a + 1.57, [LEAF.dark, LEAF.base, LEAF.light][k % 3]!);
        }
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * TAU + 0.2;
          dot(ctx, hx + Math.cos(a) * 7.4, hy + Math.sin(a) * 7.4, 1.2, s.crown[k % s.crown.length]!);
        }
      }
      for (let i = 0; i < 9; i++) leaf(ctx, cx + (i % 2 ? 2.4 : -2.4), top + 18 + i * 8.2, 2, i * 1.3, [LEAF.dark, LEAF.base, LEAF.light][i % 3]!);
      shape(ctx, [[cx - 2, barY - 1], [cx, top - 4], [cx + 2, barY - 1]], { fill: TIMBER.dark, stroke: INK, width: 0.8 });
      dot(ctx, cx, top - 4.6, 1.6, METALS.gold);
      break;
    }
    case 'birch': {
      for (let i = 0; i < 26; i++) {
        const a = rand.range(0, TAU);
        const d = Math.sqrt(rand.next());
        leaf(ctx, cx + Math.cos(a) * 11 * d, crownY - 1 + Math.sin(a) * 8 * d - 3, rand.range(2, 3), rand.range(0, TAU), [LEAF.dark, LEAF.base, LEAF.light, LEAF.moss][i % 4]!);
      }
      for (let i = 0; i < 5; i++) dot(ctx, cx + rand.range(-8, 8), crownY - 1 + rand.range(-6, 4), 1.1, s.crown[i % s.crown.length]!);
      break;
    }
    case 'spiral': {
      shape(ctx, [[cx + 0.6, top + 1.5], [cx + 11, top + 3.6], [cx + 7.4, top + 5.8], [cx + 11, top + 8], [cx + 0.6, top + 9.8]], { fill: CLOTHS.red, stroke: INK, width: 0.9, join: 'round' });
      line(ctx, [[cx + 1.5, top + 3.4], [cx + 8, top + 4.4]], rgba('#ffffff', 0.4), 0.6);
      orb(ctx, cx, top - 1.4, 3.6, METALS.gold);
      break;
    }
    case 'harvest': {
      for (let i = 0; i < 15; i++) {
        const a = -2.35 + (i / 14) * 1.56;
        const lx = cx + Math.cos(a) * 12;
        const ly = top + 8 + Math.sin(a) * 10;
        line(ctx, [[cx, top + 9], [lx, ly]], '#b8892f', 0.8);
        ellipse(ctx, lx, ly, 1.1, 2.4, { fill: '#e0b648', stroke: '#6a4a1c', width: 0.45, rotation: a + 1.5 });
      }
      line(ctx, [[cx - 3, top + 8.5], [cx + 3, top + 9.7]], INK, 2.2);
      line(ctx, [[cx - 3, top + 8.5], [cx + 3, top + 9.7]], CLOTHS.red, 1.2);
      wreathArc(ctx, rand, cx, top + 16, 8.5, 3.4, false, s.crown, 12, ['#a8822f', '#c9a23c', '#8a6a24']);
      wreathArc(ctx, rand, cx, top + 16, 8.5, 3.4, true, s.crown, 12, ['#a8822f', '#c9a23c', '#8a6a24']);
      break;
    }
    case 'yule': {
      for (const [dx, dy, r] of [[-7, 7, 5], [7, 6, 5], [0, 3, 6.4], [-3, -4, 5], [4, -5, 4.2]] as const) {
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * TAU;
          line(ctx, [[cx + dx, top + 6 + dy], [cx + dx + Math.cos(a) * r, top + 6 + dy + Math.sin(a) * r * 0.8]], k % 2 ? '#2c5a34' : '#3f7a44', 1.5);
        }
      }
      for (const [dx, dy] of [[-6, 9], [6, 8], [0, 5], [-2, -3], [3, -3]] as const) dot(ctx, cx + dx, top + 6 + dy, 1.5, '#d94a3d');
      shape(ctx, [[cx, top + 5], [cx - 5, top + 2], [cx - 4, top + 8], [cx, top + 6], [cx + 4, top + 8], [cx + 5, top + 2]], { fill: CLOTHS.red, stroke: INK, width: 0.8 });
      orb(ctx, cx, top - 5, 2.2, METALS.gold);
      break;
    }
    case 'maibaum': {
      const tiers: Array<[number, number, number]> = [[0, 5, 11], [-6, 6, 14], [-12, 7, 16]];
      for (const [dy, hh, ww] of tiers) {
        const base = top + 6 + dy + hh * 1.2;
        shape(ctx, [[cx, base - hh * 1.9], [cx + ww / 2, base], [cx + ww / 4, base - 1.5], [cx, base + 0.5], [cx - ww / 4, base - 1.5], [cx - ww / 2, base]], { fill: LEAF.dark, stroke: INK, width: 0.9 });
        line(ctx, [[cx - ww * 0.22, base - 1.2], [cx - 1, base - hh * 1.4]], rgba(LEAF.light, 0.6), 0.7);
      }
      for (let i = 0; i < 4; i++) {
        const by = top + 22 + i * 18;
        const sx = i % 2 ? 1 : -1;
        line(ctx, [[cx + sx * 2, by - 3], [cx + sx * 6, by]], INK, 1.1);
        const bx = cx + sx * 8;
        shape(ctx, [[bx - 4, by], [bx + 4, by], [bx + 4, by + 8], [bx, by + 10], [bx - 4, by + 8]], { fill: [TIMBER.blue, TIMBER.red, TIMBER.green, TIMBER.pine][i]!, stroke: INK, width: 0.9 });
        dot(ctx, bx, by + 4.4, 1.6, i % 2 ? '#efe6d2' : METALS.gold);
        line(ctx, [[bx - 2.5, by + 2], [bx + 2.5, by + 2]], rgba('#ffffff', 0.35), 0.5);
      }
      break;
    }
  }

  // Posies and grass around the foot.
  flowers(ctx, rand, cx, gy + 3, 14, 3, 7, s.crown.length > 1 ? s.crown : ['#f4e9d0', '#e7b8c8'], 0.9);
  grassClump(ctx, rand, cx - 12, gy + 4, 5, 5);
  grassClump(ctx, rand, cx + 13, gy + 5, 4.5, 5);
}

export default [
  defineSymbol({
    id: 'prop.market-cross',
    name: 'Market Cross',
    category: 'props',
    size: [70, 90],
    anchor: [0.5, 67 / 90],
    variants: CROSSES.length,
    layer: 'object',
    order: 22,
    tags: ['market', 'cross', 'monument', 'obelisk', 'square', 'steps'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawMarketCross(ctx, rand, CROSSES[variant % CROSSES.length]!),
  }),
  defineSymbol({
    id: 'prop.maypole',
    name: 'Maypole',
    category: 'props',
    size: [60, 130],
    anchor: [0.5, 116 / 130],
    variants: POLES.length,
    layer: 'object',
    order: 23,
    tags: ['maypole', 'festival', 'ribbons', 'village green', 'spring'],
    placement: 'land',
    draw: ({ ctx, rand, variant }) => drawMaypole(ctx, rand, POLES[variant % POLES.length]!),
  }),
];
