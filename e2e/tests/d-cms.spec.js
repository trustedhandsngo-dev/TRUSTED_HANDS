/** Workflow D: homepage text and picture are changed in the dashboard and appear on the website. */
import { admin, assetFile, dialog, expect, field, signIn, test, toast, unique } from './helpers.js';

test('an edited homepage banner with a new image reaches the public site', async ({ page, newPage }) => {
  const heading = unique('Neighbours helping neighbours');
  await signIn(page, admin());
  await page.goto('/admin/homepage');
  await page.getByRole('row').filter({ hasText: 'Opening banner' }).getByRole('button', { name: /^Edit / }).click();
  const drawer = dialog(page, 'Edit section');
  await field(drawer, 'Heading').fill(heading);

  await drawer.getByRole('button', { name: /^(Change|Choose) Image$/ }).click();
  const picker = page.getByRole('dialog', { name: 'Choose image' });
  await picker.locator('input[type=file]').setInputFiles({ ...assetFile('water.jpg', 'image/jpeg', 'new-banner.jpg') });
  await toast(page, 'uploaded');
  await picker.getByRole('button', { name: 'Use selection' }).click();
  await expect(drawer.getByText('new-banner.jpg')).toBeVisible();
  await drawer.getByRole('button', { name: 'Save changes' }).click();
  await expect(drawer).toBeHidden();

  await page.getByRole('button', { name: `Preview ${heading}` }).click();
  await expect(dialog(page, 'Section preview').getByRole('heading', { name: heading })).toBeVisible();
  await dialog(page, 'Section preview').getByRole('button', { name: 'Close' }).click();

  const visitor = await newPage();
  await visitor.goto('/');
  await expect(visitor.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  const hero = visitor.locator('main section').first().locator('img').first();
  await expect(hero).toBeVisible();
  const source = await hero.getAttribute('src');
  await expect.poll(() => hero.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  const list = await page.request.get('/api/v1/home');
  const banner = (await list.json()).data.find((section) => section.type === 'hero');
  expect(banner.image.originalName).toBe('new-banner.jpg');
  expect(source).toContain(banner.image._id);

  // Switching a section off removes it from the website; switching it on brings it back.
  const row = page.getByRole('row').filter({ hasText: heading });
  await row.getByRole('button', { name: 'Hide' }).click();
  await expect(row.getByText('Hidden')).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole('heading', { name: heading })).toHaveCount(0);
  await row.getByRole('button', { name: 'Show' }).click();
  await expect(row.getByText('Shown')).toBeVisible();
});

test('organization details and branding update the website', async ({ page, newPage }) => {
  const tagline = unique('Care that stays close');
  await signIn(page, admin());
  await page.goto('/admin/organization');
  await field(page, 'Tagline').fill(tagline);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await toast(page, /saved|updated/i);
  const visitor = await newPage();
  await visitor.goto('/about');
  await expect(visitor.getByText(tagline).first()).toBeVisible();
});
