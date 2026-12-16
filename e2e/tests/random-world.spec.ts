import type { Page } from '@playwright/test';
import { expect, test } from '../support/fixtures';
import type { Editor } from '../support/editor';
import type { Library, StoredMap } from '../support/library';

/** The picture of the preview as text, so that two pictures can be told apart. */
const pictureOf = (page: Page) => page.getByTestId('random-preview').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

/** A stored world without what the library adds to it: its id and the times. */
function content(map: StoredMap): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...map };
  delete copy.id;
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy;
}

/** Makes a small world through the dialog and returns it as the library stored it. */
async function makeWorld(page: Page, editor: Editor, library: Library, options: { seed: number; name: string }): Promise<StoredMap> {
  await page.goto('/#/');
  await page.getByTestId('random-world').click();
  await page.getByTestId('random-preset-region').click();
  await page.getByTestId('random-kind-islands').click();
  await page.getByTestId('random-name').fill(options.name);
  await page.getByTestId('random-seed').fill(String(options.seed));
  await page.getByTestId('random-create').click();
  const id = await editor.untilOpen();
  return library.saved(id, (map) => map.symbols.length > 0);
}

test('shows a preview, rolls the dice and makes a random world you can open', async ({ page, editor, library }) => {
  await page.goto('/#/');
  await page.getByTestId('random-world').click();
  await expect(page.getByTestId('random-world-dialog')).toBeVisible();

  // The canvas sizes on offer are the presets that can be made quickly: the huge ones are left out.
  await expect(page.getByTestId('random-preset-continent')).toBeVisible();
  await expect(page.getByTestId('random-preset-huge')).toHaveCount(0);

  const seed = page.getByTestId('random-seed');
  const preview = page.getByTestId('random-preview');
  await seed.fill('1');
  await expect(preview).toHaveAttribute('data-seed', '1');
  const first = await pictureOf(page);
  await seed.fill('2');
  await expect(preview).toHaveAttribute('data-seed', '2');
  expect(await pictureOf(page)).not.toBe(first);

  // Another kind of world and another style change the picture as well.
  const continent = await pictureOf(page);
  await page.getByTestId('random-kind-archipelago').click();
  await expect.poll(() => pictureOf(page)).not.toBe(continent);
  const flat = await pictureOf(page);
  await page.getByTestId('random-theme-parchment').click();
  await expect.poll(() => pictureOf(page)).not.toBe(flat);

  await page.getByTestId('random-roll').click();
  await expect(seed).not.toHaveValue('2');

  const name = `E2E Random ${Date.now().toString(36)}`;
  await page.getByTestId('random-preset-region').click();
  await page.getByTestId('random-kind-continent').click();
  await page.getByTestId('random-name').fill(name);
  await seed.fill('7');
  await page.getByTestId('random-create').click();

  const id = await editor.untilOpen();
  await expect(page.getByTestId('map-name')).toHaveValue(name);
  const stored = await library.saved(id, (map) => map.symbols.length > 0);
  expect(stored).toMatchObject({ name, width: 2400, height: 1600, themeId: 'parchment' });
  expect(stored.symbols.length).toBeGreaterThan(300);
  expect(stored.labels.length).toBeGreaterThan(20);
  expect(stored.paths.length).toBeGreaterThan(0);
  expect(stored.terrain.ids).toContain('grass');
  expect(await editor.things()).toBe(stored.symbols.length + stored.labels.length + stored.paths.length);
  expect(await editor.size()).toEqual({ width: 2400, height: 1600 });
});

test('makes the same world twice from the same seed and another from another', async ({ page, editor, library }) => {
  const first = await makeWorld(page, editor, library, { seed: 4242, name: 'Twin' });
  const second = await makeWorld(page, editor, library, { seed: 4242, name: 'Twin' });
  const other = await makeWorld(page, editor, library, { seed: 4243, name: 'Twin' });

  expect(second.id).not.toBe(first.id);
  expect(content(second)).toEqual(content(first));
  expect(other.symbols).not.toEqual(first.symbols);
});

test('makes up a name when none is given', async ({ page, editor, library }) => {
  await page.goto('/#/');
  await page.getByTestId('random-world').click();
  await page.getByTestId('random-preset-region').click();
  await page.getByTestId('random-seed').fill('99');
  await page.getByTestId('random-seed').press('Enter');

  const id = await editor.untilOpen();
  const stored = await library.saved(id);
  expect(stored.name.trim().length).toBeGreaterThan(2);
  expect(stored.name).not.toBe('Untitled World');
});
