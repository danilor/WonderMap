import { symbols } from '@wondermap/illustrations';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { boundsOfItem, unionBounds } from '../engine/picking';
import { createDocument } from '../model/document';
import { addLabel, addPath, addSymbols, setLabelPath } from '../model/ops';
import { MAX_PATH_OFFSET } from '../model/types';
import type { ItemRef, MapDocument, MapLabel, MapPath, MapSymbol } from '../model/types';
import { stubTextMeasuring } from '../testing/fakeDom';
import { groupFrame, hitGroupHandle, limited, oppositeCorner, rotateDrag, scaleDrag, transformedBox, transformGroup } from './groupTransform';
import type { GroupFrame } from './groupTransform';
import { LABEL_SIZE_RANGE, normalizeAngle, ROTATE_OFFSET, SYMBOL_SCALE_RANGE } from './selectionGeometry';

beforeAll(stubTextMeasuring);
afterAll(() => vi.unstubAllGlobals());

const rotatable = symbols.find((s) => s.rotatable)!;
const fixed = symbols.find((s) => !s.rotatable)!;

function world(): MapDocument {
  let doc = createDocument({ id: 'group', width: 4000, height: 3000, seed: 1 });
  doc = addSymbols(doc, [
    { id: 'ship', asset: rotatable.id, x: 500, y: 400, scale: 1, rotation: 0.5, flip: false, variant: 0 },
    { id: 'tree', asset: fixed.id, x: 900, y: 700, scale: 1, rotation: 0, flip: false, variant: 0 },
    { id: 'lost', asset: 'gone.forever', x: 100, y: 100, scale: 1, rotation: 0, flip: false, variant: 0 },
  ]);
  doc = addLabel(doc, { id: 'name', text: 'Aldoria', x: 1200, y: 300, style: 'region', size: 40, rotation: 0.2, curve: 0.3, spacing: 0, color: null }).doc;
  doc = addPath(doc, { id: 'road', style: 'road', points: [[100, 900], [400, 950], [700, 900]], width: 10 }).doc;
  doc = addLabel(doc, { id: 'along', text: 'Kingsway', x: 0, y: 0, style: 'city', size: 30, rotation: 0, curve: 0, spacing: 0, color: null }).doc;
  return setLabelPath(doc, 'along', { pathId: 'road', t: 0.4, offset: -40 });
}

const ref = (kind: ItemRef['kind'], id: string): ItemRef => ({ kind, id });
const ship = ref('symbol', 'ship');
const tree = ref('symbol', 'tree');
const lost = ref('symbol', 'lost');
const name = ref('label', 'name');
const along = ref('label', 'along');
const road = ref('path', 'road');

const symbolOf = (doc: MapDocument, id: string): MapSymbol => doc.symbols.find((s) => s.id === id)!;
const labelOf = (doc: MapDocument, id: string): MapLabel => doc.labels.find((l) => l.id === id)!;
const pathOf = (doc: MapDocument, id: string): MapPath => doc.paths.find((p) => p.id === id)!;

const IDENTITY = { pivot: [0, 0] as [number, number], scale: 1, rotation: 0 };

describe('groupFrame', () => {
  const doc = world();

  it('wraps the whole selection, with a handle in each corner and a rotate handle above the middle of the top', () => {
    const f = groupFrame(doc, [ship, tree, name], 2)!;
    const all = unionBounds([boundsOfItem(doc, ship, 0.5)!, boundsOfItem(doc, tree, 0.5)!, boundsOfItem(doc, name, 0.5)!])!;
    expect(f.bounds).toEqual(all);
    expect(f.corners).toEqual({ nw: [all.x0, all.y0], ne: [all.x1, all.y0], se: [all.x1, all.y1], sw: [all.x0, all.y1] });
    expect(f.centre).toEqual([(all.x0 + all.x1) / 2, (all.y0 + all.y1) / 2]);
    expect(f.rotateHandle).toEqual([(all.x0 + all.x1) / 2, all.y0 - ROTATE_OFFSET * 2]);
  });

  it('is only for several items, and only when some of them can be found', () => {
    expect(groupFrame(doc, [], 1)).toBeNull();
    expect(groupFrame(doc, [ship], 1)).toBeNull();
    expect(groupFrame(doc, [ref('symbol', 'nope'), ref('label', 'nope')], 1)).toBeNull();
    expect(groupFrame(doc, [ship, ref('label', 'nope')], 1)!.bounds).toEqual(boundsOfItem(doc, ship, 1));
  });

  it('wraps the names as large as they are drawn when the map is zoomed out', () => {
    const near = groupFrame(doc, [name, tree], 1)!;
    const far = groupFrame(doc, [name, tree], 8)!;
    expect(far.bounds.x1 - far.bounds.x0).toBeGreaterThan(near.bounds.x1 - near.bounds.x0);
  });
});

