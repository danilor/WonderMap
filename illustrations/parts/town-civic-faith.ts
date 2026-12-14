import { darken, lighten, mix, rgba } from '../kit/colors';
import { clipped, ellipse, linearGradient, radialGradient, shades, shape } from '../kit/draw';
import type { Vec2 } from '../kit/types';
import { INK } from './settle-geom';
import { planVolume } from './town-civic';
import type { Box, FaceCtx, FaceSpec, RoofMat, Site, WallSpec } from './town-civic';
import { doorAt, openingPath, windowAt } from './town-civic-parts';
import type { Arch, WinOpts } from './town-civic-parts';
import type { Frame } from './town-civic-plan';

/** Towers, spires and the tracery of churches and halls. */

const TAU = Math.PI * 2;
const GOLD = '#d6b04a';

const rod = (ctx: FaceCtx['ctx'], pts: Vec2[], color: string, width = 1): void => {
  shape(ctx, pts, { stroke: INK, width: width + 1, closed: false });
  shape(ctx, pts, { stroke: color, width, closed: false });
};

/* ------------------------------------------------------------------------------------ */
/* Spires                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface SpireOpts {
  u: number;
  v: number;
  /** Distance from the axis to a flat side. */
  r: number;
  z: number;
  rise: number;
  color: string;
  mat?: 'slate' | 'copper' | 'tile';
  sides?: 4 | 8;
  /** 1 is a straight cone, larger values make the flanks concave. */
  curve?: number;
  finial?: 'cross' | 'ball';
}

/** A pyramid or octagonal spire painted face by face; returns the closure that draws it. */
export function spireDraw(site: Site, o: SpireOpts): () => void {
  const { ctx, iso } = site;
  const n = o.sides ?? 4;
  const R = o.r / Math.cos(Math.PI / n);
  const curve = o.curve ?? 1.2;
  const mat = o.mat ?? 'slate';
  const ring = (a: number, t: number): Vec2 => {
    const rho = R * (1 - t) ** curve;
    return iso(o.u + rho * Math.cos(a), o.v + rho * Math.sin(a), o.z + o.rise * t);
  };
  const apex = iso(o.u, o.v, o.z + o.rise);
  const rows = Math.max(4, Math.round(o.rise / 5));
  const t = shades(o.color);
  const lerp = (p: Vec2, q: Vec2, s: number): Vec2 => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
  return () => {
    for (let k = 0; k < n; k++) {
      const phi = ((k + 1) * TAU) / n;
      if (Math.cos(phi) + Math.sin(phi) > -0.05) continue;
      const a0 = phi - Math.PI / n;
      const a1 = phi + Math.PI / n;
      const left: Vec2[] = [];
      const right: Vec2[] = [];
      for (let i = 0; i <= 8; i++) {
        left.push(ring(a0, i / 8));
        right.push(ring(a1, i / 8));
      }
      const poly = [...left, ...right.reverse()];
      const tone = mix(mix(o.color, '#fff1c8', 0.06), t.shade, Math.min(1, Math.max(0, (phi - Math.PI) / (Math.PI / 2))));
      const b0 = ring(a0, 0);
      const b1 = ring(a1, 0);
      shape(ctx, poly, { fill: linearGradient(ctx, apex[0], apex[1], (b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, [lighten(tone, 0.06), darken(tone, 0.08)]) });
      clipped(ctx, poly, () => {
        ctx.strokeStyle = rgba(t.deep, 0.5);
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
          const p0 = ring(a0, j / rows);
          const p1 = ring(a1, j / rows);
          if (j > 0) {
            ctx.moveTo(p0[0], p0[1]);
            ctx.lineTo(p1[0], p1[1]);
          }
          if (mat === 'copper') continue;
          const q0 = ring(a0, (j + 1) / rows);
          const q1 = ring(a1, (j + 1) / rows);
          const cols = Math.max(1, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 3.4));
          for (let c = 0; c < cols; c++) {
            const s = (c + (j % 2 ? 0.25 : 0.75)) / cols;
            const a = lerp(p0, p1, s);
            const b = lerp(q0, q1, s);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
          }
        }
        if (mat === 'copper') {
          for (let c = 1; c < 5; c++) {
            const a = lerp(b0, b1, c / 5);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(apex[0], apex[1]);
          }
        }
        ctx.stroke();
      });
      shape(ctx, poly, { stroke: INK, width: 1 });
    }
    if (o.finial) {
      const [ax, ay] = apex;
      rod(ctx, [[ax, ay + 0.5], [ax, ay - 7]], GOLD, 0.9);
      if (o.finial === 'cross') rod(ctx, [[ax - 2.3, ay - 4.6], [ax + 2.3, ay - 4.6]], GOLD, 0.9);
      else ellipse(ctx, ax, ay - 7.6, 1.7, 1.7, { fill: GOLD, stroke: INK, width: 0.6 });
    }
  };
}

