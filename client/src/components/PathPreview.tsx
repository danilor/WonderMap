import { useEffect, useRef } from 'react';
import type { MapTheme, ResolvedPathStyle } from '@wondermap/illustrations';
import { drawPath, isUpright } from '../engine/paths';
import type { MapPath } from '../model/types';

interface Props {
  style: ResolvedPathStyle;
  theme: MapTheme;
  width?: number;
  height?: number;
}

/** A short sample of a path style, drawn with the same code as the map. Upright styles (walls) are shrunk to fit their height. */
export function PathPreview({ style, theme, width = 92, height = 38 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#86a35f';
    ctx.fillRect(0, 0, width, height);
    const upright = isUpright(style);
    // A wall is drawn at about this fraction of its size so that it fits the swatch.
    const k = upright ? Math.min(1, (height - 6) / (style.rise + style.width)) : 1;
    ctx.scale(k, k);
    const w = width / k;
    const h = height / k;
    const mid = h / 2;
    const path: MapPath = {
      id: `preview-${style.id}`,
      style: style.id,
      width: upright ? style.width : Math.min(style.width, height * 0.35),
      points: upright
        ? [
            [6 / k, h - 6 / k],
            [w * 0.58, h - 6 / k],
            [w - 6 / k, h - 6 / k - 10],
          ]
        : [
            [6, mid + 8],
            [w * 0.3, mid - 9],
            [w * 0.62, mid + 9],
            [w - 6, mid - 6],
          ],
    };
    drawPath(ctx, path, theme, dpr * k);
  }, [style, theme, width, height]);

  return <canvas ref={ref} className="preview" style={{ width, height, display: 'block' }} />;
}
