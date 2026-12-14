import { groundShadow } from '../kit/draw';
import type { Ctx2D, Rng, Vec2 } from '../kit/types';
import { INK } from './nature-common';
import { clothPoly, darken, disc, fold, inkEllipse, inkLine, inkPoly, lighten, litBall, mix, shades, sideFill, thin } from './town-people-ink';
import { paintHead } from './town-people-head';
import { BOOTS, GOLD, STEEL } from './town-people-palette';
import { BEHIND_PROPS, FRONT_PROPS, paintProp } from './town-people-props';
import type { Gfx, Layer, Outfit, OutfitKind, PersonSpec, Pose, PoseName, Rig } from './town-people-types';

const OUTLINE = 0.9;

/** How far below the hips each garment hangs, and the lowest it may reach. */
const HANG: Record<OutfitKind, readonly [number, number]> = { tunic: [3.3, 0.2], dress: [7.0, -0.5], robe: [7.6, -0.4], doublet: [2.6, 0], armor: [3.0, 0.2] };

const hemOf = (kind: OutfitKind, rig: Rig): number => Math.min(rig.hipY + HANG[kind][0], HANG[kind][1]);

/** Hand offsets are from the shoulder, foot offsets from the standing place: `[x, y]` with y negative for a lifted foot. */
export const POSES: Record<PoseName, Pose> = {
  stand: { handL: [-0.7, 7], handR: [0.7, 7], footL: [0, 0], footR: [0, 0] },
  walk: { handL: [-1.2, 6.2], handR: [1.6, 6.6], footL: [-0.4, 0.8], footR: [0.8, -1.6], lean: 0.5 },
  talk: { handL: [-0.8, 6.8], handR: [3.6, 2.4], elbowR: 1.4, footL: [-0.3, 0.3], footR: [0.4, 0] },
  wave: { handL: [-0.7, 7], handR: [2.8, -4.4], elbowR: 1.8, footL: [0, 0], footR: [0, 0] },
  carry: { handL: [4.3, 5.6], handR: [-4.3, 5.6], elbowL: 0.8, elbowR: 0.8, footL: [-0.2, 0.2], footR: [0.2, 0] },
  hips: { handL: [1.2, 5.2], handR: [-1.2, 5.2], elbowL: 2.4, elbowR: 2.4, footL: [-0.5, 0], footR: [0.5, 0] },
  cheer: { handL: [-1.6, -5.8], handR: [1.6, -5.8], elbowL: 1.6, elbowR: 1.6, footL: [-0.5, 0], footR: [0.5, 0] },
  pray: { handL: [3.3, 3.6], handR: [-3.3, 3.6], elbowL: 1.2, elbowR: 1.2, footL: [0, 0], footR: [0, 0] },
  hold: { handL: [3.0, 3.9], handR: [-3.0, 3.9], elbowL: 0.9, elbowR: 0.9, footL: [0, 0], footR: [0, 0] },
  guard: { handL: [0.9, 4.4], handR: [1.5, 2.8], elbowL: 0.4, elbowR: 0.3, footL: [-0.5, 0], footR: [0.5, 0] },
  swing: { handL: [-0.7, 6.6], handR: [2.2, -5.4], elbowR: 1.6, footL: [-0.6, 0.4], footR: [0.8, 0], lean: -0.4 },
  offer: { handL: [-2.8, 4.8], handR: [2.8, 4.8], elbowL: 1.8, elbowR: 1.8, footL: [-0.4, 0], footR: [0.4, 0] },
  point: { handL: [-0.7, 7], handR: [6.2, 1.0], elbowR: 0.4, footL: [-0.3, 0.3], footR: [0.4, 0] },
  crouch: { sink: 3.4, lean: 1.8, handL: [2.4, 6], handR: [-1, 6.2], footL: [-1.6, 0.4], footR: [1.8, 0], kneeL: 1.4, kneeR: 1.4 },
  sit: { sink: 6.2, handL: [0.9, 6.4], handR: [-0.9, 6.4], footL: [3.6, 0.9], footR: [-3.6, 0.9], kneeL: 4.4, kneeR: 4.4, elbowL: 0.4, elbowR: 0.4 },
  run: { handL: [-0.9, 3.8], handR: [2.6, -1.4], elbowL: 1.8, elbowR: 1.8, footL: [-2, -2.2], footR: [2.2, 0.6], lean: 1.4, kneeL: 1, kneeR: 1 },
  salute: { handL: [-0.7, 7], handR: [-0.1, -3.3], elbowR: 2.2, footL: [0, 0], footR: [0, 0] },
  aim: { handL: [4.0, 0.3], handR: [6.4, 0.5], elbowL: 0.2, elbowR: 0.2, footL: [-1.2, 0.3], footR: [1.4, 0], lean: 0.4 },
  lift: { handL: [-0.7, 7], handR: [0.5, -0.9], elbowR: 1.4, footL: [-0.4, 0.8], footR: [0.8, -1.4], lean: 0.5 },
  play: { handL: [-3.0, -0.8], handR: [-2.6, 5.6], elbowL: 0.6, elbowR: 0.8, footL: [-0.3, 0.3], footR: [0.5, 0] },
  yoke: { handL: [-2.6, 0.4], handR: [2.6, 0.4], elbowL: 0.5, elbowR: 0.5, footL: [-0.4, 0.8], footR: [0.8, -1.4], lean: 0.4 },
};

