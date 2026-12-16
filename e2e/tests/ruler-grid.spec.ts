import { expect, test } from '../support/fixtures';

const unique = (label: string) => `E2E ${label} ${Date.now().toString(36)}`;

/** Every number in a text such as "57.6 miles" or "9.6 cells · 1,085 px". */
const numbersIn = (text: string): number[] => [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replaceAll(',', '')));

test('a hex grid with its scale is saved with the map', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Hexes'), preset: 'region' });
  await page.getByTestId('open-settings').click();
  await page.getByTestId('setting-grid').click();
  await page.getByRole('group', { name: 'Grid cells' }).getByRole('button', { name: 'Hex, pointed top' }).click();
  await page.getByTestId('setting-grid-scale').fill('6');
  await page.getByTestId('setting-grid-unit').fill('miles');
  await page.getByTestId('settings-dialog').getByRole('button', { name: 'Done' }).click();

  const map = await library.saved(id, (m) => m.settings.gridKind === 'hex-pointy' && m.settings.gridScale === 6);
  expect(map.settings).toMatchObject({ grid: true, gridKind: 'hex-pointy', gridSize: 100, gridScale: 6, gridUnit: 'miles' });

  await page.reload();
  await editor.untilOpen();
  await page.getByTestId('open-settings').click();
  await expect(page.getByRole('group', { name: 'Grid cells' }).getByRole('button', { name: 'Hex, pointed top' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('setting-grid-scale')).toHaveValue('6');
  await expect(page.getByTestId('setting-grid-unit')).toHaveValue('miles');
});

test('the ruler tells a distance in the unit of the scale, and the line stays out of the map', async ({ page, editor }) => {
  await editor.createWorld({ name: unique('Ruler'), preset: 'region' });
  await page.getByTestId('open-settings').click();
  await page.getByTestId('setting-grid-scale').fill('6');
  await page.getByTestId('setting-grid-unit').fill('miles');
  await page.getByTestId('settings-dialog').getByRole('button', { name: 'Done' }).click();
  await expect(page.getByTestId('settings-dialog')).toBeHidden();

  await page.keyboard.press('r');
  await expect(page.getByTestId('ruler-scale')).toHaveText('One cell is 6 miles (100 px).');
  await editor.click([0.3, 0.5]);
  await editor.click([0.5, 0.5]);
  await editor.doubleClick([0.5, 0.7]);

  const total = page.getByTestId('ruler-total');
  await expect(total).toContainText('miles');
  await expect(page.getByTestId('ruler-legs').locator('li')).toHaveCount(2);
  const [miles] = numbersIn(await total.innerText());
  const [cells, px] = numbersIn(await page.getByTestId('ruler-detail').innerText());
  expect(cells, 'a cell is 100 px wide').toBeCloseTo(px! / 100, 1);
  expect(miles, 'a cell stands for 6 miles').toBeCloseTo(cells! * 6, 0);

  await page.getByTestId('open-settings').click();
  await page.getByTestId('setting-grid-scale').fill('12');
  await page.getByTestId('settings-dialog').getByRole('button', { name: 'Done' }).click();
  await expect(page.getByTestId('settings-dialog')).toBeHidden();
  await expect.poll(async () => numbersIn(await total.innerText())[0]).toBeCloseTo(miles! * 2, 0);

  expect(await editor.things(), 'measuring adds nothing to the map').toBe(0);
});

test('the ruler takes a corner back, clears the line and starts a new one after it is finished', async ({ page, editor }) => {
  await editor.createWorld({ name: unique('Corners') });
  await page.getByTestId('tool-ruler').click();
  const total = page.getByTestId('ruler-total');
  const legs = page.getByTestId('ruler-legs').locator('li');

  await editor.click([0.3, 0.4]);
  await expect(total, 'one corner is not a distance yet').toBeHidden();
  await editor.click([0.5, 0.4]);
  await editor.click([0.5, 0.6]);
  await expect(legs).toHaveCount(2);

  await page.keyboard.press('Backspace');
  await expect(total).toBeVisible();
  await expect(legs).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(total).toBeHidden();

  await editor.click([0.3, 0.4]);
  await editor.click([0.6, 0.4]);
  await page.keyboard.press('Enter');
  await expect(total).toBeVisible();
  await editor.click([0.3, 0.7]);
  await expect(total, 'after a finished line the next click begins another one').toBeHidden();

  await editor.click([0.5, 0.7]);
  await page.getByTestId('ruler-clear').click();
  await expect(total).toBeHidden();
  await expect(page.getByTestId('undo')).toBeDisabled();
});
