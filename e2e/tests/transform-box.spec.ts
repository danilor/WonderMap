import type { Page } from '@playwright/test';
import type { Editor, Spot } from '../support/editor';
import { zigzag } from '../support/editor';
import { expect, test } from '../support/fixtures';
import type { Library, StoredMap } from '../support/library';

const unique = (label: string) => `E2E ${label} ${Date.now().toString(36)}`;

interface Pixel {
  x: number;
  y: number;
}

/** The river runs corner to corner, and everything else stands inside it, so the box around the selection is the box around the river. */
const RIVER_FROM: Spot = [0.34, 0.34];
const RIVER_TO: Spot = [0.66, 0.66];
/** Where the box handle is searched for around the spot it should be at, in px; the box sits a little outside the river's own line. */
const SEARCH_REACH = 34;
const ROTATE_STEM_PX = 26;

/**
 * A river, a castle, a town and a name: one of each kind of thing, and a box around them all once they are selected.
 * A crowd adds a forest that stays within the river's box, so the box is still found where the river says it is.
 */
async function buildScene(page: Page, editor: Editor, library: Library, { crowd = false } = {}): Promise<{ id: string; saved: StoredMap; things: number }> {
  const id = await editor.createWorld({ name: unique('Box'), preset: 'region' });
  await editor.draw('river', [RIVER_FROM, [0.42, 0.42], [0.5, 0.5], [0.58, 0.58], RIVER_TO]);
  await editor.stamp('settlements', 'castle.keep', [0.5, 0.5]);
  await editor.stamp('settlements', 'settlement.town', [0.42, 0.58]);
  await editor.label('town', 'Rookhold', [0.58, 0.42]);
  if (crowd) {
    // Forests only grow on land.
    await editor.paintTerrain('grass', zigzag([0.42, 0.58], [0.42, 0.58], 6));
    await editor.scatter('forests', 'forest.oak', zigzag([0.45, 0.55], [0.45, 0.55], 4));
  }
  const things = await editor.things();
  if (!crowd) expect(things).toBe(4);

  await editor.tool('select');
  await page.keyboard.press('Control+a');
  await expect(page.getByTestId('inspector').locator('.inspector-head h3')).toHaveText(`${things} items selected`);
  const saved = await library.saved(id, (m) => m.symbols.length + m.labels.length + m.paths.length === things);
  return { id, saved, things };
}

/**
 * Where the corners and the turning handle of the selection box are on screen. The screen is worked out from where the river was
 * drawn (`drawn`); the box from the river as it is now (`current`), which is the same river after it has been scaled or turned.
 */
async function boxOnScreen(page: Page, drawn: StoredMap, current = drawn) {
  const view = await page.getByTestId('map-view').boundingBox();
  if (!view) throw new Error('The map view is not visible');
  const pixel = ([fx, fy]: Spot): Pixel => ({ x: view.x + view.width * fx, y: view.y + view.height * fy });
  const drawnPoints = drawn.paths[0]!.points as Array<[number, number]>;
  const first = drawnPoints[0]!;
  const last = drawnPoints.at(-1)!;
  const start = pixel(RIVER_FROM);
  const end = pixel(RIVER_TO);
  const perMapPx = (end.x - start.x) / (last[0] - first[0]);
  const at = (x: number, y: number): Pixel => ({ x: start.x + (x - first[0]) * perMapPx, y: start.y + (y - first[1]) * perMapPx });

  const points = current.paths[0]!.points as Array<[number, number]>;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const middle = at((x0 + x1) / 2, (y0 + y1) / 2);
  const top = at((x0 + x1) / 2, y0);
  return { southEast: at(x1, y1), rotate: { x: top.x, y: top.y - ROTATE_STEM_PX }, middle };
}

/** The spot near `expected` where the pointer shows `cursor`: handles of the box have their own cursors. */
async function findHandle(page: Page, expected: Pixel, cursor: string): Promise<Pixel> {
  const step = 5;
  const spots: Pixel[] = [];
  for (let dy = -SEARCH_REACH; dy <= SEARCH_REACH; dy += step) {
    for (let dx = -SEARCH_REACH; dx <= SEARCH_REACH; dx += step) spots.push({ x: expected.x + dx, y: expected.y + dy });
  }
  spots.sort((a, b) => Math.hypot(a.x - expected.x, a.y - expected.y) - Math.hypot(b.x - expected.x, b.y - expected.y));
  for (const spot of spots) {
    await page.mouse.move(spot.x, spot.y);
    // The cursor is set on the next frame after the pointer moved.
    const seen = await page.evaluate(
      ([x, y]) => new Promise<string>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(getComputedStyle(document.elementFromPoint(x!, y!)!).cursor)))),
      [spot.x, spot.y],
    );
    if (seen === cursor) return spot;
  }
  throw new Error(`The pointer shows no "${cursor}" cursor within ${SEARCH_REACH}px of ${Math.round(expected.x)},${Math.round(expected.y)}`);
}

async function dragTo(page: Page, from: Pixel, to: Pixel): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

const lengthOf = (points: number[][]) => Math.hypot(points.at(-1)![0]! - points[0]![0]!, points.at(-1)![1]! - points[0]![1]!);
const directionOf = (points: number[][]) => Math.atan2(points.at(-1)![1]! - points[0]![1]!, points.at(-1)![0]! - points[0]![0]!);
const idsOf = (map: StoredMap) => [...map.symbols, ...map.labels, ...map.paths].map((item) => item.id).sort();

