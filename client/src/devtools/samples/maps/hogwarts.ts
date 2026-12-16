import { MapBuilder } from '../../../generator/MapBuilder';
import type { BuildResult } from '../../../generator/MapBuilder';
import { ellipse } from '../../../generator/geometry';
import type { Polygon } from '../../../generator/geometry';

/**
 * The grounds of Hogwarts, drawn from memory of the books and films: the castle on its headland above the Black Lake, the Forbidden Forest
 * behind it, the snowy village of Hogsmeade in the hills and the line of the Hogwarts Express running in from the south.
 * An unofficial fan tribute: only place names, in our own drawing; the names belong to their owners.
 */

const WIDTH = 4800;
const HEIGHT = 3200;

type Point = Polygon[number];

const oval = (x: number, y: number, rx: number, ry: number, rotation = 0): Polygon => ellipse(x, y, rx, ry, rotation, 14);

/** A point on the rim of an oval, `t` radians round from its right-hand end. */
function rim(cx: number, cy: number, rx: number, ry: number, rotation: number, t: number): Point {
  const x = rx * Math.cos(t);
  const y = ry * Math.sin(t);
  return [cx + x * Math.cos(rotation) - y * Math.sin(rotation), cy + x * Math.sin(rotation) + y * Math.cos(rotation)];
}

const LAKE_EDGE = { amp: 45, scale: 280, gain: 0.55, octaves: 5 } as const;

/** The Highlands run off every edge of the map: Scotland goes on beyond what is drawn. */
const HIGHLANDS: Polygon = [[-80, -80], [WIDTH + 80, -80], [WIDTH + 80, HEIGHT + 80], [-80, HEIGHT + 80]];

const BLACK_LAKE: Polygon = [
  [790, 2250], [850, 2020], [1020, 1850], [1280, 1745], [1600, 1700], [1950, 1690], [2400, 1690], [2800, 1710], [3150, 1700], [3500, 1690],
  [3850, 1710], [4120, 1790], [4290, 1950], [4330, 2200], [4290, 2450], [4140, 2680], [3850, 2830], [3500, 2890], [3050, 2860], [2650, 2910],
  [2200, 2880], [1750, 2910], [1350, 2810], [1020, 2620], [850, 2430],
];

/** The rock the castle stands on, reaching out into the lake. */
const HEADLAND: Polygon = [
  [1900, 1400], [1990, 1250], [2200, 1170], [2430, 1180], [2640, 1260], [2730, 1420], [2700, 1600], [2620, 1750], [2520, 1870], [2400, 1960],
  [2270, 1950], [2160, 1860], [2070, 1740], [1960, 1590],
];

const FOREST: Polygon = [
  [-80, 400], [420, 360], [960, 410], [1500, 440], [2000, 500], [2450, 560], [2800, 650], [2950, 820], [2860, 1000], [2560, 1100],
  [2250, 1080], [2000, 1120], [1750, 1220], [1640, 1400], [1600, 1580], [1450, 1660], [1100, 1730], [700, 1780], [300, 1900], [-80, 1980],
];

const FOREST_HEART: Polygon = [[300, 700], [1000, 640], [1700, 720], [2100, 820], [1900, 1000], [1200, 1200], [500, 1300]];

const MOOR: Polygon = [[2900, 430], [3550, 400], [3720, 800], [3600, 1250], [3050, 1270], [2800, 900]];

/** The snow lies on the hills behind Hogsmeade and runs off the east edge of the map. */
const SNOW: Polygon = [
  [3720, 520], [3940, 430], [4300, 450], [4620, 400], [4880, 420], [4880, 1500], [4640, 1560], [4380, 1500], [4100, 1540], [3840, 1470],
  [3730, 1330], [3790, 1210], [3690, 1090], [3770, 960], [3680, 830], [3760, 690],
];

const MARSH: Polygon = [[700, 2250], [900, 2150], [1050, 2350], [1000, 2650], [800, 2700], [650, 2480]];

