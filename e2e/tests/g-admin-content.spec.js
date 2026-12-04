/** Create, change, reorder and delete through the dashboard, and check what visitors then see. */
import { admin, api, assetFile, confirmIn, dialog, expect, field, signIn, test, toast, unique } from './helpers.js';

const row = (page, name) => page.getByRole('main').getByRole('row').filter({ hasText: name });

async function open(page, path) {
  await signIn(page, admin());
  await page.goto(path);
}

async function startNew(page, noun, buttonName = `New ${noun}`) {
  await page.getByRole('main').getByRole('button', { name: buttonName, exact: true }).first().click();
  const drawer = dialog(page, `New ${noun}`);
  await expect(drawer).toBeVisible();
  return drawer;
}

async function create(drawer) {
  await drawer.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(drawer).toBeHidden();
}

async function rename(page, noun, from, label, to) {
  await page.getByRole('button', { name: `Edit ${from}`, exact: true }).click();
  const drawer = dialog(page, `Edit ${noun}`);
  await field(drawer, label).fill(to);
  await drawer.getByRole('button', { name: 'Save changes' }).click();
  await expect(drawer).toBeHidden();
  await expect(row(page, to)).toBeVisible();
}

async function remove(page, noun, name) {
  await page.getByRole('button', { name: `Delete ${name}`, exact: true }).click();
  await confirmIn(page, `Delete ${noun}?`, 'Delete');
  await expect(row(page, name)).toHaveCount(0);
}

/** Uploads files inside the media picker that `trigger` opens, then keeps the selection. */
async function attach(page, drawer, trigger, files) {
  await drawer.getByRole('button', { name: trigger, exact: true }).click();
  const picker = page.getByRole('dialog', { name: /^Choose / }).last();
  await picker.locator('input[type=file]').setInputFiles(files);
  await toast(page, 'uploaded');
  await picker.getByRole('button', { name: 'Use selection' }).click();
  for (const file of files) await expect(drawer.getByText(file.name).first()).toBeVisible();
}

const image = (name = 'trees.jpg') => assetFile(name, 'image/jpeg', `upload-${unique('i').replace(' ', '-')}.jpg`);
const pdf = () => assetFile('annual-report.pdf', 'application/pdf', `upload-${unique('d').replace(' ', '-')}.pdf`);
const position = async (page, name) => (await page.getByRole('main').getByRole('row').allInnerTexts()).findIndex((text) => text.includes(name));

test('categories: create, reorder, and delete by moving their campaigns', async ({ page, request }) => {
  const server = await api(request, admin());
  const first = unique('Shelter');
  const second = unique('Livelihood');
  await open(page, '/admin/categories');
  for (const name of [first, second]) {
    const drawer = await startNew(page, 'category');
    await field(drawer, 'Name').fill(name);
    await create(drawer);
    await expect(row(page, name)).toBeVisible();
  }
  expect(await position(page, first)).toBeLessThan(await position(page, second));
  await page.getByRole('button', { name: `Move ${second} up` }).click();
  await expect.poll(async () => (await position(page, second)) < (await position(page, first))).toBeTruthy();
  const order = (await server.get('/categories/manage?limit=100')).map((c) => c.name);
  expect(order.indexOf(second)).toBeLessThan(order.indexOf(first));

  const categories = await server.get('/categories/manage?limit=100');
  const from = categories.find((c) => c.name === first);
  const campaign = await server.post('/campaigns/manage', { title: unique('Moved campaign'), category: from._id, targetAmount: 1000, shortDescription: 'A campaign used to test category removal.' });

  await page.getByRole('button', { name: `Delete ${first}`, exact: true }).click();
  const box = dialog(page, 'Delete category?');
  await box.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(box.getByRole('alert')).toContainText('use this category');
  await expect(box).toBeVisible();
  await field(box, 'Move its campaigns to').selectOption({ label: second });
  await confirmIn(page, 'Delete category?', 'Delete');
  await expect(row(page, first)).toHaveCount(0);
  expect((await server.get(`/campaigns/manage/${campaign._id}`)).category.name).toBe(second);

  await server.call('DELETE', `/campaigns/manage/${campaign._id}`);
  await page.getByRole('button', { name: `Delete ${second}`, exact: true }).click();
  await confirmIn(page, 'Delete category?', 'Delete');
  await expect(row(page, second)).toHaveCount(0);
});

