/** Money, reports, accounts, security and backups, driven through the dashboard. */
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PASSWORD, admin, api, confirmIn, createStaff, dialog, expect, field, signIn, test, toast, unique } from './helpers.js';

const row = (page, text) => page.getByRole('main').getByRole('row').filter({ hasText: text });

/** The same six-digit code an authenticator app would show (RFC 6238). */
function totp(base32, at = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...base32.replace(/=+$/, '')].map((c) => alphabet.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30000)));
  const hash = createHmac('sha1', key).update(counter).digest();
  const offset = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

async function saveDownload(page, action) {
  const waiting = page.waitForEvent('download');
  await action();
  const file = await waiting;
  return { name: file.suggestedFilename(), content: await readFile(await file.path()) };
}

test.describe.serial('offline donation and its receipt', () => {
  const donor = unique('Walk-in Donor');
  let receiptNumber;

  test('an offline gift is recorded and verified', async ({ page }) => {
    await signIn(page, admin());
    await page.goto('/admin/donations');
    await page.getByRole('button', { name: 'Record offline donation' }).click();
    const drawer = dialog(page, 'Record an offline donation');
    await drawer.getByRole('button', { name: 'Record donation' }).click();
    await expect(drawer.getByText('Donor name is required')).toBeVisible();
    await field(drawer, 'Donor name').fill(donor);
    await field(drawer, 'Email').fill('walkin@e2e.invalid');
    await field(drawer, 'Amount (₹)').fill('750');
    await field(drawer, 'Purpose').selectOption({ index: 1 });
    await field(drawer, 'Payment method').selectOption('Bank Transfer');
    await field(drawer, 'Transaction reference').fill(`OFF${Date.now()}`);
    await field(drawer, 'Payment date').fill('2026-03-02');
    await drawer.getByRole('checkbox', { name: /confirmed this money was received/ }).check();
    await drawer.getByRole('button', { name: 'Record donation' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /^Donation / })).toBeVisible();
    await expect(page.getByText('Verified', { exact: true }).first()).toBeVisible();
    const button = page.getByRole('button', { name: /^Download receipt / });
    receiptNumber = (await button.getAttribute('aria-label') ?? await button.innerText()).replace(/^Download receipt /, '').trim();
  });

  test('the receipt is viewed, resent, rebuilt, cancelled and replaced', async ({ page, request }) => {
    await signIn(page, admin());
    await page.goto(`/admin/receipts?search=${encodeURIComponent(receiptNumber)}`);
    await page.getByRole('button', { name: `Details of ${receiptNumber}` }).click();
    await expect(dialog(page, receiptNumber).getByText(donor).first()).toBeVisible();
    await dialog(page, receiptNumber).getByRole('button', { name: 'Close' }).click();
    const file = await saveDownload(page, () => page.getByRole('button', { name: `Download ${receiptNumber}` }).click());
    expect(file.content.subarray(0, 4).toString()).toBe('%PDF');
    await page.getByRole('button', { name: `Email ${receiptNumber} again` }).click();
    await toast(page, /receipt|email|preview/i);
    await page.getByRole('button', { name: `Rebuild the PDF of ${receiptNumber}` }).click();
    await toast(page, /rebuilt|regenerated|created/i);

    await page.getByRole('button', { name: `Cancel ${receiptNumber}` }).click();
    const box = dialog(page, 'Cancel this receipt?');
    await expect(box.getByRole('button', { name: 'Cancel receipt' })).toBeDisabled();
    await confirmIn(page, 'Cancel this receipt?', 'Cancel receipt', { reason: 'Issued with a spelling mistake', acknowledge: true });
    await expect(row(page, receiptNumber).getByText('Cancelled')).toBeVisible();
    const public1 = await api(request);
    const check = await public1.call('GET', `/receipts/verify/${encodeURIComponent(receiptNumber)}`);
    expect(JSON.stringify(check.body)).toMatch(/cancel|"valid":false/i);

    await page.getByRole('button', { name: `Issue a replacement for ${receiptNumber}` }).click();
    await toast(page, /receipt/i);
    await page.goto('/admin/receipts');
    await page.getByRole('searchbox', { name: /Search receipts/ }).fill(donor);
    await expect(row(page, donor)).toHaveCount(2);
    await expect(row(page, donor).getByText('Valid', { exact: true })).toHaveCount(1);
  });

  test('the donor list adds the gift up and a reversal removes it', async ({ page, request }) => {
    const server = await api(request, admin());
    await signIn(page, admin());
    await page.goto('/admin/donations?tab=donors');
    await page.getByRole('searchbox').first().fill('walkin@e2e.invalid');
    await expect(row(page, 'walkin@e2e.invalid')).toContainText('₹750');
    await row(page, 'walkin@e2e.invalid').getByRole('link', { name: /^Donations from / }).click();
    await page.getByRole('link', { name: /^(DON|[A-Z]+)-/ }).first().click();
    await page.getByRole('button', { name: /^Reverse/ }).click();
    const box = page.getByRole('dialog', { name: /Reverse/ });
    await box.getByRole('textbox').fill('The bank returned this transfer');
    await box.getByRole('checkbox').check();
    await box.getByRole('button', { name: /^Reverse/ }).click();
    await expect(box).toBeHidden();
    await expect(page.getByText('Rejected', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Reverse/ })).toHaveCount(0);
    const [gift] = await server.get('/donations/manage?search=walkin@e2e.invalid');
    expect(gift.status).not.toBe('Verified');
    expect((await server.get(`/donations/manage/${gift._id}`)).receipts.every((r) => !r.active)).toBeTruthy();
  });
});

