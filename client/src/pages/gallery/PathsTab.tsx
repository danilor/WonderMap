import { useEffect, useRef } from 'react';
import { pathStyles, terrainById } from '@wondermap/illustrations';
import type { MapTheme, ResolvedPathStyle } from '@wondermap/illustrations';
import { renderMapToCanvas } from '../../engine/exportMap';
import { createDocument } from '../../model/document';
import { addPath } from '../../model/ops';
import { createTerrainLayer, fillTerrain, withTerrainId } from '../../model/terrainLayer';
import type { MapDocument, Point } from '../../model/types';

const W = 720;
const H = 420;

/** One curve, a T-junction, a crossing and a hook: what a road, a street or a wall has to look right on. */
const SAMPLE_LINES: readonly (readonly Point[])[] = [
  [[40, 80], [150, 46], [290, 110], [430, 56], [560, 96], [690, 62]],
  [[290, 110], [306, 200], [292, 300], [326, 392]],
  [[40, 262], [190, 244], [400, 270], [560, 250], [690, 270]],
  [[610, 180], [660, 170], [676, 220], [640, 250], [610, 238]],
  [[430, 340], [520, 330], [530, 396], [610, 392]],
];

function sampleMap(style: ResolvedPathStyle, terrainId: string, theme: MapTheme): MapDocument {
  const base = createDocument({ id: 'gallery', name: style.name, width: W, height: H, themeId: theme.id, frameId: 'none', seed: 7 });
  const { layer, value } = withTerrainId(createTerrainLayer(W, H), terrainById.has(terrainId) ? terrainId : 'grass');
  fillTerrain(layer, value);
  return SAMPLE_LINES.reduce<MapDocument>((doc, points, i) => addPath(doc, { id: `line-${i}`, style: style.id, points: points.map((p): Point => [...p]), width: style.width }).doc, { ...base, terrain: layer });
}

/** Every path style drawn by the map engine, so crossings, joins and upright pieces (walls, fences) can be judged. */
export function PathsTab({ theme, zoom, terrainId, query }: { theme: MapTheme; zoom: number; terrainId: string; query: string }) {
  const shown = pathStyles.filter((p) => !query || p.id.toLowerCase().includes(query) || p.name.toLowerCase().includes(query));
  return (
    <div className="d-flex flex-column gap-3">
      {shown.length === 0 && <p className="text-secondary">No path style matches.</p>}
      {shown.map((style) => (
        <section key={style.id} className="border rounded p-2" style={{ background: 'var(--wm-panel)' }} data-path-style={style.id}>
          <div className="d-flex align-items-baseline gap-2 mb-2">
            <strong>{style.name}</strong>
            <code className="small text-secondary">{style.id}</code>
            <span className="small text-secondary ms-auto">
              width {style.width} ({style.minWidth}–{style.maxWidth}) · {style.maps.join(' + ')}
              {style.piece > 0 ? ` · upright, pieces of ${style.piece}` : ''}
            </span>
          </div>
          <PathCanvas style={style} theme={theme} zoom={zoom} terrainId={terrainId} />
        </section>
      ))}
    </div>
  );
}

function PathCanvas({ style, theme, zoom, terrainId }: { style: ResolvedPathStyle; theme: MapTheme; zoom: number; terrainId: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    const scale = Math.min(3, Math.max(1, Math.round(zoom)));
    void renderMapToCanvas(sampleMap(style, terrainId, theme), { scale }).then((canvas) => {
      if (!alive || !host.current) return;
      canvas.style.cssText = `width:${W}px;height:${H}px;display:block;border:1px solid var(--wm-border)`;
      host.current.replaceChildren(canvas);
    });
    return () => {
      alive = false;
    };
  }, [style, theme, zoom, terrainId]);
  return <div ref={host} style={{ minHeight: H }} />;
}