/* ------------------------------------------------------------------------------------ */
/* Towers                                                                                */
/* ------------------------------------------------------------------------------------ */

export interface TowerStage {
  h: number;
  front?: FaceSpec;
  end?: FaceSpec;
  wall?: WallSpec;
  /** Projection (positive) or setback (negative) of the stage against the footprint. */
  grow?: number;
}

export type Crown =
  | { kind: 'hip'; rise: number; color: string; mat?: RoofMat; over?: number }
  | { kind: 'spire'; rise: number; color: string; mat?: SpireOpts['mat']; sides?: 4 | 8; curve?: number; finial?: SpireOpts['finial']; pinnacles?: number }
  | { kind: 'flat' };

export interface TowerOpts {
  x: readonly [number, number];
  y: readonly [number, number];
  z?: number;
  wall: WallSpec;
  stages: readonly TowerStage[];
  crown: Crown;
}

/** A string course between two stages. */
export const ledge = (color: string): TowerStage => ({ h: 2.2, grow: 0.9, wall: { kind: 'stone', color, bay: 6 } });

/** The stacked stages and the crown of a tower as one closure. */
export function towerParts(site: Site, fr: Frame, o: TowerOpts): { draw: () => void; top: number; box: Box } {
  const box = fr.box(o.x[0], o.x[1], o.y[0], o.y[1]);
  const { crown } = o;
  const draws: Array<() => void> = [];
  let z = o.z ?? 0;
  o.stages.forEach((s, i) => {
    const g = s.grow ?? 0;
    const hip = i === o.stages.length - 1 && crown.kind === 'hip' ? crown : undefined;
    const roof = hip && { kind: 'hip' as const, rise: hip.rise, color: hip.color, mat: hip.mat ?? 'slate', over: hip.over ?? 2.5, rake: hip.over ?? 2.5 };
    draws.push(
      planVolume(
        site,
        fr.volume({
          x: [o.x[0] - g, o.x[1] + g],
          y: [o.y[0] - g, o.y[1] + g],
          z,
          h: s.h,
          wall: s.wall ?? o.wall,
          noShadow: true,
          ...(s.front && { front: s.front }),
          ...(s.end && { end: s.end }),
          ...(roof && { roof }),
        }),
      ).draw,
    );
    z += s.h;
  });
  let top = z;
  if (crown.kind === 'hip') top += crown.rise;
  if (crown.kind === 'spire') {
    top += crown.rise + 8;
    const uc = box.u + box.a / 2;
    const vc = box.v + box.b / 2;
    const base = { z, color: crown.color, ...(crown.mat && { mat: crown.mat }) };
    const parts = [{ depth: uc + vc, draw: spireDraw(site, { ...base, u: uc, v: vc, r: Math.min(box.a, box.b) / 2 - (crown.pinnacles ? 1.4 : 0.5), rise: crown.rise, sides: crown.sides ?? 4, ...(crown.curve && { curve: crown.curve }), ...(crown.finial && { finial: crown.finial }) }) }];
    if (crown.pinnacles) {
      for (const pu of [box.u + 1.9, box.u + box.a - 1.9]) {
        for (const pv of [box.v + 1.9, box.v + box.b - 1.9]) parts.push({ depth: pu + pv, draw: spireDraw(site, { ...base, u: pu, v: pv, r: 1.9, rise: crown.pinnacles, curve: 1 }) });
      }
    }
    parts.sort((p, q) => q.depth - p.depth);
    draws.push(...parts.map((p) => p.draw));
  }
  return { draw: () => draws.forEach((d) => d()), top, box };
}

/** A freestanding tower: registers the pieces, its shadow and the room the spire needs. */
export function tower(site: Site, fr: Frame, o: TowerOpts): number {
  const t = towerParts(site, fr, o);
  site.cast(t.box, t.top * 0.7);
  site.add(t.box, t.top, t.draw, 6);
  return t.top;
}

