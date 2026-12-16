import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createDocument } from '../model/document';
import { addLabel, addPath, addSymbols, setLabelPath } from '../model/ops';
import type { ItemRef, MapDocument } from '../model/types';
import { stubTextMeasuring } from '../testing/fakeDom';
import { nudgeItems } from './nudge';

beforeAll(stubTextMeasuring);
afterAll(() => vi.unstubAllGlobals());

function world(): MapDocument {
  let doc = createDocument({ id: 'nudge', width: 2000, height: 1500, seed: 1 });
  doc = addSymbols(doc, [{ id: 'tree', asset: 'gone.forever', x: 300, y: 300, scale: 1, rotation: 0, flip: false, variant: 0 }]);
  doc = addPath(doc, { id: 'river', style: 'river', points: [[0, 500], [1000, 500]], width: 12 }).doc;
  doc = addLabel(doc, { id: 'plain', text: 'Aldoria', x: 800, y: 200, style: 'region', size: 40, rotation: 0, curve: 0, spacing: 0, color: null }).doc;
  doc = addLabel(doc, { id: 'along', text: 'Silverrun', x: 0, y: 0, style: 'region', size: 40, rotation: 0, curve: 0, spacing: 0, color: null }).doc;
  return setLabelPath(doc, 'along', { pathId: 'river', t: 0.5, offset: 0 });
}

const ref = (kind: ItemRef['kind'], id: string): ItemRef => ({ kind, id });

describe('nudgeItems', () => {
  const doc = world();

  it('moves symbols, names and paths by the step', () => {
    const out = nudgeItems(doc, [ref('symbol', 'tree'), ref('label', 'plain'), ref('path', 'river')], 10, -5);
    expect(out.symbols[0]).toMatchObject({ x: 310, y: 295 });
    expect(out.labels[0]).toMatchObject({ x: 810, y: 195 });
    expect(out.paths[0]!.points).toEqual([[10, 495], [1010, 495]]);
  });

  it('slides a name on a line along it', () => {
    const out = nudgeItems(doc, [ref('label', 'along')], 20, 0);
    const before = doc.labels[1]!.onPath!;
    const after = out.labels[1]!.onPath!;
    expect(after.pathId).toBe('river');
    expect(after.t).toBeGreaterThan(before.t);
    expect(after.offset).toBeCloseTo(before.offset, 6);
    expect(out.paths[0]).toBe(doc.paths[0]);
  });

  it('moves it across the line when the step points that way', () => {
    const out = nudgeItems(doc, [ref('label', 'along')], 0, 10);
    expect(out.labels[1]!.onPath!.t).toBeCloseTo(0.5, 6);
    expect(out.labels[1]!.onPath!.offset).toBeCloseTo(10, 6);
  });

  it('leaves a name that goes with its line to the line', () => {
    const out = nudgeItems(doc, [ref('label', 'along'), ref('path', 'river')], 20, 0);
    expect(out.labels[1]!.onPath).toEqual(doc.labels[1]!.onPath);
    expect(out.paths[0]!.points[0]).toEqual([20, 500]);
  });

  it('ignores what is not there', () => {
    const out = nudgeItems(doc, [ref('label', 'ghost'), ref('symbol', 'ghost')], 5, 5);
    expect(out.labels).toEqual(doc.labels);
    expect(out.symbols).toEqual(doc.symbols);
  });
});
