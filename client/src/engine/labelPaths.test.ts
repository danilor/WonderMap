import { getTheme } from '@wondermap/illustrations';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { TEXT_MIDDLE } from '../model/labelPath';
import { createDocument } from '../model/document';
import { setLayer } from '../model/ops';
import type { MapDocument, MapLabel, MapPath } from '../model/types';
import { stubTextMeasuring } from '../testing/fakeDom';
import { anchorOnPath, dragOnPath, followedPath, followPath, middleOf, nearestPath, pathToFollow, placeOffPath, slideOnPath } from './labelPaths';
import { labelGeometry } from './labels';

beforeAll(stubTextMeasuring);
afterAll(() => vi.unstubAllGlobals());

const theme = getTheme('wonder');
const path = (id: string, points: [number, number][], style = 'river'): MapPath => ({ id, style, points, width: 8 });
const label = (over: Partial<MapLabel> = {}): MapLabel => ({
  id: 'l',
  text: 'Silverrun',
  x: 10,
  y: 10,
  style: 'region',
  size: 40,
  rotation: 0.7,
  curve: 0.5,
  spacing: 0,
  color: null,
  ...over,
});

const river = path('river', [[0, 500], [1000, 500]]);
const road = path('road', [[0, 800], [1000, 800]], 'road');
const paths = [river, road];

describe('nearestPath', () => {
  it('finds the closest line within reach', () => {
    expect(nearestPath(paths, 400, 520, 50)).toBe(river);
    expect(nearestPath(paths, 400, 780, 50)).toBe(road);
    expect(nearestPath(paths, 400, 640, 500)).toBe(river);
  });

  it('finds nothing out of reach, or without paths', () => {
    expect(nearestPath(paths, 400, 650, 50)).toBeNull();
    expect(nearestPath([], 400, 500, 1000)).toBeNull();
  });

  it('looks beyond the ends of a line as far as the reach goes', () => {
    expect(nearestPath(paths, 1030, 500, 40)).toBe(river);
    expect(nearestPath(paths, 1060, 500, 40)).toBeNull();
  });

  it('can leave paths out, and ignores the ones without length', () => {
    expect(nearestPath(paths, 400, 520, 500, (p) => p.id !== 'river')).toBe(road);
    expect(nearestPath([path('dot', [[5, 5], [5, 5]])], 5, 5, 100)).toBeNull();
  });

  it('prefers the nearer of two crossing lines', () => {
    const crossing = path('cross', [[500, 0], [500, 1000]]);
    expect(nearestPath([river, crossing], 505, 300, 100)).toBe(crossing);
    expect(nearestPath([river, crossing], 300, 505, 100)).toBe(river);
  });
});

describe('pathToFollow', () => {
  const world = (): MapDocument => ({ ...createDocument({ name: 'Test' }), paths });

  it('finds the nearest line within reach', () => {
    expect(pathToFollow(world(), 400, 520, 50)).toBe(river);
    expect(pathToFollow(world(), 400, 650, 50)).toBeNull();
    expect(pathToFollow(world(), 400, 600)).toBe(river);
  });

  it('skips the lines of a layer that is hidden, but not one that is only locked', () => {
    expect(pathToFollow(setLayer(world(), 'paths', { visible: false }), 400, 520, 500)).toBeNull();
    expect(pathToFollow(setLayer(world(), 'paths', { locked: true }), 400, 520, 500)).toBe(river);
  });

  it('knows walls stand in the layer of the objects', () => {
    const wall = path('wall', [[0, 520], [1000, 520]], 'wall.stone');
    const doc = { ...world(), paths: [river, wall] };
    expect(pathToFollow(setLayer(doc, 'objects', { visible: false }), 400, 519, 100)).toBe(river);
    expect(pathToFollow(doc, 400, 519, 100)).toBe(wall);
  });
});