test('every report previews and exports in all three formats', async ({ page, request }) => {
  const server = await api(request, admin());
  const types = await server.get('/reports/types');
  expect(types.length).toBeGreaterThanOrEqual(10);
  await signIn(page, admin());
  await page.goto('/admin/reports');
  for (const { key, title } of types) {
    const loaded = page.waitForResponse((r) => r.url().endsWith(`/api/v1/reports/${key}`));
    await page.getByRole('combobox', { name: /^Report/ }).selectOption(key);
    if (key !== types[0].key) expect((await loaded).status(), title).toBe(200);
    else loaded.catch(() => {});
    await expect(page.getByRole('main').getByRole('table').or(page.getByText('No records for these filters')).first()).toBeVisible();
    for (const [label, extension, signature] of [['CSV', 'csv', null], ['Excel', 'xlsx', 'PK'], ['PDF', 'pdf', '%PDF']]) {
      const file = await saveDownload(page, () => page.getByRole('group', { name: 'Export' }).getByRole('button', { name: label }).click());
      expect(file.name, title).toMatch(new RegExp(`\\.${extension}$`));
      expect(file.content.length, title).toBeGreaterThan(20);
      if (signature) expect(file.content.subarray(0, signature.length).toString(), title).toBe(signature);
    }
  }
  await field(page, 'From').fill('2026-05-01');
  await field(page, 'To').fill('2026-04-01');
  await expect(page.getByText('The start date is after the end date.')).toBeVisible();
  await page.getByRole('tab', { name: 'Export history' }).or(page.getByRole('button', { name: 'Export history' })).click();
  await expect(page.getByRole('main').getByRole('row').nth(1)).toBeVisible();
});