describe('hitGroupHandle', () => {
  const frame: GroupFrame = {
    bounds: { x0: 0, y0: 0, x1: 200, y1: 100 },
    centre: [100, 50],
    corners: { nw: [0, 0], ne: [200, 0], se: [200, 100], sw: [0, 100] },
    rotateHandle: [100, -26],
  };

  it('finds the corner or the rotate handle under the pointer', () => {
    expect(hitGroupHandle(frame, 100, -26, 1)).toEqual({ kind: 'rotate' });
    expect(hitGroupHandle(frame, 3, 2, 1)).toEqual({ kind: 'scale', corner: 'nw' });
    expect(hitGroupHandle(frame, 198, -3, 1)).toEqual({ kind: 'scale', corner: 'ne' });
    expect(hitGroupHandle(frame, 204, 96, 1)).toEqual({ kind: 'scale', corner: 'se' });
    expect(hitGroupHandle(frame, -2, 101, 1)).toEqual({ kind: 'scale', corner: 'sw' });
  });

  it('leaves the inside and the edges of the box alone, so they can be dragged like any item', () => {
    expect(hitGroupHandle(frame, 100, 50, 1)).toBeNull();
    expect(hitGroupHandle(frame, 100, 0, 1)).toBeNull();
    expect(hitGroupHandle(frame, 100, 100, 1)).toBeNull();
  });

  it('prefers the rotate handle, then the nearest corner, when the box is tiny', () => {
    const tiny: GroupFrame = {
      bounds: { x0: 0, y0: 0, x1: 6, y1: 4 },
      centre: [3, 2],
      corners: { nw: [0, 0], ne: [6, 0], se: [6, 4], sw: [0, 4] },
      rotateHandle: [3, -2],
    };
    expect(hitGroupHandle(tiny, 3, -2, 1)).toEqual({ kind: 'rotate' });
    expect(hitGroupHandle(tiny, 6, 5, 1)).toEqual({ kind: 'rotate' });
    expect(hitGroupHandle(tiny, 6, 12, 1)).toEqual({ kind: 'scale', corner: 'se' });
    expect(hitGroupHandle(tiny, 0, 12, 1)).toEqual({ kind: 'scale', corner: 'sw' });
  });

  it('reaches a few screen pixels, whatever the zoom', () => {
    expect(hitGroupHandle(frame, 200 + 10, 100, 1)).toBeNull();
    expect(hitGroupHandle(frame, 200 + 10, 100, 2)).toEqual({ kind: 'scale', corner: 'se' }); // 1 screen px = 2 map px
  });

  it('knows which corner a scale drag keeps in place', () => {
    expect(oppositeCorner(frame, 'nw')).toEqual([200, 100]);
    expect(oppositeCorner(frame, 'ne')).toEqual([0, 100]);
    expect(oppositeCorner(frame, 'se')).toEqual([0, 0]);
    expect(oppositeCorner(frame, 'sw')).toEqual([200, 0]);
  });
});