describe('middleOf', () => {
  it('is above the baseline anchor of an upright name', () => {
    const m = middleOf(label({ x: 100, y: 200, rotation: 0, size: 50 }));
    expect(m.x).toBeCloseTo(100, 9);
    expect(m.y).toBeCloseTo(200 - TEXT_MIDDLE * 50, 9);
  });

  it('turns with the name', () => {
    const m = middleOf(label({ x: 100, y: 200, rotation: Math.PI / 2, size: 50 }));
    expect(m.x).toBeCloseTo(100 + TEXT_MIDDLE * 50, 9);
    expect(m.y).toBeCloseTo(200, 9);
  });

  it('is where placeOffPath puts a name that sat on the line', () => {
    const l = label({ onPath: { pathId: 'river', t: 0.5, offset: 0 } });
    const place = placeOffPath(l, river, theme)!;
    const m = middleOf({ ...l, ...place });
    expect(m.x).toBeCloseTo(500, 6);
    expect(m.y).toBeCloseTo(500, 6);
  });
});

describe('followPath', () => {
  const world = (): MapDocument => ({ ...createDocument({ name: 'Test' }), paths, labels: [label({ x: 400, y: 540 })] });

  it('puts the name on the path where it was', () => {
    const doc = followPath(world(), 'l', 'river', 400, 530);
    const anchor = doc.labels[0]!.onPath!;
    expect(anchor.pathId).toBe('river');
    expect(anchor.offset).toBeCloseTo(30, 6);
    expect(anchor.t).toBeGreaterThan(0);
    expect(anchor.t).toBeLessThan(1);
  });

  it('changes nothing for a name or a path that is not there, or a path without length', () => {
    const doc = world();
    expect(followPath(doc, 'ghost', 'river', 0, 0)).toBe(doc);
    expect(followPath(doc, 'l', 'ghost', 0, 0)).toBe(doc);
    const dotted = { ...doc, paths: [path('dot', [[5, 5], [5, 5]])] };
    expect(followPath(dotted, 'l', 'dot', 5, 5)).toBe(dotted);
  });
});

describe('followedPath', () => {
  it('is the path of a name that follows one', () => {
    expect(followedPath(label({ onPath: { pathId: 'road', t: 0.5, offset: 0 } }), paths)).toBe(road);
  });

  it('is nothing for a plain name, a lost path or a path without length', () => {
    expect(followedPath(label(), paths)).toBeUndefined();
    expect(followedPath(label({ onPath: { pathId: 'gone', t: 0.5, offset: 0 } }), paths)).toBeUndefined();
    const dot = path('dot', [[5, 5], [5, 5]]);
    expect(followedPath(label({ onPath: { pathId: 'dot', t: 0.5, offset: 0 } }), [dot])).toBeUndefined();
  });
});

describe('anchorOnPath', () => {
  it('puts the middle of the name at the point on the line nearest to the click', () => {
    const l = label();
    const { width } = labelGeometry(l, theme);
    const anchor = anchorOnPath(l, river, theme, 500, 500)!;
    expect(anchor.pathId).toBe('river');
    expect(anchor.t).toBeCloseTo(0.5, 6);
    expect(anchor.offset).toBeCloseTo(0, 6);
    const left = anchorOnPath(l, river, theme, width / 2, 500)!;
    expect(left.t).toBeCloseTo(0, 6);
  });

  it('measures the side the click is on, below the line as positive', () => {
    expect(anchorOnPath(label(), river, theme, 500, 530)!.offset).toBeCloseTo(30, 6);
    expect(anchorOnPath(label(), river, theme, 500, 470)!.offset).toBeCloseTo(-30, 6);
  });

  it('gives up for a path without length', () => {
    expect(anchorOnPath(label(), path('dot', [[5, 5], [5, 5]]), theme, 5, 5)).toBeNull();
  });

  it('lays the name on the line at the click', () => {
    const l = label();
    const anchor = anchorOnPath(l, river, theme, 700, 540)!;
    const g = labelGeometry({ ...l, onPath: anchor }, theme, river);
    const middle = g.glyphs.reduce((sum, glyph) => sum + glyph.x, 0) / g.glyphs.length;
    expect(middle).toBeCloseTo(700, 0);
    expect(g.glyphs[0]!.y).toBeCloseTo(540 + TEXT_MIDDLE * 40, 6);
  });
});

