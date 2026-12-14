import { describe, expect, it } from 'vitest';
import type { Camera } from '../engine/camera';
import type { Rect } from '../model/types';
import { layoutChips } from './chipLayout';
import type { Side } from './chipLayout';

const VIEW = { width: 1000, height: 800 };
const MAP = { width: 1200, height: 600 };

/** The whole map in the middle of the view: 600 × 300 px, its edges at x 200 / 800 and y 250 / 550. */
const WHOLE: Camera = { x: 600, y: 300, zoom: 0.5 };

const spot = (side: Side, camera: Camera, panel: Rect | null = null) => layoutChips(camera, VIEW, MAP, panel).find((c) => c.side === side);

/** An Inspector-like card against the right border of the view. */
const card = (y0: number, y1: number): Rect => ({ x0: 718, y0, x1: 988, y1 });

describe('chip placement', () => {
  it('puts one chip next to each edge of the map, in the middle of it', () => {
    expect(layoutChips(WHOLE, VIEW, MAP, null)).toEqual([
      { side: 'top', x: 500, y: 226 },
      { side: 'bottom', x: 500, y: 574 },
      { side: 'left', x: 176, y: 400 },
      { side: 'right', x: 824, y: 400 },
    ]);
  });

  it('leaves out the edges that are far outside the view', () => {
    const zoomedIn: Camera = { x: 900, y: 450, zoom: 1 };
    expect(layoutChips(zoomedIn, VIEW, MAP, null).map((c) => c.side)).toEqual(['bottom', 'right']);
    expect(spot('right', zoomedIn)).toEqual({ side: 'right', x: 824, y: 275 });
    expect(spot('bottom', zoomedIn)).toEqual({ side: 'bottom', x: 400, y: 574 });
  });

  it('keeps a chip inside the view when its edge is just past the border', () => {
    expect(spot('right', { x: 690, y: 300, zoom: 1 })).toEqual({ side: 'right', x: 980, y: 400 });
  });
});

describe('chips and a card floating over the map', () => {
  const hugging: Camera = { x: 690, y: 300, zoom: 1 };

  it('slides a covered chip down the edge to just under the card', () => {
    expect(spot('right', hugging, card(12, 612))).toEqual({ side: 'right', x: 980, y: 633 });
  });

  it('takes the free spot nearer to where the chip wants to be', () => {
    expect(spot('right', hugging, card(380, 700))?.y).toBe(359);
    expect(spot('right', hugging, card(300, 440))?.y).toBe(461);
  });

  it('keeps a chip that nothing covers exactly where it was', () => {
    expect(layoutChips(WHOLE, VIEW, MAP, card(12, 300))).toEqual(layoutChips(WHOLE, VIEW, MAP, null));
  });

  it('still reaches the bottom strip that the tallest Inspector leaves free', () => {
    const tallest = card(12, VIEW.height - 44);
    const chip = spot('right', hugging, tallest)!;
    expect(chip.y - 17).toBeGreaterThanOrEqual(tallest.y1);
    expect(chip.y + 17).toBeLessThanOrEqual(VIEW.height);
  });

  it('slides a top or bottom chip sideways instead', () => {
    const over = { x0: 400, y0: 12, x1: 700, y1: 300 };
    expect(spot('top', WHOLE, over)).toEqual({ side: 'top', x: 379, y: 226 });
  });

  it('leaves a chip alone when the card leaves it no room to go', () => {
    expect(spot('right', hugging, card(12, VIEW.height - 10))).toEqual({ side: 'right', x: 980, y: 400 });
  });
});
