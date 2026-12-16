import type { ResolvedLabelStyle, ResolvedSymbol } from '@wondermap/illustrations';
import { estimateLabel } from './labelExtent';

/** The room that symbols and names take on the map, so that things can be put where they do not cover each other. */

/** A (tilted) rectangle: its centre, half its width and height, and the angle it is turned by. */
export interface Box {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  rotation: number;
}

export type Side = 'below' | 'above' | 'left' | 'right';

/** The box a symbol's drawing fills on the map, or the middle `share` of it. */
export function symbolBox(def: ResolvedSymbol, x: number, y: number, scale: number, share = 1): Box {
  const [w, h] = def.size;
  const [ax, ay] = def.anchor;
  return { cx: x + (0.5 - ax) * w * scale, cy: y + (0.5 - ay) * h * scale, halfW: (w * scale * share) / 2, halfH: (h * scale * share) / 2, rotation: 0 };
}

/** The box around a name. `x` is the centre of the text and `y` its baseline, as in a label of the document. */
export function labelBox(text: string, style: ResolvedLabelStyle, size: number, x: number, y: number, rotation = 0, spacing = 0): Box {
  const extent = estimateLabel(text, style, size, spacing);
  const centre = (extent.descent - extent.ascent) / 2;
  return {
    cx: x - Math.sin(rotation) * centre,
    cy: y + Math.cos(rotation) * centre,
    halfW: extent.width / 2 + size * 0.25,
    halfH: (extent.ascent + extent.descent) / 2 + size * 0.15,
    rotation,
  };
}

/** The `x` and baseline `y` of a label whose box is centred on a point: the other way round from `labelBox`. */
export function labelAnchor(text: string, style: ResolvedLabelStyle, size: number, cx: number, cy: number, rotation = 0, spacing = 0): [number, number] {
  const extent = estimateLabel(text, style, size, spacing);
  const centre = (extent.descent - extent.ascent) / 2;
  return [cx + Math.sin(rotation) * centre, cy - Math.cos(rotation) * centre];
}

/** Where the name of a town or castle goes: `x` and baseline `y`, below the symbol unless told otherwise. */
export function siteLabelAnchor(
  def: ResolvedSymbol,
  x: number,
  y: number,
  scale: number,
  text: string,
  style: ResolvedLabelStyle,
  size: number,
  side: Side = 'below',
  spacing = 0,
): [number, number] {
  const [w, h] = def.size;
  const ay = def.anchor[1];
  const top = y - ay * h * scale;
  const bottom = y + (1 - ay) * h * scale;
  const extent = estimateLabel(text, style, size, spacing);
  if (side === 'above') return [x, top - size * 0.3];
  if (side === 'left' || side === 'right') {
    const sign = side === 'left' ? -1 : 1;
    return [x + sign * ((w * scale) / 2 * 0.62 + extent.width / 2 + size * 0.3), y - h * scale * 0.2 + size * 0.3];
  }
  return [x, bottom + size * 0.78];
}

/** Do two boxes overlap, or come closer than `gap` px? (Separating-axis test.) */
export function boxesOverlap(a: Box, b: Box, gap = 0): boolean {
  const ca = Math.cos(a.rotation);
  const sa = Math.sin(a.rotation);
  const cb = Math.cos(b.rotation);
  const sb = Math.sin(b.rotation);
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  if (Math.abs(dx) > a.halfW + a.halfH + b.halfW + b.halfH + gap || Math.abs(dy) > a.halfW + a.halfH + b.halfW + b.halfH + gap) return false;
  const axes: ReadonlyArray<readonly [number, number]> = [
    [ca, sa],
    [-sa, ca],
    [cb, sb],
    [-sb, cb],
  ];
  for (const [ux, uy] of axes) {
    const reachA = a.halfW * Math.abs(ca * ux + sa * uy) + a.halfH * Math.abs(-sa * ux + ca * uy);
    const reachB = b.halfW * Math.abs(cb * ux + sb * uy) + b.halfH * Math.abs(-sb * ux + cb * uy);
    if (Math.abs(dx * ux + dy * uy) > reachA + reachB + gap) return false;
  }
  return true;
}
