import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Locator } from '@playwright/test';
import { expect, test } from '../support/fixtures';

// The page is STORY.md, so what it has to show is read from the file: editing the story must not break this spec.
const STORY = readFileSync(fileURLToPath(new URL('../../STORY.md', import.meta.url)), 'utf8');
const TITLE = /^# (.+?)\s*$/m.exec(STORY)?.[1] ?? '';
const PARTS = [...STORY.matchAll(/^## (?:[IVXLCDM]+\.\s+)?(.+?)\s*$/gm)].map((match) => match[1]);
const PICTURES = [...STORY.matchAll(/^!\[[^\]]*\]\(/gm)].length;

test('opens the Legend from the title screen, shows all of STORY.md and goes back', async ({ page }) => {
  expect(TITLE, 'STORY.md should have a title').not.toBe('');
  expect(PARTS.length, 'STORY.md should have parts').toBeGreaterThan(1);

  await page.goto('/#/');
  await page.getByTestId('story-link').click();
  await expect(page).toHaveURL(/#\/story$/);

  const story = page.getByTestId('story');
  await expect(story).toBeVisible();
  await expect(story.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(page).toHaveTitle(`${TITLE} · WonderMap`);

  const parts = story.getByTestId('story-part');
  await expect(parts).toHaveCount(PARTS.length);
  for (const [i, title] of PARTS.entries()) await expect(parts.nth(i).getByRole('heading', { level: 2 })).toContainText(title);
  await expect(story.getByTestId('story-figure')).toHaveCount(PICTURES);

  await story.getByTestId('story-back').click();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(story).toHaveCount(0);
  await expect(page).toHaveTitle('WonderMap');
});

test('opens straight at the Legend when the address names it', async ({ page }) => {
  await page.goto('/#/story');
  await expect(page.getByTestId('story')).toBeVisible();
  await expect(page.getByTestId('home')).toHaveCount(0);
  await expect(page.getByTestId('story-part')).toHaveCount(PARTS.length);
});

test('loads every picture of the Legend as the reader scrolls to it, without the page jumping', async ({ page }) => {
  await page.goto('/#/story');
  const story = page.getByTestId('story');
  const pictures = story.getByTestId('story-figure').locator('img');
  await expect(pictures).toHaveCount(PICTURES);
  await page.evaluate(() => document.fonts.ready);
  const pageHeight = () => story.evaluate((element) => element.scrollHeight);
  const before = await pageHeight();

  for (let i = 0; i < PICTURES; i++) {
    const picture = pictures.nth(i);
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { message: `picture ${i + 1} should load` })
      .toBe(true);
    // The size the build read from the file is the size the browser finds in it.
    const { width, height, naturalWidth, naturalHeight } = await picture.evaluate((img: HTMLImageElement) => ({
      width: Number(img.getAttribute('width')),
      height: Number(img.getAttribute('height')),
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
    }));
    expect({ width, height }, `picture ${i + 1} should know its size before it loads`).toEqual({ width: naturalWidth, height: naturalHeight });
  }
  // Every picture kept the room it needed while it was on its way, so only rounding can have changed the page.
  expect(Math.abs((await pageHeight()) - before), 'the page should not change its height as pictures arrive').toBeLessThanOrEqual(PICTURES);
});

/** Waits for a smooth scroll to come to rest and says how far the part is then from the top of the page. */
async function restingTop(part: Locator) {
  let last = Number.NaN;
  await expect
    .poll(async () => {
      const top = await part.evaluate((element) => Math.round(element.getBoundingClientRect().top));
      const still = top === last;
      last = top;
      return still;
    })
    .toBe(true);
  return last;
}

test('jumps to a part from the contents without leaving the page', async ({ page }) => {
  await page.goto('/#/story');
  const story = page.getByTestId('story');
  const buttons = story.locator('.story-contents-item');
  await expect(buttons).toHaveCount(PARTS.length);

  for (const index of [PARTS.length - 1, 1, 0]) {
    const part = story.getByTestId('story-part').nth(index);
    await buttons.nth(index).click();
    await expect(part.getByRole('heading', { level: 2 })).toBeFocused();
    // It must end with the part at the top of the screen, below the bar, and not with the end of the part before it.
    const top = await restingTop(part);
    expect(top, `part ${index + 1} should rest just below the bar`).toBeGreaterThanOrEqual(0);
    expect(top, `part ${index + 1} should rest just below the bar`).toBeLessThan(120);
  }
  // The address is the router's: choosing a part must not turn it into a link to a fragment.
  await expect(page).toHaveURL(/#\/story$/);
});

test('fits a phone screen without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/story');
  const story = page.getByTestId('story');
  await expect(story).toBeVisible();

  const pictures = story.locator('img');
  for (let i = 0; i < PICTURES; i++) await pictures.nth(i).scrollIntoViewIfNeeded();
  const overflow = await story.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow, 'the page should not scroll sideways').toBeLessThanOrEqual(0);
});