const NORTH_RIDGE: Polygon = [
  [100, 360], [700, 320], [1300, 380], [1900, 330], [2500, 370], [3100, 320], [3700, 360], [4300, 320], [4750, 390],
];

/** The open ground between the forest, the castle and the lake. */
const GROUNDS: Polygon = [[1700, 1100], [2900, 1100], [3500, 1650], [1700, 1650]];
const SOUTH_DOWNS: Polygon = [[800, 2960], [4300, 2960], [4300, 3280], [800, 3280]];
const SOUTH_WEST: Polygon = [[-80, 1990], [780, 2060], [760, 3280], [-80, 3280]];
const EAST_PINES: Polygon = [[4660, 1620], [4880, 1620], [4880, 3280], [4660, 3280]];
const MERPEOPLE: Polygon = oval(2600, 2540, 330, 150);

const CASTLE: Point = [2300, 1640];
const PIER: Point = [2300, 1990];
const HAGRID: Point = [1760, 1470];
const WILLOW: Point = [2830, 1110];
const LAIR: Point = [800, 860];
const HOGSMEADE: Point = [3990, 1090];
const SHACK: Point = [4400, 780];
const STATION: Point = [4090, 1650];

const PITCH_AT: Point = [3210, 1330];
const PITCH_RADII: Point = [235, 135];
const PITCH_TILT = 0.08;
const PITCH: Polygon = oval(PITCH_AT[0], PITCH_AT[1], PITCH_RADII[0], PITCH_RADII[1], PITCH_TILT);

/** Where the Hogwarts Express runs: in from the south edge of the map, along the east shore and on to Hogsmeade Station. */
const RAILWAY: Polygon = [
  [4390, 3200], [4520, 3060], [4620, 2820], [4640, 2540], [4600, 2300], [4560, 2050], [4470, 1850], [4330, 1730], [4180, 1670], [4090, 1650],
];

/** The road from the station to the castle, along the north shore of the lake. */
const CASTLE_ROAD: Polygon = [
  [4070, 1655], [3880, 1610], [3620, 1595], [3380, 1620], [3140, 1645], [2900, 1665], [2720, 1665], [2580, 1695], [2450, 1705],
];
const VILLAGE_ROAD: Polygon = [[3995, 1150], [4010, 1320], [4050, 1500], [4085, 1635]];
const BOATHOUSE_TRAIL: Polygon = [[2300, 1740], [2300, 1830], [2300, 1920]];
const HAGRID_TRAIL: Polygon = [[2150, 1690], [2010, 1655], [1890, 1590], [1800, 1525], [1765, 1495]];
const PITCH_TRAIL: Polygon = [[2490, 1625], [2640, 1580], [2790, 1555], [2930, 1500], [2990, 1440]];
const WILLOW_TRAIL: Polygon = [[2440, 1470], [2540, 1330], [2660, 1225], [2770, 1150], [2820, 1125]];
const SECRET_PASSAGE: Polygon = [[2870, 1120], [3050, 1090], [3300, 1050], [3560, 990], [3730, 960], [3900, 890], [4150, 830], [4370, 790]];
const CROSSING: Polygon = [[4070, 1800], [3880, 1900], [3600, 2010], [3250, 2080], [2900, 2100], [2600, 2110], [2400, 2120]];

function lands(b: MapBuilder): void {
  b.land(HIGHLANDS, 'grass', { amp: 0 });
  b.paint(MOOR, 'tundra', { amp: 40, scale: 260 });
  b.paint(FOREST, 'jungle', { amp: 50, scale: 300 });
  b.paint(SNOW, 'snow', { amp: 90, scale: 230 });
  b.band(NORTH_RIDGE, 150, 'stone');
  b.lake(BLACK_LAKE, LAKE_EDGE);
  b.land(HEADLAND, 'stone', { amp: 28, scale: 200 });
  b.paint(MARSH, 'swamp', { amp: 30, scale: 200 });
  b.paint(PITCH, 'lawn', { amp: 4, scale: 50 });
}

