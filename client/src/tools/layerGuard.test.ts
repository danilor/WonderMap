import { brushes, symbolById, symbols } from '@wondermap/illustrations';
import { afterEach, describe, expect, it } from 'vitest';
import { layerOfDef } from '../engine/layers';
import { createDocument } from '../model/document';
import { setLayer } from '../model/ops';
import type { LayerId, MapDocument } from '../model/types';
import { useEditor } from '../store/editorStore';
import type { ToolId, ToolOptions } from '../store/editorStore';
import { blockFor, guarded, layersAddedTo } from './layerGuard';
import type { OverlayInfo, PointerInfo, Tool } from './types';

const base = useEditor.getState().options;
const withSymbol = (patch: Partial<ToolOptions['symbol']>): ToolOptions => ({ ...base, symbol: { ...base.symbol, ...patch } });
const withPath = (style: string): ToolOptions => ({ ...base, path: { ...base.path, style } });
const firstOf = (layer: string) => symbols.find((s) => s.layer === layer)!;

const blank = (): MapDocument => createDocument({ id: 'guard', width: 2000, height: 1500, seed: 1 });
const lock = (doc: MapDocument, id: LayerId): MapDocument => setLayer(doc, id, { locked: true });
const hide = (doc: MapDocument, id: LayerId): MapDocument => setLayer(doc, id, { visible: false });

describe('layersAddedTo', () => {
  it('names the layer of the tools that have only one', () => {
    expect(layersAddedTo('terrain', base)).toEqual(['terrain']);
    expect(layersAddedTo('label', base)).toEqual(['labels']);
  });

  it('puts a path where its style is drawn', () => {
    expect(layersAddedTo('path', withPath('river'))).toEqual(['paths']);
    expect(layersAddedTo('path', withPath('wall.stone'))).toEqual(['objects']);
  });

  it('puts a single stamp where its art is drawn', () => {
    expect(layersAddedTo('symbol', withSymbol({ id: firstOf('ground').id, brush: null }))).toEqual(['ground']);
    expect(layersAddedTo('symbol', withSymbol({ id: firstOf('landmark').id, brush: null }))).toEqual(['landmarks']);
  });

  it('lists every layer a scatter brush sprays on, once', () => {
    const mixed = brushes.find((b) => new Set(b.items.map((i) => layerOfDef(symbolById.get(i.symbol)!))).size > 1)!;
    expect(mixed).toBeDefined();
    const layers = layersAddedTo('symbol', withSymbol({ brush: mixed.id }));
    expect(layers.length).toBeGreaterThan(1);
    expect(new Set(layers).size).toBe(layers.length);
  });

  it('has nothing to say about the tools that do not add anything', () => {
    for (const tool of ['select', 'pan', 'ruler', 'eraser'] as const) expect(layersAddedTo(tool, base)).toEqual([]);
  });

  it('has nothing to say about a stamp whose art is gone', () => {
    expect(layersAddedTo('symbol', withSymbol({ id: 'no-such-art', brush: null }))).toEqual([]);
  });
});

describe('blockFor', () => {
  it('lets every tool work on a map that never used layers', () => {
    for (const tool of ['terrain', 'symbol', 'path', 'label', 'eraser'] as const) expect(blockFor(tool, base, blank())).toBeNull();
  });

  it('says whether the layer is hidden or locked', () => {
    expect(blockFor('label', base, lock(blank(), 'labels'))).toEqual({ layer: 'labels', reason: 'locked' });
    expect(blockFor('label', base, hide(blank(), 'labels'))).toEqual({ layer: 'labels', reason: 'hidden' });
    expect(blockFor('terrain', base, hide(blank(), 'terrain'))).toEqual({ layer: 'terrain', reason: 'hidden' });
  });

  it('says hidden first for a layer that is both', () => {
    expect(blockFor('label', base, lock(hide(blank(), 'labels'), 'labels'))?.reason).toBe('hidden');
  });

  it('is not bothered by a faded layer or by a layer the tool does not use', () => {
    expect(blockFor('label', base, setLayer(blank(), 'labels', { opacity: 0.2 }))).toBeNull();
    expect(blockFor('label', base, lock(blank(), 'ground'))).toBeNull();
  });

  it('keeps the terrain tool out of a locked terrain even when it erases', () => {
    const erasing: ToolOptions = { ...base, terrain: { ...base.terrain, mode: 'erase' } };
    expect(blockFor('terrain', erasing, lock(blank(), 'terrain'))).toEqual({ layer: 'terrain', reason: 'locked' });
  });

  it('keeps a stamp off the layer its art belongs to, and a path off its own', () => {
    const stamp = withSymbol({ id: firstOf('ground').id, brush: null });
    expect(blockFor('symbol', stamp, lock(blank(), 'ground'))?.layer).toBe('ground');
    expect(blockFor('symbol', stamp, lock(blank(), 'objects'))).toBeNull();
    expect(blockFor('path', withPath('road'), lock(blank(), 'paths'))?.layer).toBe('paths');
    expect(blockFor('path', withPath('wall.stone'), lock(blank(), 'paths'))).toBeNull();
    expect(blockFor('path', withPath('wall.stone'), lock(blank(), 'objects'))?.layer).toBe('objects');
  });

  it('refuses a scatter brush as soon as one of its layers is blocked', () => {
    const mixed = brushes.find((b) => new Set(b.items.map((i) => layerOfDef(symbolById.get(i.symbol)!))).size > 1)!;
    const options = withSymbol({ brush: mixed.id });
    for (const layer of layersAddedTo('symbol', options)) expect(blockFor('symbol', options, lock(blank(), layer))?.layer).toBe(layer);
  });
});

describe('guarded', () => {
  const calls = { down: 0, overlay: 0 };
  const inner: Tool = {
    cursor: () => 'text',
    down: () => void (calls.down += 1),
    overlay: () => void (calls.overlay += 1),
  };
  const pointer = {} as PointerInfo;
  const ctx = {} as CanvasRenderingContext2D;
  const info = {} as OverlayInfo;
  const use = (tool: ToolId, doc: MapDocument) => useEditor.setState({ tool, doc });

  afterEach(() => {
    calls.down = 0;
    calls.overlay = 0;
  });

  it('passes everything through while the layer can be worked on', () => {
    use('label', blank());
    const tool = guarded('label', inner);
    expect(tool.cursor()).toBe('text');
    tool.down?.(pointer);
    tool.overlay?.(ctx, info);
    expect(calls).toEqual({ down: 1, overlay: 1 });
  });

  it('shows a cursor that says no, ignores presses and draws no preview while the layer is locked', () => {
    use('label', lock(blank(), 'labels'));
    const tool = guarded('label', inner);
    expect(tool.cursor()).toBe('not-allowed');
    tool.down?.(pointer);
    tool.overlay?.(ctx, info);
    expect(calls).toEqual({ down: 0, overlay: 0 });
  });

  it('follows the layer as it is unlocked or hidden', () => {
    const tool = guarded('label', inner);
    use('label', hide(blank(), 'labels'));
    expect(tool.cursor()).toBe('not-allowed');
    use('label', blank());
    expect(tool.cursor()).toBe('text');
  });
});