/* ------------------------------------------------------------------------------------ */
/* Openings and tracery in the wall plane                                                */
/* ------------------------------------------------------------------------------------ */

export function roseWindow(f: FaceCtx, cx: number, cz: number, r: number, glass: readonly string[], stone: string, lobes = 8): void {
  const { ctx } = f;
  const st = f.tone(stone);
  ellipse(ctx, cx, cz, r + 1.6, r + 1.6, { fill: st, stroke: INK, width: 0.8 });
  ellipse(ctx, cx, cz, r, r, { fill: '#1d2a3a' });
  for (let k = 0; k < lobes; k++) {
    ctx.beginPath();
    ctx.moveTo(cx, cz);
    ctx.arc(cx, cz, r * 0.94, (k / lobes) * TAU, ((k + 1) / lobes) * TAU);
    ctx.closePath();
    ctx.fillStyle = rgba(f.tone(glass[k % glass.length]!), 0.92);
    ctx.fill();
  }
  ctx.fillStyle = radialGradient(ctx, cx, cz, 0, r, [rgba('#fff0c0', 0.5), rgba('#fff0c0', 0)]);
  ctx.beginPath();
  ctx.arc(cx, cz, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = st;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let k = 0; k < lobes; k++) {
    const a = (k / lobes) * TAU;
    const b = a + TAU / lobes / 2;
    ctx.moveTo(cx + Math.cos(a) * r * 0.2, cz + Math.sin(a) * r * 0.2);
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cz + Math.sin(a) * r * 0.94);
    ctx.moveTo(cx + Math.cos(b) * r * 0.74 + r * 0.16, cz + Math.sin(b) * r * 0.74);
    ctx.arc(cx + Math.cos(b) * r * 0.74, cz + Math.sin(b) * r * 0.74, r * 0.16, 0, TAU);
  }
  ctx.moveTo(cx + r * 0.46, cz);
  ctx.arc(cx, cz, r * 0.46, 0, TAU);
  ctx.stroke();
  ellipse(ctx, cx, cz, r * 0.19, r * 0.19, { fill: st, stroke: INK, width: 0.5 });
  ellipse(ctx, cx, cz, r, r, { stroke: INK, width: 0.6 });
}

export function clockFace(f: FaceCtx, cx: number, cz: number, r: number): void {
  const { ctx } = f;
  ellipse(ctx, cx, cz, r + 1.3, r + 1.3, { fill: f.tone('#c9a24a'), stroke: INK, width: 0.7 });
  ellipse(ctx, cx, cz, r, r, { fill: f.tone('#f3ead2'), stroke: rgba(INK, 0.7), width: 0.4 });
  ctx.strokeStyle = f.tone('#2e2a26');
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const r0 = r * (i % 3 === 0 ? 0.68 : 0.82);
    ctx.moveTo(cx + Math.cos(a) * r0, cz + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cz + Math.sin(a) * r * 0.94);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cz);
  ctx.lineTo(cx, cz + r * 0.72);
  ctx.moveTo(cx, cz);
  ctx.lineTo(cx + r * 0.38, cz + r * 0.22);
  ctx.stroke();
}

