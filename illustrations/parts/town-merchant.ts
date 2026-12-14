import { mix, rgba } from '../kit/colors';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { drawBox, ironBand, quadOf, rope } from './town-cart';
import type { Proj } from './town-cart';
import { SACK, barrel, crate, log, sack } from './town-cart-load';
import { bolt, bunch, lantern, pan, strand, vessel } from './town-stock';
import type { Vessel } from './town-stock';
import type { Bed } from './town-wagon';

/** What a merchant wagon sells and carries: wares on the shelf behind the counter, things hung under the awning and goods lashed to the tail. */

export type Ware = 'pots' | 'bottles' | 'cloth';
export type Hang = 'pans' | 'strands' | 'herbs' | 'lanterns' | 'none';
export type Tail = 'barrels' | 'crates' | 'sacks' | 'pots' | 'chest';

export interface Stock {
  ware: Ware;
  /** Colours of the wares (clay, glass or cloth). */
  tones: readonly string[];
  hang: Hang;
  tail: Tail;
}

const SHELF_Z = 8;

/** The shelf board along the back wall and the wares standing on it. */
export function shelf(ctx: Ctx2D, rand: Rng, P: Proj, bed: Bed, st: Stock): void {
  const back = bed.y1 - (bed.th ?? 1.7);
  drawBox(ctx, P, { x0: bed.x0 + 2, x1: bed.x1 - 2, y0: back - 4.5, y1: back, z0: bed.floor + SHELF_Z - 1.4, z1: bed.floor + SHELF_Z }, { wood: bed.wood, rand, rows: 1, topRows: 2, dim: 0.2 });
  const n = st.ware === 'cloth' ? 5 : 7;
  const [x0, x1] = [bed.x0 + 6, bed.x1 - 6];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    const p = P(x, back - 2.4, bed.floor + SHELF_Z);
    const tone = st.tones[i % st.tones.length]!;
    if (st.ware === 'cloth') {
      const half = ((x1 - x0) / n) * 0.46;
      bolt(ctx, p[0] - half, p[0] + half, p[1] - 2.3, 2.3, tone, rgba('#1b1209', 0.3));
      if (i % 2 === 0) bolt(ctx, p[0] - half * 0.8, p[0] + half * 0.8, p[1] - 6.9, 2.3, st.tones[(i + 2) % st.tones.length]!);
    } else {
      const kinds: readonly Vessel[] = st.ware === 'pots' ? ['jug', 'urn', 'jar', 'jug'] : ['bottle', 'jar', 'bottle', 'bottle'];
      vessel(ctx, p[0], p[1] + 0.6, rand.range(8.2, 10.4), tone, kinds[i % kinds.length]!);
    }
  }
}

/** Things dangling from the awning's front edge. */
export function hangings(ctx: Ctx2D, rand: Rng, P: Proj, bed: Bed, st: Stock, eave: number): void {
  const y = -2;
  const xs = [bed.x0 + 9, bed.x0 + (bed.x1 - bed.x0) * 0.42, bed.x1 - 12];
  xs.forEach((x, i) => {
    const hook = P(x, y, eave - 3);
    const tone = st.tones[i % st.tones.length]!;
    if (st.hang === 'pans') pan(ctx, hook, i === 1 ? 4.6 : 3.8);
    else if (st.hang === 'strands') strand(ctx, hook, 12 + (i % 2) * 5, i === 1 ? '#d8c590' : '#c4a86a');
    else if (st.hang === 'herbs') bunch(ctx, rand, hook, 11, tone);
    else if (st.hang === 'lanterns' && i !== 1) lantern(ctx, hook[0], hook[1], 9);
  });
}

/** The goods lashed to the back: they stand on a plank ledge behind the tail board. */
export function tailGoods(ctx: Ctx2D, rand: Rng, P: Proj, bed: Bed, st: Stock): void {
  const z = bed.floor - 0.6;
  const x = bed.x0 - 4.6;
  drawBox(ctx, P, { x0: x - 4.6, x1: bed.x0, y0: 2, y1: bed.y1 - 2, z0: z - 1.8, z1: z }, { wood: bed.wood, rand, rows: 1, topRows: 3 });
  const at = (y: number, dz = 0): Vec2 => P(x, y, z + dz);
  switch (st.tail) {
    case 'barrels':
      barrel(ctx, ...at(16.5), 10.4, 12.4, { wood: '#c9a46b' });
      barrel(ctx, ...at(8.5), 10.4, 12.4, { wood: '#a3744a' });
      barrel(ctx, ...at(12.6, 11.5), 10.4, 12.4, { wood: '#8b6038', fill: '#b7432f' });
      break;
    case 'crates':
      crate(ctx, P, rand, { x0: x - 4, x1: x + 3.4, y0: 11.5, y1: 19, z0: z, z1: z + 8 }, '#c9a46b');
      crate(ctx, P, rand, { x0: x - 4.2, x1: x + 3.2, y0: 3, y1: 10.8, z0: z, z1: z + 8 }, '#b8905a');
      crate(ctx, P, rand, { x0: x - 3.4, x1: x + 3, y0: 4.5, y1: 11.5, z0: z + 8, z1: z + 15.6 }, '#d3b57c');
      break;
    case 'sacks':
      sack(ctx, ...at(16), 11.6, 13.4, SACK.burlap, 0.2);
      sack(ctx, ...at(8.5), 11.6, 13.4, SACK.flour, -0.3);
      sack(ctx, ...at(12.2, 10), 10.8, 12.4, SACK.grey, 0.3);
      break;
    case 'pots':
      crate(ctx, P, rand, { x0: x - 4.4, x1: x + 3.6, y0: 4, y1: 18, z0: z, z1: z + 6 }, '#c9a46b');
      st.tones.slice(0, 4).forEach((tone, i) => {
        const p = P(x - 0.4, 15.4 - i * 3.8, z + 6);
        vessel(ctx, p[0], p[1], 11 - (i % 2) * 2, tone, i % 2 ? 'jug' : 'urn');
      });
      break;
    case 'chest': {
      const box = { x0: x - 4.2, x1: x + 3.8, y0: 3.5, y1: 17.5, z0: z, z1: z + 7 };
      drawBox(ctx, P, box, { wood: mix(bed.wood, '#6b4a2b', 0.35), rand, rows: 2, topRows: 3 });
      drawBox(ctx, P, { ...box, x0: box.x0 - 0.5, x1: box.x1 + 0.5, z0: z + 7, z1: z + 10 }, { wood: mix(bed.wood, '#6b4a2b', 0.2), rand, rows: 1, topRows: 3 });
      ironBand(ctx, quadOf(P, [box.x0, box.y0, z], [box.x1 - box.x0, 0, 0], [0, 0, 7]), 0.5, 0.12);
      log(ctx, P, x - 3.6, x + 3.4, 10.5, z + 12.4, 2.4, '#b9a67e');
      break;
    }
  }
  rope(ctx, P(x + 3.2, 3, z + 5), P(bed.x0 + 1, 2.5, z + 8), 2.2);
}
