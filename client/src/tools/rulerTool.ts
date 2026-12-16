import { describeDistance, measure } from '../model/ruler';
import type { Point } from '../model/types';
import { useEditor } from '../store/editorStore';
import { handle } from './overlayDraw';
import type { OverlayInfo, Tool } from './types';

/** A click this close to the last corner (screen px) is the second half of a double-click, so it adds nothing. */
const SAME_SPOT_PX = 4;
const READOUT_PX = { text: 13, pad: 7, offset: 14 };
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/**
 * Measures distances along a line of straight legs: click the corners, then double-click or press Enter. The result is
 * told in the map's own unit (see the grid scale) on the map and in the tool panel. Nothing is added to the document.
 * The line lives in the editor store, whose every change repaints the overlay.
 */
export function createRulerTool(): Tool {
  const store = () => useEditor.getState();

  /** A line of one corner is nothing yet, so finishing it throws it away. */
  const finish = (): boolean => {
    const { ruler, setRuler } = store();
    if (!ruler || ruler.done) return false;
    setRuler(ruler.points.length >= 2 ? { ...ruler, done: true } : null);
    return true;
  };

  return {
    cursor: () => 'crosshair',

    down(p) {
      const { ruler, setRuler } = store();
      const at: Point = [p.x, p.y];
      if (!ruler || ruler.done) {
        setRuler({ points: [at], done: false });
        return;
      }
      const last = ruler.points[ruler.points.length - 1]!;
      if (Math.hypot(at[0] - last[0], at[1] - last[1]) < SAME_SPOT_PX * p.px) return;
      setRuler({ ...ruler, points: [...ruler.points, at] });
    },

    doubleClick() {
      finish();
    },

    key(e) {
      const { ruler, setRuler } = store();
      if (!ruler) return false;
      if (e.key === 'Escape') {
        setRuler(null);
      } else if (e.key === 'Enter') {
        return finish();
      } else if (e.key === 'Backspace') {
        const points = ruler.points.slice(0, -1);
        setRuler(points.length ? { points, done: false } : null);
      } else {
        return false;
      }
      return true;
    },

    overlay(ctx, o) {
      const { ruler } = store();
      if (!ruler) return;
      const live = !ruler.done && o.hover ? o.hover : null;
      drawLine(ctx, ruler.points, live, o.zoom);
      for (const [x, y] of ruler.points) handle(ctx, x, y, o.zoom, 'circle');
      const along = live ? [...ruler.points, live] : ruler.points;
      const end = along[along.length - 1];
      if (end && along.length > 1) drawReadout(ctx, o, measure(along).total, end);
    },
  };
}

function drawLine(ctx: CanvasRenderingContext2D, corners: readonly Point[], live: Point | null, zoom: number): void {
  const trace = (to: Point | null) => {
    ctx.beginPath();
    corners.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    if (to) ctx.lineTo(to[0], to[1]);
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4.5 / zoom;
  ctx.strokeStyle = 'rgba(20, 30, 45, 0.6)';
  trace(live);
  ctx.stroke();
  ctx.lineWidth = 2 / zoom;
  ctx.strokeStyle = '#ffffff';
  trace(null);
  ctx.stroke();
  if (live && corners.length) {
    // The leg that follows the pointer is dashed until it is clicked.
    const last = corners[corners.length - 1]!;
    ctx.setLineDash([7 / zoom, 5 / zoom]);
    ctx.beginPath();
    ctx.moveTo(last[0], last[1]);
    ctx.lineTo(live[0], live[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** A small tag by the end of the line: the length in the map's unit, and in cells and pixels underneath. */
function drawReadout(ctx: CanvasRenderingContext2D, o: OverlayInfo, length: number, end: Point): void {
  const { main, detail } = describeDistance(length, o.doc.settings);
  const k = 1 / o.zoom;
  const { text, pad, offset } = READOUT_PX;
  ctx.save();
  ctx.font = `600 ${text * k}px ${FONT}`;
  const mainWidth = ctx.measureText(main).width;
  ctx.font = `${(text - 2) * k}px ${FONT}`;
  const width = Math.max(mainWidth, ctx.measureText(detail).width) + pad * 2 * k;
  const height = (text * 2 + pad * 2) * k;
  // The tag sits up and to the right of the end of the line, or to its left when that would run off the map.
  const left = end[0] + offset * k + width > o.doc.width ? end[0] - offset * k - width : end[0] + offset * k;
  const top = Math.max(0, end[1] - offset * k - height);
  ctx.fillStyle = 'rgba(20, 30, 45, 0.88)';
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, 5 * k);
  ctx.fill();
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${text * k}px ${FONT}`;
  ctx.fillText(main, left + pad * k, top + pad * k);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = `${(text - 2) * k}px ${FONT}`;
  ctx.fillText(detail, left + pad * k, top + (pad + text) * k);
  ctx.restore();
}
