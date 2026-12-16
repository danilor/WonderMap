import { describe, expect, it } from 'vitest';
import { centreAlong, detachFromPath, isReadable, placeAlong, readableAngle, TEXT_MIDDLE, withoutPath } from './labelPath';
import type { MapLabel, MapPath, Point } from './types';

const label = (patch: Partial<MapLabel> = {}): MapLabel => ({
  id: 'l',
  text: 'Silverrun',
  x: 1,
  y: 2,
  style: 'region',
  size: 20,
  rotation: 0,
  curve: 0,
  spacing: 0,
  color: null,
  ...patch,
});

const line = (points: Point[]): MapPath => ({ id: 'p', style: 'river', points, width: 6 });

describe('withoutPath', () => {
  it('drops the anchor and keeps the rest', () => {
    const out = withoutPath(label({ onPath: { pathId: 'p', t: 0.5, offset: 0 } }));
    expect('onPath' in out).toBe(false);
    expect(out).toMatchObject({ text: 'Silverrun', x: 1, y: 2 });
  });
});

describe('placeAlong', () => {
  const points: Point[] = [[0, 0], [100, 0], [100, 50]];

  it('walks the polyline by length', () => {
    expect(placeAlong(points, 0)).toEqual({ x: 0, y: 0, angle: 0 });
    expect(placeAlong(points, 1)).toMatchObject({ x: 100, y: 50 });
    const middle = placeAlong(points, 0.5); // half of 150 = 75, still on the first leg
    expect(middle.x).toBeCloseTo(75);
    expect(middle.y).toBeCloseTo(0);
    const late = placeAlong(points, 5 / 6); // 125: 25 px down the second leg
    expect(late.x).toBeCloseTo(100);
    expect(late.y).toBeCloseTo(25);
    expect(late.angle).toBeCloseTo(Math.PI / 2);
  });

  it('clamps the share and copes with degenerate input', () => {
    expect(placeAlong(points, -3)).toMatchObject({ x: 0, y: 0 });
    expect(placeAlong(points, 9)).toMatchObject({ x: 100, y: 50 });
    expect(placeAlong([], 0.5)).toEqual({ x: 0, y: 0, angle: 0 });
    expect(placeAlong([[5, 6]], 0.5)).toEqual({ x: 5, y: 6, angle: 0 });
    expect(placeAlong([[5, 5], [5, 5]], 0.5)).toMatchObject({ x: 5, y: 5 });
  });

  it('keeps text of a given width on the line from one end to the other', () => {
    expect(placeAlong(points, 0, 40)).toMatchObject({ x: 20, y: 0 });
    const end = placeAlong(points, 1, 40); // the text ends at the end of the path: its middle is 20 px short of it
    expect(end.x).toBeCloseTo(100);
    expect(end.y).toBeCloseTo(30);
  });
});

describe('centreAlong', () => {
  it('maps the way travelled onto the room the text has', () => {
    expect(centreAlong(200, 50, 0)).toBe(25);
    expect(centreAlong(200, 50, 0.5)).toBe(100);
    expect(centreAlong(200, 50, 1)).toBe(175);
    expect(centreAlong(200, 50, 7)).toBe(175);
  });

  it('centres text that is longer than the path', () => {
    expect(centreAlong(100, 100, 0.2)).toBe(50);
    expect(centreAlong(100, 300, 0.9)).toBe(50);
  });
});

describe('readableAngle', () => {
  it('turns directions that would make upside-down text', () => {
    expect(readableAngle(0)).toBeCloseTo(0);
    expect(readableAngle(Math.PI)).toBeCloseTo(0);
    expect(readableAngle(Math.PI * 0.75)).toBeCloseTo(-Math.PI / 4);
    expect(readableAngle(-Math.PI * 0.75)).toBeCloseTo(Math.PI / 4);
    expect(readableAngle(Math.PI * 2.1)).toBeCloseTo(0.1 * Math.PI);
  });

  it('reads vertical text from the bottom to the top, however the path was drawn', () => {
    expect(isReadable(-Math.PI / 2)).toBe(true);
    expect(isReadable(Math.PI / 2)).toBe(false);
    expect(readableAngle(Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
    expect(readableAngle(-Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
  });
});

describe('detachFromPath', () => {
  it('stands the name where its text was, with the baseline below the middle of the letters', () => {
    const out = detachFromPath(label({ onPath: { pathId: 'p', t: 0.5, offset: 0 } }), line([[0, 0], [100, 0]]));
    expect(out.x).toBeCloseTo(50);
    expect(out.y).toBeCloseTo(TEXT_MIDDLE * 20);
    expect(out.rotation).toBeCloseTo(0);
    expect(out.onPath).toBeUndefined();
  });

  it('reads left to right even when the path runs the other way', () => {
    const out = detachFromPath(label({ onPath: { pathId: 'p', t: 0.5, offset: 10 } }), line([[100, 0], [0, 0]]));
    expect(out.rotation).toBeCloseTo(0);
    expect(out.x).toBeCloseTo(50);
    expect(out.y).toBeCloseTo(10 + TEXT_MIDDLE * 20);
  });

  it('only forgets the anchor when the path is unknown or too short', () => {
    const anchored = label({ onPath: { pathId: 'p', t: 0.5, offset: 0 } });
    expect(detachFromPath(anchored, undefined)).toEqual(withoutPath(anchored));
    expect(detachFromPath(anchored, line([[3, 3]]))).toEqual(withoutPath(anchored));
    expect(detachFromPath(label(), line([[0, 0], [9, 9]]))).toEqual(label());
  });
});