function buildRig(spec: PersonSpec, p: Pose): Rig {
  const girth = spec.girth ?? 1;
  const view = spec.view ?? 'front';
  const hipY = -8 + (p.sink ?? 0);
  const lean = (p.lean ?? 0) + (spec.stoop ?? 0) * 2.8;
  const al = Math.abs(lean);
  const sx = lean * (view === 'front' ? 0.3 : 0.9);
  const shY = hipY - 7.9 + al * 0.3;
  const half = 4.2 * (0.55 + 0.45 * girth);
  const hipX = 1.9 * (0.7 + 0.3 * girth);
  const shoulderL: Vec2 = [sx - half, shY];
  const shoulderR: Vec2 = [sx + half, shY];
  const handL: Vec2 = [shoulderL[0] + p.handL[0], shoulderL[1] + p.handL[1]];
  const handR: Vec2 = [shoulderR[0] + p.handR[0], shoulderR[1] + p.handR[1]];
  const elbow = (s: Vec2, h: Vec2, push: number, side: number): Vec2 => [(s[0] + h[0]) / 2 + side * push, (s[1] + h[1]) / 2 + 0.3];
  const hipL: Vec2 = [sx * 0.3 - hipX, hipY];
  const hipR: Vec2 = [sx * 0.3 + hipX, hipY];
  const footL: Vec2 = [hipL[0] + p.footL[0], p.footL[1]];
  const footR: Vec2 = [hipR[0] + p.footR[0], p.footR[1]];
  const knee = (h: Vec2, f: Vec2, push: number, side: number): Vec2 => [(h[0] + f[0]) / 2 + side * push, (h[1] + f[1]) / 2 - 0.3];
  return {
    head: [lean * (view === 'front' ? 0.5 : 1.5), shY - 3.9 + al * 0.4],
    shoulderL,
    shoulderR,
    elbowL: elbow(shoulderL, handL, p.elbowL ?? 0.8, -1),
    elbowR: elbow(shoulderR, handR, p.elbowR ?? 0.8, 1),
    handL,
    handR,
    hipL,
    hipR,
    kneeL: knee(hipL, footL, p.kneeL ?? 0.4, -1),
    kneeR: knee(hipR, footR, p.kneeR ?? 0.4, 1),
    footL,
    footR,
    face: view === 'side' ? 1 : 0,
    half,
    waist: [sx * 0.5, hipY - 1.2],
    hipY,
  };
}

/** The silhouette of a garment, kept for the layers drawn over it. */
interface Torso {
  pts: Vec2[];
  top: number;
  hem: number;
  cx: number;
  half: number;
}

function torsoBase(rig: Rig): { cx: number; top: number } {
  return { cx: (rig.shoulderL[0] + rig.shoulderR[0]) / 2, top: rig.shoulderL[1] };
}

