import { defineSymbol } from '../../kit/define';
import { ADOBE_VARIANTS, drawAdobe } from '../../parts/town-regional-adobe';
import { BURROW_VARIANTS, drawBurrow } from '../../parts/town-regional-burrow';
import { CABIN_VARIANTS, drawCabin } from '../../parts/town-regional-cabin';
import { drawHall, HALL_VARIANTS } from '../../parts/town-regional-hall';
import { drawLonghouse, LONGHOUSE_VARIANTS } from '../../parts/town-regional-homes';
import { drawPagoda, PAGODA_VARIANTS } from '../../parts/town-regional-pagoda';
import { drawStilt, STILT_VARIANTS } from '../../parts/town-regional-stilt';

export default [
  defineSymbol({
    id: 'house.longhouse',
    name: 'Longhouse',
    category: 'houses',
    size: [236, 150],
    anchor: [0.5, 0.96],
    variants: LONGHOUSE_VARIANTS,
    order: 10,
    tags: ['longhouse', 'hall', 'norse', 'viking', 'rohan', 'turf', 'thatch', 'north', 'horse lord', 'mead hall'],
    draw: ({ ctx, w, h, rand, variant }) => drawLonghouse(ctx, w, h, rand, variant),
  }),
  defineSymbol({
    id: 'house.stilt',
    name: 'Stilt House',
    category: 'houses',
    size: [120, 132],
    anchor: [0.5, 0.95],
    variants: STILT_VARIANTS,
    order: 20,
    tags: ['stilt', 'hut', 'swamp', 'water', 'fisher', 'lake', 'pier', 'bog', 'bamboo', 'tropical'],
    draw: ({ ctx, w, h, rand, variant }) => drawStilt(ctx, w, h, rand, variant),
  }),
  defineSymbol({
    id: 'house.burrow',
    name: 'Burrow Home',
    category: 'houses',
    size: [124, 108],
    anchor: [0.5, 0.94],
    variants: BURROW_VARIANTS,
    order: 30,
    tags: ['burrow', 'hobbit', 'hole', 'hill', 'smial', 'round door', 'underground', 'shire', 'garden', 'halfling'],
    draw: ({ ctx, w, h, rand, variant }) => drawBurrow(ctx, w, h, rand, variant),
  }),
  defineSymbol({
    id: 'house.adobe',
    name: 'Adobe House',
    category: 'houses',
    size: [124, 118],
    anchor: [0.5, 0.95],
    variants: ADOBE_VARIANTS,
    order: 40,
    tags: ['adobe', 'mud brick', 'pueblo', 'desert', 'south', 'flat roof', 'kasbah', 'dome', 'arid', 'hot'],
    draw: ({ ctx, w, h, rand, variant }) => drawAdobe(ctx, w, h, rand, variant),
  }),
  defineSymbol({
    id: 'house.cabin',
    name: 'Log Cabin',
    category: 'houses',
    size: [116, 114],
    anchor: [0.5, 0.95],
    variants: CABIN_VARIANTS,
    order: 50,
    tags: ['cabin', 'log', 'hut', 'lodge', 'forest', 'north', 'snow', 'moss', 'hunter', 'woodcutter'],
    draw: ({ ctx, w, h, rand, variant }) => drawCabin(ctx, w, h, rand, variant),
  }),
  defineSymbol({
    id: 'house.pagoda',
    name: 'Pagoda House',
    category: 'houses',
    size: [118, 130],
    anchor: [0.5, 0.95],
    variants: PAGODA_VARIANTS,
    order: 60,
    tags: ['pagoda', 'eastern', 'east', 'asian', 'tiered', 'tile roof', 'lantern', 'earth kingdom', 'fire nation', 'water tribe', 'ice', 'temple'],
    draw: ({ ctx, w, h, rand, variant }) => drawPagoda(ctx, w, h, rand, variant),
  }),
  defineSymbol({
    id: 'house.hall.eastern',
    name: 'Eastern Hall',
    category: 'houses',
    size: [204, 148],
    anchor: [0.5, 0.95],
    variants: HALL_VARIANTS,
    order: 70,
    tags: ['hall', 'eastern', 'east', 'asian', 'courtyard', 'gate', 'curved roof', 'palace', 'dojo', 'temple hall', 'earth kingdom', 'fire nation', 'water tribe', 'banner', 'lantern'],
    draw: ({ ctx, w, h, rand, variant }) => drawHall(ctx, w, h, rand, variant),
  }),
];
