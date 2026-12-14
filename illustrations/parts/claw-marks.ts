import { rgba } from '../kit/colors';
import { taper } from '../kit/draw';
import type { Ctx2D, Vec2 } from '../kit/types';
import { quadPts } from './nature-common';

export interface ClawMarkOptions {
  /** Where the middle gouge starts. */
  x: number;
  y: number;
  length: number;
  /** Direction of the swipe in radians (0 = right, positive = down). */
  angle: number;
  /** Distance between neighbouring gouges. */
  gap?: number;
  /** How far the gouges bow sideways, as a share of their length. */
  bow?: number;
  /** Colour of the cut itself; the sunlit lower lip is always pale. */
  dark?: string;
}

const GOUGES = 3;
const DEFAULT_GAP = 2.6;
const DEFAULT_BOW = 0.12;
const GOUGE_WIDTH = 1.7;
const LIP = 0.7;
const LIP_LIGHT = '#e9d9b4';
const CUT_DARK = '#1c130c';
/** The outer gouges are a little shorter than the middle one, like claws of different lengths. */
const OUTER_SHORTER = 0.82;

/** Three parallel slashes, as if something big dragged its claws across the surface. */
export function drawClawMarks(ctx: Ctx2D, o: ClawMarkOptions): void {
  const gap = o.gap ?? DEFAULT_GAP;
  const bow = (o.bow ?? DEFAULT_BOW) * o.length;
  const dx = Math.cos(o.angle);
  const dy = Math.sin(o.angle);
  for (let i = 0; i < GOUGES; i++) {
    const side = i - (GOUGES - 1) / 2;
    const len = o.length * (side === 0 ? 1 : OUTER_SHORTER);
    const a: Vec2 = [o.x - dy * side * gap, o.y + dx * side * gap];
    const b: Vec2 = [a[0] + dx * len, a[1] + dy * len];
    const c: Vec2 = [(a[0] + b[0]) / 2 - dy * bow, (a[1] + b[1]) / 2 + dx * bow];
    const path = quadPts(a, c, b, 7);
    taper(ctx, path.map((p): Vec2 => [p[0] + LIP, p[1] + LIP]), GOUGE_WIDTH, 0.3, rgba(LIP_LIGHT, 0.55));
    taper(ctx, path, GOUGE_WIDTH, 0.25, o.dark ?? CUT_DARK);
  }
}
