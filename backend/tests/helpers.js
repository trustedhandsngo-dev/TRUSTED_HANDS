import mongoose from 'mongoose';
import request from 'supertest';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { connectDb } from '../src/config/db.js';
import * as models from '../src/models/index.js';
import { ensureDefaults } from '../src/services/bootstrap.js';
import { hashPassword } from '../src/services/auth.js';
import { createMedia } from '../src/services/media.js';
import { getOrganization } from '../src/services/settings.js';

export const PASSWORD = 'Correct-Horse-9';
export const app = createApp();
export const api = () => request(app);
export const v1 = (path) => `/api/v1${path}`;

export async function startDatabase() {
  await connectDb();
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(models).filter((m) => m.init).map(async (m) => { await m.init(); await m.createCollection().catch(() => {}); await m.createIndexes(); }));
  await ensureDefaults();
}

export async function stopDatabase() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

let counter = 0;
export const unique = () => `${Date.now().toString(36)}${(counter += 1)}`;

export async function createAccount({ role, email, ...extra } = {}) {
  const address = email ?? `${role ?? 'volunteer'}-${unique()}@example.org`;
  const roleDoc = role ? await models.Role.findOne({ key: role }) : null;
  return models.User.create({
    name: `Test ${role ?? 'volunteer'}`, email: address, userType: role ? 'staff' : 'volunteer', role: roleDoc?._id ?? null,
    passwordHash: await hashPassword(PASSWORD), isEmailVerified: true, ...extra,
  });
}

/** Signs in through the real endpoint and returns helpers that send the access token. */
export async function signIn(user, { portal = user.userType === 'staff' ? 'admin' : 'volunteer', password = PASSWORD } = {}) {
  const agent = request.agent(app);
  const res = await agent.post(v1('/auth/login')).send({ email: user.email, password, portal });
  if (res.status !== 200) throw new Error(`Sign-in failed: ${res.status} ${res.body.message}`);
  const token = res.body.data.accessToken;
  const send = (method) => (path) => agent[method](v1(path)).set('Authorization', `Bearer ${token}`);
  return { user, agent, token, get: send('get'), post: send('post'), patch: send('patch'), put: send('put'), delete: send('delete'), cookies: res.headers['set-cookie'] };
}

export const staffSession = async (role = 'super-admin', extra) => signIn(await createAccount({ role, ...extra }));

export const png = (width = 40, height = 30) => sharp({ create: { width, height, channels: 3, background: '#23845B' } }).png().toBuffer();
export const jpg = () => sharp({ create: { width: 40, height: 30, channels: 3, background: '#E8B85C' } }).jpeg().toBuffer();
export const pdf = () => Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

export async function publicImage() {
  return createMedia({ buffer: await png(), originalname: 'cover.png' }, { purpose: 'content', altText: 'Test image' });
}

export async function configurePayments(extra = {}) {
  const org = await getOrganization();
  org.set('donation', { upiId: 'test@testbank', upiName: 'Test', bank: { accountHolder: 'Test', bankName: 'Test Bank', accountNumber: '123456789', ifsc: 'TEST0ABC123' }, minimumAmount: 100, ...extra });
  await org.save();
}

export async function createCampaign(overrides = {}) {
  const id = unique();
  const category = overrides.category ?? (await models.CampaignCategory.create({ name: `Category ${id}`, slug: `category-${id}` }))._id;
  return models.Campaign.create({
    title: `Campaign ${id}`, slug: `campaign-${id}`, shortDescription: 'A campaign used in tests.', targetAmount: 10000,
    status: 'Published', coverImage: (await publicImage())._id, ...overrides, category,
  });
}

export const donationFields = (overrides = {}) => ({
  donorName: 'Meera Iyer', donorEmail: 'meera@example.org', donorPhone: '+91 98765 43210', amount: '500', donationPurpose: 'General Donation',
  paymentMethod: 'UPI', transactionReference: `UTR${unique()}`.toUpperCase(), transactionDate: new Date().toISOString().slice(0, 10), consent: 'true', ...overrides,
});

export async function submitDonation(overrides = {}, { proof, filename = 'proof.png' } = {}) {
  const req = api().post(v1('/donations'));
  for (const [key, value] of Object.entries(donationFields(overrides))) if (value !== undefined) req.field(key, String(value));
  if (proof !== null) req.attach('screenshot', proof ?? (await png()), filename);
  return req;
}
