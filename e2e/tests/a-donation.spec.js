/** Workflow A: a visitor gives, an administrator checks the payment, the donor gets a receipt. */
import { admin, api, assetFile, confirmIn, dialog, expect, field, signIn, test, unique } from './helpers.js';

const donor = { name: 'Browser Donor', email: 'donor.browser@e2e.invalid', phone: '+91 98765 43210' };
const SLUG = 'a-thousand-native-saplings';

async function raised(request) {
  const response = await request.get(`/api/v1/campaigns/${SLUG}`);
  expect(response.ok()).toBeTruthy();
  const { data } = await response.json();
  return (data.campaign ?? data).raisedAmount;
}

async function submitDonation(page, { amount, reference }) {
  await page.goto('/campaigns');
  await page.getByRole('main').getByRole('link', { name: 'A thousand native saplings' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'A thousand native saplings' })).toBeVisible();
  await page.getByRole('link', { name: 'Donate to this campaign' }).first().click();
  await expect(field(page, 'Campaign')).toContainText('A thousand native saplings');

  await page.getByRole('group', { name: 'Suggested amounts' }).getByRole('button', { name: amount }).click();
  await field(page, 'Full name').fill(donor.name);
  await field(page.getByRole('main'), 'Email address').first().fill(donor.email);
  await field(page, 'Phone number').fill(donor.phone);

  // Payment details: UPI first, then the bank account.
  await expect(page.getByText('Sample payment details', { exact: true })).toBeVisible();
  await expect(page.getByText('UPI ID', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /UPI QR code/ })).toBeVisible();
  await page.getByText('Bank Transfer', { exact: true }).click();
  await expect(page.getByText('Account number', { exact: true })).toBeVisible();

  await page.getByLabel(/Bank transaction reference or UTR/).fill(reference);
  await page.getByLabel(/Payment screenshot or proof/).setInputFiles(assetFile('food.jpg', 'image/jpeg', 'payment.jpg'));
  await page.getByRole('checkbox', { name: /I have made this payment/ }).check();
}

test.describe.serial('donation', () => {
  const reference = `UTR${Date.now()}`;
  let donationReference = '';
  let before = 0;

  test('an incomplete form explains what is missing and keeps what was typed', async ({ page }) => {
    await page.goto('/donate');
    await field(page, 'Full name').fill('Half Finished');
    await page.getByRole('button', { name: /Submit .* for verification|Submit donation for verification/ }).click();
    await expect(page.getByText('Attach a screenshot or PDF of your payment')).toBeVisible();
    await expect(page.locator('.field-error').first()).toBeVisible();
    await expect(field(page, 'Full name')).toHaveValue('Half Finished');
  });

  test('a visitor submits a donation that waits for verification', async ({ page, request }) => {
    before = await raised(request);
    await submitDonation(page, { amount: '₹1,000', reference });
    await page.getByRole('button', { name: 'Submit ₹1,000 for verification' }).click();
    await expect(page.getByText('Thank you. Your donation is pending verification.')).toBeVisible();
    donationReference = new URL(page.url()).searchParams.get('reference');
    expect(donationReference).toBeTruthy();
    await page.getByRole('button', { name: 'Show status' }).click();
    await expect(page.getByText('Pending Verification').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Download receipt/ })).toHaveCount(0);
    expect(await raised(request), 'pending money must not count').toBe(before);
  });

  test('the same transaction reference cannot be submitted twice', async ({ page }) => {
    await submitDonation(page, { amount: '₹1,000', reference });
    await page.getByRole('button', { name: 'Submit ₹1,000 for verification' }).click();
    await expect(page.getByText('Your donation was not submitted')).toBeVisible();
    await expect(field(page, 'Full name')).toHaveValue(donor.name);
  });

  test('an administrator verifies it, the total rises and one receipt is issued', async ({ page, request }) => {
    await signIn(page, admin());
    await page.goto('/admin/donations');
    await page.getByRole('searchbox', { name: /Search donations/ }).fill(donationReference);
    await page.getByRole('link', { name: donationReference, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: `Donation ${donationReference}` })).toBeVisible();
    await expect(page.getByRole('img', { name: /payment proof/i })).toBeVisible();

    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    const box = dialog(page, 'Verify this donation?');
    await expect(box.getByRole('button', { name: 'Verify donation' })).toBeDisabled();
    await confirmIn(page, 'Verify this donation?', 'Verify donation', { acknowledge: true });
    await expect(page.getByText('Verified', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Verify', exact: true })).toHaveCount(0);
    await expect(page.getByText('saved as preview, not delivered')).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: /^Download receipt / }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);

    expect(await raised(request)).toBe(before + 1000);

    // A second verification must be refused and must not create a second receipt.
    const server = await api(request, admin());
    const [row] = await server.get(`/donations/manage?search=${donationReference}`);
    const again = await server.call('POST', `/donations/manage/${row._id}/verify`, { data: { confirm: true } });
    expect(again.status).toBe(409);
    expect((await server.get(`/donations/manage/${row._id}`)).receipts).toHaveLength(1);
    expect(await raised(request)).toBe(before + 1000);
  });

  test('the donor reaches the receipt; strangers do not', async ({ page, request }) => {
    await page.goto(`/donate/confirmation?reference=${donationReference}`);
    await field(page, 'Email address').first().fill('someone.else@e2e.invalid');
    await page.getByRole('button', { name: 'Show status' }).click();
    await expect(page.getByRole('link', { name: /Download receipt/ })).toHaveCount(0);

    await field(page, 'Email address').first().fill(donor.email);
    await page.getByRole('button', { name: 'Show status' }).click();
    const link = page.getByRole('link', { name: /Download receipt/ });
    await expect(link).toBeVisible();
    const download = page.waitForEvent('download');
    await link.click();
    const stream = await (await download).createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    expect(Buffer.concat(chunks).subarray(0, 5).toString()).toBe('%PDF-');

    const unsigned = (await link.getAttribute('href')).split('?')[0];
    expect((await request.get(unsigned)).status()).toBeGreaterThanOrEqual(400);

    await page.getByRole('link', { name: 'Verify this receipt' }).click();
    await expect(page.getByText(/valid/i).first()).toBeVisible();
  });

  test('a rejected payment never counts and the donor is told why', async ({ page, request }) => {
    const second = `REJ${Date.now()}`;
    await submitDonation(page, { amount: '₹500', reference: second });
    await page.getByRole('button', { name: 'Submit ₹500 for verification' }).click();
    await expect(page.getByText('Thank you. Your donation is pending verification.')).toBeVisible();
    const rejected = new URL(page.url()).searchParams.get('reference');
    const total = await raised(request);

    const why = unique('The statement shows no such transfer');
    await signIn(page, admin());
    await page.goto(`/admin/donations?search=${rejected}`);
    await page.getByRole('link', { name: rejected, exact: true }).click();
    await page.getByRole('button', { name: 'Reject', exact: true }).click();
    await confirmIn(page, 'Reject this donation?', 'Reject donation', { reason: why });
    await expect(page.getByText(why)).toBeVisible();
    expect(await raised(request)).toBe(total);

    await page.goto(`/donate/confirmation?reference=${rejected}`);
    await field(page, 'Email address').first().fill(donor.email);
    await page.getByRole('button', { name: 'Show status' }).click();
    await expect(page.getByText(why)).toBeVisible();
    await expect(page.getByRole('link', { name: /Download receipt/ })).toHaveCount(0);
  });
});
