/** Workflow C: an event is created and published, a visitor registers, attendance is marked. */
import { readFile } from 'node:fs/promises';
import { admin, confirmIn, dialog, expect, field, signIn, test, unique } from './helpers.js';

test.describe.serial('event', () => {
  const title = unique('River clean-up morning');
  const person = { name: 'Browser Participant', email: `participant.${Date.now()}@e2e.invalid`, phone: '+91 98765 22222' };

  async function register(page, who) {
    const main = page.getByRole('main');
    await field(main, 'Full name').fill(who.name);
    await field(main, 'Email address').first().fill(who.email);
    await field(main, 'Phone number').fill(who.phone);
    await main.getByRole('checkbox', { name: /used to organise this event/ }).check();
    await main.getByRole('button', { name: 'Register', exact: true }).click();
  }

  test('an administrator creates and publishes an event', async ({ page }) => {
    await signIn(page, admin());
    await page.goto('/admin/events');
    await page.getByRole('button', { name: 'New event' }).click();
    const drawer = dialog(page, 'New event');
    await drawer.getByRole('button', { name: 'Create' }).click();
    await expect(drawer.getByText('Title is required')).toBeVisible();
    await field(drawer, 'Title').fill(title);
    await field(drawer, 'Starts (India time)').fill('2030-03-10T07:30');
    await field(drawer, 'Ends (India time)').fill('2030-03-10T10:30');
    await field(drawer, 'Venue').fill('East river bank');
    await field(drawer, 'Short description').fill('Join a morning of cleaning the river bank.');
    await field(drawer, 'Capacity').fill('1');
    await drawer.getByRole('checkbox', { name: 'Published', exact: true }).check();
    await drawer.getByRole('button', { name: 'Create' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('cell', { name: new RegExp(`^${title}`) })).toBeVisible();

    // Editing keeps the India time that was entered.
    await page.getByRole('button', { name: `Edit ${title}` }).click();
    const edit = dialog(page, 'Edit event');
    await expect(field(edit, 'Starts (India time)')).toHaveValue('2030-03-10T07:30');
    await edit.getByRole('button', { name: 'Cancel' }).click();
  });

  test('a visitor finds it and registers once; the capacity is respected', async ({ page, request }) => {
    await page.goto('/events');
    await page.getByRole('link', { name: title }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(/7:30/).first()).toBeVisible();
    await register(page, person);
    await expect(page.getByText('You are registered')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Register', exact: true })).toHaveCount(0);
    await expect(page.getByText('All places are taken')).toBeVisible();

    const published = await (await request.get('/api/v1/events?limit=100')).json();
    const { slug } = published.data.find((event) => event.title === title);
    for (const email of [person.email, `late.${person.email}`]) {
      const refused = await request.post(`/api/v1/events/${slug}/register`, { data: { participantName: person.name, email, phone: person.phone, consent: true } });
      expect(refused.status(), await refused.text()).toBe(409);
    }
  });

  test('the registration appears, exports in three formats and attendance is marked', async ({ page }) => {
    await signIn(page, admin());
    await page.goto('/admin/events');
    await page.getByRole('searchbox', { name: /Search events/ }).fill(title);
    await page.getByRole('link', { name: `Registrations for ${title}` }).click();
    await expect(page.getByRole('cell', { name: new RegExp(`^${person.name}`) })).toBeVisible();

    for (const [label, extension, signature] of [['CSV', 'csv', null], ['Excel', 'xlsx', 'PK'], ['PDF', 'pdf', '%PDF']]) {
      const download = page.waitForEvent('download');
      await page.getByRole('group', { name: 'Export' }).getByRole('button', { name: label }).click();
      const file = await download;
      expect(file.suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`));
      const content = await readFile(await file.path());
      if (signature) expect(content.subarray(0, signature.length).toString()).toBe(signature);
      else expect(content.toString()).toContain(person.email);
    }

    await page.getByRole('checkbox', { name: `Select ${person.name}` }).check();
    await page.getByRole('button', { name: 'Mark attended' }).click();
    await expect(page.getByRole('cell', { name: 'Attended' })).toBeVisible();

    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await confirmIn(page, 'Cancel registration?', 'Cancel registration');
    await expect(page.getByRole('cell', { name: 'Cancelled' })).toBeVisible();
    await page.getByRole('button', { name: 'Restore', exact: true }).click();
    await confirmIn(page, 'Restore registration?', 'Restore');
    await expect(page.getByRole('cell', { name: 'Confirmed' })).toBeVisible();
  });
});
