import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDocument } from './document';
import { TEXT_MIDDLE } from './labelPath';
import {
  addLabel,
  addPath,
  addSymbols,
  duplicateItems,
  floodTerrain,
  kindOf,
  moveItems,
  refsOf,
  removeItems,
  renameDocument,
  reorderItems,
  resetLayers,
  setLabelPath,
  setLayer,
  setLook,
  updateLabels,
  updatePaths,
  updateSettings,
  updateSymbols,
} from './ops';
import type { NewLabel, NewPath, NewSymbol } from './ops';
import { paintStroke, terrainAt, withTerrainId } from './terrainLayer';
import type { MapDocument } from './types';

const symbol = (id: string, x = 100, y = 100): NewSymbol => ({ id, asset: 'mountain.brown', x, y, scale: 1, rotation: 0, flip: false, variant: 0 });
const label = (id: string): NewLabel => ({ id, text: 'Label', x: 50, y: 60, style: 'region', size: 32, rotation: 0, curve: 0, spacing: 0, color: null });
const path = (id: string): NewPath => ({ id, style: 'river', points: [[0, 0], [10, 10], [20, 0]], width: 6 });

/** Three symbols (s1..s3), one label (l1) and one path (p1) on an 800 × 600 sea. */
function populated(): MapDocument {
  let doc = createDocument({ id: 'doc', width: 800, height: 600, seed: 1 });
  doc = addSymbols(doc, [symbol('s1', 100, 100), symbol('s2', 200, 200), symbol('s3', 300, 300)]);
  doc = addLabel(doc, label('l1')).doc;
  doc = addPath(doc, path('p1')).doc;
  return doc;
}

const ids = (list: { id: string }[]) => list.map((i) => i.id);

afterEach(() => vi.useRealTimers());

describe('adding items', () => {
  it('appends items, creating ids when none are given, without touching the input', () => {
    const doc = createDocument({ width: 800, height: 600 });
    const out = addSymbols(doc, [symbol('keep'), { ...symbol('x'), id: undefined }]);
    expect(doc.symbols).toHaveLength(0);
    expect(out.symbols).toHaveLength(2);
    expect(out.symbols[0]!.id).toBe('keep');
    expect(out.symbols[1]!.id).toMatch(/^[0-9a-z]{12}$/);
  });

  it('returns the very same document for an empty list', () => {
    const doc = populated();
    expect(addSymbols(doc, [])).toBe(doc);
  });

  it('returns the id of a new label or path', () => {
    const doc = createDocument({ width: 800, height: 600 });
    const withLabel = addLabel(doc, { ...label('x'), id: undefined });
    expect(withLabel.doc.labels[0]!.id).toBe(withLabel.id);
    const withPath = addPath(withLabel.doc, path('road'));
    expect(withPath.id).toBe('road');
    expect(withPath.doc.paths).toHaveLength(1);
  });

  it('shares everything that did not change with the previous document', () => {
    const doc = populated();
    const out = addSymbols(doc, [symbol('s4')]);
    expect(out.labels).toBe(doc.labels);
    expect(out.paths).toBe(doc.paths);
    expect(out.terrain).toBe(doc.terrain);
    expect(out.symbols.slice(0, 3)).toEqual(doc.symbols);
  });
});

describe('finding items', () => {
  it('knows what kind an id is', () => {
    const doc = populated();
    expect(kindOf(doc, 's2')).toBe('symbol');
    expect(kindOf(doc, 'l1')).toBe('label');
    expect(kindOf(doc, 'p1')).toBe('path');
    expect(kindOf(doc, 'nope')).toBeNull();
  });

  it('turns ids into references and skips unknown ids', () => {
    expect(refsOf(populated(), ['p1', 'ghost', 's1'])).toEqual([
      { kind: 'path', id: 'p1' },
      { kind: 'symbol', id: 's1' },
    ]);
  });
});

describe('updating items', () => {
  it('applies a patch object to the chosen items only', () => {
    const doc = populated();
    const out = updateSymbols(doc, ['s2'], { scale: 3, flip: true });
    expect(out.symbols[1]).toMatchObject({ id: 's2', scale: 3, flip: true, x: 200 });
    expect(out.symbols[0]).toBe(doc.symbols[0]);
    expect(out.symbols[2]).toBe(doc.symbols[2]);
    expect(doc.symbols[1]!.scale).toBe(1);
  });

  it('accepts a function patch and a Set of ids', () => {
    const out = updateSymbols(populated(), new Set(['s1', 's3']), (s) => ({ scale: s.x / 100 }));
    expect(out.symbols.map((s) => s.scale)).toEqual([1, 1, 3]);
  });

  it('updates labels and paths', () => {
    const doc = populated();
    expect(updateLabels(doc, ['l1'], { text: 'Renamed', curve: 0.5 }).labels[0]).toMatchObject({ text: 'Renamed', curve: 0.5, size: 32 });
    expect(updatePaths(doc, ['p1'], (p) => ({ width: p.width * 2 })).paths[0]!.width).toBe(12);
  });
});

