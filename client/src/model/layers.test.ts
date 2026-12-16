import { describe, expect, it } from 'vitest';
import { isLayerEditable, layerState, patchLayers } from './layers';
import { DEFAULT_LAYER } from './types';

describe('layerState', () => {
  it('is the default for a map without layer data', () => {
    expect(layerState({}, 'terrain')).toBe(DEFAULT_LAYER);
    expect(layerState({ layers: { air: { visible: false, locked: true, opacity: 0.3 } } }, 'terrain')).toBe(DEFAULT_LAYER);
  });

  it('returns what is stored', () => {
    expect(layerState({ layers: { air: { visible: false, locked: true, opacity: 0.3 } } }, 'air')).toEqual({ visible: false, locked: true, opacity: 0.3 });
  });
});

describe('isLayerEditable', () => {
  it('needs a layer that is shown and unlocked', () => {
    expect(isLayerEditable({}, 'objects')).toBe(true);
    expect(isLayerEditable({ layers: { objects: { visible: true, locked: true, opacity: 1 } } }, 'objects')).toBe(false);
    expect(isLayerEditable({ layers: { objects: { visible: false, locked: false, opacity: 1 } } }, 'objects')).toBe(false);
    expect(isLayerEditable({ layers: { objects: { visible: true, locked: false, opacity: 0 } } }, 'objects')).toBe(true);
  });
});

describe('patchLayers', () => {
  it('adds a layer that leaves the default', () => {
    expect(patchLayers(undefined, 'ground', { locked: true })).toEqual({ ground: { visible: true, locked: true, opacity: 1 } });
  });

  it('keeps the other layers and does not change its input', () => {
    const before = { air: { visible: false, locked: false, opacity: 1 } };
    const after = patchLayers(before, 'labels', { opacity: 0.5 });
    expect(after).toEqual({ air: before.air, labels: { visible: true, locked: false, opacity: 0.5 } });
    expect(before).toEqual({ air: { visible: false, locked: false, opacity: 1 } });
  });

  it('removes layers that return to the default and gives up the record when it is empty', () => {
    expect(patchLayers({ air: { visible: false, locked: false, opacity: 1 } }, 'air', { visible: true })).toBeUndefined();
  });

  it('returns the very same object when nothing changes', () => {
    const layers = { air: { visible: false, locked: false, opacity: 1 } };
    expect(patchLayers(layers, 'air', { visible: false })).toBe(layers);
    expect(patchLayers(undefined, 'air', {})).toBeUndefined();
  });

  it('keeps opacity between 0 and 1 and ignores values that are not numbers', () => {
    expect(patchLayers(undefined, 'air', { opacity: 2 })).toBeUndefined();
    expect(patchLayers(undefined, 'air', { opacity: -2 })?.air?.opacity).toBe(0);
    expect(patchLayers(undefined, 'air', { opacity: Number.NaN })).toBeUndefined();
  });
});
