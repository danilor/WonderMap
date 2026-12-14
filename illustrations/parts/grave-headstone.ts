import { mix, rgba } from '../kit/colors';
import { linearGradient, shades, shape, tracePoly } from '../kit/draw';
import { TAU } from '../kit/math';
import type { Vec2 } from '../kit/types';
import { INK, K, boxFootprint, facePt, inFace, leftFace, mottle, shadowOf } from './settle-geom';
import type { Stage } from './settle-geom';

const DEFAULT_HEIGHT = 9;
const DEFAULT_STONE = '#a7a296';
/** Depth of the slab along u. */
const THICKNESS = 1.3;
const SLAB_RATIO = 0.62;
const CROSS_RATIO = 0.74;
const CROSS_STEM = 0.25;
const CROSS_ARM_AT = 0.56;
const CROSS_ARM = 0.21;
const ARC_STEPS = 6;
const OUTLINE_WIDTH = 0.9;
const RING_RADIUS = 0.2;
const RING_WIDTH = 1;
const MOTTLES = 2;
const ENGRAVE_ALPHA = 0.55;
const MOSS = '#5f7d3a';
const MOSS_ALPHA = 0.62;
const EARTH = '#7a6a48';
const PLOT_REACH = 3.5;
const PLOT_LENGTH = 3.3;
const PLOT_WIDTH = 1.7;
const PLOT_POINTS = 10;
const PLOT_DEPTH = 1e6 + 1.5;
const SHADOW_REACH = 0.5;

/** Outlines in unit space (x across, y up), wound counter-clockwise. */
const PROFILES: Record<'peak' | 'square' | 'broken', readonly Vec2[]> = {
  peak: [[0, 0], [1, 0], [1, 0.66], [0.88, 0.86], [0.5, 1], [0.12, 0.86], [0, 0.66]],
  square: [[0, 0], [1, 0], [1, 0.9], [0.9, 1], [0.1, 1], [0, 0.9]],
  broken: [[0, 0], [1, 0], [1, 0.5], [0.86, 0.64], [0.7, 0.5], [0.52, 0.76], [0.32, 0.58], [0.14, 0.68], [0, 0.52]],
};

/** Upright memorials: rounded and pointed slabs, a plain block, crosses and a snapped stump. */
export type HeadstoneKind = 'arch' | 'peak' | 'square' | 'cross' | 'celtic' | 'broken';
type Engraving = 'cross' | 'lines' | 'none';

export interface HeadstoneOpts {
  kind?: HeadstoneKind;
  /** Height in px. */
  h?: number;
  stone?: string;
  /** Tilt in the plane of the face, in radians; positive leans to the left. */
  lean?: number;
  moss?: boolean;
  /** A patch of bare earth in front of the stone. Default true. */
  plot?: boolean;
}

function outline(kind: HeadstoneKind, w: number, h: number): Vec2[] {
  const mid = w / 2;
  if (kind === 'arch') {
    const top = h - mid;
    const pts: Vec2[] = [[0, 0], [w, 0], [w, top]];
    for (let k = 1; k < ARC_STEPS; k++) {
      const a = (Math.PI * k) / ARC_STEPS;
      pts.push([mid + Math.cos(a) * mid, top + Math.sin(a) * mid]);
    }
    pts.push([0, top]);
    return pts;
  }
  if (kind === 'cross' || kind === 'celtic') {
    const s = (h * CROSS_STEM) / 2;
    const y0 = h * CROSS_ARM_AT;
    const y1 = y0 + h * CROSS_ARM;
    return [[mid - s, 0], [mid + s, 0], [mid + s, y0], [w, y0], [w, y1], [mid + s, y1], [mid + s, h], [mid - s, h], [mid - s, y1], [0, y1], [0, y0], [mid - s, y0]];
  }
  return PROFILES[kind].map((p): Vec2 => [p[0] * w, p[1] * h]);
}

/** Rotates a face-space point about the middle of the base. */
const tilt = (p: Vec2, cos: number, sin: number, cx: number): Vec2 => [cx + (p[0] - cx) * cos - p[1] * sin, (p[0] - cx) * sin + p[1] * cos];

