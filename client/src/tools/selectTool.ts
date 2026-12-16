import { labelBoost } from '../engine/labelBoost';
import { followedPath } from '../engine/labelPaths';
import { editableRefs } from '../engine/layers';
import { boundsOfEach, boundsOfItem, pickAt, pickInRect } from '../engine/picking';
import { pathGeometry } from '../engine/paths';
import { duplicateItems, refsOf, removeItems, reorderItems, updateLabels, updatePaths, updateSymbols } from '../model/ops';
import type { ItemRef, MapDocument, MapLabel, Point, Rect } from '../model/types';
import { useEditor } from '../store/editorStore';
import { groupFrame, hitGroupHandle, oppositeCorner, rotateDrag, scaleDrag, transformedBox, transformGroup } from './groupTransform';
import type { Corner, GroupFrame, GroupHit, GroupTransform } from './groupTransform';
import { nudgeItems } from './nudge';
import { invalidateOverlay } from './overlayBus';
import { dashedRect, handle, outline, stem } from './overlayDraw';
import { frameOf, hitHandle, nearestOnPolyline, normalizeAngle, snapAngle, HANDLE_RADIUS, LABEL_SIZE_RANGE, SYMBOL_SCALE_RANGE } from './selectionGeometry';
import type { Tool } from './types';

type Gesture =
  | { kind: 'move'; start: Point; refs: ItemRef[]; base: MapDocument; moved: boolean; copy: boolean }
  | { kind: 'marquee'; start: Point; current: Point; additive: boolean; keep: ItemRef[] }
  | { kind: 'scale'; ref: ItemRef; base: MapDocument; pivot: Point; startDist: number; startValue: number }
  | { kind: 'rotate'; ref: ItemRef; base: MapDocument; pivot: Point; startAngle: number; startValue: number }
  | { kind: 'node'; id: string; index: number; base: MapDocument }
  | { kind: 'group'; mode: GroupHit['kind']; refs: ItemRef[]; base: MapDocument; bounds: Rect; pivot: Point; from: Point; transform: GroupTransform };

/** Pointer movement (CSS px) before a click turns into a drag. */
const DRAG_SLOP = 3;
/** Past this many selected things the group box stands for all of them: outlining each one would only slow the picture down. */
const MAX_OUTLINED = 150;

const CORNER_CURSOR: Record<Corner, string> = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize' };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The size a name is drawn at, which is what the pointer measures when it is scaled. A name on a path is never enlarged for zooming out. */
const drawnSize = (doc: MapDocument, label: MapLabel, zoom: number): number =>
  followedPath(label, doc.paths) ? label.size : label.size * labelBoost(label.size, zoom);

/** Marks what is selected: a glow along each path and a dashed box around anything else. */
function outlineSelection(ctx: CanvasRenderingContext2D, doc: MapDocument, selection: readonly ItemRef[], zoom: number): void {
  if (selection.length > MAX_OUTLINED) return;
  for (const ref of selection) {
    const path = ref.kind === 'path' ? doc.paths.find((item) => item.id === ref.id) : undefined;
    if (!path) continue;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pathGeometry(path).points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = path.width + 6 / zoom;
    ctx.strokeStyle = 'rgba(255, 215, 120, 0.35)';
    ctx.stroke();
    ctx.restore();
  }
  for (const b of boundsOfEach(doc, selection.filter((r) => r.kind !== 'path'), zoom)) dashedRect(ctx, b.x0, b.y0, b.x1, b.y1, zoom, '#ffd36b');
}

