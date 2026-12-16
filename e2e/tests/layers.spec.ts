import type { Locator, Page } from '@playwright/test';
import type { Editor } from '../support/editor';
import { zigzag } from '../support/editor';
import { expect, test } from '../support/fixtures';

const unique = (label: string) => `E2E ${label} ${Date.now().toString(36)}`;

/** A small island with a castle on it and a name above it. */
async function drawCastleIsland(editor: Editor): Promise<void> {
  await editor.paintTerrain('grass', zigzag([0.36, 0.64], [0.4, 0.6], 6));
  await editor.stamp('settlements', 'castle.keep', [0.5, 0.5]);
  await editor.label('town', 'Rookhold', [0.5, 0.4]);
  await expect.poll(() => editor.things()).toBe(2);
}

const layer = (page: Page, id: string) => page.getByTestId(`layer-${id}`);

/** Selects everything that can be picked and returns the title of the Inspector card, which is hidden when nothing could be picked. */
async function pickAll(page: Page): Promise<Locator> {
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+a');
  return page.getByTestId('inspector').locator('.inspector-head h3');
}

test('a hidden or locked layer puts its things out of reach', async ({ page, editor }) => {
  await editor.createWorld({ name: unique('Reach'), preset: 'region' });
  await drawCastleIsland(editor);
  await editor.tool('select');

  await page.keyboard.press('l');
  await expect(page.getByTestId('layers-panel')).toBeVisible();
  await expect(await pickAll(page)).toHaveText('2 items selected');

  await page.getByTestId('layer-visible-landmarks').click();
  await expect(layer(page, 'landmarks')).toHaveAttribute('data-visible', 'false');
  await expect(await pickAll(page), 'the hidden castle cannot be picked').toHaveText('Label');

  await page.getByTestId('layer-lock-labels').click();
  await expect(layer(page, 'labels')).toHaveAttribute('data-locked', 'true');
  await expect(await pickAll(page), 'with the castle hidden and the name locked nothing is left to pick').toBeHidden();

  await page.getByTestId('layer-visible-landmarks').click();
  await expect(await pickAll(page), 'a locked layer cannot be picked either').toHaveText('Castle');

  await page.getByTestId('layer-lock-labels').click();
  await expect(await pickAll(page)).toHaveText('2 items selected');
  expect(await editor.things(), 'the layers only decide what shows and what can be changed').toBe(2);
});

test('a tool says why it does nothing on a locked layer', async ({ page, editor }) => {
  await editor.createWorld({ name: unique('Locked') });
  await page.keyboard.press('l');
  await page.getByTestId('layer-lock-labels').click();

  await editor.tool('label');
  const notice = page.getByTestId('layer-notice');
  await expect(notice).toHaveAttribute('data-reason', 'locked');
  await expect(notice).toContainText('“Names” layer is locked');
  await editor.click([0.5, 0.5]);
  await expect(page.locator('input.label-editor')).toHaveCount(0);
  expect(await editor.things()).toBe(0);

  await page.getByTestId('layer-visible-labels').click();
  await expect(notice).toHaveAttribute('data-reason', 'hidden');
  await page.getByTestId('layer-visible-labels').click();
  await page.getByTestId('layer-lock-labels').click();
  await expect(notice).toBeHidden();
  await editor.label('town', 'Free again', [0.5, 0.5]);
  expect(await editor.things()).toBe(1);

  await editor.tool('symbol');
  await expect(notice).toBeHidden();
  await page.getByTestId('layer-visible-landmarks').click();
  await page.getByTestId('category-settlements').click();
  await page.getByTestId('symbol-castle.keep').click();
  await expect(notice).toHaveAttribute('data-reason', 'hidden');
  await expect(notice).toContainText('“Landmarks” layer is hidden');
});

test('fades layers, saves the choices with the map and keeps them after a reload', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Fade'), preset: 'region' });
  await drawCastleIsland(editor);
  await expect(page.getByTestId('open-layers')).not.toHaveClass(/has-layers/);

  await page.getByTestId('open-layers').click();
  await page.getByTestId('layer-opacity-terrain').fill('50');
  await expect(layer(page, 'terrain').getByText('50%')).toBeVisible();
  await page.getByTestId('layer-visible-air').click();
  await page.getByTestId('layer-lock-landmarks').click();
  await expect(page.getByTestId('open-layers')).toHaveClass(/has-layers/);

  const map = await library.saved(id, (m) => Object.keys(m.layers ?? {}).length === 3);
  expect(map.layers).toEqual({
    terrain: { visible: true, locked: false, opacity: 0.5 },
    air: { visible: false, locked: false, opacity: 1 },
    landmarks: { visible: true, locked: true, opacity: 1 },
  });
  await editor.untilSaved();

  await page.reload();
  await editor.untilOpen();
  await expect(page.getByTestId('open-layers')).toHaveClass(/has-layers/);
  await page.keyboard.press('l');
  await expect(layer(page, 'terrain').getByText('50%')).toBeVisible();
  await expect(layer(page, 'air')).toHaveAttribute('data-visible', 'false');
  await expect(layer(page, 'landmarks')).toHaveAttribute('data-locked', 'true');
  await expect(layer(page, 'objects')).toHaveAttribute('data-visible', 'true');

  await page.getByTestId('layers-close').click();
  await expect(page.getByTestId('layers-panel')).toBeHidden();
});

test('undo takes a layer change back and Reset brings every layer back to normal', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Reset') });
  await page.keyboard.press('l');
  await expect(page.getByTestId('layers-reset')).toBeDisabled();

  await page.getByTestId('layer-visible-air').click();
  await expect(layer(page, 'air')).toHaveAttribute('data-visible', 'false');
  await page.keyboard.press('Control+z');
  await expect(layer(page, 'air')).toHaveAttribute('data-visible', 'true');
  await expect(page.getByTestId('layers-reset')).toBeDisabled();
  await page.keyboard.press('Control+y');
  await expect(layer(page, 'air')).toHaveAttribute('data-visible', 'false');

  await page.getByTestId('layer-visible-objects').click();
  await page.getByTestId('layer-lock-paths').click();
  await page.getByTestId('layer-opacity-terrain').fill('25');
  await library.saved(id, (m) => Object.keys(m.layers ?? {}).length === 4);

  await page.getByTestId('layers-reset').click();
  for (const name of ['air', 'objects', 'paths', 'terrain']) {
    await expect(layer(page, name)).toHaveAttribute('data-visible', 'true');
    await expect(layer(page, name)).toHaveAttribute('data-locked', 'false');
  }
  await expect(page.getByTestId('open-layers')).not.toHaveClass(/has-layers/);
  await library.saved(id, (m) => m.layers === undefined);

  await page.keyboard.press('Control+z');
  await expect(layer(page, 'air')).toHaveAttribute('data-visible', 'false');
  await expect(layer(page, 'paths')).toHaveAttribute('data-locked', 'true');
});
