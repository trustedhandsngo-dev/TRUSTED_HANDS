import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const valid = {
  MONGODB_URI: 'mongodb://localhost/db', JWT_ACCESS_SECRET: 'a'.repeat(32), JWT_REFRESH_SECRET: 'b'.repeat(32), DATA_ENCRYPTION_KEY: 'c'.repeat(32),
};

describe('environment configuration', () => {
  it('names every missing required variable', () => {
    expect(() => loadEnv({})).toThrow(/MONGODB_URI[\s\S]*JWT_ACCESS_SECRET[\s\S]*JWT_REFRESH_SECRET[\s\S]*DATA_ENCRYPTION_KEY/);
  });
  it('rejects short secrets', () => {
    expect(() => loadEnv({ ...valid, JWT_ACCESS_SECRET: 'short' })).toThrow(/at least 32/);
  });
  it('refuses production without persistent storage unless explicitly allowed', () => {
    expect(() => loadEnv({ ...valid, NODE_ENV: 'production' })).toThrow(/Cloudinary/);
    expect(loadEnv({ ...valid, NODE_ENV: 'production', ALLOW_LOCAL_STORAGE: 'true' }).storageDriver).toBe('local');
  });
  it('uses secure cookies in production and collects allowed origins', () => {
    const env = loadEnv({ ...valid, NODE_ENV: 'production', CLOUDINARY_CLOUD_NAME: 'x', CLOUDINARY_API_KEY: 'y', CLOUDINARY_API_SECRET: 'z', FRONTEND_URL: 'https://ngo.example/', CORS_ORIGINS: 'https://admin.ngo.example' });
    expect(env.cookieSecure).toBe(true);
    expect(env.storageDriver).toBe('cloudinary');
    expect(env.origins).toEqual(['https://ngo.example', 'https://admin.ngo.example']);
  });
  it('reports email as preview-only without Brevo credentials', () => {
    expect(loadEnv(valid).emailLive).toBe(false);
  });
});
