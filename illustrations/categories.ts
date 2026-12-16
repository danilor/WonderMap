import { defineCategory } from './kit/define';

/**
 * Library categories (tabs in the symbol panel). A symbol picks one with `category: '<id>'`.
 * Add a new entry here when you create a brand-new family of art (for example `dungeon`).
 *
 * `maps` says which kinds of map offer the category: the town categories exist for town maps only, `volcanic`,
 * `settlements` and `creatures` for world maps only, and the rest (trees, bushes, rocks, ships…) are on both.
 */
export const categories = [
  // Town maps: what a settlement is made of.
  defineCategory({ id: 'houses', name: 'Houses', icon: 'house-door-fill', order: 10, maps: ['town'], blurb: 'Cottages, townhouses, manors, huts and farmhouses' }),
  defineCategory({ id: 'buildings', name: 'Shops & Buildings', icon: 'building', order: 20, maps: ['town'], blurb: 'Inns, smithies, churches, halls, mills, keeps' }),
  defineCategory({ id: 'walls', name: 'Walls & Gates', icon: 'bricks', order: 30, maps: ['town'], blurb: 'Towers, gatehouses, bastions and wall pieces' }),
  defineCategory({ id: 'market', name: 'Market & Commerce', icon: 'shop', order: 40, maps: ['town'], blurb: 'Stalls, tents, crates, barrels, sacks, goods' }),
  defineCategory({ id: 'people', name: 'People', icon: 'people-fill', order: 50, maps: ['town'], blurb: 'Villagers, merchants, guards, knights, crowds' }),
  defineCategory({ id: 'animals', name: 'Animals & Livestock', icon: 'piggy-bank-fill', order: 60, maps: ['town'], blurb: 'Cows, sheep, pigs, horses, chickens, dogs, herds' }),
  defineCategory({ id: 'transport', name: 'Carts & Wheels', icon: 'truck-flatbed', order: 70, maps: ['town'], blurb: 'Handcarts, wagons, carriages, wheels, waterwheels' }),
  defineCategory({ id: 'farms', name: 'Farms & Fields', icon: 'basket3-fill', order: 80, maps: ['town'], blurb: 'Barns, windmills, coops, scarecrows, crop fields' }),
  defineCategory({ id: 'harbor', name: 'Harbor & Docks', icon: 'water', order: 90, maps: ['town'], blurb: 'Cranes, boathouses, nets, piers, small boats' }),
  defineCategory({ id: 'props', name: 'Town Props', icon: 'lamp-fill', order: 100, maps: ['town'], blurb: 'Wells, fountains, statues, lamp posts, gallows, shrines' }),
  defineCategory({ id: 'gardens', name: 'Gardens & Town Trees', icon: 'flower1', order: 110, maps: ['town'], blurb: 'Big trees, orchards, flower beds, hedges, ponds' }),
  // Both kinds of map.
  defineCategory({ id: 'mountains', name: 'Mountains', icon: 'triangle-fill', order: 210, blurb: 'Peaks, ranges, hills and rocky crags' }),
  defineCategory({ id: 'forests', name: 'Forests & Trees', icon: 'tree-fill', order: 220, blurb: 'Single trees and dense woods' }),
  defineCategory({ id: 'vegetation', name: 'Vegetation', icon: 'flower2', order: 230, blurb: 'Bushes, grass, flowers, crops' }),
  defineCategory({ id: 'desert', name: 'Desert', icon: 'sun-fill', order: 240, blurb: 'Dunes, cacti, oases, dry bones' }),
  defineCategory({ id: 'volcanic', name: 'Volcanoes & Caverns', icon: 'fire', order: 250, maps: ['world'], blurb: 'Volcanoes, craters, cave mouths' }),
  defineCategory({ id: 'settlements', name: 'Settlements', icon: 'buildings-fill', order: 260, layer: 'landmark', maps: ['world'], blurb: 'Villages, towns, cities, castles, ports' }),
  defineCategory({ id: 'sea', name: 'Sea', icon: 'tsunami', order: 270, blurb: 'Ships, wrecks, islands, sea monsters' }),
  defineCategory({ id: 'ice', name: 'Ice & Snow', icon: 'snow2', order: 280, blurb: 'Glaciers, icebergs, snowy trees' }),
  defineCategory({ id: 'swamp', name: 'Swamp', icon: 'moisture', order: 290, blurb: 'Reeds, dead trees, bogs' }),
  defineCategory({ id: 'landmarks', name: 'Landmarks', icon: 'geo-alt-fill', order: 300, layer: 'landmark', blurb: 'Ruins, towers, temples, standing stones' }),
  defineCategory({ id: 'creatures', name: 'Creatures', icon: 'emoji-angry-fill', order: 305, maps: ['world'], blurb: 'Dragons, griffins, giants, wolves, mammoths and other monsters and beasts' }),
  defineCategory({ id: 'decor', name: 'Map Decor', icon: 'compass', order: 310, blurb: 'Compass roses, clouds, banners' }),
] as const;
