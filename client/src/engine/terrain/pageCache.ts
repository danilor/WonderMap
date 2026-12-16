/**
 * The pages of chunk pictures kept between frames. A page is one canvas that holds the pictures of a block of
 * neighbouring chunks side by side, one slot each. When the budget is exceeded the pages used least recently are
 * dropped.
 *
 * The budget counts bitmap pixels. Pages are large enough that the canvas behind one costs little more than its
 * pixels, which is not true for the thousands of tiny canvases a zoomed-out view of a huge map would otherwise need.
 */

export interface Sized {
  width: number;
  height: number;
}

export interface Page<C extends Sized> {
  canvas: C;
  /** Per slot: the epoch at which painting of its picture started, 0 while the slot is empty. */
  versions: Uint32Array;
  /** Frame in which it was last drawn. */
  used: number;
}

/** Dropping continues down to this share of the budget, so trimming does not run after every new page. */
const TRIM_TO = 0.85;

export const pageCost = (canvas: Sized): number => canvas.width * canvas.height;

export class PageCache<C extends Sized> {
  private readonly pages = new Map<number, Page<C>>();
  private readonly budget: number;
  private total = 0;

  constructor(budget: number) {
    this.budget = budget;
  }

  /** Pixels currently counted against the budget. */
  get cost(): number {
    return this.total;
  }

  get size(): number {
    return this.pages.size;
  }

  get(key: number): Page<C> | undefined {
    return this.pages.get(key);
  }

  /** Stores a page with `slots` empty slots; a page that already has this key is replaced. */
  set(key: number, canvas: C, slots: number, frame: number): Page<C> {
    const old = this.pages.get(key);
    if (old) this.total -= pageCost(old.canvas);
    const page = { canvas, versions: new Uint32Array(slots), used: frame };
    this.pages.set(key, page);
    this.total += pageCost(canvas);
    return page;
  }

  /** Drops the least recently used pages when over budget; pages drawn in this or the previous frame stay. */
  trim(frame: number): void {
    if (this.total <= this.budget) return;
    const oldestFirst = [...this.pages.entries()].sort((a, b) => a[1].used - b[1].used);
    for (const [key, page] of oldestFirst) {
      if (this.total <= this.budget * TRIM_TO || page.used >= frame - 1) break;
      this.pages.delete(key);
      this.total -= pageCost(page.canvas);
    }
  }

  clear(): void {
    this.pages.clear();
    this.total = 0;
  }
}