function tunic(g: Gfx, o: Outfit, rig: Rig, skin: string): Torso {
  const { cx, top } = torsoBase(rig);
  const { half, hipY } = rig;
  const hem = hemOf('tunic', rig);
  const pts: Vec2[] = [[cx - half, top + 0.7], [cx - 1.7, top - 0.6], [cx + 1.7, top - 0.6], [cx + half, top + 0.7], [cx + half * 0.88, hipY - 2], [cx + half + 0.4, hem], [cx - half - 0.4, hem], [cx - half * 0.88, hipY - 2]];
  clothPoly(g, pts, o.body, 1.2);
  if (o.trim) {
    inkPoly(g, [[cx - half - 0.4, hem], [cx - half - 0.3, hem - 0.9], [cx + half + 0.3, hem - 0.9], [cx + half + 0.4, hem]], o.trim, 0.3, g.lw * 0.6);
  }
  fold(g, [[cx + half * 0.35, top + 3], [cx + half * 0.5, hem - 1.2]], o.body);
  fold(g, [[cx - half * 0.3, hipY - 1], [cx - half * 0.4, hem - 1]], o.body, 0.28);
  inkEllipse(g, cx, top - 0.1, 1.9, 1.0, skin, 0, g.lw * 0.7);
  return { pts, top, hem, cx, half };
}

function dress(g: Gfx, o: Outfit, rig: Rig, skin: string): Torso {
  const { cx, top } = torsoBase(rig);
  const { half, hipY } = rig;
  const hem = hemOf('dress', rig);
  const flare = half * 1.3 + 0.7;
  const pts: Vec2[] = [[cx - half, top + 0.7], [cx - 1.9, top - 0.5], [cx + 1.9, top - 0.5], [cx + half, top + 0.7], [cx + half * 0.74, hipY - 2.4], [cx + half * 1.0, hipY + 0.6], [cx + flare, hem], [cx + flare * 0.5, hem + 0.8], [cx, hem + 1.0], [cx - flare * 0.5, hem + 0.8], [cx - flare, hem], [cx - half * 1.0, hipY + 0.6], [cx - half * 0.74, hipY - 2.4]];
  clothPoly(g, pts, o.body, 1.3);
  if (o.trim) {
    inkPoly(g, [[cx - flare, hem], [cx - flare * 0.5, hem + 0.8], [cx, hem + 1.0], [cx + flare * 0.5, hem + 0.8], [cx + flare, hem], [cx + flare - 0.2, hem - 1.1], [cx - flare + 0.2, hem - 1.1]], o.trim, 0.3, g.lw * 0.6);
  }
  fold(g, [[cx + 1.2, hipY - 1], [cx + flare * 0.42, hem - 1.4]], o.body);
  fold(g, [[cx - 1.8, hipY - 1], [cx - flare * 0.45, hem - 1.2]], o.body, 0.28);
  inkEllipse(g, cx, top - 0.1, 1.9, 1.0, skin, 0, g.lw * 0.7);
  return { pts, top, hem, cx, half };
}

function robe(g: Gfx, o: Outfit, rig: Rig, skin: string): Torso {
  const { cx, top } = torsoBase(rig);
  const { half, hipY } = rig;
  const hem = hemOf('robe', rig);
  const flare = half * 1.22 + 0.6;
  const pts: Vec2[] = [[cx - half - 0.1, top + 0.7], [cx - 2.0, top - 0.6], [cx + 2.0, top - 0.6], [cx + half + 0.1, top + 0.7], [cx + half * 0.92, hipY - 2], [cx + flare, hem], [cx + flare * 0.5, hem + 0.7], [cx, hem + 0.9], [cx - flare * 0.5, hem + 0.7], [cx - flare, hem], [cx - half * 0.92, hipY - 2]];
  clothPoly(g, pts, o.body, 1.3);
  if (o.trim) {
    inkPoly(g, [[cx - flare, hem], [cx - flare * 0.5, hem + 0.7], [cx, hem + 0.9], [cx + flare * 0.5, hem + 0.7], [cx + flare, hem], [cx + flare - 0.2, hem - 1.0], [cx - flare + 0.2, hem - 1.0]], o.trim, 0.3, g.lw * 0.6);
  }
  fold(g, [[cx + 1.4, top + 4], [cx + flare * 0.45, hem - 1.2]], o.body);
  fold(g, [[cx - 1.6, top + 4], [cx - flare * 0.5, hem - 1.2]], o.body, 0.3);
  inkEllipse(g, cx, top - 0.1, 2.0, 1.0, skin, 0, g.lw * 0.7);
  return { pts, top, hem, cx, half };
}