function highlands(b: MapBuilder): void {
  b.scatter({ brush: 'mountains.gray', area: b.ridge(NORTH_RIDGE.slice(0, 5), 250, 40), gap: 0.9, peak: 0.25 });
  b.scatter({ brush: 'mountains.snowy', area: b.ridge(NORTH_RIDGE.slice(4), 250, 40), gap: 0.9, peak: 0.25 });
  b.scatter({ brush: 'crags.gray', area: b.ridge(NORTH_RIDGE, 420, 40), gap: 1.2, hole: 0.55 });
  b.scatter({ brush: 'hills.brown', area: b.ridge(NORTH_RIDGE, 560, 40), hole: 0.6 });
}

function forest(b: MapBuilder): void {
  b.scatter({ brush: 'forest.dark', area: FOREST, warp: 60, soft: 90, inset: 20, gap: 1, hole: 0.06, on: ['jungle'] });
  b.scatter({ brush: 'forest.dead', area: FOREST_HEART, warp: 50, soft: 80, hole: 0.5, on: ['jungle'] });
  b.scatter({ brush: 'veg.ferns', area: FOREST, hole: 0.6, gap: 1.6, on: ['jungle'] });
  b.scatter({ brush: 'veg.mushrooms', area: FOREST, hole: 0.75, gap: 1.8, on: ['jungle'] });
  b.scatter({ brush: 'swamp.mist', area: FOREST_HEART, hole: 0.8, on: ['jungle'] });

  /* Aragog's Lair: a cave in a thicket of briars and dead wood */
  const [x, y] = LAIR;
  b.site('cave.entrance', x, y, "Aragog's Lair", { size: 1.2, variant: 3, style: 'wild', labelSize: 32, dy: 20 });
  b.scatter({ brush: 'veg.thicket', area: oval(x, y, 260, 190), hole: 0.35, gap: 0.9, on: ['jungle'] });
  b.scatter({ brush: 'forest.dead', area: oval(x, y, 330, 250), hole: 0.4, on: ['jungle'] });
}

function moor(b: MapBuilder): void {
  b.scatter({ brush: 'hills.brown', area: MOOR, warp: 50, soft: 90, hole: 0.7, gap: 1.2, scale: [0.6, 0.85], on: ['tundra'] });
  b.scatter({ brush: 'veg.dry-grass', area: MOOR, hole: 0.3, gap: 1.1, on: ['tundra'] });
  b.scatter({ brush: 'veg.thicket', area: MOOR, hole: 0.75, gap: 1.4, on: ['tundra'] });
  b.scatter({ brush: 'rocks.boulders', area: MOOR, hole: 0.85, gap: 1.2, on: ['tundra'] });
}

function snow(b: MapBuilder): void {
  b.scatter({ brush: 'forest.snowy', area: SNOW, warp: 50, soft: 90, hole: 0.5, on: ['snow'] });
  b.scatter({ brush: 'hills.snowy', area: SNOW, warp: 50, soft: 90, hole: 0.7, on: ['snow'] });
}

function marsh(b: MapBuilder): void {
  b.scatter({ brush: 'swamp.marsh', area: MARSH, warp: 30, soft: 60, hole: 0.2, on: ['swamp'] });
  b.scatter({ brush: 'swamp.trees', area: MARSH, hole: 0.65, on: ['swamp'] });
  b.scatter({ brush: 'swamp.mist', area: MARSH, hole: 0.7, on: ['swamp'] });
}