test('dashboard ranges, search, notifications, audit log and sign-out', async ({ page, request }) => {
  const server = await api(request, admin());
  await signIn(page, admin());
  for (const name of ['7 days', '30 days', '90 days', 'This year']) {
    await page.getByRole('main').getByRole('button', { name, exact: true }).click();
    await expect(page.getByText('Recent activity')).toBeVisible();
  }
  await page.getByRole('main').getByRole('button', { name: /Custom/ }).click();
  await field(page, 'From').fill('2026-01-01');
  await field(page, 'To').fill('2026-06-30');
  await expect(page.getByText('Recent activity')).toBeVisible();

  const [campaign] = await server.get('/campaigns/manage?limit=1');
  await page.getByLabel('Search records').first().fill(campaign.title);
  await page.getByRole('search').getByRole('link', { name: new RegExp(campaign.title) }).first().click();
  await expect(page).toHaveURL(/\/admin\/campaigns\?search=/);
  await expect(row(page, campaign.title)).toBeVisible();

  await page.getByRole('button', { name: /^Notifications/ }).click();
  await page.getByRole('link', { name: /inquiry|donation|application|task|receipt/i }).filter({ hasText: /\d/ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await page.goto('/admin/audit-logs');
  await field(page, 'Action').selectOption('export');
  await expect(row(page, 'Export').first()).toBeVisible();
  await page.getByRole('button', { name: /^Details of Export/ }).first().click();
  await expect(dialog(page, 'Audit entry').getByText('Further information')).toBeVisible();
  await dialog(page, 'Audit entry').getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: 'Your account' }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.goto('/admin/donations');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('staff accounts and custom roles', async ({ page, newPage }) => {
  const roleName = unique('Report reader').slice(0, 55);
  const name = unique('New Colleague');
  const email = `colleague.${Date.now()}@e2e.invalid`;
  await signIn(page, admin());
  await page.goto('/admin/roles');
  await page.getByRole('button', { name: 'New role' }).click();
  const form = dialog(page, 'New role');
  await field(form, 'Role name').fill(roleName);
  await form.getByRole('group', { name: /Dashboard|Overview|General/i }).first().getByRole('checkbox').first().check();
  await form.getByRole('button', { name: 'Create role' }).click();
  await expect(form).toBeHidden();
  await page.getByRole('button', { name: `Edit ${roleName}` }).click();
  const edit = dialog(page, `Edit ${roleName}`);
  await field(edit, 'Description').fill('Reads the dashboard only');
  await edit.getByRole('button', { name: 'Save role' }).click();
  await expect(edit).toBeHidden();
  await expect(page.getByText('Reads the dashboard only')).toBeVisible();

  await page.goto('/admin/users');
  await page.getByRole('button', { name: 'Add person' }).click();
  const drawer = dialog(page, 'New account');
  await field(drawer, 'Name').fill(name);
  await field(drawer, 'Email').fill(email);
  await field(drawer, 'Role').selectOption({ label: roleName });
  await drawer.getByRole('button', { name: 'Create', exact: true }).click();
  const share = dialog(page, 'Share the setup link');
  const url = await share.getByLabel('Password setup link').inputValue();
  await share.getByRole('button', { name: 'Close' }).click();

  const colleague = await newPage();
  await colleague.goto(url);
  const main = colleague.getByRole('main');
  await main.locator('input[type=password]').nth(0).fill(PASSWORD);
  await main.locator('input[type=password]').nth(1).fill(PASSWORD);
  await main.getByRole('button', { name: /password/i }).click();
  await expect(main.getByRole('link', { name: /sign in/i }).first()).toBeVisible();
  await signIn(colleague, { email, password: PASSWORD });
  await expect(colleague.getByRole('navigation').getByRole('link', { name: 'Donations' })).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: `Activity of ${name}` }).click();
  await expect(dialog(page, 'Account activity').getByRole('listitem').first()).toBeVisible();
  await dialog(page, 'Account activity').getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: `Edit ${name}` }).click();
  const account = dialog(page, 'Edit account');
  await field(account, 'Status').selectOption('inactive');
  await account.getByRole('button', { name: 'Save changes' }).click();
  await expect(account).toBeHidden();
  await expect(row(page, name).getByText('Inactive')).toBeVisible();
  await colleague.reload();
  await expect(colleague).toHaveURL(/\/admin\/login/);

  await page.getByRole('button', { name: `Reset access for ${name}` }).click();
  await dialog(page, 'Reset access').getByRole('button', { name: 'Reset access' }).click();
  await expect(dialog(page, 'Share the setup link').or(page.locator('[data-sonner-toast]').first()).first()).toBeVisible();
  const again = dialog(page, 'Share the setup link');
  if (await again.isVisible()) await again.getByRole('button', { name: 'Close' }).click();

  // A role in use cannot be removed.
  await page.goto('/admin/roles');
  await page.getByRole('button', { name: `Delete ${roleName}` }).click();
  const box = dialog(page, 'Delete role?');
  await box.getByRole('button', { name: 'Delete role' }).click();
  await expect(box.getByText(/account|in use|assigned/i).last()).toBeVisible();
  await box.getByRole('button', { name: 'Keep as it is' }).click();

  const spare = unique('Unused role').slice(0, 55);
  await page.getByRole('button', { name: 'New role' }).click();
  await field(form, 'Role name').fill(spare);
  await form.getByRole('button', { name: 'Create role' }).click();
  await expect(form).toBeHidden();
  await page.getByRole('button', { name: `Delete ${spare}` }).click();
  await confirmIn(page, 'Delete role?', 'Delete role');
  await expect(page.getByRole('heading', { name: spare })).toHaveCount(0);
});

