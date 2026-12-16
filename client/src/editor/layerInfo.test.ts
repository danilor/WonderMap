import { describe, expect, it } from 'vitest';
import { LAYER_IDS } from '../model/types';
import { LAYER_ROWS, blockMessage, layerName } from './layerInfo';

describe('the rows of the Layers panel', () => {
  it('list every layer once, the top of the picture first', () => {
    expect(LAYER_ROWS.map((r) => r.id)).toEqual([...LAYER_IDS].reverse());
    expect(LAYER_ROWS[0]?.id).toBe('labels');
    expect(LAYER_ROWS.at(-1)?.id).toBe('terrain');
  });

  it('give every layer its own name and a sentence about it', () => {
    expect(new Set(LAYER_ROWS.map((r) => r.name)).size).toBe(LAYER_IDS.length);
    for (const row of LAYER_ROWS) expect(row.blurb.length).toBeGreaterThan(10);
  });
});

describe('blockMessage', () => {
  it('says nothing when nothing is in the way', () => {
    expect(blockMessage(null)).toBeNull();
  });

  it('names the layer and tells what to do about it', () => {
    expect(blockMessage({ layer: 'labels', reason: 'locked' })).toContain(layerName('labels'));
    expect(blockMessage({ layer: 'labels', reason: 'locked' })).toContain('locked');
    expect(blockMessage({ layer: 'terrain', reason: 'hidden' })).toContain('hidden');
    expect(blockMessage({ layer: 'terrain', reason: 'hidden' })).toContain('Layers panel');
  });
});