function meadows(b: MapBuilder): void {
  b.scatter({ brush: 'forest.oak', area: GROUNDS, warp: 60, soft: 90, hole: 0.75, gap: 1.3, on: ['grass'] });
  b.scatter({ brush: 'forest.oak', area: SOUTH_WEST, warp: 60, soft: 90, hole: 0.65, gap: 1.35, on: ['grass'] });
  b.scatter({ brush: 'forest.pine', area: EAST_PINES, warp: 50, soft: 80, hole: 0.3, on: ['grass'] });
  b.scatter({ brush: 'hills.green', area: SOUTH_DOWNS, warp: 60, soft: 80, hole: 0.65, gap: 1.25, scale: [0.6, 0.9], on: ['grass'] });
  b.scatter({ brush: 'hills.green', area: [[3720, 1560], [4660, 1560], [4660, 1800], [3720, 1800]], hole: 0.7, gap: 1.2, scale: [0.6, 0.9], on: ['grass'] });
  b.scatter({ brush: 'hills.green', area: SOUTH_WEST, hole: 0.8, gap: 1.2, scale: [0.6, 0.9], on: ['grass'] });
  b.scatter({ brush: 'veg.bushes', area: HIGHLANDS, hole: 0.88, gap: 1.5, on: ['grass'] });
  b.scatter({ brush: 'veg.meadow', area: HIGHLANDS, hole: 0.6, gap: 1.4, on: ['grass'] });
  b.scatter({ brush: 'veg.flowers', area: HIGHLANDS, hole: 0.9, gap: 1.6, on: ['grass'] });
  b.scatter({ items: [{ asset: 'swamp.reeds' }], area: HIGHLANDS, spacing: 70, reach: 45, hole: 0.45, on: ['grass', 'swamp'] });
  b.scatter({ brush: 'rocks.boulders', area: HEADLAND, hole: 0.85, on: ['stone'] });
}

function castle(b: MapBuilder): void {
  const [cx, cy] = CASTLE;
  b.place('landmark.wizard-tower', cx + 20, cy - 150, { size: 1.25, variant: 0 });
  b.site('castle.dark', cx, cy, 'Hogwarts', { size: 1.6, style: 'city', labelSize: 52 });
  b.place('landmark.wizard-tower', cx - 210, cy - 90, { size: 1.05, variant: 0 });
  b.place('landmark.wizard-tower', cx + 225, cy - 110, { size: 0.95, variant: 0 });
  b.label('Astronomy Tower', cx - 215, cy - 300, { style: 'village', size: 26 });
  b.label('Owlery', cx + 235, cy - 275, { style: 'village', size: 26 });
  b.place('decor.birds', cx + 330, cy - 320, { size: 0.7, variant: 2, clear: 0 });

  /* The boathouse at the foot of the rock, where the boats cross to Hogsmeade Station */
  b.place('sea.pier', PIER[0], PIER[1], { size: 1, variant: 0, rotation: Math.PI / 2, clear: 0.5 });
  b.site('settlement.hamlet', PIER[0] + 70, PIER[1] - 60, 'Boathouse', { size: 0.45, variant: 4, style: 'village', labelSize: 24, dx: 60, dy: 6 });
}

