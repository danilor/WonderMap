import type { MapSymbol } from '../model/types';
import { TOWN_PRESETS } from '../model/types';

/** The kinds of settlement a town map can be made of. A world-map symbol decides which one it gets. */
export type Archetype = 'hamlet' | 'village' | 'town' | 'walled-town' | 'city' | 'port' | 'shipyard' | 'fort' | 'castle' | 'ruins';

export interface ArchetypeInfo {
  id: Archetype;
  name: string;
  /** One line for the "create town map" dialog. */
  blurb: string;
  /** Id of the `TOWN_PRESETS` entry that suits it. */
  preset: string;
}

export const ARCHETYPES: readonly ArchetypeInfo[] = [
  { id: 'hamlet', name: 'Hamlet', blurb: 'A few farmsteads around a well and a crossroads.', preset: 'small' },
  { id: 'village', name: 'Village', blurb: 'Cottages along a lane, a green with a well, an inn and a chapel, fields around.', preset: 'small' },
  { id: 'town', name: 'Town', blurb: 'Streets and a market square with an inn, a church, shops and workshops.', preset: 'town' },
  { id: 'walled-town', name: 'Walled town', blurb: 'A town inside stone walls with towers and gatehouses.', preset: 'town' },
  { id: 'city', name: 'City', blurb: 'Dense districts, a cathedral, a town hall, a grand square and strong walls.', preset: 'city' },
  { id: 'port', name: 'Port', blurb: 'A harbour with quays, warehouses, cranes and boats; the town climbs the shore.', preset: 'town' },
  { id: 'shipyard', name: 'Shipyard', blurb: 'Slipways and boat sheds on the water, workers’ houses behind.', preset: 'town' },
  { id: 'fort', name: 'Fort', blurb: 'A garrison inside a palisade or a stone wall: barracks, stables and a watchtower.', preset: 'small' },
  { id: 'castle', name: 'Castle', blurb: 'A keep and a great hall inside curtain walls, with a village below.', preset: 'square' },
  { id: 'ruins', name: 'Ruins', blurb: 'Broken walls, fallen houses and overgrown streets.', preset: 'small' },
];

const BY_ID = new Map(ARCHETYPES.map((a) => [a.id, a]));

export const archetypeInfo = (id: Archetype): ArchetypeInfo => BY_ID.get(id) ?? ARCHETYPES[2]!;

const BY_ASSET: Readonly<Record<string, Archetype>> = {
  'settlement.hamlet': 'hamlet',
  'settlement.village': 'village',
  'settlement.town': 'town',
  'settlement.walled-town': 'walled-town',
  'settlement.city': 'city',
  'settlement.city.large': 'city',
  'settlement.port': 'port',
  'settlement.shipyard': 'shipyard',
  'settlement.fort': 'fort',
  'settlement.ruins': 'ruins',
  'castle.tower': 'fort',
  'castle.keep': 'castle',
  'castle.fortress': 'castle',
  'castle.dark': 'castle',
  'castle.ruins': 'ruins',
};

/** `true` for symbols that stand for a place people live in (the `settlements` category of the world art). */
export const isSettlementAsset = (asset: string): boolean => asset in BY_ASSET || asset.startsWith('settlement.') || asset.startsWith('castle.');

/** The settlement kind a world-map symbol stands for, or `null` for anything that is not a place. */
export function archetypeOf(symbol: Pick<MapSymbol, 'asset'>): Archetype | null {
  return BY_ASSET[symbol.asset] ?? (isSettlementAsset(symbol.asset) ? 'town' : null);
}

export const townPreset = (id: string) => TOWN_PRESETS.find((p) => p.id === id) ?? TOWN_PRESETS[1]!;