describe('moving, removing and duplicating', () => {
  it('moves symbols, labels and every point of a path', () => {
    const doc = populated();
    const out = moveItems(doc, ['s1', 'l1', 'p1'], 10, -5);
    expect(out.symbols[0]).toMatchObject({ x: 110, y: 95 });
    expect(out.symbols[1]).toMatchObject({ x: 200, y: 200 });
    expect(out.labels[0]).toMatchObject({ x: 60, y: 55 });
    expect(out.paths[0]!.points).toEqual([[10, -5], [20, 5], [30, -5]]);
    expect(doc.paths[0]!.points[0]).toEqual([0, 0]);
  });

  it('removes items of every kind', () => {
    const out = removeItems(populated(), ['s2', 'l1', 'p1', 'ghost']);
    expect(ids(out.symbols)).toEqual(['s1', 's3']);
    expect(out.labels).toEqual([]);
    expect(out.paths).toEqual([]);
  });

  it('duplicates with an offset and reports the new ids', () => {
    const doc = populated();
    const out = duplicateItems(doc, ['s1', 'p1'], [30, 40]);
    expect(out.ids).toHaveLength(2);
    expect(out.doc.symbols).toHaveLength(4);
    expect(out.doc.paths).toHaveLength(2);
    const copy = out.doc.symbols.find((s) => out.ids.includes(s.id))!;
    expect(copy).toMatchObject({ asset: 'mountain.brown', x: 130, y: 140 });
    expect(out.doc.paths.find((p) => out.ids.includes(p.id))!.points[0]).toEqual([30, 40]);
    expect(new Set([...ids(out.doc.symbols), ...ids(out.doc.paths)]).size).toBe(6);
    expect(out.doc.symbols[0]).toBe(doc.symbols[0]); // the originals stay put
  });

  it('uses a small default offset and does nothing for an empty or unknown selection', () => {
    const doc = populated();
    const out = duplicateItems(doc, ['l1']);
    expect(out.doc.labels[1]).toMatchObject({ x: 74, y: 84 });
    expect(duplicateItems(doc, [])).toEqual({ doc, ids: [] });
    expect(duplicateItems(doc, ['ghost']).doc).toBe(doc);
  });
});

describe('stacking order', () => {
  it('brings items to the front or sends them to the back, keeping their relative order', () => {
    const doc = populated();
    expect(ids(reorderItems(doc, ['s1', 's2'], 'front').symbols)).toEqual(['s3', 's1', 's2']);
    expect(ids(reorderItems(doc, ['s3'], 'back').symbols)).toEqual(['s3', 's1', 's2']);
    expect(ids(reorderItems(doc, ['s2', 's3'], 'back').symbols)).toEqual(['s2', 's3', 's1']);
  });
});

describe('floodTerrain', () => {
  function island(): MapDocument {
    const doc = createDocument({ width: 800, height: 600, seed: 3 });
    const { layer, value } = withTerrainId(doc.terrain, 'grass');
    paintStroke(layer, { points: [[400, 300]], radius: 120, value, mode: 'paint', roughness: 0 });
    return { ...doc, terrain: layer };
  }

  it('covers the whole map without changing the original grid', () => {
    const doc = island();
    const snapshot = Uint8Array.from(doc.terrain.data);
    const out = floodTerrain(doc, 'sand');
    expect(terrainAt(out.terrain, 10, 10)).toBe('sand');
    expect(terrainAt(out.terrain, 400, 300)).toBe('sand');
    expect(out.terrain.data).not.toBe(doc.terrain.data);
    expect(doc.terrain.data).toEqual(snapshot);
  });

  it('can repaint just the land and leave the sea alone', () => {
    const out = floodTerrain(island(), 'snow', true);
    expect(terrainAt(out.terrain, 400, 300)).toBe('snow');
    expect(terrainAt(out.terrain, 10, 10)).toBeNull();
  });

  it('turns everything into sea for null', () => {
    const out = floodTerrain(island(), null);
    expect(out.terrain.data.every((v) => v === 0)).toBe(true);
  });
});