function doublet(g: Gfx, o: Outfit, rig: Rig, skin: string): Torso {
  const { cx, top } = torsoBase(rig);
  const { half, hipY } = rig;
  const hem = hemOf('doublet', rig);
  const pts: Vec2[] = [[cx - half, top + 0.7], [cx - 1.8, top - 0.6], [cx + 1.8, top - 0.6], [cx + half, top + 0.7], [cx + half * 0.74, hipY - 2.3], [cx + half + 0.8, hem], [cx - half - 0.8, hem], [cx - half * 0.74, hipY - 2.3]];
  clothPoly(g, pts, o.body, 1.2);
  if (o.trim) {
    inkPoly(g, [[cx - half - 0.8, hem], [cx - half - 0.7, hem - 0.9], [cx + half + 0.7, hem - 0.9], [cx + half + 0.8, hem]], o.trim, 0.3, g.lw * 0.6);
    thin(g, [[cx, top + 0.7], [cx, hipY - 2.5]], o.trim, 0.5, 0.9);
    for (const y of [top + 2.2, top + 4.0, top + 5.8]) disc(g, cx, y, 0.34, GOLD);
  }
  inkEllipse(g, cx, top - 0.1, 1.8, 0.95, skin, 0, g.lw * 0.7);
  return { pts, top, hem, cx, half };
}

function armor(g: Gfx, o: Outfit, rig: Rig): Torso {
  const { cx, top } = torsoBase(rig);
  const { half, hipY } = rig;
  const t = shades(o.body);
  const hem = hemOf('armor', rig);
  const pts: Vec2[] = [[cx - half, top + 0.9], [cx - 1.8, top - 0.5], [cx + 1.8, top - 0.5], [cx + half, top + 0.9], [cx + half * 0.8, hipY - 2.2], [cx + half * 0.95, hipY - 0.8], [cx - half * 0.95, hipY - 0.8], [cx - half * 0.8, hipY - 2.2]];
  clothPoly(g, pts, o.body, 1.5);
  thin(g, [[cx, top + 0.6], [cx, hipY - 1.4]], t.deep, 0.45, 0.55);
  thin(g, [[cx - half * 0.55, top + 1.6], [cx - half * 0.55, top + 4.4]], t.highlight, 0.6, 0.8);
  for (let i = 0; i < 3; i++) {
    const w = half * (0.95 + i * 0.08);
    const y = hipY - 1.0 + i * 1.3;
    inkPoly(g, [[cx - w, y], [cx + w, y], [cx + w + 0.2, y + 1.7], [cx - w - 0.2, y + 1.7]], sideFill(g.ctx, o.body, cx - w, cx + w), 0.5, g.lw * 0.8);
  }
  return { pts, top, hem, cx, half };
}

function garment(g: Gfx, spec: PersonSpec, rig: Rig): Torso {
  const o = spec.outfit;
  switch (o.kind) {
    case 'dress':
      return dress(g, o, rig, spec.skin);
    case 'robe':
      return robe(g, o, rig, spec.skin);
    case 'doublet':
      return doublet(g, o, rig, spec.skin);
    case 'armor':
      return armor(g, o, rig);
    default:
      return tunic(g, o, rig, spec.skin);
  }
}