test('campaigns: publish needs a cover; performance, volunteers and deletion', async ({ page, request, newPage }) => {
  const server = await api(request, admin());
  const title = unique('Winter blankets');
  await open(page, '/admin/campaigns');
  const drawer = await startNew(page, 'campaign');
  await drawer.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(drawer.getByText('Title is required')).toBeVisible();
  await field(drawer, 'Title').fill(title);
  const category = field(drawer, 'Category');
  await expect.poll(() => category.locator('option').count()).toBeGreaterThan(1);
  await category.selectOption({ index: 1 });
  await field(drawer, 'Short description').fill('Warm blankets for people sleeping outdoors this winter.');
  await field(drawer, 'Target amount (₹)').fill('25000');
  await field(drawer, 'Status').selectOption('Published');
  await drawer.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(drawer.getByText(/cover image/i).last()).toBeVisible();
  await expect(drawer).toBeVisible();
  await expect(field(drawer, 'Title')).toHaveValue(title);
  await attach(page, drawer, 'Choose Cover image', [image('relief.jpg')]);
  await create(drawer);

  const visitor = await newPage();
  await visitor.goto('/campaigns');
  await visitor.getByRole('searchbox').first().fill(title);
  await visitor.getByRole('link', { name: title }).first().click();
  await expect(visitor.getByRole('heading', { level: 1, name: title })).toBeVisible();

  await page.getByRole('searchbox', { name: /Search campaigns/ }).fill(title);
  await page.getByRole('button', { name: `Performance of ${title}` }).click();
  const panel = page.getByRole('dialog', { name: title });
  await expect(panel.getByText('No donations have been submitted for this campaign.')).toBeVisible();
  const volunteers = panel.getByRole('group', { name: /Volunteers on this campaign/ });
  await volunteers.getByRole('checkbox').first().check();
  await panel.getByRole('button', { name: 'Save assignments' }).click();
  await toast(page, /saved|updated|assign/i);
  const [saved] = await server.get(`/campaigns/manage?search=${encodeURIComponent(title)}`);
  expect((await server.get(`/campaigns/manage/${saved._id}/performance`)).volunteers).toHaveLength(1);
  await panel.getByRole('button', { name: 'Close' }).click();
  await remove(page, 'campaign', title);

  // A campaign that has donations is kept.
  const funded = (await server.get('/campaigns/manage?limit=100')).find((c) => c.donationCount > 0);
  await page.getByRole('searchbox', { name: /Search campaigns/ }).fill(funded.title);
  await page.getByRole('button', { name: `Delete ${funded.title}`, exact: true }).click();
  const box = dialog(page, 'Delete campaign?');
  await box.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(box.getByText(/donation/i).last()).toBeVisible();
  await box.getByRole('button', { name: 'Keep as it is' }).click();
  await expect(row(page, funded.title)).toBeVisible();
});

test('giving packages: create, show to donors, reorder, delete', async ({ page, newPage }) => {
  const name = unique('Rice bag');
  await open(page, '/admin/packages');
  const drawer = await startNew(page, 'package');
  await field(drawer, 'Name').fill(name);
  await field(drawer, 'Amount for one unit (₹)').fill('450');
  await field(drawer, 'Unit name').fill('bag');
  await create(drawer);
  const visitor = await newPage();
  await visitor.goto('/donate');
  await expect(visitor.getByText(name).first()).toBeVisible();
  const before = await position(page, name);
  await page.getByRole('button', { name: `Move ${name} up` }).click();
  await expect.poll(() => position(page, name)).toBe(before - 1);
  await rename(page, 'package', name, 'Name', `${name} large`);
  await remove(page, 'package', `${name} large`);
});

