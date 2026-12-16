import { context2d, createCanvas } from '@wondermap/illustrations/kit';
import { terrainById, terrains as allTerrains } from '@wondermap/illustrations';
import type { MapTheme, ResolvedTerrain } from '@wondermap/illustrations';
import { CELL } from '../../model/types';
import type { MapSettings, Rect, TerrainLayer } from '../../model/types';
import { LEVELS, chunkEdges, levelIndex, pageSpan } from './chunkLevels';
import { CHUNK, CHUNK_CELLS, createJob, fieldRect, makePaintStyle, paintRows, releaseImage } from './chunkPainter';
import type { ChunkTerrain, PaintJob, PaintStyle } from './chunkPainter';
import { diffRect } from './diffRect';
import { FIELD_REACH, computeFields, terrainValuesIn } from './fields';
import { PageCache } from './pageCache';
import type { Page } from './pageCache';
import { getTerrainTileData, tileResolution } from './tiles';
import type { TileData } from './tiles';

/**
 * Turns the terrain grid into pictures. The map is cut into square chunks that are painted lazily, a few rows at a
 * time, so the editor never freezes: edits only repaint the chunks they touch, and stale pictures are shown until the
 * fresh ones are ready.
 *
 * Nothing is kept for the map as a whole except a one byte per cell copy of the grid (to find what an edit changed) and
 * one number per chunk. The blurred fields a chunk needs are computed from the grid right before it is painted, so the
 * memory and the cost of a frame depend on the view, not on the size of the map. The pictures are stored in pages of
 * neighbouring chunks, so a frame draws a few dozen canvases however many chunks it shows.
 */

export interface TerrainSource {
  layer: TerrainLayer;
  settings: MapSettings;
  theme: MapTheme;
  seed: number;
}

interface Wanted {
  cx: number;
  cy: number;
  /** Index in `LEVELS`. */
  li: number;
}

interface ActiveJob extends Wanted {
  job: PaintJob;
  version: number;
}

/** Draws `size` bitmap px per chunk of `canvas`, from its pixel (sx, sy), onto the screen area of chunks (fx, fy) to (lx, ly). */
type Place = (canvas: HTMLCanvasElement, sx: number, sy: number, size: number, fx: number, fy: number, lx: number, ly: number) => void;

/** Pixels kept in pages before the least recently used ones are dropped. */
const PIXEL_BUDGET = 40_000_000;
/** Pages per axis the page keys leave room for (the largest map has 63 chunks across). */
const KEY_STRIDE = 4096;
/** Extra cells around a change that need repainting (blur reach + the shifted shadow). */
const DIRTY_MARGIN = FIELD_REACH + 2;
const ROWS_PER_BAND = 8;
/** Rows painted between two looks at the clock while exporting. */
const EXPORT_BAND_ROWS = 16;
/** Longest stretch of export work before the browser gets a turn. */
const EXPORT_SLICE_MS = 24;
/** Stands in for the weights of terrains the painter does not blend. */
const NO_WEIGHTS = new Uint8Array(0);
/** Makes a stale picture lose against any fresh one of another level when a stand-in is picked. */
const STALE_PENALTY = 10;

type TerrainPage = Page<HTMLCanvasElement>;

const pageKey = (li: number, px: number, py: number): number => (py * KEY_STRIDE + px) * LEVELS.length + li;

export class TerrainRenderer {
  private layer: TerrainLayer | null = null;
  private shadow = new Uint8Array(0);
  private shadowIds: string[] = [];
  private theme: MapTheme | null = null;
  private settings: MapSettings | null = null;
  private seed = 0;
  private style: PaintStyle | null = null;

  private epoch = 1;
  private changedAt = new Uint32Array(0);
  private nx = 0;
  private ny = 0;

  private readonly pages = new PageCache<HTMLCanvasElement>(PIXEL_BUDGET);
  private frame = 0;
  private wanted: Wanted[] = [];
  private cursor = 0;
  private active: ActiveJob | null = null;
  private bumped = 0;
  private syncedRev = -1;

  /** Increases whenever any chunk picture changes; the view redraws when it moves. */
  get revision(): number {
    return this.bumped;
  }