/** A leg from hip to foot with a boot. */
function leg(g: Gfx, hip: Vec2, knee: Vec2, foot: Vec2, color: string, boot: string, steel: boolean): void {
  inkLine(g, [hip, knee, [foot[0], foot[1] - 1.3]], 3.1, color, { edge: g.lw * 0.9 });
  const bootTop: Vec2 = [foot[0], foot[1] - 3.1];
  inkLine(g, [bootTop, [foot[0], foot[1] - 1.1]], 3.3, boot, { shade: false });
  inkEllipse(g, foot[0] + 0.5, foot[1] - 0.45, 2.3, 1.35, steel ? mix(boot, '#ffffff', 0.2) : boot);
  thin(g, [[foot[0] - 1.1, foot[1] - 0.9], [foot[0] + 1.2, foot[1] - 0.9]], lighten(boot, 0.35), 0.4, 0.7);
}

function legs(g: Gfx, spec: PersonSpec, rig: Rig): void {
  const o = spec.outfit;
  const long = o.kind === 'dress' || o.kind === 'robe';
  const steel = o.kind === 'armor';
  const color = o.legs ?? (steel ? o.body : '#6b4c33');
  const boot = o.boots ?? (steel ? mix(o.body, '#000000', 0.15) : BOOTS[0]!);
  if (long) {
    for (const f of [rig.footL, rig.footR]) {
      inkEllipse(g, f[0] + 0.5, f[1] - 0.5, 2.2, 1.3, boot);
    }
    return;
  }
  const order = rig.footL[1] <= rig.footR[1] ? [0, 1] : [1, 0];
  const split = o.layers?.find((l): l is Extract<Layer, { kind: 'split' }> => l.kind === 'split');
  for (const i of order) {
    if (i === 0) leg(g, rig.hipL, rig.kneeL, rig.footL, split?.color ?? color, boot, steel);
    else leg(g, rig.hipR, rig.kneeR, rig.footR, color, boot, steel);
  }
}

function cape(g: Gfx, l: Extract<Layer, { kind: 'cape' }>, t: Torso): void {
  const { cx, top, half } = t;
  const hem = Math.min(t.hem + 0.9, 0.6);
  const w = half + 3.2;
  const pts: Vec2[] = [[cx - half - 0.4, top + 0.2], [cx - 2, top - 0.8], [cx + 2, top - 0.8], [cx + half + 0.4, top + 0.2], [cx + w, hem - 4], [cx + w + 0.6, hem], [cx + w * 0.5, hem + 0.7], [cx, hem + 0.4], [cx - w * 0.5, hem + 0.7], [cx - w - 0.6, hem], [cx - w, hem - 4]];
  clothPoly(g, pts, l.color, 1.3);
  if (l.lining) {
    inkPoly(g, [[cx - w - 0.6, hem], [cx - w * 0.5, hem + 0.7], [cx, hem + 0.4], [cx + w * 0.5, hem + 0.7], [cx + w + 0.6, hem], [cx + w + 0.3, hem - 1.2], [cx - w - 0.3, hem - 1.2]], l.lining, 0.3, g.lw * 0.6);
  }
  fold(g, [[cx - w * 0.6, top + 4], [cx - w * 0.7, hem - 1]], l.color);
  fold(g, [[cx + w * 0.6, top + 4], [cx + w * 0.72, hem - 1]], l.color, 0.3);
}

