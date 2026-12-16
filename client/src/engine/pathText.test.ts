import { describe, expect, it } from 'vitest';
import { TEXT_MIDDLE } from '../model/labelPath';
import { MAX_PATH_OFFSET } from '../model/types';
import { anchorFor, isReversed, layoutOnPath, makeTrack, pointAt, projectOnTrack, slide, textLength, travelOf } from './pathText';
import type { Track } from './pathText';

const track = (...points: [number, number][]): Track => {
  const t = makeTrack(points);
  if (!t) throw new Error('degenerate test path');
  return t;
};

/** Four letters of 10 px: 40 px of text. */
const FOUR = [10, 10, 10, 10];
const SIZE = 20;
const LIFT = TEXT_MIDDLE * SIZE;

describe('makeTrack', () => {
  it('measures the line and its segments', () => {
    const t = track([0, 0], [30, 0], [30, 40]);
    expect(t.length).toBe(70);
    expect(t.at).toEqual([0, 30, 70]);
    expect(t.dir).toEqual([[1, 0], [0, 1], [0, 1]]);
  });

  it('drops repeated points and gives up on a line without length', () => {
    expect(track([0, 0], [0, 0], [10, 0]).points).toHaveLength(2);
    expect(makeTrack([[3, 3], [3, 3]])).toBeNull();
    expect(makeTrack([[3, 3]])).toBeNull();
    expect(makeTrack([])).toBeNull();
  });
});

describe('pointAt', () => {
  const t = track([0, 0], [100, 0], [100, 50]);

  it('walks the line', () => {
    expect(pointAt(t, 0)).toMatchObject({ x: 0, y: 0, dx: 1, dy: 0 });
    expect(pointAt(t, 60)).toMatchObject({ x: 60, y: 0 });
    expect(pointAt(t, 125)).toMatchObject({ x: 100, y: 25, dx: 0, dy: 1 });
    expect(pointAt(t, 150)).toMatchObject({ x: 100, y: 50 });
  });

  it('runs on in a straight line beyond both ends', () => {
    expect(pointAt(t, -10)).toMatchObject({ x: -10, y: 0 });
    expect(pointAt(t, 170)).toMatchObject({ x: 100, y: 70 });
  });
});

describe('travelOf', () => {
  it('undoes the position of the text', () => {
    expect(travelOf(200, 40, 20)).toBe(0);
    expect(travelOf(200, 40, 100)).toBe(0.5);
    expect(travelOf(200, 40, 180)).toBe(1);
    expect(travelOf(200, 40, -50)).toBe(0);
    expect(travelOf(200, 40, 900)).toBe(1);
    expect(travelOf(30, 40, 15)).toBe(0.5);
  });
});

