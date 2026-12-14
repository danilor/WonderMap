import { defineSymbol } from '../kit/define';
import type { SymbolDef } from '../kit/types';
import { compose, createSite } from './town-civic';
import type { FaceCtx, FaceSpec, Site } from './town-civic';
import { doorX, facade, hangingSign, lanternAt, windowAt } from './town-civic-parts';
import type { FacadeSpec, SignOpts, WinOpts } from './town-civic-parts';
import type { DormerSpec } from './town-civic-plan';

export type Builder = (site: Site) => void;

export interface BuildingInfo {
  id: string;
  name: string;
  size: readonly [number, number];
  order: number;
  tags: readonly string[];
  anchor?: readonly [number, number];
}

/** One id of the `buildings` category; every variant is a builder that places volumes on a site. */
export function buildingSymbol(info: BuildingInfo, builders: readonly Builder[]): SymbolDef {
  return defineSymbol({
    ...info,
    category: 'buildings',
    anchor: info.anchor ?? [0.5, 0.9],
    placement: 'land',
    variants: builders.length,
    draw({ ctx, w, h, rand, variant }) {
      const site = createSite(ctx, rand);
      builders[variant % builders.length]!(site);
      site.render(w, h);
    },
  });
}

/** A street front: window grid, door, hanging sign and lanterns in one go. */

export interface SignSpec extends SignOpts {
  /** Offset from the door along the wall; negative hangs to the left of it. */
  dx?: number;
  z?: number;
}

export interface FrontSpec extends Pick<FacadeSpec, 'bay' | 'storeys' | 'cell' | 'win' | 'door' | 'ww' | 'wh' | 'base'> {
  col: number | 'mid';
  sign?: SignSpec;
  /** Lanterns beside the door, as offsets along the wall. */
  lanterns?: readonly number[];
  /** Extra details in the wall plane (shop windows, tools); `doorX` is the door's centre. */
  paint?: (f: FaceCtx, doorX: number) => void;
  after?: (f: FaceCtx, doorX: number) => void;
}

/** A small window in the gable triangle of an end wall. */
export const gableWindow = (w = 7, h = 9, o: WinOpts = {}): FaceSpec => ({ paint: (f) => windowAt(f, f.len / 2 - w / 2, f.h + 4.5, w, h, { glow: 0.5, ...o }) });

/** The same dormer repeated along the roof. */
export const dormerRow = (xs: readonly number[], base: Omit<DormerSpec, 'x'>): DormerSpec[] => xs.map((x) => ({ ...base, x }));

export function front(s: FrontSpec): FaceSpec {
  const grid = facade({ bay: s.bay, storeys: s.storeys, doorCol: s.col, cell: s.cell, win: s.win, door: s.door, ww: s.ww, wh: s.wh, base: s.base });
  return compose(grid, {
    paint: (f) => s.paint?.(f, doorX(f.len, s.bay, s.col)),
    after: (f) => {
      const dx = doorX(f.len, s.bay, s.col);
      if (s.sign) hangingSign(f, dx + (s.sign.dx ?? 15), s.sign.z ?? 32, s.sign);
      for (const o of s.lanterns ?? []) {
        const [x, y] = f.pt(dx + o, 25 + (s.base ?? 0), 2.5);
        lanternAt(f.ctx, x, y, 1, 1);
      }
      s.after?.(f, dx);
    },
  });
}