/** A dark belfry opening with louvres or a hanging bell. */
export function belfryAt(f: FaceCtx, x: number, z: number, w: number, h: number, o: { arch?: Arch; stone?: string; bell?: boolean } = {}): void {
  const { ctx } = f;
  const arch = o.arch ?? 'point';
  openingPath(ctx, arch, x, z, w, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = f.tone(o.stone ?? '#cfc8b6');
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.save();
  openingPath(ctx, arch, x, z, w, h);
  ctx.clip();
  ctx.fillStyle = linearGradient(ctx, 0, z + h, 0, z, ['#171210', '#2c231c']);
  ctx.fillRect(x, z, w, h);
  if (o.bell) {
    const cx = x + w / 2;
    const top = z + h * 0.78;
    const bw = Math.min(w * 0.58, 6);
    ctx.fillStyle = f.tone('#c8962e');
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.22, top);
    ctx.quadraticCurveTo(cx - bw * 0.3, z + h * 0.5, cx - bw / 2, z + h * 0.34);
    ctx.lineTo(cx + bw / 2, z + h * 0.34);
    ctx.quadraticCurveTo(cx + bw * 0.3, z + h * 0.5, cx + bw * 0.22, top);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.4;
    ctx.stroke();
  } else {
    ctx.strokeStyle = rgba('#7a6a58', 0.8);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let s = z + 1; s < z + h; s += 2.1) {
      ctx.moveTo(x, s + 1);
      ctx.lineTo(x + w, s - 0.6);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A pointed portal with nested arch rings, a carved tympanum and double doors. */
export function portal(f: FaceCtx, cx: number, w: number, h: number, o: { stone: string; door: string; rings?: number }): void {
  const { ctx } = f;
  const rings = o.rings ?? 3;
  for (let i = rings; i >= 1; i--) {
    const g = i * 1.8;
    openingPath(ctx, 'point', cx - w / 2 - g, 0, w + 2 * g, h + g * 1.15);
    ctx.fillStyle = f.tone(i % 2 ? lighten(o.stone, 0.1) : darken(o.stone, 0.1));
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.stroke();
  }
  openingPath(ctx, 'point', cx - w / 2, 0, w, h);
  ctx.fillStyle = linearGradient(ctx, 0, h, 0, 0, [f.tone('#a89c86'), f.tone('#5d5448')]);
  ctx.fill();
  ctx.fillStyle = rgba('#f0e6cc', 0.5);
  for (const [dx, dz] of [[-0.24, 0.78], [0.24, 0.78], [0, 0.88], [0, 0.7]] as const) ctx.fillRect(cx + dx * w - 0.6, h * dz, 1.2, 1.5);
  doorAt(f, cx - w / 2, w, h * 0.58, { leaves: 2, color: o.door, studs: true, frame: o.stone });
}

/* ------------------------------------------------------------------------------------ */
/* Face specs for towers and bell gables                                                 */
/* ------------------------------------------------------------------------------------ */

export const clockSpec = (r: number): FaceSpec => ({ paint: (f) => clockFace(f, f.len / 2, f.h / 2, Math.min(r, f.len * 0.36)) });

export const belfrySpec = (n: number, w: number, o: { arch?: Arch; stone?: string; bell?: boolean; h?: number } = {}): FaceSpec => ({
  paint: (f) => {
    for (let i = 0; i < n; i++) belfryAt(f, (f.len * (i + 0.5)) / n - w / 2, f.h * 0.14, w, o.h ?? f.h * 0.66, o);
  },
});

export const lancets = (zs: readonly number[], w: number, h: number, o: WinOpts = {}, n = 1): FaceSpec => ({
  paint: (f) => {
    for (const z of zs) for (let i = 0; i < n; i++) windowAt(f, (f.len * (i + 0.5)) / n - w / 2, z, w, h, { arch: 'point', ...o });
  },
});

/** A stone gable that rises above a roof ridge with a bell in an arch and a cross; paint it in screen space after the roof. */
export function bellGable(f: FaceCtx, cx: number, base: number, w: number, h: number, wall: WallSpec): void {
  const { ctx } = f;
  const x = cx - w / 2;
  const outline: Vec2[] = [[x, base - 4], [x + w, base - 4], [x + w, base + h * 0.5], [x + w * 0.74, base + h * 0.6], [cx, base + h], [x + w * 0.26, base + h * 0.6], [x, base + h * 0.5]];
  const screen = outline.map((p) => f.pt(p[0], p[1]));
  const t = shades(wall.color);
  shape(ctx, screen, { fill: linearGradient(ctx, screen[0]![0], screen[0]![1], screen[2]![0], screen[2]![1], [f.tone(lighten(wall.color, 0.04)), f.tone(darken(wall.color, 0.06))]), stroke: INK, width: 1 });
  ctx.save();
  ctx.transform(f.frame.d[0], f.frame.d[1], 0, -1, f.frame.o[0], f.frame.o[1]);
  ctx.strokeStyle = rgba(t.deep, 0.35);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let z = base; z < base + h * 0.9; z += 3.4) {
    ctx.moveTo(x + 1, z);
    ctx.lineTo(x + w - 1, z);
  }
  ctx.stroke();
  belfryAt(f, cx - w * 0.2, base + h * 0.12, w * 0.4, h * 0.36, { arch: 'round', stone: lighten(wall.color, 0.15), bell: true });
  ctx.restore();
  rod(ctx, [f.pt(cx, base + h, 0), f.pt(cx, base + h + 6, 0)], GOLD, 0.9);
  rod(ctx, [f.pt(cx - 2.2, base + h + 4, 0), f.pt(cx + 2.2, base + h + 4, 0)], GOLD, 0.9);
}
