import { getTheme, symbols } from '@wondermap/illustrations';
import { describe, expect, it } from 'vitest';
import { createDocument } from '../model/document';
import { addLabel, addPath, addSymbols, setLayer } from '../model/ops';
import type { ItemRef, MapDocument, MapPath, MapSymbol } from '../model/types';
import { blockedLayers, editableRefs, fadeTerrain, layerOfDef, layerOfPath, layerOfSymbol } from './layers';

const firstOf = (layer: string) => symbols.find((s) => s.layer === layer)!;
const symbol = (id: string, asset: string): MapSymbol => ({ id, asset, x: 100, y: 100, scale: 1, rotation: 0, flip: false, variant: 0 });
const path = (id: string, style: string): MapPath => ({ id, style, points: [[0, 0], [100, 0]], width: 8 });

function world(): MapDocument {
  let doc = createDocument({ id: 'layers', width: 2000, height: 1500, seed: 1 });
  doc = addSymbols(doc, [
    symbol('g', firstOf('ground').id),
    symbol('o', firstOf('object').id),
    symbol('l', firstOf('landmark').id),
    symbol('a', firstOf('air').id),
  ]);
  doc = addPath(doc, path('river', 'river')).doc;
  doc = addPath(doc, path('wall', 'wall.stone')).doc;
  doc = addLabel(doc, { id: 'name', text: 'Aldoria', x: 400, y: 300, style: 'region', size: 40, rotation: 0, curve: 0, spacing: 0, color: null }).doc;
  return doc;
}

const everything = (doc: MapDocument): ItemRef[] => [
  ...doc.symbols.map((s): ItemRef => ({ kind: 'symbol', id: s.id })),
  ...doc.paths.map((p): ItemRef => ({ kind: 'path', id: p.id })),
  ...doc.labels.map((l): ItemRef => ({ kind: 'label', id: l.id })),
];

describe('layerOfSymbol and layerOfPath', () => {
  it('puts a symbol on the stratum its art is drawn in', () => {
    expect(layerOfSymbol(symbol('s', firstOf('ground').id))).toBe('ground');
    expect(layerOfSymbol(symbol('s', firstOf('object').id))).toBe('objects');
    expect(layerOfSymbol(symbol('s', firstOf('landmark').id))).toBe('landmarks');
    expect(layerOfSymbol(symbol('s', firstOf('air').id))).toBe('air');
  });

  it('answers the same for the art itself, which is how a tool knows where a stamp will land', () => {
    expect(layerOfDef(firstOf('ground'))).toBe('ground');
    expect(layerOfDef(firstOf('object'))).toBe('objects');
    expect(layerOfDef(firstOf('landmark'))).toBe('landmarks');
    expect(layerOfDef(firstOf('air'))).toBe('air');
  });

  it('keeps symbols of lost art among the objects', () => {
    expect(layerOfSymbol(symbol('s', 'no-such-art'))).toBe('objects');
  });

  it('puts flat paths on the paths layer and upright ones among the objects', () => {
    expect(layerOfPath(path('p', 'river'))).toBe('paths');
    expect(layerOfPath(path('p', 'road'))).toBe('paths');
    expect(layerOfPath(path('p', 'wall.stone'))).toBe('objects');
    expect(layerOfPath(path('p', 'wall.palisade'))).toBe('objects');
  });
});

describe('blockedLayers', () => {
  it('is empty for a map that never used layers', () => {
    expect(blockedLayers(world()).size).toBe(0);
  });

  it('holds the hidden and the locked layers, and not the faded ones', () => {
    let doc = setLayer(world(), 'ground', { visible: false });
    doc = setLayer(doc, 'labels', { locked: true });
    doc = setLayer(doc, 'air', { opacity: 0.4 });
    expect([...blockedLayers(doc)].sort()).toEqual(['ground', 'labels']);
  });
});

describe('editableRefs', () => {
  it('returns the very same list when nothing is blocked', () => {
    const doc = world();
    const refs = everything(doc);
    expect(editableRefs(doc, refs)).toBe(refs);
    const faded = setLayer(doc, 'paths', { opacity: 0.5 });
    expect(editableRefs(faded, refs)).toBe(refs);
  });

  it('drops what lives on a hidden or locked layer, keeping the order', () => {
    const doc = setLayer(setLayer(world(), 'objects', { locked: true }), 'labels', { visible: false });
    const kept = editableRefs(doc, everything(doc)).map((r) => r.id);
    // `o` is an object, `wall` stands among the objects, `name` is a label
    expect(kept).toEqual(['g', 'l', 'a', 'river']);
  });

  it('treats paths by their style, and names by the labels layer', () => {
    expect(editableRefs(setLayer(world(), 'paths', { locked: true }), everything(world())).map((r) => r.id)).not.toContain('river');
    expect(editableRefs(setLayer(world(), 'paths', { locked: true }), everything(world())).map((r) => r.id)).toContain('wall');
    expect(editableRefs(setLayer(world(), 'labels', { locked: true }), everything(world())).map((r) => r.id)).not.toContain('name');
  });

  it('keeps items it does not know, so a stale selection is left to the caller', () => {
    const doc = setLayer(world(), 'ground', { locked: true });
    const ghost: ItemRef = { kind: 'symbol', id: 'ghost' };
    expect(editableRefs(doc, [ghost])).toEqual([ghost]);
  });

  it('handles an empty selection', () => {
    const doc = setLayer(world(), 'ground', { locked: true });
    const none: ItemRef[] = [];
    expect(editableRefs(doc, none)).toBe(none);
  });
});

/** A canvas stand-in that remembers what was painted and with which alpha and colour. */
function painter(alpha = 1) {
  const fills: { rect: number[]; alpha: number; style: string }[] = [];
  const stack: number[] = [];
  const ctx = {
    globalAlpha: alpha,
    fillStyle: '',
    save: () => void stack.push(ctx.globalAlpha),
    restore: () => void (ctx.globalAlpha = stack.pop()!),
    fillRect: (...rect: number[]) => void fills.push({ rect, alpha: ctx.globalAlpha, style: String(ctx.fillStyle) }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills, alpha: () => ctx.globalAlpha };
}

describe('fadeTerrain', () => {
  const theme = getTheme(undefined);

  it('does nothing for a terrain at full opacity', () => {
    const { ctx, fills } = painter();
    fadeTerrain(ctx, theme, 2000, 1500, 1);
    expect(fills).toEqual([]);
  });

  it('lays the sea back over the whole map with the opacity that is missing', () => {
    const { ctx, fills, alpha } = painter();
    fadeTerrain(ctx, theme, 2000, 1500, 0.25);
    expect(fills).toEqual([{ rect: [0, 0, 2000, 1500], alpha: 0.75, style: theme.sea.mid }]);
    expect(alpha()).toBe(1);
  });

  it('composes with an alpha that is already set, and puts it back', () => {
    const { ctx, fills, alpha } = painter(0.5);
    fadeTerrain(ctx, theme, 100, 100, 0.5);
    expect(fills[0]?.alpha).toBe(0.25);
    expect(alpha()).toBe(0.5);
  });

  it('takes the whole terrain away at zero opacity', () => {
    const { ctx, fills } = painter();
    fadeTerrain(ctx, theme, 100, 100, 0);
    expect(fills[0]?.alpha).toBe(1);
  });
});
