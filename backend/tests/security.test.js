import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { api, createAccount, createCampaign, publicImage, signIn, staffSession, startDatabase, stopDatabase, v1 } from './helpers.js';
import { News, Session, Setting } from '../src/models/index.js';
import { saveSetting, getSetting } from '../src/services/settings.js';
import { slowRequests } from '../src/middleware/security.js';

// Rate limiting is normally off in tests; this file switches it on before the app is imported.
vi.hoisted(() => { process.env.RATE_LIMIT_ENABLED = 'true'; });

beforeAll(startDatabase);
afterAll(stopDatabase);

describe('request hardening', () => {
  it('sets protective headers and hides the framework', async () => {
    // A private endpoint, because public pages are deliberately cacheable (see the next test).
    const res = await api().get(v1('/users')).expect(401);
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBeTruthy();
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('lets public pages be cached briefly but never private data', async () => {
    const pub = await api().get(v1('/organization')).expect(200);
    expect(pub.headers['cache-control']).toContain('s-maxage=60');
    const signedIn = await api().get(v1('/organization')).set('Authorization', 'Bearer not-a-real-token').expect(200);
    expect(signedIn.headers['cache-control']).toBe('no-store');
  });

  it('allows only configured origins', async () => {
    const good = await api().get(v1('/organization')).set('Origin', 'http://localhost:5173').expect(200);
    expect(good.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const bad = await api().get(v1('/organization')).set('Origin', 'https://evil.example').expect(200);
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
    const write = await api().post(v1('/inquiries')).set('Origin', 'https://evil.example').send({}).expect(403);
    expect(write.body.code).toBe('BAD_ORIGIN');
  });

  it('rejects operator and prototype keys in queries and bodies', async () => {
    await api().get(v1('/news?category[$ne]=x')).expect((res) => expect([200, 400]).toContain(res.status));
    await api().post(v1('/subscribers')).send({ email: { $gt: '' }, consent: true }).expect(400);
    await api().post(v1('/subscribers')).set('Content-Type', 'application/json').send('{"__proto__":{"admin":true},"email":"a@example.org","consent":true}').expect(400);
  });

  it('does not treat search text as a pattern', async () => {
    const started = Date.now();
    await api().get(v1('/campaigns')).query({ search: '(a+)+$'.repeat(10) }).expect(200);
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it('answers errors without stack traces', async () => {
    const bad = await api().post(v1('/inquiries')).set('Content-Type', 'application/json').send('{broken').expect(400);
    expect(bad.body).toEqual({ success: false, message: 'The request body is not valid JSON' });
    const missing = await api().get(v1('/nothing-here')).expect(404);
    expect(missing.body.success).toBe(false);
    const large = await api().post(v1('/inquiries')).send({ message: 'x'.repeat(400000) }).expect(413);
    expect(JSON.stringify(large.body)).not.toMatch(/at .+\.js/);
  });

  it('limits repeated sign-in attempts', async () => {
    const statuses = [];
    for (let i = 0; i < 14; i += 1) statuses.push((await api().post(v1('/auth/login')).send({ email: 'limit@example.org', password: 'x', portal: 'admin' })).status);
    expect(statuses).toContain(429);
  });
});

describe('search engine output', () => {
  it('renders escaped metadata and structured data for crawlers', async () => {
    const campaign = await createCampaign({ title: '<script>alert(1)</script> "Quoted"', slug: 'escape-me' });
    const res = await api().get(v1(`/seo/render?path=/campaigns/${campaign.slug}`)).expect(200);
    expect(res.text).not.toContain('<script>alert(1)</script>');
    expect(res.text).toContain('&lt;script&gt;');
    expect(res.text).toContain('application/ld+json');
    expect(res.text).toContain('og:image');
    await api().get(v1('/seo/render?path=/campaigns/none')).expect(404);
  });

  it('describes events and articles and leaves drafts out of the sitemap', async () => {
    const cover = await publicImage();
    await News.create({ title: 'Live', slug: 'live-article', excerpt: 'An excerpt here', content: 'Body', author: 'A', category: 'Announcements', status: 'Published', publishedAt: new Date(), featuredImage: cover._id });
    await News.create({ title: 'Draft', slug: 'draft-article', excerpt: 'An excerpt here', content: 'Body', author: 'A', category: 'Announcements', status: 'Draft' });
    const article = await api().get(v1('/seo/render?path=/news/live-article')).expect(200);
    expect(article.text).toContain('"@type":"Article"');
    expect(article.text).toContain('BreadcrumbList');
    const map = await api().get('/sitemap.xml').expect(200);
    expect(map.text).toContain('/news/live-article');
    expect(map.text).not.toContain('draft-article');
    expect(map.text).not.toContain('/admin');
    const robots = await api().get('/robots.txt').expect(200);
    expect(robots.text).toContain('Disallow: /admin');
    const seo = await getSetting('seo');
    await saveSetting('seo', { ...seo.toObject?.() ?? seo, indexingEnabled: false });
    expect((await api().get('/robots.txt')).text).toMatch(/Disallow: \/\n/);
  });
});

describe('health', () => {
  it('reports database state', async () => {
    const res = await api().get('/health').expect(200);
    expect(res.body.data.database).toBe('connected');
  });
});

describe('session storage', () => {
  it('stores only a hash of the refresh token', async () => {
    await Setting.deleteMany({ key: 'security' });
    const session = await signIn(await createAccount({ role: 'hr' }));
    const raw = session.cookies[0].split(';')[0].split('=')[1];
    const rows = await Session.find({ user: session.user._id }).lean();
    expect(JSON.stringify(rows)).not.toContain(raw);
  });

  it('leaves staff sessions working under the general limit', async () => {
    const admin = await staffSession('super-admin').catch(() => null);
    // The sign-in limiter above is keyed by address and email, so a different account is unaffected.
    expect(admin).not.toBeNull();
  });
});

describe('performance monitoring', () => {
  it('logs only requests slower than the threshold, without their query string', async () => {
    const warn = vi.fn();
    const finish = async (threshold, wait) => {
      const handlers = [];
      const res = { statusCode: 200, on: (_event, fn) => handlers.push(fn) };
      slowRequests(threshold, { warn })({ method: 'GET', originalUrl: '/api/v1/campaigns?token=secret' }, res, () => {});
      await new Promise((resolve) => setTimeout(resolve, wait));
      handlers.forEach((fn) => fn());
    };
    await finish(10000, 0);
    await finish(0, 5);
    expect(warn).not.toHaveBeenCalled();
    await finish(1, 10);
    expect(warn).toHaveBeenCalledWith('Slow request', expect.objectContaining({ path: '/api/v1/campaigns', status: 200 }));
  });
});

describe('tokens and identifiers', () => {
  it('rejects an expired access token with a code the website can act on', async () => {
    const session = await staffSession();
    const { sub, sid } = jwt.decode(session.token);
    const expired = jwt.sign({ sub, sid, exp: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_ACCESS_SECRET, { audience: 'access' });
    const res = await api().get(v1('/auth/me')).set('Authorization', `Bearer ${expired}`).expect(401);
    expect(res.body.code).toBe('TOKEN_INVALID');
    expect(res.body.message).toBe('Session expired');
  });

  it('answers malformed record ids with a client error, never a server error', async () => {
    const session = await staffSession();
    for (const path of ['/donations/manage/not-an-id', '/campaigns/manage/123', '/volunteers/manage/%7B%7D', '/events/manage/zzzzzzzzzzzzzzzzzzzzzzzz']) {
      const res = await session.get(path);
      expect(res.status, path).toBe(400);
      expect(res.body.success).toBe(false);
    }
    await api().get(v1('/media/not-an-id/content')).expect(400);
    await session.get('/campaigns/manage/000000000000000000000000').expect(404);
  });
});