/** Pick, move, marquee-select, scale, rotate and edit things that are already on the map. */
export function createSelectTool(): Tool {
  let gesture: Gesture | null = null;
  let hover: ItemRef | null = null;
  let cursorName = 'default';
  let framed: { doc: MapDocument; selection: ItemRef[]; px: number; frame: GroupFrame | null } | null = null;

  const everything = (doc: MapDocument): ItemRef[] =>
    editableRefs(doc, [
      ...doc.symbols.map((s): ItemRef => ({ kind: 'symbol', id: s.id })),
      ...doc.paths.map((p): ItemRef => ({ kind: 'path', id: p.id })),
      ...doc.labels.map((l): ItemRef => ({ kind: 'label', id: l.id })),
    ]);

  /** The box around a selection of several things. The pointer and every redraw ask for it, so it is kept until the map, the selection or the zoom changes. */
  const groupBox = (doc: MapDocument, selection: ItemRef[], px: number): GroupFrame | null => {
    if (!framed || framed.doc !== doc || framed.selection !== selection || framed.px !== px) framed = { doc, selection, px, frame: groupFrame(doc, selection, px) };
    return framed.frame;
  };

  const startGroupGesture = (p: { x: number; y: number }, refs: ItemRef[], frame: GroupFrame, hit: GroupHit) => {
    const s = useEditor.getState();
    s.begin();
    // A corner is dragged from where it stands, so the scale starts at exactly 1; a turn is measured from wherever the handle was grabbed.
    const pivot = hit.kind === 'rotate' ? frame.centre : oppositeCorner(frame, hit.corner);
    const from: Point = hit.kind === 'rotate' ? [p.x, p.y] : frame.corners[hit.corner];
    gesture = { kind: 'group', mode: hit.kind, refs, base: s.doc, bounds: frame.bounds, pivot, from, transform: { pivot, scale: 1, rotation: 0 } };
  };

  const startHandleGesture = (p: { x: number; y: number; px: number }, ref: ItemRef, hit: ReturnType<typeof hitHandle>): boolean => {
    const s = useEditor.getState();
    const frame = frameOf(s.doc, ref, p.px);
    if (!frame || !hit) return false;
    const base = s.doc;
    if (hit.kind === 'node') {
      s.begin();
      gesture = { kind: 'node', id: ref.id, index: hit.index, base };
      return true;
    }
    const item = ref.kind === 'symbol' ? base.symbols.find((i) => i.id === ref.id) : base.labels.find((i) => i.id === ref.id);
    if (!item) return false;
    s.begin();
    if (hit.kind === 'scale') {
      const handlePos = frame.scaleHandle ?? [p.x, p.y];
      gesture = {
        kind: 'scale',
        ref,
        base,
        pivot: frame.pivot,
        startDist: Math.max(8, Math.hypot(handlePos[0] - frame.pivot[0], handlePos[1] - frame.pivot[1])),
        // A name that is enlarged while zoomed out is scaled from the size it is drawn at, so the box follows the pointer.
        startValue: 'size' in item ? drawnSize(base, item, 1 / p.px) : (item as { scale: number }).scale,
      };
    } else {
      gesture = {
        kind: 'rotate',
        ref,
        base,
        pivot: frame.pivot,
        startAngle: Math.atan2(p.y - frame.pivot[1], p.x - frame.pivot[0]),
        startValue: item.rotation,
      };
    }
    return true;
  };

  const updateHover = (x: number, y: number, px: number) => {
    const { doc, selection } = useEditor.getState();
    cursorName = 'default';
    hover = null;
    if (selection.length === 1) {
      const frame = frameOf(doc, selection[0]!, px);
      const hit = frame && hitHandle(frame, x, y, px);
      if (hit) {
        cursorName = hit.kind === 'scale' ? 'nwse-resize' : hit.kind === 'rotate' ? 'grab' : 'move';
        return;
      }
    } else if (selection.length > 1) {
      const frame = groupBox(doc, selection, px);
      const hit = frame && hitGroupHandle(frame, x, y, px);
      if (hit) {
        cursorName = hit.kind === 'rotate' ? 'grab' : CORNER_CURSOR[hit.corner];
        return;
      }
    }
    hover = pickAt(doc, x, y, 4 * px, undefined, 1 / px);
    if (hover) cursorName = 'move';
  };

  const nudge = (dx: number, dy: number): boolean => {
    const s = useEditor.getState();
    if (!s.selection.length) return false;
    s.commit(nudgeItems(s.doc, s.selection, dx, dy));
    return true;
  };

  const cancel = () => {
    const g = gesture;
    gesture = null;
    if (g && g.kind !== 'marquee') useEditor.getState().end(false);
    invalidateOverlay();
  };

  return {
    cursor: () => (gesture?.kind === 'move' && gesture.moved ? 'grabbing' : gesture?.kind === 'marquee' ? 'crosshair' : cursorName),

    down(p) {
      const s = useEditor.getState();
      const { doc, selection } = s;
      if (selection.length === 1) {
        const frame = frameOf(doc, selection[0]!, p.px);
        const hit = frame && hitHandle(frame, p.x, p.y, p.px);
        if (hit && startHandleGesture(p, selection[0]!, hit)) return;
      } else if (selection.length > 1) {
        const frame = groupBox(doc, selection, p.px);
        const hit = frame && hitGroupHandle(frame, p.x, p.y, p.px);
        if (frame && hit) {
          startGroupGesture(p, selection, frame, hit);
          return;
        }
      }

      const picked = pickAt(doc, p.x, p.y, 4 * p.px, undefined, 1 / p.px);
      if (!picked) {
        if (!p.shift) s.select([]);
        gesture = { kind: 'marquee', start: [p.x, p.y], current: [p.x, p.y], additive: p.shift, keep: p.shift ? selection : [] };
        return;
      }

      const selected = selection.some((r) => r.id === picked.id);
      let refs: ItemRef[];
      if (p.shift && selected) {
        s.select(selection.filter((r) => r.id !== picked.id));
        return;
      } else if (p.shift) {
        refs = [...selection, picked];
        s.select(refs);
      } else if (selected) {
        refs = selection;
      } else {
        refs = [picked];
        s.select(refs);
      }
      s.begin();
      gesture = { kind: 'move', start: [p.x, p.y], refs, base: s.doc, moved: false, copy: p.alt };
    },

    move(p, pressed) {
      const g = gesture;
      if (!g || !pressed) {
        if (!pressed) updateHover(p.x, p.y, p.px);
        invalidateOverlay();
        return;
      }
      const s = useEditor.getState();
      switch (g.kind) {
        case 'move': {
          const dx = p.x - g.start[0];
          const dy = p.y - g.start[1];
          if (!g.moved) {
            if (Math.hypot(dx, dy) < DRAG_SLOP * p.px) break;
            g.moved = true;
            if (g.copy) {
              const dup = duplicateItems(g.base, g.refs.map((r) => r.id), [0, 0]);
              g.base = dup.doc;
              g.refs = refsOf(dup.doc, dup.ids);
              s.update(dup.doc);
              s.select(g.refs);
            }
          }
          s.update(nudgeItems(g.base, g.refs, dx, dy));
          break;
        }
        case 'marquee':
          g.current = [p.x, p.y];
          break;
        case 'scale': {
          const factor = Math.hypot(p.x - g.pivot[0], p.y - g.pivot[1]) / g.startDist;
          if (g.ref.kind === 'symbol') s.update(updateSymbols(g.base, [g.ref.id], { scale: clamp(g.startValue * factor, SYMBOL_SCALE_RANGE.min, SYMBOL_SCALE_RANGE.max) }));
          else s.update(updateLabels(g.base, [g.ref.id], { size: clamp(Math.round(g.startValue * factor), LABEL_SIZE_RANGE.min, LABEL_SIZE_RANGE.max) }));
          break;
        }
        case 'rotate': {
          let rotation = g.startValue + (Math.atan2(p.y - g.pivot[1], p.x - g.pivot[0]) - g.startAngle);
          if (p.shift) rotation = snapAngle(rotation);
          rotation = normalizeAngle(rotation);
          if (g.ref.kind === 'symbol') s.update(updateSymbols(g.base, [g.ref.id], { rotation }));
          else s.update(updateLabels(g.base, [g.ref.id], { rotation }));
          break;
        }
        case 'node': {
          const path = g.base.paths.find((item) => item.id === g.id);
          if (!path) break;
          const points = path.points.map((pt, i): Point => (i === g.index ? [p.x, p.y] : pt));
          s.update(updatePaths(g.base, [g.id], { points }));
          break;
        }
        case 'group': {
          const pointer: Point = [p.x, p.y];
          g.transform = g.mode === 'scale' ? scaleDrag(g.pivot, g.from, pointer) : rotateDrag(g.pivot, g.from, pointer, p.shift);
          s.update(transformGroup(g.base, g.refs, g.transform));
          break;
        }
      }
      invalidateOverlay();
    },

    up(p) {
      const g = gesture;
      gesture = null;
      if (!g) return;
      const s = useEditor.getState();
      if (g.kind === 'marquee') {
        const rect: Rect = {
          x0: Math.min(g.start[0], g.current[0]),
          y0: Math.min(g.start[1], g.current[1]),
          x1: Math.max(g.start[0], g.current[0]),
          y1: Math.max(g.start[1], g.current[1]),
        };
        if (rect.x1 - rect.x0 > 2 || rect.y1 - rect.y0 > 2) {
          const found = pickInRect(s.doc, rect, undefined, 1 / p.px);
          const seen = new Set(g.keep.map((r) => r.id));
          s.select([...g.keep, ...found.filter((r) => !seen.has(r.id))]);
        }
      } else {
        s.end(g.kind === 'move' ? g.moved : true);
      }
      invalidateOverlay();
    },

    doubleClick(p) {
      const s = useEditor.getState();
      const hit = pickAt(s.doc, p.x, p.y, 4 * p.px, undefined, 1 / p.px);
      if (!hit) return;
      if (hit.kind === 'label') {
        const label = s.doc.labels.find((l) => l.id === hit.id);
        if (!label) return;
        // A name on a path has no place of its own: the box of its letters says where it is.
        const box = followedPath(label, s.doc.paths) ? boundsOfItem(s.doc, hit, 1 / p.px) : null;
        const at: Point = box ? [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2] : [label.x, label.y];
        s.setLabelEdit({ id: label.id, x: at[0], y: at[1], text: label.text, style: label.style, curve: label.curve });
        return;
      }
      if (hit.kind !== 'path') return;
      const path = s.doc.paths.find((item) => item.id === hit.id);
      if (!path) return;
      const reach = HANDLE_RADIUS * p.px;
      const nodeIndex = path.points.findIndex(([nx, ny]) => Math.hypot(nx - p.x, ny - p.y) <= reach);
      if (nodeIndex >= 0) {
        if (path.points.length > 2) s.commit(updatePaths(s.doc, [path.id], { points: path.points.filter((_, i) => i !== nodeIndex) }));
        return;
      }
      const near = nearestOnPolyline(path.points, p.x, p.y);
      if (near) {
        const points = [...path.points.slice(0, near.index + 1), near.point, ...path.points.slice(near.index + 1)];
        s.commit(updatePaths(s.doc, [path.id], { points }), [{ kind: 'path', id: path.id }]);
      }
    },

    key(e) {
      const s = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape') {
        if (gesture) {
          cancel();
          return true;
        }
        if (!s.selection.length) return false;
        s.select([]);
        return true;
      }
      if (gesture) return false;
      if (mod && (e.key === 'a' || e.key === 'A')) {
        s.select(everything(s.doc));
        return true;
      }
      if (mod && (e.key === 'd' || e.key === 'D')) {
        if (!s.selection.length) return false;
        const dup = duplicateItems(s.doc, s.selection.map((r) => r.id));
        s.commit(dup.doc, refsOf(dup.doc, dup.ids));
        return true;
      }
      if (!s.selection.length) return false;
      const ids = s.selection.map((r) => r.id);
      const step = e.shiftKey ? 10 : 1;
      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          s.commit(removeItems(s.doc, ids), []);
          return true;
        case 'ArrowLeft':
          return nudge(-step, 0);
        case 'ArrowRight':
          return nudge(step, 0);
        case 'ArrowUp':
          return nudge(0, -step);
        case 'ArrowDown':
          return nudge(0, step);
        case 'PageUp':
          s.commit(reorderItems(s.doc, ids, 'front'));
          return true;
        case 'PageDown':
          s.commit(reorderItems(s.doc, ids, 'back'));
          return true;
        default:
          return false;
      }
    },

    cancel,

    overlay(ctx, o) {
      const { selection } = useEditor.getState();
      const { doc, zoom } = o;
      const px = 1 / zoom;

      if (hover && !gesture && !selection.some((r) => r.id === hover!.id)) {
        const b = boundsOfItem(doc, hover, zoom);
        if (b) dashedRect(ctx, b.x0, b.y0, b.x1, b.y1, zoom, 'rgba(255,255,255,0.75)');
      }

      if (gesture?.kind === 'group') {
        outline(ctx, transformedBox(gesture.bounds, gesture.transform), zoom);
      } else {
        outlineSelection(ctx, doc, selection, zoom);
      }

      if (selection.length === 1 && gesture?.kind !== 'marquee') {
        const frame = frameOf(doc, selection[0]!, px);
        if (frame) {
          if (frame.rotateHandle) {
            stem(ctx, [frame.rotateHandle[0], frame.bounds.y0], frame.rotateHandle, zoom);
            handle(ctx, frame.rotateHandle[0], frame.rotateHandle[1], zoom, 'circle');
          }
          if (frame.scaleHandle) handle(ctx, frame.scaleHandle[0], frame.scaleHandle[1], zoom);
          frame.nodes?.forEach(([x, y]) => handle(ctx, x, y, zoom, 'circle'));
        }
      } else if (selection.length > 1 && gesture?.kind !== 'marquee' && gesture?.kind !== 'group') {
        const frame = groupBox(doc, selection, px);
        if (frame) {
          const { nw, ne, se, sw } = frame.corners;
          outline(ctx, [nw, ne, se, sw], zoom);
          stem(ctx, [frame.centre[0], frame.bounds.y0], frame.rotateHandle, zoom);
          handle(ctx, frame.rotateHandle[0], frame.rotateHandle[1], zoom, 'circle');
          for (const [x, y] of [nw, ne, se, sw]) handle(ctx, x, y, zoom);
        }
      }

      if (gesture?.kind === 'marquee') {
        const [x0, y0] = gesture.start;
        const [x1, y1] = gesture.current;
        ctx.save();
        ctx.fillStyle = 'rgba(120, 190, 255, 0.14)';
        ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
        ctx.restore();
        dashedRect(ctx, Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), zoom, '#9fd0ff');
      }
    },
  };
}