describe('layoutOnPath', () => {
  const ahead = track([0, 0], [200, 0]);
  const back = track([200, 0], [0, 0]);

  it('lays letters one after the other along a straight line', () => {
    const out = layoutOnPath(ahead, FOUR, 0, SIZE, 0.5, 0);
    expect(out.reversed).toBe(false);
    expect(out.width).toBe(40);
    expect(out.glyphs.map((g) => g.x)).toEqual([85, 95, 105, 115]);
    for (const g of out.glyphs) {
      expect(g.y).toBeCloseTo(LIFT);
      expect(g.angle).toBeCloseTo(0);
    }
  });

  it('adds the letter spacing between the letters', () => {
    const out = layoutOnPath(ahead, FOUR, 4, SIZE, 0.5, 0);
    expect(out.width).toBe(52);
    expect(out.glyphs.map((g) => g.x)).toEqual([79, 93, 107, 121]);
    expect(textLength(FOUR, 4)).toBe(52);
  });

  it('starts at the start of the path at t = 0 and ends at its end at t = 1', () => {
    expect(layoutOnPath(ahead, FOUR, 0, SIZE, 0, 0).glyphs[0]!.x).toBe(5);
    expect(layoutOnPath(ahead, FOUR, 0, SIZE, 1, 0).glyphs[3]!.x).toBe(195);
  });

  it('keeps reading from left to right when the path was drawn the other way', () => {
    const out = layoutOnPath(back, FOUR, 0, SIZE, 0.5, 0);
    expect(out.reversed).toBe(true);
    out.glyphs.forEach((g, i) => {
      expect(g.x).toBeCloseTo(85 + i * 10);
      expect(g.y).toBeCloseTo(LIFT);
      expect(Math.sin(g.angle)).toBeCloseTo(0);
      expect(Math.cos(g.angle)).toBeCloseTo(1);
    });
  });

  it('measures t along the path, not along the text', () => {
    // On the reversed line, t = 0 puts the text at the start of the path, which is its right-hand end.
    expect(layoutOnPath(back, FOUR, 0, SIZE, 0, 0).glyphs[3]!.x).toBeCloseTo(195);
    expect(layoutOnPath(back, FOUR, 0, SIZE, 1, 0).glyphs[0]!.x).toBeCloseTo(5);
  });

  it('moves the text below the line with a positive offset, whichever way the path runs', () => {
    for (const line of [ahead, back]) {
      const out = layoutOnPath(line, FOUR, 0, SIZE, 0.5, 15);
      expect(out.glyphs[0]!.y).toBeCloseTo(15 + LIFT);
      expect(layoutOnPath(line, FOUR, 0, SIZE, 0.5, -15).glyphs[0]!.y).toBeCloseTo(-15 + LIFT);
    }
  });

  it('puts the middle of the letters on the line', () => {
    for (const g of layoutOnPath(ahead, FOUR, 0, SIZE, 0.5, 0).glyphs) expect(g.y - LIFT).toBeCloseTo(0);
  });

  it('centres text that is longer than the path and lets it run on straight', () => {
    const out = layoutOnPath(track([0, 0], [20, 0]), FOUR, 0, SIZE, 0.9, 0);
    expect(out.glyphs.map((g) => g.x)).toEqual([-15, -5, 5, 15].map((x) => x + 10));
  });

  it('turns each letter along the line', () => {
    const quarter = track(...Array.from({ length: 33 }, (_, i): [number, number] => {
      const a = (i / 32) * (Math.PI / 2);
      return [100 * Math.sin(a), 100 * (1 - Math.cos(a))]; // starts heading right, ends heading down
    }));
    const out = layoutOnPath(quarter, [12, 12, 12, 12, 12, 12], 0, SIZE, 0.5, 0);
    const angles = out.glyphs.map((g) => g.angle);
    expect(angles).toEqual([...angles].sort((a, b) => a - b));
    expect(angles[0]!).toBeGreaterThan(0);
    expect(angles[angles.length - 1]!).toBeLessThan(Math.PI / 2);
    expect(angles[3]! - angles[0]!).toBeCloseTo(((3 * 12) / 100), 1);
  });

  it('stays upright on a rising line and reads bottom to top on a vertical one', () => {
    const rising = layoutOnPath(track([0, 200], [200, 0]), FOUR, 0, SIZE, 0.5, 0);
    expect(rising.reversed).toBe(false);
    expect(rising.glyphs[0]!.angle).toBeCloseTo(-Math.PI / 4);
    for (const line of [track([0, 0], [0, 200]), track([0, 200], [0, 0])]) {
      const up = layoutOnPath(line, FOUR, 0, SIZE, 0.5, 0);
      expect(up.glyphs[0]!.angle).toBeCloseTo(-Math.PI / 2);
      expect(up.glyphs[0]!.y).toBeGreaterThan(up.glyphs[3]!.y);
    }
  });

  it('lays no letters for no text', () => {
    expect(layoutOnPath(ahead, [], 0, SIZE, 0.5, 0)).toEqual({ glyphs: [], reversed: false, width: 0 });
  });
});

describe('isReversed', () => {
  it('follows the chord of the text, not the first segment', () => {
    const hook = track([0, 0], [10, 0], [10, 300]);
    // 40 px of text near the start still runs right, but at the far end it runs down the line
    expect(isReversed(hook, 40, 0)).toBe(false);
    expect(isReversed(hook, 40, 1)).toBe(true);
  });
});