function layerOver(g: Gfx, l: Layer, t: Torso, spec: PersonSpec, rig: Rig): void {
  const { cx, top, hem, half } = t;
  const { hipY } = rig;
  const { ctx } = g;
  switch (l.kind) {
    case 'belt': {
      const y = hipY - 2.3;
      inkPoly(g, [[cx - half * 0.88, y], [cx + half * 0.88, y], [cx + half * 0.9, y + 1.15], [cx - half * 0.9, y + 1.15]], l.color, 0.2, g.lw * 0.75);
      inkPoly(g, [[cx - 0.8, y - 0.2], [cx + 0.8, y - 0.2], [cx + 0.8, y + 1.35], [cx - 0.8, y + 1.35]], GOLD, 0.2, g.lw * 0.6);
      break;
    }
    case 'rope': {
      const y = hipY - 2.3;
      inkPoly(g, [[cx - half * 0.88, y], [cx + half * 0.88, y], [cx + half * 0.9, y + 1.0], [cx - half * 0.9, y + 1.0]], l.color, 0.2, g.lw * 0.7);
      inkLine(g, [[cx + 1.2, y + 0.6], [cx + 1.6, y + 3.4], [cx + 1.2, y + 5.2]], 1.5, l.color, { shade: false, edge: g.lw * 0.6 });
      disc(g, cx + 1.3, y + 0.7, 0.8, l.color);
      break;
    }
    case 'apron': {
      const y0 = top + 2.4;
      const y1 = Math.min(hem + 0.1, 0.1);
      inkPoly(g, [[cx - half * 0.6, y0], [cx + half * 0.6, y0], [cx + half * 0.85, y1], [cx - half * 0.85, y1]], sideFill(ctx, l.color, cx - half, cx + half), 0.5);
      thin(g, [[cx - half * 0.6, y0 + 0.2], [cx - half * 0.75, top + 0.4]], darken(l.color, 0.35), 0.5, 0.8);
      thin(g, [[cx + half * 0.6, y0 + 0.2], [cx + half * 0.75, top + 0.4]], darken(l.color, 0.35), 0.5, 0.8);
      fold(g, [[cx + 0.6, y0 + 2], [cx + 0.9, y1 - 0.8]], l.color, 0.3);
      break;
    }
    case 'stripes': {
      ctx.save();
      ctx.beginPath();
      t.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.clip();
      for (let y = top + 1.4; y < hem; y += 2.5) {
        ctx.fillStyle = l.color;
        ctx.fillRect(cx - half - 1, y, half * 2 + 2, 1.2);
      }
      ctx.restore();
      break;
    }
    case 'split': {
      ctx.save();
      ctx.beginPath();
      t.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = sideFill(ctx, l.color, cx - half, cx);
      ctx.fillRect(cx - half - 1, top - 1, half + 1, hem - top + 2);
      ctx.restore();
      thin(g, [[cx, top - 0.3], [cx, hem]], g.ink, 0.5, 0.8);
      break;
    }
    case 'patches': {
      for (const [dx, dy, s] of [[-2.2, 3.0, 1.9], [1.8, 5.2, 1.7], [-0.6, 7.2, 1.5]] as const) {
        const y = top + dy;
        if (y > hem - 0.6) continue;
        inkPoly(g, [[cx + dx - s / 2, y - s / 2], [cx + dx + s / 2, y - s / 2], [cx + dx + s / 2, y + s / 2], [cx + dx - s / 2, y + s / 2]], l.color, 0.2, g.lw * 0.6);
        thin(g, [[cx + dx - s / 2 + 0.2, y], [cx + dx + s / 2 - 0.2, y]], g.ink, 0.25, 0.6);
      }
      break;
    }
    case 'tabard': {
      const y0 = top + 0.9;
      const y1 = Math.min(hem + 0.6, 0.6);
      const w = half * 0.84;
      inkPoly(g, [[cx - w, y0], [cx + w, y0], [cx + w * 1.08, y1], [cx, y1 + 0.6], [cx - w * 1.08, y1]], sideFill(ctx, l.color, cx - w, cx + w), 0.7);
      if (l.emblem) {
        const my = top + 4.2;
        if (l.mark === 'chevron') thin(g, [[cx - 2.2, my + 1.6], [cx, my - 0.6], [cx + 2.2, my + 1.6]], l.emblem, 1.1);
        else if (l.mark === 'bar') thin(g, [[cx, top + 1.2], [cx, y1 - 0.4]], l.emblem, 1.7);
        else if (l.mark === 'diamond') inkPoly(g, [[cx, my - 1.9], [cx + 1.5, my], [cx, my + 1.9], [cx - 1.5, my]], l.emblem, 0.2, g.lw * 0.5);
        else if (l.mark === 'cross') {
          thin(g, [[cx, my - 1.9], [cx, my + 2.1]], l.emblem, 1.0);
          thin(g, [[cx - 1.7, my - 0.2], [cx + 1.7, my - 0.2]], l.emblem, 1.0);
        } else disc(g, cx, my, 1.5, l.emblem);
      }
      break;
    }
    case 'stole': {
      for (const sx of [-1, 1]) {
        inkPoly(g, [[cx + sx * 1.0, top - 0.2], [cx + sx * 2.8, top + 0.4], [cx + sx * 3.1, hem - 0.2], [cx + sx * 1.0, hem - 0.2]], l.color, 0.4, g.lw * 0.7);
        thin(g, [[cx + sx * 1.1, hem - 0.5], [cx + sx * 3.0, hem - 0.5]], GOLD, 0.7, 0.95);
      }
      break;
    }
    case 'collar': {
      inkEllipse(g, cx, top + 0.1, half * 0.92, 1.9, l.color);
      inkEllipse(g, cx, top - 0.3, 2.0, 1.0, spec.skin, 0, g.lw * 0.7);
      break;
    }
    default:
      break;
  }
}