describe('slideOnPath', () => {
  it('moves the name along the line by what the pointer travelled', () => {
    const l = label({ onPath: { pathId: 'river', t: 0.2, offset: 10 } });
    const { width } = labelGeometry(l, theme, river);
    const next = slideOnPath(l, river, theme, { x: 300, y: 500 }, { x: 400, y: 500 })!;
    const free = 1000 - width;
    expect(next.pathId).toBe('river');
    expect(next.t).toBeCloseTo(0.2 + 100 / free, 6);
    expect(next.offset).toBeCloseTo(10, 6);
  });

  it('follows the pointer across the line as well', () => {
    const l = label({ onPath: { pathId: 'river', t: 0.5, offset: 0 } });
    expect(slideOnPath(l, river, theme, { x: 500, y: 520 }, { x: 500, y: 570 })!.offset).toBeCloseTo(50, 6);
  });

  it('stops at the ends of the line', () => {
    const l = label({ onPath: { pathId: 'river', t: 0.9, offset: 0 } });
    expect(slideOnPath(l, river, theme, { x: 500, y: 500 }, { x: 5000, y: 500 })!.t).toBe(1);
  });

  it('has nothing to slide for a plain name', () => {
    expect(slideOnPath(label(), river, theme, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeNull();
  });
});

describe('dragOnPath', () => {
  const world = (): MapDocument => ({
    ...createDocument({ name: 'Test' }),
    paths,
    labels: [label({ id: 'on', onPath: { pathId: 'river', t: 0.2, offset: 10 } }), label({ id: 'plain', x: 300, y: 300 })],
  });

  it('slides a name along its line and across it, as dragging does', () => {
    const doc = world();
    const out = dragOnPath(doc, 'on', { x: 300, y: 500 }, { x: 400, y: 530 });
    const expected = slideOnPath(doc.labels[0]!, river, theme, { x: 300, y: 500 }, { x: 400, y: 530 })!;
    expect(out.labels[0]!.onPath).toEqual(expected);
    expect(out.labels[0]!.onPath!.t).toBeGreaterThan(0.2);
    expect(out.labels[0]!.onPath!.offset).toBeCloseTo(40, 6);
    expect(doc.labels[0]!.onPath).toEqual({ pathId: 'river', t: 0.2, offset: 10 });
  });

  it('leaves a plain name, a name that is not there and a lost line as they are', () => {
    const doc = world();
    expect(dragOnPath(doc, 'plain', { x: 0, y: 0 }, { x: 50, y: 0 })).toBe(doc);
    expect(dragOnPath(doc, 'ghost', { x: 0, y: 0 }, { x: 50, y: 0 })).toBe(doc);
    const lost = { ...doc, paths: [road] };
    expect(dragOnPath(lost, 'on', { x: 0, y: 0 }, { x: 50, y: 0 })).toBe(lost);
  });
});

describe('placeOffPath', () => {
  it('leaves a name standing where its letters were, upright on a horizontal line', () => {
    const l = label({ onPath: { pathId: 'river', t: 0.5, offset: 12 } });
    const place = placeOffPath(l, river, theme)!;
    expect(place.rotation).toBeCloseTo(0, 6);
    expect(place.x).toBeCloseTo(500, 6);
    expect(place.y).toBeCloseTo(500 + 12 + TEXT_MIDDLE * 40, 6);
  });

  it('turns with a slanted line and keeps the text readable', () => {
    const slanted = path('slanted', [[0, 0], [600, 600]]);
    const l = label({ onPath: { pathId: 'slanted', t: 0.5, offset: 0 } });
    expect(placeOffPath(l, slanted, theme)!.rotation).toBeCloseTo(Math.PI / 4, 6);
    const reverse = path('reverse', [[600, 600], [0, 0]]);
    expect(placeOffPath({ ...l, onPath: { pathId: 'reverse', t: 0.5, offset: 0 } }, reverse, theme)!.rotation).toBeCloseTo(Math.PI / 4, 6);
  });

  it('agrees with where the letters really are', () => {
    const l = label({ onPath: { pathId: 'river', t: 0.3, offset: -20 } });
    const place = placeOffPath(l, river, theme)!;
    const g = labelGeometry(l, theme, river);
    const first = g.glyphs[0]!;
    const last = g.glyphs[g.glyphs.length - 1]!;
    expect(place.y).toBeCloseTo(first.y, 6);
    expect(place.x).toBeGreaterThan(first.x);
    expect(place.x).toBeLessThan(last.x);
  });

  it('has nothing to do for a plain name', () => {
    expect(placeOffPath(label(), river, theme)).toBeNull();
  });
});