function grounds(b: MapBuilder): void {
  /* Hagrid's hut at the edge of the forest, with its pumpkins */
  const [hx, hy] = HAGRID;
  b.site('settlement.hamlet', hx, hy, "Hagrid's Hut", { size: 0.6, variant: 1, style: 'village', labelSize: 26, dy: 4 });
  for (const [dx, dy, variant] of [[-70, 55, 0], [-5, 75, 2], [65, 60, 4], [110, 5, 3]] as const) {
    b.place('crop.pumpkin', hx + dx, hy + dy, { size: 0.5, variant, clear: 1 });
  }

  /* The Whomping Willow */
  b.site('swamp.willow', WILLOW[0], WILLOW[1], 'Whomping Willow', { size: 1.8, variant: 0, style: 'town', labelSize: 28, dy: 8 });

  /* The Quidditch pitch: stands all round, three hoops at each end */
  const [px, py] = PITCH_AT;
  const [rx, ry] = PITCH_RADII;
  for (const t of [-2.3, -1.57, -0.85, 0.85, 1.57, 2.3]) {
    const [sx, sy] = rim(px, py, rx + 42, ry + 38, PITCH_TILT, t);
    b.place('landmark.watchtower', sx, sy + 24, { size: 0.5, variant: 0 });
  }
  for (const t of [0, Math.PI]) {
    const [ex, ey] = rim(px, py, rx - 30, 0, PITCH_TILT, t);
    for (const lift of [-45, 0, 45]) b.place('landmark.obelisk', ex, ey + lift + 22, { size: 0.28, variant: 0 });
  }
  b.label('Quidditch Pitch', px, py + ry + 110, { style: 'town', size: 28 });

  /* The greenhouses: a row of vegetable patches among flowering bushes */
  for (const [gx, gy, variant] of [[2800, 1370, 1], [2800, 1445, 3], [2800, 1520, 5]] as const) b.place('crop.green', gx, gy, { size: 0.9, variant, clear: 1 });
  b.place('bush.flowering', 2870, 1400, { size: 0.9, variant: 1, clear: 1 });
  b.place('bush.flowering.purple', 2868, 1490, { size: 0.9, variant: 2, clear: 1 });
  b.label('Greenhouses', 2810, 1585, { style: 'village', size: 26 });
}

function hogsmeade(b: MapBuilder): void {
  const [x, y] = HOGSMEADE;
  b.site('settlement.town', x, y, 'Hogsmeade', { size: 0.95, variant: 1, labelSize: 42 });
  b.site('settlement.hamlet', x - 190, y + 150, null, { size: 0.55, variant: 3 });
  b.site('settlement.hamlet', x + 230, y + 190, null, { size: 0.5, variant: 2 });
  b.site('settlement.village', x + 150, y - 190, null, { size: 0.5, variant: 4 });
  b.place('landmark.signpost', x - 10, y + 300, { size: 0.55, variant: 0 });

  b.site('swamp.hut', SHACK[0], SHACK[1], 'Shrieking Shack', { size: 1, variant: 0, style: 'town', labelSize: 28, dy: 6 });
  b.scatter({ brush: 'forest.dead', area: oval(SHACK[0], SHACK[1], 190, 140), hole: 0.5, on: ['snow'] });

  b.site('settlement.hamlet', STATION[0], STATION[1], 'Hogsmeade Station', { size: 0.5, variant: 0, style: 'village', labelSize: 26, dy: 4 });
}

function lake(b: MapBuilder): void {
  b.scatter({ brush: 'sea.waves', area: BLACK_LAKE, where: 'sea', inset: 40, hole: 0.55 });
  b.scatter({ brush: 'sea.rocks', area: BLACK_LAKE, where: 'sea', reach: 160, inset: 40, hole: 0.8, gap: 1.3 });
  b.scatter({ brush: 'sea.kelp', area: MERPEOPLE, where: 'sea', inset: 60, hole: 0.3 });

  b.place('sea.kraken', 3450, 2330, { size: 0.85, variant: 2 });
  b.place('ship.galleon', 1520, 2330, { size: 1, variant: 3, rotation: -0.1 });

  for (const [x, y, flip] of [[3960, 1870, false], [3640, 1985, true], [3300, 2065, false], [2950, 2095, true], [2640, 2108, false]] as const) {
    b.place('boat.rowboat', x, y, { size: 1.1, variant: 0, flip, rotation: 0.15 });
  }
}

function waters(b: MapBuilder): void {
  b.path('river', [[3900, 380], [3800, 640], [3740, 900], [3700, 1150], [3640, 1380], [3590, 1560], [3570, 1730]], 20, { wiggle: 30 });
  b.path('river', [[1880, 560], [1930, 820], [1860, 1050], [1940, 1280], [1900, 1480], [1860, 1730]], 18, { wiggle: 26 });
  b.path('river', [[420, 360], [560, 800], [760, 1250], [930, 1550], [1060, 1840]], 18, { wiggle: 40 });
  b.path('river', [[4800, 2335], [4740, 2350], [4600, 2330], [4440, 2290], [4320, 2260]], 20, { wiggle: 14 });
  b.path('river', [[1420, 3200], [1400, 3120], [1430, 2960], [1400, 2830]], 16, { wiggle: 20 });
}

