import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { PUBLIC_CACHE, publicCache } from '../src/middleware/publicCache.js';

const app = express();
app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use(publicCache);
app.get(/.*/, (req, res) => res.status(req.path === '/campaigns/missing' ? 404 : 200).json({ ok: true }));

const header = (path, set = {}) => {
  let call = request(app).get(path);
  for (const [k, v] of Object.entries(set)) call = call.set(k, v);
  return call.then((r) => r.headers['cache-control']);
};

describe('public cache headers', () => {
  it.each(['/home', '/organization', '/settings/public', '/campaigns', '/campaigns/clean-water', '/events/calendar', '/news/our-story', '/team', '/library'])(
    'lets visitors cache %s', async (path) => expect(await header(path)).toBe(PUBLIC_CACHE),
  );
  it.each(['/campaigns/manage', '/library/abc123/file', '/campaigns/options', '/events/feedback/abc', '/donations', '/auth/me', '/settings/manage/payment', '/organization/manage'])(
    'never caches %s', async (path) => expect(await header(path)).toBe('no-store'),
  );
  it('never caches signed-in or errored requests', async () => {
    expect(await header('/home', { Authorization: 'Bearer token' })).toBe('no-store');
    expect(await header('/home', { Cookie: 'ngo_refresh=abc' })).toBe('no-store');
    expect(await header('/campaigns/missing')).toBe('no-store');
  });
});
