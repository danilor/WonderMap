import type { Page } from '@playwright/test';
import type { Editor, Spot } from '../support/editor';
import { expect, test } from '../support/fixtures';

const unique = (label: string) => `E2E ${label} ${Date.now().toString(36)}`;

/** A winding river across the middle of the map. */
const river: Spot[] = [[0.3, 0.45], [0.45, 0.55], [0.6, 0.45], [0.72, 0.58]];
/** A spot just beside the river, where a name that follows it is put. */
const besideRiver: Spot = [0.45, 0.52];

/** Runs a name along the river with the label tool. */
async function nameTheRiver(page: Page, editor: Editor, text: string): Promise<void> {
  await editor.tool('label');
  const follow = page.getByTestId('label-follow');
  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('label-wild').click();
  await editor.click(besideRiver);
  const input = page.locator('input.label-editor');
  await expect(input).toBeFocused();
  await input.fill(text);
  await input.press('Enter');
  await expect(input).toBeHidden();
}

test('a name put beside a river runs along it, and can be slid, moved across and detached', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Along'), preset: 'region' });
  await editor.draw('river', river);
  await nameTheRiver(page, editor, 'Silverrun');

  const placed = await library.saved(id, (m) => m.labels.length === 1);
  const riverId = placed.paths[0]!.id;
  expect(placed.labels[0]!.onPath).toMatchObject({ pathId: riverId });
  const { t, offset } = placed.labels[0]!.onPath!;
  expect(t).toBeGreaterThan(0);
  expect(t).toBeLessThan(1);
  expect(offset, 'the name stays on the side of the line where it was put').not.toBe(0);

  await editor.tool('select');
  await editor.click(besideRiver);
  const inspector = page.getByTestId('inspector');
  await expect(inspector).toContainText('Runs along · River');

  await page.getByLabel('Along the line').fill('80');
  await page.getByLabel('Across the line').fill('-90');
  const moved = await library.saved(id, (m) => m.labels[0]!.onPath?.offset === -90);
  expect(moved.labels[0]!.onPath).toMatchObject({ pathId: riverId, t: 0.8, offset: -90 });

  await page.getByTestId('label-detach').click();
  await expect(inspector).not.toContainText('Runs along');
  const detached = await library.saved(id, (m) => m.labels[0]!.onPath === undefined);
  expect(detached.labels, 'the name stays when it is let go').toHaveLength(1);
  expect(detached.paths).toHaveLength(1);

  await page.keyboard.press('Control+z');
  await expect(inspector).toContainText('Runs along · River');
  await library.saved(id, (m) => m.labels[0]!.onPath?.pathId === riverId);
});

test('a standing name can be sent to the nearest river, and stays when that river is deleted', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Nearest'), preset: 'region' });
  await editor.draw('river', river);
  await editor.label('wild', 'Silverrun', [0.45, 0.4]);
  const standing = await library.saved(id, (m) => m.labels.length === 1);
  expect(standing.labels[0]!.onPath, 'without Follow a name stands on its own').toBeUndefined();

  await editor.tool('select');
  await editor.click([0.45, 0.4]);
  await page.getByTestId('label-follow-nearest').click();
  const followed = await library.saved(id, (m) => m.labels[0]!.onPath !== undefined);
  expect(followed.labels[0]!.onPath!.pathId).toBe(followed.paths[0]!.id);

  // The river is picked far from the name, then removed: the name is let go where it stood.
  await page.keyboard.press('Escape');
  await editor.click([0.31, 0.45]);
  await expect(page.getByTestId('inspector')).toContainText('River');
  await page.keyboard.press('Delete');
  const orphaned = await library.saved(id, (m) => m.paths.length === 0);
  expect(orphaned.labels).toHaveLength(1);
  expect(orphaned.labels[0]!.onPath, 'a name has nothing to follow once the river is gone').toBeUndefined();
  expect(Math.hypot(orphaned.labels[0]!.x - followed.labels[0]!.x, orphaned.labels[0]!.y - followed.labels[0]!.y)).toBeLessThan(400);

  await page.keyboard.press('Control+z');
  const restored = await library.saved(id, (m) => m.paths.length === 1);
  expect(restored.labels[0]!.onPath?.pathId).toBe(restored.paths[0]!.id);
});

test('the arrow keys slide a name along its river instead of off it', async ({ page, editor, library }) => {
  const id = await editor.createWorld({ name: unique('Slide'), preset: 'region' });
  await editor.draw('river', river);
  await nameTheRiver(page, editor, 'Silverrun');
  const placed = await library.saved(id, (m) => m.labels.length === 1);
  const { pathId, t } = placed.labels[0]!.onPath!;

  await editor.tool('select');
  await editor.click(besideRiver);
  await expect(page.getByTestId('inspector')).toContainText('Runs along');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');

  const slid = await library.saved(id, (m) => (m.labels[0]!.onPath?.t ?? 0) > t + 0.005);
  expect(slid.labels[0]!.onPath!.pathId).toBe(pathId);
});
