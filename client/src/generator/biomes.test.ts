import { terrainById } from '@wondermap/illustrations';
import { describe, expect, it } from 'vitest';
import { BIOME, BIOME_COLOR, BIOME_IDS, FLAT, HILLS, MOUNTAINS, pickBiome } from './biomes';

describe('biomes', () => {
  it('are real terrains of the catalog, in the colour the catalog shows for them', () => {
    for (const id of BIOME_IDS) {
      const terrain = terrainById.get(id);
      expect(terrain, id).toBeDefined();
      expect(terrain!.maps, id).toContain('world');
      expect(BIOME_COLOR[id], id).toBe(terrain!.swatch);
    }
  });

  it('are numbered from 1, because 0 is the sea', () => {
    expect(BIOME_IDS.map((id) => BIOME[id])).toEqual(BIOME_IDS.map((_, i) => i + 1));
  });
});

describe('pickBiome', () => {
  const MILD = 0.45;
  const HOT = 0.8;
  const COLD = 0.15;

  it('puts snow on cold peaks and bare stone on warm ones', () => {
    expect(pickBiome(COLD, 0.5, MOUNTAINS, false, 0)).toBe(BIOME.snow);
    expect(pickBiome(HOT, 0.5, MOUNTAINS, false, 0)).toBe(BIOME.stone);
  });

  it('freezes the poles and lets the cold land be tundra, or snow where it is wet', () => {
    expect(pickBiome(0.02, 0.5, FLAT, false, 0)).toBe(BIOME.ice);
    expect(pickBiome(COLD, 0.4, FLAT, false, 0)).toBe(BIOME.tundra);
    expect(pickBiome(COLD, 0.9, FLAT, false, 0)).toBe(BIOME.snow);
  });

  it('makes mild and damp land grass, dry land earth and sodden lowland swamp', () => {
    expect(pickBiome(MILD, 0.5, FLAT, false, 0)).toBe(BIOME.grass);
    expect(pickBiome(MILD, 0.1, FLAT, false, 0)).toBe(BIOME.earth);
    expect(pickBiome(MILD, 0.95, FLAT, true, 0)).toBe(BIOME.swamp);
    expect(pickBiome(MILD, 0.95, FLAT, false, 0)).toBe(BIOME.grass);
  });

  it('turns hot and dry land into desert, sand or red clay, and hot and wet land into jungle', () => {
    expect(pickBiome(HOT, 0.05, FLAT, false, 0.2)).toBe(BIOME.desert);
    expect(pickBiome(HOT, 0.05, FLAT, false, 0.8)).toBe(BIOME.sand);
    expect(pickBiome(HOT, 0.05, HILLS, false, 0.8)).toBe(BIOME.clay);
    expect(pickBiome(HOT, 0.8, FLAT, false, 0)).toBe(BIOME.jungle);
    expect(pickBiome(HOT, 0.5, FLAT, false, 0)).toBe(BIOME.grass);
  });
});