  /** Brings the renderer up to date with the document's terrain. Cheap when nothing changed. */
  sync(src: TerrainSource): void {
    const { layer, theme, settings, seed } = src;
    const styleChanged =
      theme !== this.theme || seed !== this.seed || !this.settings || settings.beaches !== this.settings.beaches || settings.shallows !== this.settings.shallows || settings.roughness !== this.settings.roughness;
    // Editing tools bump `rev` for every in-place change, so an unchanged grid needs no comparison at all.
    if (!styleChanged && layer === this.layer && layer.rev === this.syncedRev) return;
    this.syncedRev = layer.rev;
    const sameShape = this.layer && this.layer.cols === layer.cols && this.layer.rows === layer.rows && this.shadow.length === layer.data.length;
    const paletteKept = sameShape && this.shadowIds.length <= layer.ids.length && this.shadowIds.every((id, i) => layer.ids[i] === id);

    this.layer = layer;
    if (styleChanged || !paletteKept) {
      this.theme = theme;
      this.settings = { ...settings };
      this.seed = seed;
      this.style = makePaintStyle(theme, settings, seed);
      this.rebuildAll(layer);
      return;
    }
    // The grid is edited in place; compare with our own copy to find what changed.
    const diff = diffRect(this.shadow, layer.data, layer.cols, layer.rows);
    this.shadowIds = layer.ids.slice();
    if (!diff) return;
    for (let y = diff.y0; y < diff.y1; y++) {
      const row = y * layer.cols;
      this.shadow.set(layer.data.subarray(row + diff.x0, row + diff.x1), row + diff.x0);
    }
    this.epoch++;
    const c0x = Math.max(0, Math.floor(((diff.x0 - DIRTY_MARGIN) * CELL) / CHUNK));
    const c0y = Math.max(0, Math.floor(((diff.y0 - DIRTY_MARGIN) * CELL) / CHUNK));
    const c1x = Math.min(this.nx - 1, Math.floor(((diff.x1 + DIRTY_MARGIN) * CELL) / CHUNK));
    const c1y = Math.min(this.ny - 1, Math.floor(((diff.y1 + DIRTY_MARGIN) * CELL) / CHUNK));
    for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) this.changedAt[cy * this.nx + cx] = this.epoch;
  }

  private rebuildAll(layer: TerrainLayer): void {
    if (this.shadow.length === layer.data.length) this.shadow.set(layer.data);
    else this.shadow = layer.data.slice();
    this.shadowIds = layer.ids.slice();
    this.nx = Math.ceil((layer.cols * CELL) / CHUNK);
    this.ny = Math.ceil((layer.rows * CELL) / CHUNK);
    this.epoch++;
    this.changedAt = new Uint32Array(this.nx * this.ny).fill(this.epoch);
    this.wanted = [];
    this.cursor = 0;
    this.cancelActive();
  }

  private cancelActive(): void {
    if (this.active) {
      releaseImage(this.active.job.img);
      this.active = null;
    }
  }

  /**
   * Draws the terrain that overlaps `view` (map px). `ctx` must already be transformed to map space.
   * Returns how many chunks are still waiting for a fresh picture.
   */
  draw(ctx: CanvasRenderingContext2D, view: Rect, pixelScale: number): number {
    if (!this.layer) return 0;
    this.frame++;
    const li = levelIndex(pixelScale);
    const span = pageSpan(li);
    const size = CHUNK * LEVELS[li]!;
    const cx0 = Math.max(0, Math.floor(view.x0 / CHUNK));
    const cy0 = Math.max(0, Math.floor(view.y0 / CHUNK));
    const cx1 = Math.min(this.nx - 1, Math.floor(view.x1 / CHUNK));
    const cy1 = Math.min(this.ny - 1, Math.floor(view.y1 / CHUNK));
    const midX = (view.x0 + view.x1) / 2;
    const midY = (view.y0 + view.y1) / 2;
    const wanted: Array<Wanted & { d: number }> = [];

    // Pictures are placed on whole screen pixels and share their borders, so there are no hairline gaps between them
    // and no overlap that would stretch each picture against its neighbours. Only a rotated view needs the overlap.
    const m = ctx.getTransform();
    const aligned = m.b === 0 && m.c === 0 && m.a > 0 && m.d > 0;
    const xs = aligned ? chunkEdges(m.e, m.a, cx0, cx1) : [];
    const ys = aligned ? chunkEdges(m.f, m.d, cy0, cy1) : [];
    const overlap = 1 / pixelScale;
    const place: Place = (canvas, sx, sy, size, fx, fy, lx, ly) => {
      const sw = (lx - fx + 1) * size;
      const sh = (ly - fy + 1) * size;
      if (aligned) {
        const x = xs[fx - cx0]!;
        const y = ys[fy - cy0]!;
        ctx.drawImage(canvas, sx, sy, sw, sh, x, y, xs[lx + 1 - cx0]! - x, ys[ly + 1 - cy0]! - y);
      } else {
        ctx.drawImage(canvas, sx, sy, sw, sh, fx * CHUNK, fy * CHUNK, (lx - fx + 1) * CHUNK + overlap, (ly - fy + 1) * CHUNK + overlap);
      }
    };
    ctx.save();
    if (aligned) ctx.setTransform(1, 0, 0, 1, 0, 0);
    let pending = 0;

    for (let py = Math.floor(cy0 / span); py <= Math.floor(cy1 / span); py++) {
      for (let px = Math.floor(cx0 / span); px <= Math.floor(cx1 / span); px++) {
        const page = this.pages.get(pageKey(li, px, py));
        // The chunks of this page the view shows.
        const fx = Math.max(cx0, px * span);
        const fy = Math.max(cy0, py * span);
        const lx = Math.min(cx1, px * span + span - 1);
        const ly = Math.min(cy1, py * span + span - 1);
        let painted = false;
        for (let cy = fy; cy <= ly; cy++) {
          for (let cx = fx; cx <= lx; cx++) {
            const version = page?.versions[(cy - py * span) * span + cx - px * span] ?? 0;
            if (version > 0) painted = true;
            if (version >= this.changedAt[cy * this.nx + cx]!) continue;
            pending++;
            const dx = cx * CHUNK + CHUNK / 2 - midX;
            const dy = cy * CHUNK + CHUNK / 2 - midY;
            wanted.push({ cx, cy, li, d: dx * dx + dy * dy });
            // Slots that were never painted are transparent, so the stand-in drawn first shows through them.
            if (version === 0) this.drawStandIn(place, li, cx, cy);
          }
        }
        if (!page || !painted) continue;
        page.used = this.frame;
        place(page.canvas, (fx - px * span) * size, (fy - py * span) * size, size, fx, fy, lx, ly);
      }
    }
    ctx.restore();
    wanted.sort((a, b) => a.d - b.d);
    this.wanted = wanted;
    this.cursor = 0;
    return pending;
  }

  /** Shows the picture of chunk (cx, cy) at another resolution, preferring a fresh one close to `li`. */
  private drawStandIn(place: Place, li: number, cx: number, cy: number): void {
    const changed = this.changedAt[cy * this.nx + cx]!;
    let best: TerrainPage | undefined;
    let bestLevel = 0;
    let bestSlot = 0;
    let bestScore = Infinity;
    for (let other = 0; other < LEVELS.length; other++) {
      if (other === li) continue;
      const span = pageSpan(other);
      const page = this.pages.get(pageKey(other, Math.floor(cx / span), Math.floor(cy / span)));
      if (!page) continue;
      const slot = (cy % span) * span + (cx % span);
      const version = page.versions[slot]!;
      if (version === 0) continue;
      // Levels are powers of two, so the index distance is the distance in zoom steps.
      const score = Math.abs(other - li) + (version >= changed ? 0 : STALE_PENALTY);
      if (score < bestScore) {
        best = page;
        bestLevel = other;
        bestSlot = slot;
        bestScore = score;
      }
    }
    if (!best) return;
    const span = pageSpan(bestLevel);
    const size = CHUNK * LEVELS[bestLevel]!;
    best.used = this.frame;
    place(best.canvas, (bestSlot % span) * size, Math.floor(bestSlot / span) * size, size, cx, cy, cx, cy);
  }

  /** Paints wanted chunks for up to `budgetMs`. Returns `true` if more work is waiting. */
  pump(budgetMs: number): boolean {
    if (!this.layer || !this.style) return false;
    const start = performance.now();
    while (performance.now() - start < budgetMs) {
      if (!this.active && !this.startNext()) return false;
      const active = this.active!;
      if (this.changedAt[active.cy * this.nx + active.cx]! > active.version) {
        // The terrain changed while this chunk was being painted: start over with the new data.
        releaseImage(active.job.img);
        this.active = null;
        continue;
      }
      const done = paintRows(active.job, this.style, ROWS_PER_BAND);
      if (done) this.finish(active);
    }
    return this.active !== null || this.nextWanted() !== undefined;
  }

  private needs(w: Wanted): boolean {
    const span = pageSpan(w.li);
    const page = this.pages.get(pageKey(w.li, Math.floor(w.cx / span), Math.floor(w.cy / span)));
    const version = page?.versions[(w.cy % span) * span + (w.cx % span)] ?? 0;
    return version < this.changedAt[w.cy * this.nx + w.cx]!;
  }

  /** The first wanted chunk that still lacks a fresh picture; the cursor skips what is done so a long list stays cheap. */
  private nextWanted(): Wanted | undefined {
    while (this.cursor < this.wanted.length) {
      const next = this.wanted[this.cursor]!;
      if (this.needs(next)) return next;
      this.cursor++;
    }
    return undefined;
  }

  private startNext(): boolean {
    const next = this.nextWanted();
    if (!next) return false;
    this.active = { cx: next.cx, cy: next.cy, li: next.li, job: this.makeJob(next.cx, next.cy, LEVELS[next.li]!), version: this.epoch };
    return true;
  }

  private makeJob(cx: number, cy: number, level: number): PaintJob {
    const layer = this.layer!;
    const theme = this.theme!;
    const res = tileResolution(level);
    // The terrains near the chunk decide which painter branch runs (one terrain or a blend), so this scan stays exact.
    const near = terrainValuesIn(layer, {
      x0: Math.max(0, cx * CHUNK_CELLS - FIELD_REACH),
      y0: Math.max(0, cy * CHUNK_CELLS - FIELD_REACH),
      x1: Math.min(layer.cols, (cx + 1) * CHUNK_CELLS + FIELD_REACH),
      y1: Math.min(layer.rows, (cy + 1) * CHUNK_CELLS + FIELD_REACH),
    });
    // A lone terrain fills all its land and needs no weights.
    const fields = computeFields(layer, fieldRect(cx, cy, layer.cols, layer.rows), near.length > 1 ? near : []);
    const terrains: ChunkTerrain[] = near.map((v) => {
      const def: ResolvedTerrain = terrainById.get(layer.ids[v - 1] ?? '') ?? allTerrains[0]!;
      return { weights: fields.weights.get(v) ?? NO_WEIGHTS, tile: getTerrainTileData(def, theme, res), beach: def.beach };
    });
    if (terrains.length === 0) {
      // Only sea (or ground that left the map): `landA` is zero here, but keep the painter's invariants.
      terrains.push({ weights: NO_WEIGHTS, tile: getTerrainTileData(allTerrains[0]!, theme, res), beach: false });
    }
    return createJob(fields, terrains, this.sandTile(theme, res), cx, cy, level);
  }

  private sandTile(theme: MapTheme, res: number): TileData | null {
    if (!this.settings?.beaches) return null;
    const sand = terrainById.get('sand');
    return sand ? getTerrainTileData(sand, theme, res) : null;
  }

  private finish(active: ActiveJob): void {
    const { cx, cy, li, job, version } = active;
    this.active = null;
    const span = pageSpan(li);
    const key = pageKey(li, Math.floor(cx / span), Math.floor(cy / span));
    const page = this.pages.get(key) ?? this.pages.set(key, createCanvas(span * job.n, span * job.n), span * span, this.frame);
    const col = cx % span;
    const row = cy % span;
    // Pages are software canvases on purpose: written by putImageData and drawn from as hundreds of sub-rects per frame,
    // an accelerated page cost Chrome ~1.3 ms per drawImage call and hundreds of MB of GPU memory.
    context2d(page.canvas, true).putImageData(job.img, col * job.n, row * job.n);
    page.versions[row * span + col] = version;
    page.used = this.frame;
    releaseImage(job.img);
    this.bumped++;
    this.pages.trim(this.frame);
  }

  /**
   * Paints the whole terrain into `target` (for export) at `scale` bitmap px per map px, bypassing the cache.
   * Yields to the browser between bands so the UI stays alive; `onProgress` gets 0..1.
   */
  async renderTo(target: CanvasRenderingContext2D, scale: number, onProgress?: (fraction: number) => void, signal?: AbortSignal): Promise<void> {
    if (!this.layer || !this.style) return;
    // Chunks are placed side by side; a fraction of a pixel per chunk would leave seams or overlaps.
    if (!Number.isInteger(CHUNK * scale)) throw new RangeError(`Scale ${scale} does not give chunks of whole pixels`);
    const total = this.nx * this.ny;
    let doneCount = 0;
    let sliceStart = performance.now();
    for (let cy = 0; cy < this.ny; cy++) {
      for (let cx = 0; cx < this.nx; cx++) {
        if (signal?.aborted) return;
        const job = this.makeJob(cx, cy, scale);
        let finished = false;
        while (!finished) {
          finished = paintRows(job, this.style, EXPORT_BAND_ROWS);
          if (performance.now() - sliceStart > EXPORT_SLICE_MS) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
            sliceStart = performance.now();
          }
        }
        target.putImageData(job.img, Math.round(cx * CHUNK * scale), Math.round(cy * CHUNK * scale));
        releaseImage(job.img);
        onProgress?.(++doneCount / total);
      }
    }
  }

  dispose(): void {
    this.cancelActive();
    this.pages.clear();
    this.wanted = [];
    this.cursor = 0;
  }
}