test('account details, password and two-factor sign-in', async ({ page, newPage, request }) => {
  const server = await api(request, admin());
  const person = await createStaff(request, server, 'hr', unique('Two Factor Person'));
  await signIn(page, person);
  const elsewhere = await newPage();
  await signIn(elsewhere, person);

  await page.goto('/admin/account');
  await field(page, 'Your name').fill(`${person.name} Jr`);
  await page.getByRole('button', { name: 'Save details' }).click();
  await toast(page, /saved|updated/i);

  await page.getByRole('button', { name: /^End session/ }).first().click();
  await toast(page, 'Session ended');

  const nextPassword = `${PASSWORD}-next`;
  await field(page, 'Current password').fill(person.password);
  await field(page, 'New password').fill(nextPassword);
  await field(page, 'Repeat the new password').fill(nextPassword);
  await page.getByRole('button', { name: 'Change password' }).click();
  await toast(page, /password/i);

  const panel = page.getByRole('main').locator('section, div.panel').filter({ has: page.getByRole('heading', { name: 'Two-factor authentication' }) }).first();
  await field(panel, 'Your password').fill(nextPassword);
  await panel.getByRole('button', { name: 'Set up two-factor' }).click();
  const secret = (await panel.locator('code').innerText()).trim();
  await field(panel, '6-digit code').fill(totp(secret));
  await panel.getByRole('button', { name: 'Turn on' }).click();
  await expect(panel.getByText('Save these recovery codes now')).toBeVisible();
  const codes = await panel.getByRole('listitem').allInnerTexts();
  expect(codes.length).toBeGreaterThanOrEqual(8);
  const file = await saveDownload(page, () => panel.getByRole('button', { name: 'Download codes' }).click());
  expect(file.content.toString()).toContain(codes[0]);
  await panel.getByRole('button', { name: 'I have saved them' }).click();
  await expect(panel.getByText('On', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Your account' }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  const main = page.getByRole('main');
  await main.locator('input[name=email]').fill(person.email);
  await main.locator('input[name=password]').fill(nextPassword);
  await main.getByRole('button', { name: 'Sign in' }).click();
  const codeInput = main.getByLabel(/code/i).first();
  await codeInput.fill('000000');
  await main.getByRole('button', { name: /Verify|Confirm|Sign in|Continue/ }).first().click();
  await expect(main.getByRole('alert').first()).toBeVisible();
  // A recovery code works once.
  const useRecovery = main.getByRole('button', { name: /recovery/i });
  if (await useRecovery.count()) await useRecovery.click();
  await main.getByLabel(/code/i).first().fill(codes[0]);
  await main.getByRole('button', { name: /Verify|Confirm|Sign in|Continue/ }).first().click();
  await page.waitForURL('**/admin/dashboard');

  await page.goto('/admin/account');
  await field(panel, 'Your password').fill(nextPassword);
  await field(panel, 'Code or recovery code').fill(codes[1]);
  await panel.getByRole('button', { name: 'New recovery codes' }).click();
  await expect(panel.getByText('Save these recovery codes now')).toBeVisible();
  const fresh = await panel.getByRole('listitem').allInnerTexts();
  expect(fresh).not.toContain(codes[0]);
  await panel.getByRole('button', { name: 'I have saved them' }).click();
  await field(panel, 'Your password').fill(nextPassword);
  await field(panel, 'Code or recovery code').fill(fresh[0]);
  await panel.getByRole('button', { name: 'Turn off' }).click();
  await expect(panel.getByText('Off', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out on all devices' }).click();
  await confirmIn(page, 'Sign out everywhere?', 'Sign out everywhere').catch(() => {});
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('a backup is made, restore-tested, downloaded and deleted', async ({ page }) => {
  await signIn(page, admin());
  await page.goto('/admin/settings?tab=system');
  await expect(page.getByText('Email is not being delivered')).toBeVisible();
  await page.getByRole('button', { name: 'Back up now' }).click();
  await toast(page, /backup/i);
  await page.getByRole('button', { name: /^Test restoring the backup from / }).first().click();
  await toast(page, 'Restore test passed');
  await expect(page.getByRole('main').getByRole('row').filter({ hasText: 'Passed' }).first()).toBeVisible();
  const file = await saveDownload(page, () => page.getByRole('button', { name: /^Download backup from / }).first().click());
  expect(file.content.length).toBeGreaterThan(100);
  expect(file.content.toString('latin1')).not.toContain(admin().email);
  await page.getByRole('button', { name: /^Delete backup from / }).first().click();
  await confirmIn(page, 'Delete backup?', 'Delete backup');
  await expect(page.getByText('No backups yet')).toBeVisible();
});
