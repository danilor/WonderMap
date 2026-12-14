import { mix, rgba } from '../kit/colors';
import { dot, line, shades } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { blobPoly, carve, limbPoly, weather, within } from './town-props-figures';
import type { Poly } from './town-props-figures';
import { INK } from './settle-geom';

/** Equestrian statues: a walking or rearing horse in profile (facing right) with an armoured rider. */

/** A closed Catmull-Rom spline through `pts`, returned as a polygon. */
export function smooth(pts: readonly Vec2[], seg = 4): Poly {
  const n = pts.length;
  const out: Poly = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    const p3 = pts[(i + 2) % n]!;
    for (let k = 0; k < seg; k++) {
      const t = k / seg;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

export type HorsePose = 'walk' | 'rear';
export type RiderKind = 'knight' | 'commander' | 'banner' | 'none';

export interface EquestrianOpts {
  /** Centre of the hooves on the ground. */
  x: number;
  y: number;
  /** Height of the withers in px. */
  s: number;
  color: string;
  /** Colour of the saddle cloth and the pennant. */
  cloth: string;
  rand: Rng;
  pose?: HorsePose;
  rider?: RiderKind;
  moss?: number;
  patina?: number;
}

export function equestrian(ctx: Ctx2D, o: EquestrianOpts): void {
  const { x, y, s } = o;
  const rear = o.pose === 'rear';
  const rider = o.rider ?? 'knight';
  const pivot: Vec2 = [-0.55, -0.55];
  const ang = rear ? -0.6 : 0;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  /** Front part of the body (everything that rotates when the horse rears). */
  const F = (u: number, v: number): Vec2 => {
    const dx = u - pivot[0];
    const dy = v - pivot[1];
    return [x + (pivot[0] + dx * ca - dy * sa) * s, y + (pivot[1] + dx * sa + dy * ca) * s];
  };
  const G = (u: number, v: number): Vec2 => [x + u * s, y + v * s];
  const t = shades(o.color);
  const deep = mix(o.color, INK, 0.3);
  const dark = mix(o.color, INK, 0.5);
  const clothT = shades(o.cloth);

  const leg = (P: (u: number, v: number) => Vec2, joints: Array<[number, number]>, widths: number[]): Poly[] => {
    const out: Poly[] = [];
    for (let i = 0; i < joints.length - 1; i++) out.push(limbPoly(P(...joints[i]!), P(...joints[i + 1]!), s * widths[i]!, s * widths[i + 1]!));
    const [hu, hv] = joints[joints.length - 1]!;
    out.push([P(hu - 0.07, hv - 0.05), P(hu + 0.1, hv - 0.05), P(hu + 0.12, hv + 0.03), P(hu - 0.07, hv + 0.03)]);
    return out;
  };

  const farHind = rear
    ? leg(G, [[-0.5, -0.62], [-0.72, -0.34], [-0.5, -0.12], [-0.46, 0]], [0.2, 0.12, 0.08, 0.08])
    : leg(G, [[-0.5, -0.66], [-0.58, -0.4], [-0.44, -0.2], [-0.4, -0.05]], [0.22, 0.12, 0.08, 0.08]);
  const nearHind = rear
    ? leg(G, [[-0.66, -0.66], [-0.92, -0.38], [-0.74, -0.12], [-0.7, 0]], [0.24, 0.13, 0.09, 0.09])
    : leg(G, [[-0.68, -0.7], [-0.82, -0.42], [-0.72, -0.12], [-0.74, 0]], [0.26, 0.13, 0.09, 0.09]);
  const farFront = rear
    ? leg(F, [[0.22, -0.64], [0.5, -0.74], [0.42, -0.5], [0.34, -0.52]], [0.2, 0.12, 0.08, 0.08])
    : leg(F, [[0.2, -0.64], [0.22, -0.34], [0.2, -0.1], [0.22, 0]], [0.2, 0.12, 0.08, 0.08]);
  const nearFront = rear
    ? leg(F, [[0.36, -0.66], [0.66, -0.62], [0.56, -0.4], [0.46, -0.42]], [0.22, 0.13, 0.09, 0.09])
    : leg(F, [[0.36, -0.66], [0.54, -0.42], [0.42, -0.26], [0.45, -0.17]], [0.22, 0.13, 0.09, 0.09]);

  carve(ctx, [...farHind, ...farFront], { color: deep, inkW: 0.85 });

  const tail = smooth([G(-0.8, -0.96), G(-0.94, -0.86), G(-1.04, -0.6), G(-1.0, -0.3), G(-0.93, -0.3), G(-0.93, -0.55), G(-0.86, -0.78)], 4);
  const tailC = carve(ctx, [tail], { color: deep, inkW: 0.85 });
  within(ctx, tailC, () => {
    for (let i = 0; i < 3; i++) line(ctx, [G(-0.9 - i * 0.03, -0.9 + i * 0.04), G(-0.99 + i * 0.01, -0.6), G(-0.97, -0.34)], rgba(t.deep, 0.5), 0.5, { smooth: true });
  });

  const barrel = smooth([F(0.46, -0.84), F(0.34, -1.02), F(0.1, -1.0), F(-0.3, -1.01), F(-0.62, -1.06), F(-0.84, -0.92), F(-0.86, -0.7), F(-0.62, -0.54), F(-0.2, -0.52), F(0.18, -0.55), F(0.42, -0.62)], 4);
  const neck = smooth([F(0.26, -1.02), F(0.38, -1.2), F(0.5, -1.36), F(0.62, -1.43), F(0.74, -1.36), F(0.9, -1.14), F(1.02, -1.0), F(1.05, -0.9), F(0.97, -0.85), F(0.86, -0.95), F(0.72, -1.05), F(0.6, -1.0), F(0.52, -0.84), F(0.3, -0.78)], 3);
  const ears: Poly = [F(0.56, -1.42), F(0.58, -1.55), F(0.66, -1.44)];
  const body = carve(ctx, [barrel, neck, ears], { color: o.color, inkW: 0.85 });
  within(ctx, body, () => {
    line(ctx, [F(-0.5, -0.86), F(-0.2, -0.82), F(0.1, -0.86)], rgba(t.deep, 0.3), 0.7, { smooth: true });
    line(ctx, [F(0.2, -0.95), F(0.4, -0.9), F(0.46, -0.72)], rgba(t.deep, 0.35), 0.6, { smooth: true });
    line(ctx, [F(0.68, -1.12), F(0.84, -1.0), F(0.96, -0.9)], rgba(t.highlight, 0.4), 0.5);
    line(ctx, [F(-0.82, -0.78), F(-0.7, -0.68), F(-0.62, -0.56)], rgba(t.deep, 0.35), 0.6, { smooth: true });
    line(ctx, [F(-0.35, -0.62), F(0.05, -0.6)], rgba(t.deep, 0.25), 0.8);
  });
  carve(ctx, [smooth([F(0.28, -1.03), F(0.4, -1.23), F(0.52, -1.38), F(0.6, -1.44), F(0.64, -1.36), F(0.58, -1.2), F(0.46, -1.06), F(0.34, -0.96)], 3)], { color: dark, inkW: 0.7 });
  carve(ctx, [smooth([F(0.64, -1.44), F(0.74, -1.38), F(0.76, -1.24), F(0.7, -1.28)], 3)], { color: dark, inkW: 0.6 });
  dot(ctx, ...F(0.8, -1.2), Math.max(0.45, s * 0.02), INK);
  dot(ctx, ...F(1.02, -0.92), Math.max(0.35, s * 0.014), rgba(INK, 0.8));
  line(ctx, [F(0.7, -1.3), F(0.88, -1.06), F(0.98, -0.93)], rgba(INK, 0.5), 0.5);

  const saddle = carve(ctx, [smooth([F(-0.5, -1.03), F(-0.08, -1.05), F(0.26, -1.03), F(0.32, -0.7), F(0.2, -0.6), F(0.0, -0.64), F(-0.2, -0.6), F(-0.4, -0.64), F(-0.55, -0.62), F(-0.58, -0.85)], 3)], { color: o.cloth, inkW: 0.8 });
  within(ctx, saddle, () => {
    for (let i = 0; i < 6; i++) {
      const u = -0.5 + i * 0.16;
      line(ctx, [F(u, -0.64), F(u + 0.03, -0.86)], rgba(clothT.deep, 0.45), 0.5, { smooth: true });
    }
    line(ctx, [F(-0.55, -0.7), F(0.3, -0.72)], rgba(clothT.highlight, 0.7), 0.7);
  });

  carve(ctx, [...nearHind, ...nearFront], { color: o.color, inkW: 0.85 });
  for (const [P, hu, hv] of [[G, -0.74, 0], [F, 0.45, rear ? -0.42 : -0.17]] as const) {
    const [hx, hy] = P(hu, hv);
    ctx.fillStyle = rgba(INK, 0.55);
    ctx.fillRect(hx - s * 0.07, hy - s * 0.035, s * 0.18, s * 0.025);
  }
  line(ctx, [F(0.82, -1.32), F(0.72, -1.12), F(0.58, -0.92), F(0.38, -0.78)], rgba(dark, 0.9), 0.6, { smooth: true });

  if (rider !== 'none') drawRider(ctx, o, F);
  weather(ctx, o.rand, body, o.color, (o.moss ?? 0) * 0.8, o.patina ?? 0);
}

function drawRider(ctx: Ctx2D, o: EquestrianOpts, F: (u: number, v: number) => Vec2): void {
  const { s } = o;
  const rider = o.rider ?? 'knight';
  const t = shades(o.color);
  const fold = rgba(t.deep, 0.5);
  const clothT = shades(o.cloth);
  const sleeve = mix(o.color, o.cloth, 0.25);

  if (rider === 'commander') {
    carve(ctx, [smooth([F(-0.06, -1.5), F(0.04, -1.58), F(-0.3, -1.4), F(-0.7, -1.1), F(-1.0, -0.86), F(-0.95, -0.7), F(-0.7, -0.74), F(-0.4, -0.86), F(-0.2, -1.0)], 3)], { color: o.cloth, inkW: 0.8 });
  }

  const leg = carve(
    ctx,
    [limbPoly(F(0.0, -1.0), F(0.26, -0.86), s * 0.2, s * 0.14), limbPoly(F(0.26, -0.86), F(0.16, -0.6), s * 0.14, s * 0.1), [F(0.1, -0.64), F(0.17, -0.67), F(0.32, -0.58), F(0.28, -0.52), F(0.1, -0.54)]],
    { color: o.color, inkW: 0.85 },
  );
  within(ctx, leg, () => line(ctx, [F(0.18, -0.92), F(0.22, -0.8)], fold, 0.5));

  const torso = carve(
    ctx,
    [
      smooth([F(-0.15, -0.98), F(0.12, -0.98), F(0.2, -1.2), F(0.2, -1.42), F(0.1, -1.56), F(-0.1, -1.56), F(-0.18, -1.4), F(-0.18, -1.2)], 3),
      blobPoly(...F(0.04, -1.7), s * 0.115, s * 0.125, 0, 12),
      [F(-0.02, -1.6), F(0.1, -1.6), F(0.12, -1.66), F(-0.02, -1.66)],
    ],
    { color: o.color, inkW: 0.85 },
  );
  within(ctx, torso, () => {
    line(ctx, [F(-0.16, -1.2), F(0.18, -1.22)], fold, 0.8);
    line(ctx, [F(-0.1, -1.38), F(0.14, -1.36)], rgba(t.highlight, 0.5), 0.6);
    line(ctx, [F(0.06, -1.55), F(0.06, -1.3)], rgba(t.deep, 0.3), 0.5);
  });

  const helm: Poly[] = [];
  if (rider === 'commander') {
    helm.push([F(-0.08, -1.8), F(-0.07, -1.9), F(-0.02, -1.84), F(0.04, -1.93), F(0.1, -1.84), F(0.15, -1.9), F(0.15, -1.8)]);
  } else {
    helm.push(smooth([F(-0.1, -1.7), F(-0.08, -1.82), F(0.03, -1.86), F(0.14, -1.8), F(0.16, -1.68), F(0.12, -1.6), F(-0.06, -1.6)], 3));
    helm.push(smooth([F(-0.02, -1.86), F(-0.16, -1.98), F(-0.34, -1.97), F(-0.44, -1.84), F(-0.32, -1.88), F(-0.18, -1.84)], 3));
  }
  const h = carve(ctx, helm, { color: o.color, inkW: 0.8 });
  if (rider !== 'commander') {
    within(ctx, h, () => {
      line(ctx, [F(0.06, -1.72), F(0.17, -1.72)], rgba(INK, 0.8), 0.9);
      line(ctx, [F(0.1, -1.8), F(0.1, -1.62)], rgba(INK, 0.35), 0.5);
    });
  } else {
    dot(ctx, ...F(0.1, -1.7), Math.max(0.35, s * 0.012), INK);
  }

  const shield = carve(ctx, [[F(-0.15, -1.5), F(0.13, -1.5), F(0.14, -1.28), F(0.0, -1.04), F(-0.16, -1.28)]], { color: mix(o.color, o.cloth, 0.55), inkW: 0.9 });
  within(ctx, shield, () => {
    line(ctx, [F(-0.01, -1.5), F(-0.01, -1.06)], rgba(clothT.highlight, 0.75), s * 0.05);
    line(ctx, [F(-0.16, -1.34), F(0.14, -1.34)], rgba(clothT.highlight, 0.75), s * 0.05);
  });
  dot(ctx, ...F(-0.01, -1.34), Math.max(0.5, s * 0.02), mix(t.highlight, '#ffffff', 0.2));

  const arm = (pts: Array<[number, number]>, widths: number[]): Poly[] => {
    const out: Poly[] = [];
    for (let i = 0; i < pts.length - 1; i++) out.push(limbPoly(F(...pts[i]!), F(...pts[i + 1]!), s * widths[i]!, s * widths[i + 1]!));
    const [hu, hv] = pts[pts.length - 1]!;
    out.push(blobPoly(...F(hu, hv), s * 0.055, s * 0.055, 0, 8));
    return out;
  };

  if (rider === 'knight') {
    carve(ctx, [limbPoly(F(0.4, -1.76), F(0.43, -2.5), s * 0.05, s * 0.016), [F(0.4, -1.76), F(0.43, -2.5), F(0.45, -2.58)], limbPoly(F(0.29, -1.76), F(0.51, -1.78), s * 0.04, s * 0.04), blobPoly(...F(0.395, -1.65), s * 0.05, s * 0.05, 0, 8)], { color: mix(o.color, '#ffffff', 0.25), inkW: 0.7 });
    line(ctx, [F(0.41, -1.8), F(0.43, -2.45)], rgba(t.highlight, 0.9), 0.5);
    carve(ctx, arm([[0.1, -1.46], [0.3, -1.6], [0.39, -1.72]], [0.14, 0.12, 0.1]), { color: sleeve, inkW: 0.85 });
  } else if (rider === 'banner') {
    const pole = F(0.38, -2.7);
    carve(ctx, [limbPoly(F(0.37, -1.2), pole, s * 0.04, s * 0.025)], { color: mix(o.color, '#ffffff', 0.1), inkW: 0.7 });
    const flag = carve(ctx, [smooth([F(0.38, -2.64), F(0.12, -2.64), F(-0.2, -2.56), F(-0.46, -2.62), F(-0.34, -2.46), F(-0.5, -2.32), F(-0.2, -2.38), F(0.12, -2.32), F(0.38, -2.34)], 3)], { color: o.cloth, inkW: 0.85 });
    within(ctx, flag, () => {
      for (let i = 0; i < 3; i++) line(ctx, [F(0.3, -2.6 + i * 0.08), F(0.0, -2.58 + i * 0.1), F(-0.3, -2.54 + i * 0.1)], rgba(clothT.highlight, 0.4), 0.5, { smooth: true });
      line(ctx, [F(0.3, -2.62), F(0.1, -2.35)], rgba(clothT.deep, 0.35), 0.5);
    });
    orbTip(ctx, pole, s * 0.045, o.color);
    carve(ctx, arm([[0.1, -1.46], [0.26, -1.44], [0.37, -1.28]], [0.14, 0.12, 0.1]), { color: sleeve, inkW: 0.85 });
  } else if (rider === 'commander') {
    carve(ctx, [limbPoly(F(0.5, -1.42), F(0.82, -1.58), s * 0.045, s * 0.07), blobPoly(...F(0.84, -1.59), s * 0.05, s * 0.05, 0, 8)], { color: mix(o.color, '#ffffff', 0.12), inkW: 0.7 });
    carve(ctx, arm([[0.1, -1.46], [0.3, -1.44], [0.5, -1.42]], [0.14, 0.12, 0.1]), { color: sleeve, inkW: 0.85 });
  }
}

function orbTip(ctx: Ctx2D, p: Vec2, r: number, color: string): void {
  const t = shades(color);
  dot(ctx, p[0], p[1], r + 0.8, INK);
  dot(ctx, p[0], p[1], r, t.light);
  dot(ctx, p[0] - r * 0.3, p[1] - r * 0.3, r * 0.45, t.highlight);
}
