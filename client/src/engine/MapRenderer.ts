import { getTheme } from '@wondermap/illustrations';
import { layerState } from '../model/layers';
import type { MapDocument } from '../model/types';
import { viewRect } from './camera';
import type { Camera } from './camera';
import { fadeTerrain } from './layers';
import { drawFinish, drawObjects } from './scene';
import { TerrainRenderer } from './terrain/TerrainRenderer';

/** The size of the on-screen canvas in CSS px and its device pixel ratio. */
export interface Viewport {
  width: number;
  height: number;
  dpr: number;
}

/**
 * The workspace around the map: a neutral dark with no colour cast, so the parchment keeps its own warmth.
 * The canvas paints it and `MapView` gives the same colour to the box around the canvas.
 */
export const WORKSPACE_COLOR = '#2a2927';

/** Longest (ms) the frame waits for the pictures of just edited chunks before it is drawn; the rest is painted after it. */
const SKETCH_BUDGET_MS = 6;
/** How long (ms) after an edit the exact pictures of the chunks it touched wait for the next stroke segment (see `TerrainRenderer.settleMs`). */
const SETTLE_MS = 80;

/**
 * Draws the live editor view of a map: workspace, drop shadow, terrain, objects, labels and frame.
 * It owns the terrain chunk cache; everything else is drawn directly every frame.
 */
export class MapRenderer {
  readonly terrain = new TerrainRenderer();

  constructor() {
    this.terrain.settleMs = SETTLE_MS;
  }

  /** Number of terrain pictures that changed, used to know when a redraw is needed. */
  get revision(): number {
    return this.terrain.revision;
  }

  /** Draws one frame. Returns how many terrain chunks are still waiting to be painted. */
  draw(ctx: CanvasRenderingContext2D, doc: MapDocument, cam: Camera, vp: Viewport): number {
    const theme = getTheme(doc.themeId);
    const { width, height, dpr } = vp;
    const pixelScale = cam.zoom * dpr;
    const view = viewRect(cam, width, height);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = WORKSPACE_COLOR;
    ctx.fillRect(0, 0, width * dpr, height * dpr);
    ctx.setTransform(pixelScale, 0, 0, pixelScale, (width / 2 - cam.x * cam.zoom) * dpr, (height / 2 - cam.y * cam.zoom) * dpr);

    const mapInside = view.x0 >= 0 && view.y0 >= 0 && view.x1 <= doc.width && view.y1 <= doc.height;
    if (!mapInside) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 26 * dpr;
      ctx.shadowOffsetY = 6 * dpr;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, doc.width, doc.height);
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, doc.width, doc.height);
    ctx.clip();
    ctx.fillStyle = theme.sea.mid;
    ctx.fillRect(0, 0, doc.width, doc.height);

    // A hidden terrain leaves the bare sea, and it is not built either, so hiding it also saves the work.
    const land = layerState(doc, 'terrain');
    let pending = 0;
    if (land.visible) {
      this.terrain.sync({ layer: doc.terrain, settings: doc.settings, theme, seed: doc.seed });
      // What an edit just changed is painted before the frame, so that it shows at once instead of a frame (or many) later.
      this.terrain.sketch(view, pixelScale, SKETCH_BUDGET_MS);
      pending = this.terrain.draw(ctx, view, pixelScale);
      fadeTerrain(ctx, theme, doc.width, doc.height, land.opacity);
    }
    const scene = { view, pixelScale, grid: doc.settings.grid, zoom: cam.zoom, live: true };
    drawObjects(ctx, doc, theme, scene);
    drawFinish(ctx, doc, theme, scene);
    ctx.restore();
    return pending;
  }

  /** Paints waiting terrain chunks for up to `budgetMs`; `true` means more work remains. */
  pump(budgetMs: number): boolean {
    return this.terrain.pump(budgetMs);
  }

  dispose(): void {
    this.terrain.dispose();
  }
}
