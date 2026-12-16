import { pathStyleById } from '@wondermap/illustrations';
import { followedPath } from '../engine/labelPaths';
import { boundsOfItems } from '../engine/picking';
import { defOf } from '../engine/symbols';
import { updateLabels, updatePaths, updateSymbols } from '../model/ops';
import { MAX_PATH_OFFSET } from '../model/types';
import type { ItemKind, ItemRef, MapDocument, Point, Rect } from '../model/types';
import { HANDLE_RADIUS, LABEL_SIZE_RANGE, normalizeAngle, ROTATE_OFFSET, snapAngle, SYMBOL_SCALE_RANGE } from './selectionGeometry';

/**
 * The box around several selected items and what dragging its handles does to them: a corner scales the group about the
 * opposite corner, the round handle turns it about the middle of the box. Pure, so it needs no canvas.
 */

export type Corner = 'nw' | 'ne' | 'se' | 'sw';

export interface GroupFrame {
  bounds: Rect;
  centre: Point;
  corners: Record<Corner, Point>;
  rotateHandle: Point;
}

export type GroupHit = { kind: 'scale'; corner: Corner } | { kind: 'rotate' };

/** How much a group may be shrunk or enlarged. */
export const GROUP_SCALE_RANGE = { min: 0.05, max: 20 } as const;
/** Map px: a drag that starts closer to its pivot than this would make the slightest move a huge change. */
const MIN_REACH = 8;

const CORNERS: readonly Corner[] = ['nw', 'ne', 'se', 'sw'];
const OPPOSITE: Record<Corner, Corner> = { nw: 'se', ne: 'sw', se: 'nw', sw: 'ne' };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The box around `refs`, or `null` unless two or more of them can be found. `px` is map px per CSS px, as for `frameOf`. */
export function groupFrame(doc: MapDocument, refs: readonly ItemRef[], px: number): GroupFrame | null {
  if (refs.length < 2) return null;
  const bounds = boundsOfItems(doc, refs, 1 / px);
  if (!bounds) return null;
  const { x0, y0, x1, y1 } = bounds;
  const middle = (x0 + x1) / 2;
  return {
    bounds,
    centre: [middle, (y0 + y1) / 2],
    corners: { nw: [x0, y0], ne: [x1, y0], se: [x1, y1], sw: [x0, y1] },
    rotateHandle: [middle, y0 - ROTATE_OFFSET * px],
  };
}

/** The handle under the pointer: the rotate handle first, then the nearest corner. */
export function hitGroupHandle(frame: GroupFrame, x: number, y: number, px: number): GroupHit | null {
  const reach = HANDLE_RADIUS * px;
  const distance = (p: Point) => Math.hypot(p[0] - x, p[1] - y);
  if (distance(frame.rotateHandle) <= reach) return { kind: 'rotate' };
  let best: Corner | null = null;
  let bestDistance = reach;
  for (const corner of CORNERS) {
    const d = distance(frame.corners[corner]);
    if (d <= bestDistance) {
      best = corner;
      bestDistance = d;
    }
  }
  return best ? { kind: 'scale', corner: best } : null;
}

/** The corner of the box a scale drag keeps in place. */
export const oppositeCorner = (frame: GroupFrame, corner: Corner): Point => frame.corners[OPPOSITE[corner]];

/** Scaling and turning of a whole group, always measured from how the items stood when the drag began. */
export interface GroupTransform {
  /** The point that stays where it is. */
  pivot: Point;
  /** 1 leaves sizes alone. */
  scale: number;
  /** Radians the group is turned by. */
  rotation: number;
}

/** The same transform with a scale the group may have and an angle within -π..π. */
export const limited = (t: GroupTransform): GroupTransform => ({
  pivot: t.pivot,
  scale: clamp(t.scale, GROUP_SCALE_RANGE.min, GROUP_SCALE_RANGE.max),
  rotation: normalizeAngle(t.rotation),
});