function ways(b: MapBuilder): void {
  b.path('road', CASTLE_ROAD, 9, { wiggle: 14 });
  b.path('road', VILLAGE_ROAD, 8, { wiggle: 10 });
  b.path('trail', BOATHOUSE_TRAIL, 5, { wiggle: 6, clear: 0.8 });
  b.path('trail', HAGRID_TRAIL, 5, { wiggle: 8, clear: 0.8 });
  b.path('trail', PITCH_TRAIL, 5, { wiggle: 10, clear: 0.8 });
  b.path('trail', WILLOW_TRAIL, 5, { wiggle: 10, clear: 0.8 });
  b.path('trail', SECRET_PASSAGE, 4, { wiggle: 14, clear: 0.8 });
  b.path('route', CROSSING, 8, { wiggle: 14, clear: 0 });
  b.path('border', RAILWAY, 5, { wiggle: 10, clear: 0.8 });

  b.place('landmark.bridge.wood', 1888, 1590, { size: 0.6, variant: 0, rotation: 0.56 });
  b.place('landmark.bridge.stone', 3585, 1598, { size: 0.7, variant: 0 });
  b.place('landmark.bridge.wood', 3727, 960, { size: 0.55, variant: 1, rotation: -0.2 });
  b.place('landmark.bridge.stone', 4600, 2320, { size: 1.25, variant: 0, rotation: 1.42 });
}

function decor(b: MapBuilder): void {
  for (const [x, y, size, variant] of [[1300, 2180, 0.9, 0], [3900, 2480, 1, 1]] as const) b.place('decor.cloud', x, y, { size, variant, clear: 0.5 });
  b.place('decor.compass.rose', 340, 2900, { size: 0.85, clear: 1 });
  b.place('decor.scale-bar', 3550, 3085, { size: 0.9, clear: 1 });
}

function names(b: MapBuilder): void {
  b.label('HOGWARTS', 2400, 150, { style: 'title', size: 100 });
  b.label('School of Witchcraft and Wizardry', 2400, 245, { style: 'region', size: 38, spacing: 0.12, clear: 1 });
  b.label('The Highlands', 1000, 330, { style: 'mountain', size: 44, spacing: 0.3, clear: 1 });
  b.label('Forbidden Forest', 1100, 1000, { style: 'wild', size: 58 });
  b.label('Black Lake', 2950, 2420, { style: 'sea', size: 62, spacing: 0.25 });
  b.label('Merpeople Village', 2600, 2745, { style: 'sea', size: 26, clear: 1 });
  b.label('Durmstrang Ship', 1520, 2440, { style: 'village', size: 22 });
  b.label("First-Years' Crossing", 3250, 2150, { style: 'sea', size: 24, clear: 1 });
  b.label('Secret Passage', 3380, 1000, { style: 'village', size: 22, rotation: -0.2 });
  b.label('Hogwarts Express', 4565, 2690, { style: 'village', size: 26, rotation: -1.5 });
  b.label("To King's Cross", 4330, 3130, { style: 'village', size: 26, rotation: -0.6 });
}

export function buildHogwarts(): BuildResult {
  const b = new MapBuilder({
    id: 'hogwarts-grounds',
    name: 'Hogwarts',
    width: WIDTH,
    height: HEIGHT,
    themeId: 'parchment',
    frameId: 'ornate',
    seed: 0x486f6777,
    unit: 1.4,
  });

  lands(b);
  castle(b);
  grounds(b);
  hogsmeade(b);
  waters(b);
  ways(b);
  lake(b);
  decor(b);
  names(b);
  highlands(b);
  forest(b);
  moor(b);
  snow(b);
  marsh(b);
  meadows(b);
  return b.build();
}
