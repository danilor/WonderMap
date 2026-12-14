import type { Ctx2D, Rng } from '../kit/types';
import type { Iso } from './settle-geom';
import { bees } from './town-farm-critters';
import { beeWall, bench, boxHive, logHive, skep } from './town-farm-hive';
import { flowers } from './town-farm-props';
import { fitted, softPoly } from './town-farm-shell';

/** An apiary: some bee hives of one kind with flowers and a cloud of bees. */
export interface ApiarySpec {
  kind: 'skeps' | 'boxes' | 'boles' | 'logs' | 'meadow';
  wood: string;
  /** Hive colours, used in turn. */
  tint: readonly string[];
  /** Colour of lids and caps. */
  lid: string;
  blooms: readonly string[];
  patch: string;
}

const EXTENT: Record<ApiarySpec['kind'], readonly (readonly [number, number, number])[]> = {
  skeps: [[-3, -9, 0], [40, -9, 0], [40, 10, 0], [-3, 10, 16]],
  boxes: [[-3, -8, 0], [44, -8, 0], [44, 12, 0], [-3, 12, 28]],
  boles: [[-3, -8, 0], [42, -8, 0], [42, 11, 0], [-3, 11, 24]],
  logs: [[-4, -8, 0], [40, -8, 0], [40, 14, 0], [-4, 14, 22]],
  meadow: [[-4, -8, 0], [38, -8, 0], [38, 26, 0], [-4, 26, 28]],
};

function skeps(ctx: Ctx2D, iso: Iso, s: ApiarySpec): void {
  const [bx, by] = iso(0, 0);
  bench(ctx, bx, by, 38, 9, 6, s.wood);
  s.tint.forEach((c, i) => {
    const [x, y] = iso(7.5 + i * 11.5, 4.5, 7.8);
    skep(ctx, x, y, 5.2, c);
  });
}

function boxes(ctx: Ctx2D, iso: Iso, s: ApiarySpec): void {
  const lids = [s.lid, s.tint[1] ?? s.lid, s.lid];
  [32, 17, 2].forEach((u, i) => {
    const [x, y] = iso(u, 1);
    boxHive(ctx, x, y, { w: 10, supers: i === 1 ? 2 : 3, body: s.tint[(2 - i) % s.tint.length]!, lid: lids[i]!, wood: s.wood });
  });
}

function logs(ctx: Ctx2D, iso: Iso, s: ApiarySpec): void {
  const row = [[8, 2, 4.2, 13], [20, 11, 3.8, 11], [30, 2, 4.4, 14], [14, -4, 3.6, 9]] as const;
  for (const [u, v, r, h] of [...row].sort((p, q) => q[0] + q[1] - (p[0] + p[1]))) {
    const [x, y] = iso(u, v);
    logHive(ctx, x, y, r, h, s.lid);
  }
}

function meadow(ctx: Ctx2D, iso: Iso, s: ApiarySpec): void {
  const row = [[5, 18, 3], [22, 17, 2], [0, 4, 2], [16, 3, 3], [31, 5, 2]] as const;
  [...row].sort((p, q) => q[0] + q[1] - (p[0] + p[1])).forEach(([u, v, n], i) => {
    const [x, y] = iso(u, v);
    boxHive(ctx, x, y, { w: 9, supers: n, body: s.tint[i % s.tint.length]!, lid: s.lid, wood: s.wood });
  });
}

function boles(ctx: Ctx2D, iso: Iso, s: ApiarySpec, rand: Rng): void {
  const [x, y] = iso(0, 0);
  beeWall(ctx, x, y, 40, 9, 16, s.wood, rand);
}

export function drawApiary(ctx: Ctx2D, w: number, h: number, rand: Rng, s: ApiarySpec): void {
  const pts = EXTENT[s.kind];
  const iso = fitted(w, h, pts, { dy: 3 });
  softPoly(ctx, [iso(pts[0]![0], pts[0]![1]), iso(pts[1]![0], pts[1]![1]), iso(pts[2]![0], pts[2]![1]), iso(pts[0]![0], pts[2]![1])], 0.4, s.patch);
  if (s.kind === 'skeps') skeps(ctx, iso, s);
  else if (s.kind === 'boxes') boxes(ctx, iso, s);
  else if (s.kind === 'logs') logs(ctx, iso, s);
  else if (s.kind === 'meadow') meadow(ctx, iso, s);
  else boles(ctx, iso, s, rand);
  const front = s.kind === 'meadow' ? [[-2, -3], [14, -6], [34, -4]] : [[3, -6], [20, -5], [35, -6]];
  for (const [u, v] of front) {
    const [x, y] = iso(u!, v!);
    flowers(ctx, x, y, 4, 5, s.blooms, rand);
  }
  const [bx, by] = iso(20, 5, 14);
  bees(ctx, bx, by, 8, 16, rand);
}
