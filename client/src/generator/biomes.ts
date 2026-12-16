/**
 * The kinds of ground of a generated world. They are real terrains of the catalog (a test checks the ids and the
 * colours); the colours are kept here so that the preview in the dialog does not have to load the art.
 */
export const BIOME_IDS = ['grass', 'earth', 'desert', 'sand', 'jungle', 'swamp', 'tundra', 'snow', 'ice', 'stone', 'clay'] as const;

export type BiomeId = (typeof BIOME_IDS)[number];

/** The value of each biome in the terrain layer and in the biome grid: 1, 2, … (0 is water). */
export const BIOME = Object.fromEntries(BIOME_IDS.map((id, i) => [id, i + 1])) as Record<BiomeId, number>;

export const BIOME_COLOR: Record<BiomeId, string> = {
  grass: '#8fae58',
  earth: '#a98a5c',
  desert: '#dcb873',
  sand: '#e4d4a2',
  jungle: '#4f7b3b',
  swamp: '#6f7d4b',
  tundra: '#a9b79c',
  snow: '#eef4f7',
  ice: '#b9dbe8',
  stone: '#8e8e86',
  clay: '#b4623f',
};

export const FLAT = 0;
export const HILLS = 1;
export const MOUNTAINS = 2;

/** Temperature (0 = freezing, 1 = scorching) where the climate changes. */
const POLAR = 0.08;
const COLD = 0.2;
const COOL = 0.33;
const HOT = 0.6;

/** Moisture as a share of the land (0 = the driest, 1 = the wettest) where the ground changes. */
const ARID = 0.17;
const DRY = 0.3;
const WET = 0.72;
const SODDEN = 0.88;

/** Which ground a place has. `lowland` is flat ground near water, where marshes form; `variety` (0..1) only chooses between kinds of desert. */
export function pickBiome(temperature: number, moisture: number, relief: number, lowland: boolean, variety: number): number {
  if (relief === MOUNTAINS) return temperature < COOL ? BIOME.snow : BIOME.stone;
  if (temperature < POLAR) return BIOME.ice;
  if (temperature < COLD) return moisture > WET ? BIOME.snow : BIOME.tundra;
  if (temperature < COOL) return moisture < DRY ? BIOME.tundra : BIOME.grass;
  if (temperature < HOT) {
    if (moisture < ARID || (moisture < DRY && relief === HILLS)) return BIOME.earth;
    return moisture > SODDEN && lowland ? BIOME.swamp : BIOME.grass;
  }
  if (moisture < ARID) return relief === HILLS ? BIOME.clay : variety > 0.5 ? BIOME.sand : BIOME.desert;
  if (moisture < DRY) return BIOME.earth;
  if (moisture > SODDEN && lowland) return BIOME.swamp;
  return moisture > WET ? BIOME.jungle : BIOME.grass;
}