describe('what a drag makes of the group', () => {
  it('scales by how much farther from the fixed corner the pointer is than the handle was', () => {
    expect(scaleDrag([0, 0], [100, 100], [200, 200]).scale).toBeCloseTo(2, 9);
    expect(scaleDrag([0, 0], [100, 100], [50, 50]).scale).toBeCloseTo(0.5, 9);
    expect(scaleDrag([0, 0], [100, 100], [100, 100]).scale).toBeCloseTo(1, 9);
    expect(scaleDrag([50, 50], [150, 50], [250, 50]).pivot).toEqual([50, 50]);
    expect(scaleDrag([50, 50], [150, 50], [250, 50]).rotation).toBe(0);
  });

  it('keeps the scale within what a group may be', () => {
    expect(scaleDrag([0, 0], [100, 100], [0, 0]).scale).toBe(0.05);
    expect(scaleDrag([0, 0], [100, 100], [1e6, 1e6]).scale).toBe(20);
  });

  it('does not blow up when the handle starts on top of its pivot', () => {
    expect(scaleDrag([10, 10], [10, 10], [26, 10]).scale).toBeCloseTo(2, 9);
  });

  it('turns by the angle the pointer has swept around the pivot', () => {
    expect(rotateDrag([0, 0], [0, -100], [100, 0], false).rotation).toBeCloseTo(Math.PI / 2, 9);
    expect(rotateDrag([0, 0], [0, -100], [-100, 0], false).rotation).toBeCloseTo(-Math.PI / 2, 9);
    expect(rotateDrag([0, 0], [0, -100], [0, -300], false).rotation).toBeCloseTo(0, 9);
    expect(rotateDrag([0, 0], [0, -100], [0, -100], false).scale).toBe(1);
  });

  it('wraps the angle instead of winding up, and snaps to 15° steps when asked', () => {
    const across = rotateDrag([0, 0], [-100, -1], [-100, 1], false).rotation;
    expect(Math.abs(across)).toBeLessThan(0.05);
    const to = [Math.cos(0.3) * 100, Math.sin(0.3) * 100] as [number, number];
    expect(rotateDrag([0, 0], [100, 0], to, false).rotation).toBeCloseTo(0.3, 9);
    expect(rotateDrag([0, 0], [100, 0], to, true).rotation).toBeCloseTo(Math.PI / 12, 9);
  });

  it('shows the box as it will be: scaled about the fixed corner, or turned about its middle', () => {
    const box = { x0: 0, y0: 0, x1: 100, y1: 50 };
    expect(transformedBox(box, { pivot: [0, 0], scale: 2, rotation: 0 })).toEqual([[0, 0], [200, 0], [200, 100], [0, 100]]);
    expect(transformedBox(box, { pivot: [100, 50], scale: 0.5, rotation: 0 })).toEqual([[50, 25], [100, 25], [100, 50], [50, 50]]);
    const turned = transformedBox(box, { pivot: [50, 25], scale: 1, rotation: Math.PI / 2 });
    // The top left corner swings to the top right, as the box turns a quarter clockwise about its middle.
    expect(turned[0]![0]).toBeCloseTo(75, 9);
    expect(turned[0]![1]).toBeCloseTo(-25, 9);
    expect(turned[2]![0]).toBeCloseTo(25, 9);
    expect(turned[2]![1]).toBeCloseTo(75, 9);
  });

  it('limits a transform the same way wherever it is used', () => {
    expect(limited({ pivot: [1, 2], scale: 100, rotation: 0 })).toEqual({ pivot: [1, 2], scale: 20, rotation: 0 });
    expect(limited({ pivot: [1, 2], scale: 0, rotation: 0 }).scale).toBe(0.05);
    expect(limited({ pivot: [1, 2], scale: 1, rotation: 7 }).rotation).toBeCloseTo(normalizeAngle(7), 9);
  });
});