test('team: a new person appears on the About page without private notes', async ({ page, newPage }) => {
  const name = unique('Test Colleague');
  await open(page, '/admin/team');
  const drawer = await startNew(page, 'team member');
  await field(drawer, 'Name').fill(name);
  await field(drawer, 'Designation').fill('Field coordinator');
  await field(drawer, 'Private notes').fill('Confidential staff remark');
  await attach(page, drawer, 'Choose Photograph', [image('person-1.jpg')]);
  await create(drawer);
  const visitor = await newPage();
  await visitor.goto('/about');
  await expect(visitor.getByText(name).first()).toBeVisible();
  await expect(visitor.getByText('Confidential staff remark')).toHaveCount(0);
  await rename(page, 'team member', name, 'Name', `${name} Rao`);
  await remove(page, 'team member', `${name} Rao`);
  await visitor.reload();
  await expect(visitor.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(visitor.getByText(name)).toHaveCount(0);
});

test('news: a draft stays private until published', async ({ page, newPage }) => {
  const title = unique('Library corner opens');
  await open(page, '/admin/news');
  const drawer = await startNew(page, 'article');
  await field(drawer, 'Title').fill(title);
  await field(drawer, 'Category').selectOption({ index: 1 });
  await field(drawer, 'Short summary').fill('A reading corner has opened for the neighbourhood.');
  await field(drawer, 'Article').fill('## Opening day\n\nChildren borrowed the first books.\n\n- Open on weekends');
  await create(drawer);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const visitor = await newPage();
  await visitor.goto('/news');
  await expect(visitor.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(visitor.getByRole('link', { name: title })).toHaveCount(0);

  await page.getByRole('button', { name: `Edit ${title}`, exact: true }).click();
  const edit = dialog(page, 'Edit article');
  await field(edit, 'Status').selectOption('Published');
  await attach(page, edit, 'Choose Main image', [image('education.jpg')]);
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(edit).toBeHidden();
  await visitor.goto(`/news/${slug}`);
  await expect(visitor.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(visitor.getByRole('heading', { level: 2, name: 'Opening day' })).toBeVisible();
  await expect(visitor.getByRole('listitem').filter({ hasText: 'Open on weekends' })).toBeVisible();
  await remove(page, 'article', title);
});

test('gallery: upload several photos, caption them, publish', async ({ page, newPage }) => {
  const title = unique('Planting morning');
  await open(page, '/admin/gallery');
  const drawer = await startNew(page, 'album');
  await field(drawer, 'Album title').fill(title);
  await attach(page, drawer, 'Choose Photos and videos', [image('trees.jpg'), image('river.jpg')]);
  await drawer.getByRole('checkbox', { name: 'Published' }).check();
  await create(drawer);
  await page.getByRole('button', { name: `Captions for ${title}` }).click();
  const captions = dialog(page, 'Captions and descriptions');
  await captions.getByLabel('Caption').first().fill('Saplings ready for planting');
  await captions.getByLabel('Description for screen readers').first().fill('Rows of young plants');
  await captions.getByRole('button', { name: 'Save details' }).first().click();
  await toast(page, /saved|updated/i);
  await captions.getByRole('button', { name: 'Close' }).click();

  const visitor = await newPage();
  await visitor.goto('/gallery');
  await visitor.getByRole('link', { name: title }).first().click();
  await expect(visitor.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await visitor.getByRole('button', { name: /Saplings ready|Rows of young plants/ }).first().click();
  await expect(visitor.getByRole('dialog').getByText('Saplings ready for planting')).toBeVisible();
  await remove(page, 'album', title);
});

test('library: a published public document downloads; a private one does not', async ({ page, newPage }) => {
  const title = unique('Field report');
  await open(page, '/admin/library');
  const drawer = await startNew(page, 'document');
  await field(drawer, 'Title').fill(title);
  await field(drawer, 'Category').selectOption({ index: 1 });
  await drawer.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(drawer.getByText('File is required')).toBeVisible();
  await attach(page, drawer, 'Choose File', [pdf()]);
  await field(drawer, 'Who can open it').selectOption('public');
  await drawer.getByRole('checkbox', { name: 'Published' }).check();
  await create(drawer);

  const staffCopy = page.waitForEvent('download');
  await page.getByRole('button', { name: `Download ${title}` }).click();
  await staffCopy;

  const visitor = await newPage();
  await visitor.goto('/library');
  await visitor.getByRole('searchbox').first().fill(title);
  await expect(visitor.getByRole('heading', { name: title })).toBeVisible();
  const download = visitor.waitForEvent('download');
  await visitor.getByRole('button', { name: new RegExp(`Download.*${title}`) }).or(visitor.getByRole('link', { name: new RegExp(`Download.*${title}`) })).first().click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);

  await page.getByRole('button', { name: `Edit ${title}`, exact: true }).click();
  const edit = dialog(page, 'Edit document');
  await field(edit, 'Who can open it').selectOption('private');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(edit).toBeHidden();
  await visitor.reload();
  await visitor.getByRole('searchbox').first().fill(title);
  await expect(visitor.getByRole('heading', { name: title })).toHaveCount(0);
  await remove(page, 'document', title);
});

test('pages: an extra page is published; policy pages cannot be deleted', async ({ page, newPage }) => {
  const title = unique('Our approach');
  await open(page, '/admin/pages');
  await expect(row(page, 'Privacy Policy')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete Privacy Policy' })).toHaveCount(0);
  const drawer = await startNew(page, 'page');
  await field(drawer, 'Title').fill(title);
  await field(drawer, 'Content').fill('## Listening first\n\nWe ask before we plan.');
  await drawer.getByRole('checkbox', { name: 'Published' }).check();
  await create(drawer);
  const visitor = await newPage();
  await visitor.goto(`/pages/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
  await expect(visitor.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(visitor.getByRole('heading', { level: 2, name: 'Listening first' })).toBeVisible();
  await page.getByRole('searchbox', { name: /Search pages/ }).fill(title);
  await remove(page, 'page', title);
});

test('homepage: add a section, move it, remove it', async ({ page, newPage }) => {
  const heading = unique('A note from the team');
  await open(page, '/admin/homepage');
  const drawer = await startNew(page, 'section');
  await field(drawer, 'Kind of section').selectOption('custom');
  await field(drawer, 'Heading').fill(heading);
  await field(drawer, 'Text').fill('A short custom message for visitors.');
  await drawer.getByRole('button', { name: 'Add button' }).click();
  await field(drawer, 'Button text').fill('Read about us');
  await field(drawer, 'Goes to').fill('/about');
  await create(drawer);
  const visitor = await newPage();
  await visitor.goto('/');
  await expect(visitor.getByRole('heading', { name: heading })).toBeVisible();
  await expect(visitor.getByRole('link', { name: 'Read about us' })).toBeVisible();
  const before = await position(page, heading);
  await page.getByRole('button', { name: `Move ${heading} up` }).click();
  await expect.poll(() => position(page, heading)).toBe(before - 1);
  await remove(page, 'section', heading);
});

test('tasks, attendance and events: create, mark a group, delete', async ({ page, request }) => {
  const server = await api(request, admin());
  const volunteers = await server.get('/volunteers/manage/options');
  const title = unique('Count the saplings');
  await open(page, '/admin/tasks');
  const drawer = await startNew(page, 'task');
  await field(drawer, 'Title').fill(title);
  await drawer.getByRole('group', { name: /^Volunteers/ }).getByRole('checkbox', { name: volunteers[0].fullName }).check();
  await create(drawer);
  await page.getByRole('button', { name: `Open ${title}` }).click();
  await expect(page.getByRole('dialog', { name: title })).toBeVisible();
  await page.getByRole('dialog', { name: title }).getByRole('button', { name: 'Close' }).click();
  await remove(page, 'task', title);

  await page.goto('/admin/attendance');
  const record = await startNew(page, 'attendance record', 'Add record');
  const person = field(record, 'Volunteer');
  await expect.poll(() => person.locator('option').count()).toBeGreaterThan(1);
  await person.selectOption({ label: volunteers[0].fullName });
  await field(record, 'Date').fill('2026-03-05');
  await field(record, 'Check-in (India time)').fill('2026-03-05T09:00');
  await field(record, 'Check-out (India time)').fill('2026-03-05T08:00');
  await record.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(record.getByText(/check-?out/i).last()).toBeVisible();
  await expect(record).toBeVisible();
  await field(record, 'Check-out (India time)').fill('2026-03-05T12:00');
  await create(record);
  await expect(row(page, '5 Mar 2026')).toBeVisible();

  await page.getByRole('button', { name: 'Mark a group' }).click();
  const bulk = dialog(page, 'Mark attendance for a group');
  await field(bulk, 'Date').fill('2026-03-06');
  await bulk.getByLabel(`Status for ${volunteers[0].fullName}`).selectOption('Present');
  await bulk.getByLabel(`Status for ${volunteers[1].fullName}`).selectOption('Late');
  await bulk.getByRole('button', { name: 'Save attendance (2)' }).click();
  await expect(bulk).toBeHidden();
  await expect(row(page, '6 Mar 2026')).toHaveCount(2);
  // Saving the same day again corrects the entry instead of adding another.
  await page.getByRole('button', { name: 'Mark a group' }).click();
  await field(bulk, 'Date').fill('2026-03-06');
  await bulk.getByLabel(`Status for ${volunteers[1].fullName}`).selectOption('Present');
  await bulk.getByRole('button', { name: 'Save attendance (1)' }).click();
  await expect(bulk).toBeHidden();
  await expect(row(page, '6 Mar 2026')).toHaveCount(2);
  await expect(row(page, '6 Mar 2026').filter({ hasText: 'Late' })).toHaveCount(0);

  await page.getByRole('button', { name: `Delete ${volunteers[0].fullName} on 5 Mar 2026` }).click();
  await confirmIn(page, 'Delete attendance record?', 'Delete');
  await expect(row(page, '5 Mar 2026')).toHaveCount(0);

  const event = unique('Short-lived event');
  await server.post('/events/manage', { title: event, shortDescription: 'An event created only to be removed.', startDate: '2031-01-01T04:00:00Z', endDate: '2031-01-01T06:00:00Z', location: 'Hall' });
  await page.goto(`/admin/events?search=${encodeURIComponent(event)}`);
  await remove(page, 'event', event);
});

test('private records: attached documents stay private', async ({ page, request }) => {
  const server = await api(request, admin());
  const file = pdf();
  const person = unique('Private Person');
  await open(page, '/admin/records');
  const drawer = await startNew(page, 'staff record');
  await field(drawer, 'Full name').fill(person);
  await field(drawer, 'Joined on').fill('2025-04-01');
  await field(drawer, 'Left on').fill('2025-03-01');
  await drawer.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(drawer.getByText(/end date cannot be before/i).last()).toBeVisible();
  await field(drawer, 'Left on').fill('');
  await attach(page, drawer, 'Choose Private documents', [file]);
  await create(drawer);
  await page.getByRole('button', { name: `Documents for ${person}` }).click();
  const panel = dialog(page, 'Documents');
  const download = page.waitForEvent('download');
  await panel.getByRole('button', { name: `Download ${file.name}` }).click();
  await download;
  const [record] = await server.get(`/staff-records/manage?search=${encodeURIComponent(person)}`);
  const full = await server.get(`/staff-records/manage/${record._id}`);
  const anonymous = await request.get(full.documents[0].url);
  expect(anonymous.status(), 'a private document must not open without signing in').toBeGreaterThanOrEqual(401);
  await panel.getByRole('button', { name: 'Close' }).click();
  await remove(page, 'staff record', person);

  await page.getByRole('tab', { name: 'Administrative records' }).or(page.getByRole('button', { name: 'Administrative records' })).click();
  const title = unique('Office lease');
  const lease = await startNew(page, 'administrative record');
  await field(lease, 'Title').fill(title);
  await field(lease, 'Type').selectOption('Agreement');
  await field(lease, 'Expiry date').fill('2020-01-01');
  await field(lease, 'Record date').fill('2019-01-01');
  await create(lease);
  await expect(row(page, title).getByText('Expired')).toBeVisible();
  await remove(page, 'administrative record', title);
});

test('media library: upload, describe, replace and delete; files in use are protected', async ({ page, request }) => {
  const first = image('water.jpg');
  await open(page, '/admin/media');
  await page.getByRole('main').locator('input[type=file]').first().setInputFiles(first);
  await toast(page, 'uploaded');
  await page.getByRole('button', { name: `Open ${first.name}` }).click();
  const panel = dialog(page, 'File details');
  await panel.getByLabel('Description for screen readers').fill('People collecting water');
  await panel.getByRole('button', { name: 'Save details' }).click();
  await toast(page, /saved|updated/i);
  await expect(panel.getByText('Not used anywhere.')).toBeVisible();
  const second = image('health.jpg');
  await panel.getByLabel('Replace the file').setInputFiles(second);
  await toast(page, /replaced/i);
  await expect(panel.getByText(second.name).first()).toBeVisible();
  await panel.getByRole('button', { name: 'Delete file' }).click();
  await confirmIn(page, 'Delete this file?', 'Delete file');
  await expect(page.getByRole('button', { name: `Open ${second.name}` })).toHaveCount(0);

  const server = await api(request, admin());
  const campaign = (await server.get('/campaigns/manage?limit=100')).find((c) => c.coverImage);
  await page.getByRole('searchbox', { name: /Search files/ }).fill(campaign.coverImage.originalName);
  await page.getByRole('button', { name: `Open ${campaign.coverImage.originalName}` }).first().click();
  await expect(panel.getByRole('button', { name: 'Delete file' })).toBeDisabled();
  expect((await server.call('DELETE', `/media/${campaign.coverImage._id}`)).status).toBe(409);

  await panel.getByRole('button', { name: 'Close' }).click();
  await page.goto('/admin/media');
  await page.getByRole('main').locator('input[type=file]').first().setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not allowed') });
  await expect(page.getByText('notes.txt: that file type is not accepted')).toBeVisible();
});

test('contact form and newsletter reach the dashboard', async ({ page, newPage }) => {
  const subject = unique('Visit to the centre');
  const email = `reader.${Date.now()}@e2e.invalid`;
  const visitor = await newPage();
  await visitor.goto('/contact');
  const main = visitor.getByRole('main');
  await main.getByRole('button', { name: 'Send message' }).click();
  await expect(main.locator('.field-error').first()).toBeVisible();
  await field(main, 'Name').fill('Curious Visitor');
  await field(main, 'Email address').first().fill(email);
  await field(main, 'Subject').fill(subject);
  await field(main, 'Message').fill('May we visit the centre next week with our students?');
  await main.getByRole('checkbox', { name: /answer this message/ }).check();
  await main.getByRole('button', { name: 'Send message' }).click();
  await expect(main.getByRole('status').or(main.locator('[aria-live]')).filter({ hasText: /thank|received|sent/i }).first()).toBeVisible();

  const footer = visitor.getByRole('contentinfo');
  await footer.getByLabel('Email address').fill(email);
  await footer.getByRole('checkbox', { name: /agree to receive/ }).check();
  await footer.getByRole('button', { name: 'Subscribe' }).click();
  await expect(footer.getByText('Thank you for subscribing')).toBeVisible();

  await open(page, '/admin/inquiries');
  await page.getByRole('searchbox', { name: /Search inquirys|Search inquiries/ }).fill(subject);
  await page.getByRole('link', { name: `Open ${subject}` }).click();
await expect(page).toHaveURL(/\/admin\/inquiries\/[a-f0-9]+$/);
await expect(page.getByRole('heading', { name: subject })).toBeVisible();
await field(page, 'Status').selectOption({ index: 2 });
await field(page, 'Add an internal note').fill('Offered Tuesday morning.');
  await page.getByRole('button', { name: 'Save update' }).click();
  await expect(page.getByText('Offered Tuesday morning.')).toBeVisible();

  await page.goto(`/admin/subscribers?search=${encodeURIComponent(email)}`);
  await page.getByRole('button', { name: `Unsubscribe ${email}` }).click();
  await expect(row(page, email).getByText('Unsubscribed')).toBeVisible();
});