/** A thin standing stone facing the lit side, with real thickness: its top and right edge are visible. */
export function addHeadstone(st: Stage, u: number, v: number, o: HeadstoneOpts = {}): void {
  const { ctx, iso, scene, rand } = st;
  const kind = o.kind ?? 'arch';
  const h = o.h ?? DEFAULT_HEIGHT;
  const w = h * (kind === 'cross' || kind === 'celtic' ? CROSS_RATIO : SLAB_RATIO);
  const mid = w / 2;
  const lean = o.lean ?? 0;
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const tones = shades(o.stone ?? DEFAULT_STONE);
  const face = leftFace(iso, u, v - mid, w);
  const pts = outline(kind, w, h).map((p) => tilt(p, cos, sin, mid));
  const seed = rand.fork(rand.int(0, 1e9));
  const engraving: Engraving = kind === 'cross' || kind === 'celtic' ? 'none' : rand.pick<Engraving>(['cross', 'lines', 'none']);
  const crack = rand.chance(0.3) ? rand.range(0.25, 0.75) : 0;
  const side = mix(tones.shade, tones.deep, 0.5);
  const e: Vec2 = [K * THICKNESS, -0.5 * THICKNESS];
  const front = pts.map((p) => facePt(face, p[0], p[1]));
  const shift = (p: Vec2): Vec2 => [p[0] + e[0], p[1] + e[1]];
  const visible = (i: number): boolean => {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    return b[1] - a[1] > b[0] - a[0];
  };
  const xs = front.map((p) => p[0]);

  scene.shadow(shadowOf(boxFootprint(iso, u, v - mid, THICKNESS, w), h, SHADOW_REACH));
  if (o.plot !== false) {
    const plot = Array.from({ length: PLOT_POINTS }, (_, i): Vec2 => {
      const a = (i / PLOT_POINTS) * TAU;
      return iso(u - PLOT_REACH + Math.cos(a) * PLOT_LENGTH, v + Math.sin(a) * PLOT_WIDTH);
    });
    scene.add(PLOT_DEPTH, () => shape(ctx, plot, { fill: rgba(EARTH, 0.72), smooth: true }));
  }

  scene.add(u + v + THICKNESS / 2, () => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (kind === 'celtic') {
      inFace(ctx, face, () => {
        ctx.translate(mid, 0);
        ctx.transform(cos, sin, -sin, cos, 0, 0);
        ctx.translate(-mid, 0);
        ctx.beginPath();
        ctx.arc(mid, h * (CROSS_ARM_AT + CROSS_ARM / 2), h * RING_RADIUS, 0, TAU);
        ctx.strokeStyle = INK;
        ctx.lineWidth = RING_WIDTH + 1.6;
        ctx.stroke();
        ctx.strokeStyle = tones.base;
        ctx.lineWidth = RING_WIDTH;
        ctx.stroke();
      });
    }

    for (let i = 0; i < pts.length; i++) {
      if (!visible(i)) continue;
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      const up = a[0] - b[0] > b[1] - a[1];
      const pa = front[i]!;
      const pb = front[(i + 1) % front.length]!;
      shape(ctx, [pa, pb, shift(pb), shift(pa)], { fill: up ? tones.highlight : side });
      shape(ctx, [shift(pa), shift(pb)], { stroke: INK, width: OUTLINE_WIDTH, closed: false });
    }
    for (let i = 0; i < pts.length; i++) {
      if (visible(i) !== visible((i + pts.length - 1) % pts.length)) shape(ctx, [front[i]!, shift(front[i]!)], { stroke: INK, width: OUTLINE_WIDTH, closed: false });
    }

    shape(ctx, front, {
      fill: linearGradient(ctx, Math.min(...xs), 0, Math.max(...xs), 0, [[0, tones.highlight], [0.4, tones.light], [0.75, tones.base], [1, tones.shade]]),
      stroke: INK,
      width: OUTLINE_WIDTH,
    });

    inFace(ctx, face, () => {
      ctx.beginPath();
      tracePoly(ctx, pts, true);
      ctx.clip();
      ctx.translate(mid, 0);
      ctx.transform(cos, sin, -sin, cos, 0, 0);
      ctx.translate(-mid, 0);
      mottle(ctx, w, h, tones, seed, MOTTLES);
      ctx.lineCap = 'round';
      if (engraving === 'cross') {
        const cy = h * 0.58;
        const cut = (dx: number, dy: number, color: string, width: number): void => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(mid + dx, cy - h * 0.17 + dy);
          ctx.lineTo(mid + dx, cy + h * 0.2 + dy);
          ctx.moveTo(mid - w * 0.22 + dx, cy + h * 0.1 + dy);
          ctx.lineTo(mid + w * 0.22 + dx, cy + h * 0.1 + dy);
          ctx.stroke();
        };
        cut(0.35, -0.35, rgba(tones.highlight, 0.6), 0.7);
        cut(0, 0, rgba(tones.deep, ENGRAVE_ALPHA + 0.1), 0.7);
      } else if (engraving === 'lines') {
        ctx.strokeStyle = rgba(tones.deep, ENGRAVE_ALPHA * 0.7);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (const [k, len] of [[0.52, 0.52], [0.4, 0.4], [0.28, 0.46]] as const) {
          ctx.moveTo(mid - w * len * 0.5, h * k);
          ctx.lineTo(mid + w * len * 0.5, h * k);
        }
        ctx.stroke();
      } else if (kind === 'cross' || kind === 'celtic') {
        ctx.strokeStyle = rgba(tones.highlight, 0.7);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(mid - (h * CROSS_STEM) / 2 + 0.7, h * 0.08);
        ctx.lineTo(mid - (h * CROSS_STEM) / 2 + 0.7, h * 0.94);
        ctx.stroke();
      }
      if (crack) {
        ctx.strokeStyle = rgba(INK, 0.5);
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(w * crack, h);
        ctx.lineTo(w * crack + w * 0.08, h * 0.78);
        ctx.lineTo(w * crack - w * 0.05, h * 0.62);
        ctx.stroke();
      }
      if (o.moss) {
        ctx.fillStyle = rgba(MOSS, MOSS_ALPHA);
        ctx.beginPath();
        ctx.ellipse(mid * 0.9, h * 0.04, w * 0.5, h * 0.13, 0, 0, TAU);
        ctx.ellipse(w * 0.85, h * 0.2, w * 0.14, h * 0.07, 0, 0, TAU);
        ctx.fill();
      }
    });
    ctx.restore();
  });
}
