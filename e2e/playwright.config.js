/**
 * Browser tests against a production build of the website and a real API.
 * Needs MongoDB running as a replica set. The database named in E2E_MONGODB_URI is erased on every
 * run; its name must end in "_e2e". No email or cloud storage is contacted.
 */
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const API_PORT = Number(process.env.E2E_API_PORT || 5055);
const WEB_PORT = Number(process.env.E2E_WEB_PORT || 4273);
const web = `http://localhost:${WEB_PORT}`;
const dir = (path) => fileURLToPath(new URL(path, import.meta.url));
const secret = () => randomBytes(48).toString('base64url');

// Generated for each run and shared with the test workers through the environment.
process.env.E2E_ADMIN_EMAIL ||= 'admin@e2e.invalid';
process.env.E2E_ADMIN_PASSWORD ||= `Aa7-${randomBytes(15).toString('base64url')}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'report' }]],
  outputDir: 'results',
  use: { baseURL: web, trace: 'retain-on-failure', screenshot: 'only-on-failure', actionTimeout: 20_000, reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }],
  webServer: [
    {
      command: 'node scripts/prepare-e2e.js && node src/server.js',
      cwd: dir('../backend'),
      url: `http://localhost:${API_PORT}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      env: {
        NODE_ENV: 'development',
        PORT: String(API_PORT),
        MONGODB_URI: process.env.E2E_MONGODB_URI || 'mongodb://127.0.0.1:27017/ngo_platform_e2e?replicaSet=rs0',
        JWT_ACCESS_SECRET: secret(),
        JWT_REFRESH_SECRET: secret(),
        DATA_ENCRYPTION_KEY: secret(),
        FRONTEND_URL: web,
        BACKEND_URL: `http://localhost:${API_PORT}`,
        CORS_ORIGINS: '',
        COOKIE_SECURE: 'false',
        COOKIE_DOMAIN: '',
        ALLOW_LOCAL_STORAGE: 'true',
        UPLOAD_DIR: dir('./.uploads'),
        BACKUP_DIR: dir('./.backups'),
        BACKUP_ENABLED: 'false',
        RATE_LIMIT_ENABLED: 'false',
        CLOUDINARY_CLOUD_NAME: '',
        CLOUDINARY_API_KEY: '',
        CLOUDINARY_API_SECRET: '',
        BREVO_API_KEY: '',
        BREVO_SENDER_EMAIL: '',
        ADMIN_SETUP_SECRET: '',
        ADMIN_EMAIL: process.env.E2E_ADMIN_EMAIL,
        ADMIN_PASSWORD: process.env.E2E_ADMIN_PASSWORD,
      },
    },
    {
      command: `npm run build && npm run preview -- --port ${WEB_PORT} --strictPort`,
      cwd: dir('../frontend'),
      url: web,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}`, VITE_SITE_URL: web, VITE_API_URL: '/api/v1' },
    },
  ],
});
