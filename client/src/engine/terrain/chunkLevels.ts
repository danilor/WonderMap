import { CHUNK } from './chunkPainter';

/**
 * Resolutions (bitmap px per map px) the chunk pictures are painted at. All are powers of two, so a chunk is a whole
 * number of pixels wide (16 to 1024) and neighbours meet on pixel edges. The coarse ones cover a zoomed-out view of a
 * huge map with a few thousand tiny pictures instead of tens of thousands of big ones.
 */
export const LEVELS: readonly number[] = [0.0625, 0.125, 0.25, 0.5, 1, 2, 4];

/**
 * Chunk pictures are not kept one canvas each: the browser pays per canvas (a draw call that switches between
 * thousands of small canvases is ten times slower than the same pixels in a few big ones), so neighbouring pictures of
 * a level share a canvas, a page, of about this many bitmap pixels per side.
 */
export const PAGE_PX = 512;

/** Chunks per page side at level index `li`: a power of two, and 1 where a single picture already fills a page. */
export function pageSpan(li: number): number {
  return Math.max(1, Math.floor(PAGE_PX / (CHUNK * LEVELS[li]!)));
}

/** How much larger than its pixels a picture may be shown before the next finer level is wanted. */
const MAX_UPSCALE = 1.25;

/** Index in `LEVELS` of the resolution to show at `pixelScale` screen px per map px. */
export function levelIndex(pixelScale: number): number {
  const index = LEVELS.findIndex((level) => level >= pixelScale / MAX_UPSCALE);
  return index < 0 ? LEVELS.length - 1 : index;
}

/** Chunk resolution (bitmap px per map px) for a given screen scale; allows slight upscaling. */
export function chunkLevel(pixelScale: number): number {
  return LEVELS[levelIndex(pixelScale)]!;
}

/**
 * Screen positions of the chunk borders `first` to `last + 1` for a view that maps map x to `offset + x * scale`,
 * rounded to whole pixels. Neighbours share their border, so pictures meet without gaps or overlap, and a picture
 * whose bitmap is as wide as its screen span lands on pixel edges and stays crisp.
 */
export function chunkEdges(offset: number, scale: number, first: number, last: number): number[] {
  const edges: number[] = [];
  for (let c = first; c <= last + 1; c++) edges.push(Math.round(offset + c * CHUNK * scale));
  return edges;
}