function sleeveColor(spec: PersonSpec): { color: string; cuff?: string; width: number } {
  const o = spec.outfit;
  if (o.kind === 'armor') return { color: o.body, width: 3.2 };
  if (o.sleeves === 'bare') return { color: spec.skin, width: 3.1 };
  const wide = o.kind === 'robe' || (o.kind === 'dress' && o.trim !== undefined && o.sleeves !== 'short');
  return { color: o.body, cuff: o.trim, width: wide ? 3.7 : 3.2 };
}

function arm(g: Gfx, spec: PersonSpec, rig: Rig, side: 'L' | 'R'): void {
  const sh = side === 'L' ? rig.shoulderL : rig.shoulderR;
  const el = side === 'L' ? rig.elbowL : rig.elbowR;
  const ha = side === 'L' ? rig.handL : rig.handR;
  const s = sleeveColor(spec);
  const short = spec.outfit.sleeves === 'short';
  if (short) {
    inkLine(g, [sh, el, ha], 3.0, spec.skin, { edge: g.lw * 0.9 });
    inkLine(g, [sh, [sh[0] + (el[0] - sh[0]) * 0.75, sh[1] + (el[1] - sh[1]) * 0.75]], 3.4, s.color, { edge: g.lw * 0.9 });
  } else {
    inkLine(g, [sh, el, ha], s.width, s.color, { edge: g.lw * 0.9 });
    if (spec.outfit.kind === 'armor') disc(g, el[0], el[1], 1.1, shades(s.color).light);
    else if (s.cuff) {
      const a: Vec2 = [el[0] + (ha[0] - el[0]) * 0.62, el[1] + (ha[1] - el[1]) * 0.62];
      inkLine(g, [a, [el[0] + (ha[0] - el[0]) * 0.9, el[1] + (ha[1] - el[1]) * 0.9]], s.width + 0.2, s.cuff, { shade: false, edge: g.lw * 0.8 });
    }
  }
}

function hand(g: Gfx, spec: PersonSpec, at: Vec2): void {
  const steel = spec.outfit.kind === 'armor';
  inkEllipse(g, at[0], at[1], 1.35, 1.3, steel ? STEEL : spec.skin, 0, g.lw * 0.9);
}