describe('projectOnTrack', () => {
  const t = track([0, 0], [100, 0]);

  it('finds the nearest point and which side of the line it is on', () => {
    expect(projectOnTrack(t, 30, 12)).toEqual({ s: 30, side: 12, distance: 12 });
    expect(projectOnTrack(t, 30, -7)).toEqual({ s: 30, side: -7, distance: 7 });
    expect(projectOnTrack(track([100, 0], [0, 0]), 30, 12)).toMatchObject({ s: 70, side: -12 });
  });

  it('stops at the ends of the line', () => {
    expect(projectOnTrack(t, 140, 30)).toMatchObject({ s: 100, distance: 50 });
    expect(projectOnTrack(t, -20, 0)).toMatchObject({ s: 0, distance: 20 });
  });

  it('picks the nearer leg at a corner', () => {
    expect(projectOnTrack(track([0, 0], [100, 0], [100, 100]), 90, 60)).toMatchObject({ s: 160, distance: 10 });
  });
});

describe('anchorFor', () => {
  const ahead = track([0, 0], [200, 0]);

  it('puts the middle of the text where it was clicked, on either side of the line', () => {
    const a = anchorFor(ahead, 40, 100, 20);
    expect(a.t).toBe(0.5);
    expect(a.offset).toBe(20);
    expect(anchorFor(ahead, 40, 100, -20).offset).toBe(-20);
  });

  it('measures the offset as the reader sees it on a path drawn right to left', () => {
    const back = track([200, 0], [0, 0]);
    expect(anchorFor(back, 40, 100, 20).offset).toBe(20);
    expect(anchorFor(back, 40, 20, 0).t).toBe(1);
  });

  it('feeds the layout: the letters end up around the click', () => {
    const a = anchorFor(ahead, 40, 60, 12);
    const out = layoutOnPath(ahead, FOUR, 0, SIZE, a.t, a.offset);
    const middle = out.glyphs.reduce((sum, g) => sum + g.x, 0) / out.glyphs.length;
    expect(middle).toBeCloseTo(60);
    expect(out.glyphs[0]!.y - LIFT).toBeCloseTo(12);
  });

  it('never goes further from the line than the model allows', () => {
    expect(anchorFor(ahead, 40, 100, 5000).offset).toBe(MAX_PATH_OFFSET);
    expect(anchorFor(ahead, 40, 100, -5000).offset).toBe(-MAX_PATH_OFFSET);
  });
});

describe('slide', () => {
  const ahead = track([0, 0], [200, 0]);

  it('moves the text with the pointer along and across the line', () => {
    const out = slide(ahead, 40, { t: 0.5, offset: 4 }, { x: 100, y: 10 }, { x: 132, y: 30 });
    expect(out.t).toBeCloseTo(0.5 + 32 / 160);
    expect(out.offset).toBeCloseTo(24);
  });

  it('stops at the ends of the path', () => {
    expect(slide(ahead, 40, { t: 0.5, offset: 0 }, { x: 100, y: 0 }, { x: 900, y: 0 }).t).toBe(1);
    expect(slide(ahead, 40, { t: 0.5, offset: 0 }, { x: 100, y: 0 }, { x: -900, y: 0 }).t).toBe(0);
  });

  it('moves the text down when dragged down, even on a path drawn right to left', () => {
    const back = track([200, 0], [0, 0]);
    const out = slide(back, 40, { t: 0.5, offset: 4 }, { x: 100, y: 10 }, { x: 100, y: 30 });
    expect(out.offset).toBeCloseTo(24);
    expect(slide(back, 40, { t: 0.5, offset: 0 }, { x: 100, y: 0 }, { x: 132, y: 0 }).t).toBeCloseTo(0.5 - 32 / 160);
  });

  it('only changes the side when the text fills the whole path', () => {
    const out = slide(track([0, 0], [30, 0]), 40, { t: 0.5, offset: 0 }, { x: 10, y: 0 }, { x: 25, y: 9 });
    expect(out).toEqual({ t: 0.5, offset: 9 });
  });
});