describe('map properties', () => {
  it('renames, ignoring blank or unchanged names', () => {
    const doc = createDocument({ name: 'Old', width: 800, height: 600 });
    expect(renameDocument(doc, '  New  ').name).toBe('New');
    expect(renameDocument(doc, '   ')).toBe(doc);
    expect(renameDocument(doc, 'Old')).toBe(doc);
  });

  it('merges settings and switches the look', () => {
    const doc = createDocument({ width: 800, height: 600 });
    const out = updateSettings(doc, { grid: true, gridSize: 250 });
    expect(out.settings).toMatchObject({ grid: true, gridSize: 250, beaches: true });
    expect(doc.settings.grid).toBe(false);
    expect(setLook(doc, { themeId: 'parchment', frameId: 'ornate' })).toMatchObject({ themeId: 'parchment', frameId: 'ornate' });
    expect(setLook(doc, { frameId: 'none' })).toMatchObject({ themeId: doc.themeId, frameId: 'none' });
  });
});

describe('layers', () => {
  it('hides, locks and fades a layer and leaves the original alone', () => {
    const doc = populated();
    const hidden = setLayer(doc, 'objects', { visible: false });
    expect(hidden.layers).toEqual({ objects: { visible: false, locked: false, opacity: 1 } });
    expect(doc.layers).toBeUndefined();
    const more = setLayer(setLayer(hidden, 'objects', { locked: true }), 'labels', { opacity: 0.5 });
    expect(more.layers).toEqual({ objects: { visible: false, locked: true, opacity: 1 }, labels: { visible: true, locked: false, opacity: 0.5 } });
  });

  it('clamps the opacity', () => {
    expect(setLayer(populated(), 'air', { opacity: 4 })).toEqual(populated());
    expect(setLayer(populated(), 'air', { opacity: -1 }).layers).toEqual({ air: { visible: true, locked: false, opacity: 0 } });
  });

  it('forgets a layer that is back at its default, and the whole record once nothing is left', () => {
    const doc = setLayer(setLayer(populated(), 'terrain', { locked: true }), 'paths', { opacity: 0.2 });
    const back = setLayer(doc, 'terrain', { locked: false });
    expect(back.layers).toEqual({ paths: { visible: true, locked: false, opacity: 0.2 } });
    expect('layers' in setLayer(back, 'paths', { opacity: 1 })).toBe(false);
  });

  it('returns the same document when nothing changes', () => {
    const doc = populated();
    expect(setLayer(doc, 'ground', { visible: true, locked: false, opacity: 1 })).toBe(doc);
    const locked = setLayer(doc, 'ground', { locked: true });
    expect(setLayer(locked, 'ground', { locked: true })).toBe(locked);
  });

  it('puts every layer back at once, and leaves a map that never used layers alone', () => {
    const doc = populated();
    expect(resetLayers(doc)).toBe(doc);
    const messy = setLayer(setLayer(setLayer(doc, 'terrain', { locked: true }), 'paths', { opacity: 0.2 }), 'air', { visible: false });
    const clean = resetLayers(messy);
    expect('layers' in clean).toBe(false);
    expect(clean.symbols).toBe(messy.symbols);
    expect(messy.layers).toBeDefined();
  });
});