function shoulders(g: Gfx, spec: PersonSpec, rig: Rig): void {
  const o = spec.outfit;
  if (o.kind === 'armor') {
    litBall(g, rig.shoulderL[0] - 0.2, rig.shoulderL[1] + 0.9, 2.7, 2.4, o.body);
    litBall(g, rig.shoulderR[0] + 0.2, rig.shoulderR[1] + 0.9, 2.7, 2.4, o.body);
  } else if (o.kind === 'doublet') {
    litBall(g, rig.shoulderL[0] - 0.1, rig.shoulderL[1] + 0.8, 2.3, 2.2, o.body);
    litBall(g, rig.shoulderR[0] + 0.1, rig.shoulderR[1] + 0.8, 2.3, 2.2, o.body);
  }
  const m = o.layers?.find((l) => l.kind === 'mantle');
  if (m && m.kind === 'mantle') {
    const cx = (rig.shoulderL[0] + rig.shoulderR[0]) / 2;
    const y = rig.shoulderL[1];
    const w = rig.half + 1.6;
    inkPoly(g, [[cx - w, y + 0.6], [cx - 2.2, y - 0.9], [cx + 2.2, y - 0.9], [cx + w, y + 0.6], [cx + w - 0.3, y + 3.6], [cx + w * 0.5, y + 4.6], [cx, y + 3.4], [cx - w * 0.5, y + 4.6], [cx - w + 0.3, y + 3.6]], sideFill(g.ctx, m.color, cx - w, cx + w), 1.1);
    if (m.fur) {
      for (let i = -3; i <= 3; i++) litBall(g, cx + i * (w / 3.4), y + 0.9 + Math.abs(i) * 0.08, 1.35, 1.2, m.fur);
    }
  }
}

const shadowAt = (ctx: Ctx2D, sink: number): void => groundShadow(ctx, 0.5, 0.3, 7.2 + sink * 0.3, 2.4 + sink * 0.08, 0.34);

/** The soft shadow of a standing figure, for crowds that paint all of their shadows before any figure. */
export function personShadow(ctx: Ctx2D, x: number, y: number, size = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  shadowAt(ctx, 0);
  ctx.restore();
}

/** Draw one person with the feet at `(x, y)`. */
export function drawPerson(ctx: Ctx2D, rand: Rng, spec: PersonSpec, x = 0, y = 0): void {
  const k = spec.size ?? 1;
  const pose = typeof spec.pose === 'object' ? spec.pose : POSES[spec.pose ?? 'stand'];
  const rig = buildRig(spec, pose);
  const view = spec.view ?? 'front';
  const g: Gfx = { ctx, rand, ink: INK, lw: OUTLINE / k };
  const o = spec.outfit;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  if (spec.shadow !== false) shadowAt(ctx, pose.sink ?? 0);

  const items = spec.items ?? [];
  const layers = o.layers ?? [];
  for (const p of items) if (BEHIND_PROPS.has(p.kind) || p.hand === 'back') paintProp(g, p, rig.shoulderR, rig);

  const capeLayer = layers.find((l): l is Extract<Layer, { kind: 'cape' }> => l.kind === 'cape');
  const ahead: Torso = { pts: [], top: rig.shoulderL[1], hem: Math.min(hemOf(o.kind, rig) + 3.2, hemOf('robe', rig)), cx: (rig.shoulderL[0] + rig.shoulderR[0]) / 2, half: rig.half };
  if (capeLayer && view !== 'back') cape(g, capeLayer, ahead);

  legs(g, spec, rig);
  const torso = garment(g, spec, rig);
  for (const l of layers) if (l.kind !== 'cape' && l.kind !== 'mantle') layerOver(g, l, torso, spec, rig);
  if (capeLayer && view === 'back') cape(g, capeLayer, torso);
  for (const p of items) if (p.hand === 'belt') paintProp(g, p, rig.waist, rig);

  const sides: Array<'L' | 'R'> = ['L', 'R'];
  const late: Array<() => void> = [];
  for (const s of sides) {
    arm(g, spec, rig, s);
    const at = s === 'L' ? rig.handL : rig.handR;
    for (const p of items) {
      if (p.hand === 'belt' || p.hand === 'back' || BEHIND_PROPS.has(p.kind) || (p.hand ?? 'R') !== s) continue;
      if (FRONT_PROPS.has(p.kind)) late.push(() => paintProp(g, p, at, rig));
      else paintProp(g, p, at, rig);
    }
    if (!items.some((p) => FRONT_PROPS.has(p.kind) && (p.hand ?? 'R') === s)) hand(g, spec, at);
  }
  shoulders(g, spec, rig);
  paintHead(g, spec, rig);
  for (const fn of late) fn();
  for (const p of items) {
    if (FRONT_PROPS.has(p.kind)) hand(g, spec, (p.hand ?? 'R') === 'L' ? rig.handL : rig.handR);
  }
  ctx.restore();
}