test('dragging a corner of the box around the selection scales every kind of thing together', async ({ page, editor, library }) => {
  const { id, saved: before, things } = await buildScene(page, editor, library);
  const { southEast } = await boxOnScreen(page, before);

  const corner = await findHandle(page, southEast, 'nwse-resize');
  await dragTo(page, corner, { x: corner.x + 90, y: corner.y + 60 });

  const after = await library.saved(id, (m) => m.symbols[0]!.scale !== before.symbols[0]!.scale);
  expect(idsOf(after), 'scaling neither loses nor adds things').toEqual(idsOf(before));
  expect(await editor.things()).toBe(things);

  const grew = lengthOf(after.paths[0]!.points) / lengthOf(before.paths[0]!.points);
  expect(grew, 'dragging the corner outwards enlarges the group').toBeGreaterThan(1.15);
  for (const symbol of before.symbols) {
    const now = after.symbols.find((s) => s.id === symbol.id)!;
    expect(now.scale / symbol.scale, `the ${symbol.asset} grows with the group`).toBeCloseTo(grew, 1);
  }
  expect(after.labels[0]!.size / before.labels[0]!.size, 'a name grows with the group').toBeCloseTo(grew, 1);
  const [castleBefore, townBefore] = before.symbols;
  const castle = after.symbols.find((s) => s.id === castleBefore!.id)!;
  const town = after.symbols.find((s) => s.id === townBefore!.id)!;
  expect(Math.hypot(castle.x - town.x, castle.y - town.y) / Math.hypot(castleBefore!.x - townBefore!.x, castleBefore!.y - townBefore!.y)).toBeCloseTo(grew, 1);

  await page.keyboard.press('Control+z');
  const undone = await library.saved(id, (m) => m.symbols[0]!.scale === before.symbols[0]!.scale);
  expect(undone.symbols).toEqual(before.symbols);
  expect(undone.paths[0]!.points).toEqual(before.paths[0]!.points);
  expect(undone.labels).toEqual(before.labels);
});

test('scaling and turning a crowd of things neither loses nor adds one', async ({ page, editor, library }) => {
  const { id, saved: before, things } = await buildScene(page, editor, library, { crowd: true });
  expect(before.symbols.length, 'the forest is a crowd of symbols').toBeGreaterThan(20);

  const { southEast } = await boxOnScreen(page, before);
  const corner = await findHandle(page, southEast, 'nwse-resize');
  await dragTo(page, corner, { x: corner.x + 80, y: corner.y + 50 });
  const scaled = await library.saved(id, (m) => m.symbols[0]!.scale !== before.symbols[0]!.scale);
  expect(idsOf(scaled)).toEqual(idsOf(before));
  expect(await editor.things()).toBe(things);
  const grew = lengthOf(scaled.paths[0]!.points) / lengthOf(before.paths[0]!.points);
  expect(grew).toBeGreaterThan(1.1);
  for (const symbol of before.symbols) {
    expect(scaled.symbols.find((s) => s.id === symbol.id)!.scale / symbol.scale).toBeCloseTo(grew, 1);
  }

  // The box has grown away from its north-west corner, so the handle to turn it by is somewhere new.
  const { rotate } = await boxOnScreen(page, before, scaled);
  const handle = await findHandle(page, rotate, 'grab');
  await dragTo(page, handle, { x: handle.x + 120, y: handle.y + 40 });
  const turned = await library.saved(id, (m) => m.paths[0]!.points[0]![0] !== scaled.paths[0]!.points[0]![0]);
  expect(idsOf(turned)).toEqual(idsOf(before));
  expect(await editor.things()).toBe(things);
});

test('the round handle turns the selection about the middle of its box', async ({ page, editor, library }) => {
  const { id, saved: before, things } = await buildScene(page, editor, library);
  const { rotate, middle } = await boxOnScreen(page, before);

  const handle = await findHandle(page, rotate, 'grab');
  const turn = (40 * Math.PI) / 180;
  const [dx, dy] = [handle.x - middle.x, handle.y - middle.y];
  await dragTo(page, handle, { x: middle.x + dx * Math.cos(turn) - dy * Math.sin(turn), y: middle.y + dx * Math.sin(turn) + dy * Math.cos(turn) });

  const after = await library.saved(id, (m) => m.paths[0]!.points[0]![0] !== before.paths[0]!.points[0]![0]);
  expect(idsOf(after), 'turning neither loses nor adds things').toEqual(idsOf(before));
  expect(await editor.things()).toBe(things);

  const turned = directionOf(after.paths[0]!.points) - directionOf(before.paths[0]!.points);
  expect(turned, 'the river turns by the angle the handle was dragged through').toBeCloseTo(turn, 1);
  expect(lengthOf(after.paths[0]!.points) / lengthOf(before.paths[0]!.points), 'turning does not change sizes').toBeCloseTo(1, 2);
  expect(after.labels[0]!.rotation, 'a name that stands on its own turns with the group').toBeCloseTo(turn, 1);
  for (const symbol of before.symbols) {
    const now = after.symbols.find((s) => s.id === symbol.id)!;
    expect(now.scale).toBe(symbol.scale);
  }

  await page.keyboard.press('Control+z');
  const undone = await library.saved(id, (m) => m.paths[0]!.points[0]![0] === before.paths[0]!.points[0]![0]);
  expect(undone.labels).toEqual(before.labels);
  expect(undone.symbols).toEqual(before.symbols);
});