describe('names that follow a path', () => {
  /** The river `p1` runs (0,0) → (10,10) → (20,0); `l1` is a plain name. */
  const followed = (): MapDocument => setLabelPath(populated(), 'l1', { pathId: 'p1', t: 0.5, offset: 0 }, { x: 10, y: 10 });

  it('attaches a name to a path and moves it to where the text stands', () => {
    const doc = followed();
    expect(doc.labels[0]).toMatchObject({ x: 10, y: 10, onPath: { pathId: 'p1', t: 0.5, offset: 0 } });
    expect(populated().labels[0]!.onPath).toBeUndefined();
  });

  it('ignores unknown labels and paths', () => {
    const doc = populated();
    expect(setLabelPath(doc, 'ghost', { pathId: 'p1', t: 0, offset: 0 })).toBe(doc);
    expect(setLabelPath(doc, 'l1', { pathId: 'ghost', t: 0, offset: 0 })).toBe(doc);
  });

  it('lets a name go, keeping its place and optionally turning it', () => {
    const arched = updateLabels(followed(), ['l1'], { curve: 0.6 });
    const detached = setLabelPath(arched, 'l1', null, { x: 7, y: 8, rotation: 0.3 });
    expect(detached.labels[0]).toMatchObject({ x: 7, y: 8, rotation: 0.3, curve: 0 });
    expect('onPath' in detached.labels[0]!).toBe(false);
    expect('onPath' in setLabelPath(followed(), 'l1', null).labels[0]!).toBe(false);
    expect(setLabelPath(arched, 'l1', null).labels[0]!.curve).toBe(0.6);
  });

  it('leaves the name standing on the line where the text was when the path is deleted', () => {
    const long = addPath(populated(), { ...path('long'), points: [[0, 0], [400, 0]] }).doc;
    const doc = removeItems(updateLabels(setLabelPath(long, 'l1', { pathId: 'long', t: 0.5, offset: 0 }), ['l1'], { curve: 0.4 }), ['long']);
    expect(ids(doc.paths)).toEqual(['p1']);
    expect(doc.labels[0]!.onPath).toBeUndefined();
    expect(doc.labels[0]!.curve).toBe(0);
    // The name is anchored on its baseline, a little below the middle of its letters.
    expect(doc.labels[0]!.x).toBeCloseTo(200);
    expect(doc.labels[0]!.y).toBeCloseTo(TEXT_MIDDLE * 32);
  });

  it('leaves the name beside the line when it was offset', () => {
    const diagonal = addPath(populated(), { ...path('diag'), points: [[0, 0], [300, 300]] }).doc;
    const doc = removeItems(setLabelPath(diagonal, 'l1', { pathId: 'diag', t: 0.25, offset: 20 }), ['diag']);
    const width = 5 * 32 * 0.55; // the model's guess for the width of 'Label'
    const along = (width / 2 + 0.25 * (Math.hypot(300, 300) - width)) * Math.SQRT1_2;
    const angle = Math.PI / 4;
    const down = 20 + TEXT_MIDDLE * 32;
    expect(doc.labels[0]!.rotation).toBeCloseTo(angle);
    expect(doc.labels[0]!.x).toBeCloseTo(along - Math.sin(angle) * down);
    expect(doc.labels[0]!.y).toBeCloseTo(along + Math.cos(angle) * down);
  });

  it('removes the name with its path when both are deleted', () => {
    const doc = removeItems(followed(), ['p1', 'l1']);
    expect(doc.labels).toEqual([]);
  });

  it('deleting the name keeps the path', () => {
    expect(ids(removeItems(followed(), ['l1']).paths)).toEqual(['p1']);
  });

  it('copies a name with its path, so the copy follows the copy', () => {
    const out = duplicateItems(followed(), ['l1', 'p1']);
    const copyPath = out.doc.paths.find((p) => out.ids.includes(p.id))!;
    const copy = out.doc.labels.find((l) => out.ids.includes(l.id))!;
    expect(copy.onPath).toEqual({ pathId: copyPath.id, t: 0.5, offset: 0 });
    expect(out.ids).toHaveLength(2);
  });

  it('copies a name on its own onto the next line of the same path', () => {
    const out = duplicateItems(followed(), ['l1']);
    const copy = out.doc.labels.find((l) => out.ids.includes(l.id))!;
    expect(copy.onPath).toEqual({ pathId: 'p1', t: 0.5, offset: 32 });
    expect(out.doc.labels[0]!.onPath!.offset).toBe(0);
  });

  it('copies a name in place when the copy is not shifted', () => {
    const out = duplicateItems(followed(), ['l1'], [0, 0]);
    expect(out.doc.labels.find((l) => out.ids.includes(l.id))!.onPath).toEqual({ pathId: 'p1', t: 0.5, offset: 0 });
  });
});

describe('time stamps', () => {
  it('every edit refreshes updatedAt', () => {
    const doc = populated();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-05-06T07:08:09.000Z'));
    const edits = [
      addSymbols(doc, [symbol('x')]),
      addLabel(doc, label('x')).doc,
      addPath(doc, path('x')).doc,
      updateSymbols(doc, ['s1'], { scale: 2 }),
      moveItems(doc, ['s1'], 1, 1),
      removeItems(doc, ['s1']),
      reorderItems(doc, ['s1'], 'front'),
      floodTerrain(doc, 'grass'),
      updateSettings(doc, { grid: true }),
      setLook(doc, { frameId: 'none' }),
      renameDocument(doc, 'Another name'),
      setLayer(doc, 'air', { visible: false }),
      setLabelPath(doc, 'l1', { pathId: 'p1', t: 0.5, offset: 0 }),
    ];
    for (const out of edits) expect(out.updatedAt).toBe('2031-05-06T07:08:09.000Z');
    expect(doc.updatedAt).not.toBe('2031-05-06T07:08:09.000Z');
  });
});
