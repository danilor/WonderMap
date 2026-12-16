import { pathToFollow } from '../engine/labelPaths';
import { trackOf } from '../engine/paths';
import { pointAt, projectOnTrack } from '../engine/pathText';
import type { MapDocument } from '../model/types';
import { useEditor } from '../store/editorStore';
import { handle } from './overlayDraw';
import type { Tool } from './types';

/** With "follow a river or road" on, a name put this close to a line (screen px) runs along it. */
const FOLLOW_REACH_PX = 40;

/** The river or road a name put at (x, y) would run along, while that option is on. */
function lineAt(doc: MapDocument, x: number, y: number, reach: number) {
  return useEditor.getState().options.label.follow ? pathToFollow(doc, x, y, reach) : null;
}

/** A click opens the text box (rendered by the map view) where the new label is typed. */
export function createLabelTool(): Tool {
  return {
    cursor: () => 'text',
    down(p) {
      const s = useEditor.getState();
      const { style, curve } = s.options.label;
      const line = lineAt(s.doc, p.x, p.y, FOLLOW_REACH_PX * p.px);
      s.select([]);
      s.setLabelEdit({ x: p.x, y: p.y, text: '', style, curve, pathId: line?.id });
    },
    // Lights up the line the name would run along, so it is clear what the click will do.
    overlay(ctx, o) {
      if (!o.hover) return;
      const [hx, hy] = o.hover;
      const line = lineAt(o.doc, hx, hy, FOLLOW_REACH_PX / o.zoom);
      const track = line && trackOf(line);
      if (!track) return;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      track.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineWidth = 6 / o.zoom;
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.stroke();
      ctx.lineWidth = 3 / o.zoom;
      ctx.strokeStyle = '#ffd36a';
      ctx.stroke();
      ctx.restore();
      const on = pointAt(track, projectOnTrack(track, hx, hy).s);
      handle(ctx, on.x, on.y, o.zoom, 'circle');
    },
  };
}