describe('transformGroup', () => {
  const doc = world();
  const all = [ship, tree, name, road];

  it('scales positions and sizes about the pivot', () => {
    const out = transformGroup(doc, all, { pivot: [0, 0], scale: 2, rotation: 0 });
    expect(symbolOf(out, 'ship')).toMatchObject({ x: 1000, y: 800, scale: 2, rotation: 0.5 });
    expect(symbolOf(out, 'tree')).toMatchObject({ x: 1800, y: 1400, scale: 2 });
    expect(labelOf(out, 'name')).toMatchObject({ x: 2400, y: 600, size: 80, rotation: 0.2, curve: 0.3 });
    expect(pathOf(out, 'road').points).toEqual([[200, 1800], [800, 1900], [1400, 1800]]);
  });

  it('keeps the pivot where it is', () => {
    const out = transformGroup(doc, [ship, tree], { pivot: [500, 400], scale: 3, rotation: 0 });
    expect(symbolOf(out, 'ship')).toMatchObject({ x: 500, y: 400, scale: 3 });
    expect(symbolOf(out, 'tree')).toMatchObject({ x: 500 + 400 * 3, y: 400 + 300 * 3 });
  });

  it('turns positions about the pivot, and turns only what can turn', () => {
    const out = transformGroup(doc, [ship, tree, name, road], { pivot: [0, 0], scale: 1, rotation: Math.PI / 2 });
    const turnedShip = symbolOf(out, 'ship');
    expect(turnedShip.x).toBeCloseTo(-400, 6);
    expect(turnedShip.y).toBeCloseTo(500, 6);
    expect(turnedShip.rotation).toBeCloseTo(0.5 + Math.PI / 2, 9);
    const standingTree = symbolOf(out, 'tree');
    expect(standingTree.x).toBeCloseTo(-700, 6);
    expect(standingTree.y).toBeCloseTo(900, 6);
    expect(standingTree.rotation).toBe(0);
    const turnedName = labelOf(out, 'name');
    expect(turnedName.x).toBeCloseTo(-300, 6);
    expect(turnedName.y).toBeCloseTo(1200, 6);
    expect(turnedName.rotation).toBeCloseTo(0.2 + Math.PI / 2, 9);
    const [first] = pathOf(out, 'road').points;
    expect(first![0]).toBeCloseTo(-900, 6);
    expect(first![1]).toBeCloseTo(100, 6);
  });

  it('keeps every symbol, name and path within its own limits', () => {
    const big = transformGroup(doc, all, { pivot: [0, 0], scale: 20, rotation: 0 });
    expect(symbolOf(big, 'ship').scale).toBe(SYMBOL_SCALE_RANGE.max);
    expect(labelOf(big, 'name').size).toBe(LABEL_SIZE_RANGE.max);
    expect(pathOf(big, 'road').width).toBe(14);
    const small = transformGroup(doc, all, { pivot: [0, 0], scale: 0.05, rotation: 0 });
    expect(symbolOf(small, 'ship').scale).toBe(SYMBOL_SCALE_RANGE.min);
    expect(labelOf(small, 'name').size).toBe(LABEL_SIZE_RANGE.min);
    expect(pathOf(small, 'road').width).toBe(2);
  });

  it('rounds the size of a name to whole pixels', () => {
    expect(labelOf(transformGroup(doc, [name], { pivot: [0, 0], scale: 1.33, rotation: 0 }), 'name').size).toBe(53);
  });

  it('only changes size for a name that runs along a river or road whose line is not part of the group', () => {
    const out = transformGroup(doc, [name, along], { pivot: [0, 0], scale: 2, rotation: 1 });
    const before = labelOf(doc, 'along');
    const after = labelOf(out, 'along');
    expect(after.size).toBe(60);
    expect(after.onPath).toEqual(before.onPath);
    expect(after).toMatchObject({ x: before.x, y: before.y, rotation: before.rotation, curve: before.curve });
    expect(pathOf(out, 'road')).toBe(pathOf(doc, 'road'));
  });

  it('keeps such a name the same distance from its line, in proportion, when the line is scaled along with it', () => {
    const out = transformGroup(doc, [along, road], { pivot: [0, 0], scale: 2, rotation: 1 });
    expect(labelOf(out, 'along').onPath).toEqual({ pathId: 'road', t: 0.4, offset: -80 });
    expect(labelOf(out, 'along').size).toBe(60);
    const far = transformGroup(setLabelPath(doc, 'along', { pathId: 'road', t: 0.4, offset: -500 }), [along, road], { pivot: [0, 0], scale: 3, rotation: 0 });
    expect(labelOf(far, 'along').onPath!.offset).toBe(-MAX_PATH_OFFSET);
  });

  it('leaves out what is not in the group, and what is gone', () => {
    const out = transformGroup(doc, [ship, ref('symbol', 'nope'), ref('path', 'nope')], { pivot: [0, 0], scale: 2, rotation: 0 });
    expect(symbolOf(out, 'tree')).toBe(symbolOf(doc, 'tree'));
    expect(labelOf(out, 'name')).toBe(labelOf(doc, 'name'));
    expect(pathOf(out, 'road')).toBe(pathOf(doc, 'road'));
    expect(out.symbols.map((s) => s.id)).toEqual(doc.symbols.map((s) => s.id));
  });

  it('still moves a symbol whose art is missing, though it cannot tell whether it may turn', () => {
    const out = transformGroup(doc, [lost], { pivot: [0, 0], scale: 2, rotation: 1 });
    expect(symbolOf(out, 'lost').rotation).toBe(0);
    expect(symbolOf(out, 'lost').scale).toBe(2);
    expect(symbolOf(out, 'lost').x).not.toBe(100);
  });

  it('is the identity without scale or turn, and never touches the document it starts from', () => {
    const before = JSON.stringify([doc.symbols, doc.labels, doc.paths]);
    const out = transformGroup(doc, all, IDENTITY);
    expect(symbolOf(out, 'ship')).toMatchObject({ x: 500, y: 400, scale: 1, rotation: 0.5 });
    expect(labelOf(out, 'name')).toMatchObject({ x: 1200, y: 300, size: 40, rotation: 0.2 });
    expect(pathOf(out, 'road')).toMatchObject({ points: [[100, 900], [400, 950], [700, 900]], width: 10 });
    expect(JSON.stringify([doc.symbols, doc.labels, doc.paths])).toBe(before);
  });

  it('gives the same result every time for the same start and transform, so a drag never piles up', () => {
    const t = { pivot: [100, 100] as [number, number], scale: 1.5, rotation: 0.4 };
    const once = transformGroup(doc, all, t);
    const again = transformGroup(doc, all, t);
    expect(again.symbols).toEqual(once.symbols);
    expect(again.labels).toEqual(once.labels);
    expect(again.paths).toEqual(once.paths);
  });
});
