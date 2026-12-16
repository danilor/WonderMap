import { mapToScreen, viewRect } from '../engine/camera';
import type { Camera } from '../engine/camera';
import type { Rect } from '../model/types';

export type Side = 'top' | 'right' | 'bottom' | 'left';

/** A chip's centre in view pixels. */
export interface ChipSpot {
  side: Side;
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Diameter of a chip: keep it equal to `.edge-chip` in editor.css. */
export const CHIP_SIZE = 34;
/** Distance between the map edge and the chip. */
const GAP = 24;
/** Closest a chip centre gets to the border of the view. */
const MARGIN = 20;
/** Air left between a chip and a panel it moved away from. Small, because the Inspector may leave only 44 px below it. */
const CLEARANCE = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How near a chip centre may come to a panel before it counts as covered: half a chip plus a little air. */
const REACH = CHIP_SIZE / 2 + CLEARANCE;

const under = (chip: ChipSpot, panel: Rect): boolean =>
  chip.x > panel.x0 - REACH && chip.x < panel.x1 + REACH && chip.y > panel.y0 - REACH && chip.y < panel.y1 + REACH;

/** The middle of where `[a0, a1]` and `[b0, b1]` overlap; with no overlap, the point of `[b0, b1]` nearest to the middle of `a`. */
function midOverlap(a0: number, a1: number, b0: number, b1: number): number {
  const lo = Math.max(a0, b0);
  const hi = Math.min(a1, b1);
  return lo <= hi ? (lo + hi) / 2 : clamp((a0 + a1) / 2, b0, b1);
}

/**
 * Moves a chip along its own edge until it is clear of every panel: up or down for the left and right chips, left or
 * right for the top and bottom ones. Of the free spots it takes the nearest one; with no free spot it stays put.
 */
function slideClear(chip: ChipSpot, panels: readonly Rect[], view: Size): ChipSpot {
  if (!panels.some((panel) => under(chip, panel))) return chip;

  const vertical = chip.side === 'left' || chip.side === 'right';
  const [now, limit] = vertical ? [chip.y, view.height] : [chip.x, view.width];
  const at = (along: number): ChipSpot => (vertical ? { ...chip, y: along } : { ...chip, x: along });
  const free = panels
    .flatMap((panel) => (vertical ? [panel.y0 - REACH, panel.y1 + REACH] : [panel.x0 - REACH, panel.x1 + REACH]))
    .filter((along) => along >= MARGIN && along <= limit - MARGIN && !panels.some((panel) => under(at(along), panel)));
  if (free.length === 0) return chip;

  return at(free.reduce((best, along) => (Math.abs(along - now) < Math.abs(best - now) ? along : best)));
}

/**
 * Where the "+" chips go: one next to each map edge that is in view, kept inside the view and off any of the `panels`
 * that float over the map (the Inspector and the Layers panel), so a chip is never hidden under one.
 */
export function layoutChips(camera: Camera, view: Size, map: Size, panels: readonly Rect[]): ChipSpot[] {
  const { width: vw, height: vh } = view;
  const seen = viewRect(camera, vw, vh);
  const midX = midOverlap(seen.x0, seen.x1, 0, map.width);
  const midY = midOverlap(seen.y0, seen.y1, 0, map.height);

  const [leftX, topY] = mapToScreen(camera, vw, vh, 0, 0);
  const [rightX, bottomY] = mapToScreen(camera, vw, vh, map.width, map.height);
  const [centerX, centerY] = mapToScreen(camera, vw, vh, midX, midY);

  const inView = (v: number, size: number) => v > -MARGIN && v < size + MARGIN;
  const chips: ChipSpot[] = [];
  if (inView(topY, vh)) chips.push({ side: 'top', x: centerX, y: topY - GAP });
  if (inView(bottomY, vh)) chips.push({ side: 'bottom', x: centerX, y: bottomY + GAP });
  if (inView(leftX, vw)) chips.push({ side: 'left', x: leftX - GAP, y: centerY });
  if (inView(rightX, vw)) chips.push({ side: 'right', x: rightX + GAP, y: centerY });

  return chips
    .map((chip) => ({ ...chip, x: clamp(chip.x, MARGIN, vw - MARGIN), y: clamp(chip.y, MARGIN, vh - MARGIN) }))
    .map((chip) => slideClear(chip, panels, view));
}
