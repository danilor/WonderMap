import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from '../support/fixtures';
import { zigzag } from '../support/editor';
import { pngSize } from '../support/png';

const unique = (label: string) => `E2E ${label} ${Date.now().toString(36)}`;

// Wide rows of a wide brush, so the land is a clearly visible share of even the smallest zoom.
const island = zigzag([0.3, 0.7], [0.3, 0.7], 10);

/** The terrain of a very large map is painted in the background; this shows how much of the canvas differs from `remember`. */
const PICTURE = { width: 160, height: 100, threshold: 60 };

function look(page: Page, mode: 'remember' | 'compare'): Promise<number> {
  return page.getByTestId('map-canvas').evaluate(
    (canvas: HTMLCanvasElement, { mode, width, height, threshold }) => {
      const probe = document.createElement('canvas');
      probe.width = width;
      probe.height = height;
      const ctx = probe.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(canvas, 0, 0, width, height);
      const now = ctx.getImageData(0, 0, width, height).data;
      const store = window as unknown as { remembered?: Uint8ClampedArray };
      if (mode === 'remember' || !store.remembered) {
        store.remembered = now;
        return 0;
      }
      let changed = 0;
      for (let i = 0; i < now.length; i += 4) {
        const diff = Math.abs(now[i]! - store.remembered[i]!) + Math.abs(now[i + 1]! - store.remembered[i + 1]!) + Math.abs(now[i + 2]! - store.remembered[i + 2]!);
        if (diff > threshold) changed++;
      }
      return changed / (width * height);
    },
    { mode, ...PICTURE },
  );
}

/**
 * Remembers the picture of the bare map once it has stopped changing. The terrain is painted from the middle outwards for a
 * second or more after the map opens; a picture remembered earlier would be a half-painted one, and the frames are quick
 * enough for the test to get there first.
 */
async function rememberSettled(page: Page): Promise<void> {
  let still = 0;
  await look(page, 'remember');
  await expect
    .poll(
      async () => {
        still = (await look(page, 'compare')) === 0 ? still + 1 : 0;
        await look(page, 'remember');
        return still;
      },
      { message: 'the first picture of the map should settle', timeout: 30_000, intervals: [100] },
    )
    .toBeGreaterThanOrEqual(5);
}

test('a map above the old 40 megapixel limit opens, paints, zooms, undoes and saves', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Giant'), preset: 'giant' });
  expect(await editor.size()).toEqual({ width: 12000, height: 8000 });

  const readout = page.getByTestId('zoom-readout');
  await page.getByTestId('zoom-fit').click();
  const whole = await readout.innerText();
  await rememberSettled(page);

  await editor.paintTerrain('grass', island);
  await page.mouse.move(2, 2);
  await expect.poll(() => look(page, 'compare'), { message: 'the painted land should show up on the canvas', timeout: 30_000 }).toBeGreaterThan(0.01);
  await editor.untilSaved();
  const saved = await library.saved(id, (m) => m.terrain.ids.includes('grass'));
  expect(saved).toMatchObject({ width: 12000, height: 8000 });

  for (let i = 0; i < 8; i++) await page.getByTestId('zoom-in').click();
  await expect(readout).not.toHaveText(whole);
  await page.getByTestId('zoom-fit').click();
  await expect(readout).toHaveText(whole);
  await expect.poll(() => look(page, 'compare'), { message: 'the land should be painted again after zooming back out', timeout: 30_000 }).toBeGreaterThan(0.01);

  await page.keyboard.press('Control+z');
  await expect.poll(() => look(page, 'compare'), { message: 'undo should take the land away again', timeout: 30_000 }).toBeLessThan(0.002);
  await editor.untilSaved();
});

test('the biggest map the limits allow can be created, painted and saved', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Biggest'), size: { width: 16000, height: 10000 } });
  expect(await editor.size()).toEqual({ width: 16000, height: 10000 });

  await page.getByTestId('zoom-fit').click();
  await rememberSettled(page);
  await editor.paintTerrain('stone', island);
  await page.mouse.move(2, 2);
  await expect.poll(() => look(page, 'compare'), { timeout: 30_000 }).toBeGreaterThan(0.01);

  const saved = await library.saved(id, (m) => m.terrain.ids.includes('stone'));
  expect(saved).toMatchObject({ width: 16000, height: 10000 });
});

test('a map that is too big is refused by the new world dialog', async ({ page }) => {
  await page.goto('/#/');
  await page.getByTestId('new-world').click();
  await page.getByTestId('preset-custom').click();
  await page.getByTestId('custom-width').fill('16000');
  await page.getByTestId('custom-height').fill('10001');
  await expect(page.getByTestId('new-create')).toBeDisabled();
  await expect(page.getByTestId('new-world-dialog')).toContainText('too big');

  await page.getByTestId('custom-width').fill('16001');
  await page.getByTestId('custom-height').fill('1000');
  await expect(page.getByTestId('new-create')).toBeDisabled();
  await expect(page.getByTestId('new-world-dialog')).toContainText('at most 16000');
});

test('a large map exports at a scale that keeps the picture within the megapixel cap', async ({ page, editor }) => {
  await editor.createWorld({ name: unique('Big export'), preset: 'giant' });
  await editor.paintTerrain('grass', island);

  await page.getByTestId('open-export').click();
  await expect(page.getByTestId('export-scale-1')).toBeDisabled();
  await expect(page.getByTestId('export-scale-0.5')).toBeEnabled();
  await page.getByTestId('export-scale-0.25').click();
  const download = page.waitForEvent('download');
  await page.getByTestId('export-run').click();
  const file = await download;

  expect(file.suggestedFilename()).toMatch(/\.png$/);
  expect(pngSize(readFileSync(await file.path()))).toEqual({ width: 3000, height: 2000 });
});