/** Where the transform (already `limited`) takes a point of the map. */
function mapper(t: GroupTransform): (x: number, y: number) => Point {
  const cos = Math.cos(t.rotation) * t.scale;
  const sin = Math.sin(t.rotation) * t.scale;
  const [px, py] = t.pivot;
  return (x, y) => [px + (x - px) * cos - (y - py) * sin, py + (x - px) * sin + (y - py) * cos];
}

/** What a drag of a corner from `grabbed` to `pointer` makes of the group: a uniform scale about the opposite corner `pivot`. */
export function scaleDrag(pivot: Point, grabbed: Point, pointer: Point): GroupTransform {
  const reach = Math.max(MIN_REACH, Math.hypot(grabbed[0] - pivot[0], grabbed[1] - pivot[1]));
  return limited({ pivot, scale: Math.hypot(pointer[0] - pivot[0], pointer[1] - pivot[1]) / reach, rotation: 0 });
}

/** What a drag of the rotate handle from `from` to `pointer` makes of the group: a turn about `pivot`, in steps of 15° when `snap`. */
export function rotateDrag(pivot: Point, from: Point, pointer: Point, snap: boolean): GroupTransform {
  const angle = (p: Point) => Math.atan2(p[1] - pivot[1], p[0] - pivot[0]);
  const rotation = angle(pointer) - angle(from);
  return limited({ pivot, scale: 1, rotation: snap ? snapAngle(rotation) : rotation });
}

/** The four corners of a box once the transform has been applied, clockwise from the top left. */
export function transformedBox(bounds: Rect, transform: GroupTransform): Point[] {
  const at = mapper(limited(transform));
  return [at(bounds.x0, bounds.y0), at(bounds.x1, bounds.y0), at(bounds.x1, bounds.y1), at(bounds.x0, bounds.y1)];
}

/**
 * The document with `refs` scaled and turned as a group. Every kind follows its own rules and limits:
 * things that cannot turn (trees, houses) keep standing upright while they orbit; a name on a river or road is placed by the
 * line, so it only changes size, and keeps its distance from the line in proportion when the line is scaled along with it.
 */
export function transformGroup(base: MapDocument, refs: readonly ItemRef[], transform: GroupTransform): MapDocument {
  const t = limited(transform);
  const at = mapper(t);
  const idsOf = (kind: ItemKind) => refs.filter((r) => r.kind === kind).map((r) => r.id);
  const turned = (rotation: number) => normalizeAngle(rotation + t.rotation);
  const turns = t.rotation !== 0;
  const symbolIds = idsOf('symbol');
  const labelIds = idsOf('label');
  const pathIds = idsOf('path');
  const lines = new Set(pathIds);
  let doc = base;

  if (symbolIds.length) {
    doc = updateSymbols(doc, symbolIds, (s) => {
      const [x, y] = at(s.x, s.y);
      const patch = { x, y, scale: clamp(s.scale * t.scale, SYMBOL_SCALE_RANGE.min, SYMBOL_SCALE_RANGE.max) };
      return turns && defOf(s)?.rotatable ? { ...patch, rotation: turned(s.rotation) } : patch;
    });
  }
  if (labelIds.length) {
    doc = updateLabels(doc, labelIds, (l) => {
      const size = clamp(Math.round(l.size * t.scale), LABEL_SIZE_RANGE.min, LABEL_SIZE_RANGE.max);
      const line = followedPath(l, base.paths);
      if (!line || !l.onPath) {
        const [x, y] = at(l.x, l.y);
        return turns ? { x, y, size, rotation: turned(l.rotation) } : { x, y, size };
      }
      if (!lines.has(line.id)) return { size };
      return { size, onPath: { ...l.onPath, offset: clamp(l.onPath.offset * t.scale, -MAX_PATH_OFFSET, MAX_PATH_OFFSET) } };
    });
  }
  if (pathIds.length) {
    doc = updatePaths(doc, pathIds, (p) => {
      const style = pathStyleById.get(p.style);
      const width = p.width * t.scale;
      return { points: p.points.map(([x, y]) => at(x, y)), width: style ? clamp(width, style.minWidth, style.maxWidth) : width };
    });
  }
  return doc;
}
