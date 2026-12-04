/**
 * Test environment. Tests need a real MongoDB replica set (transactions are part of what is being
 * tested). Point MONGODB_TEST_URI at one; each worker uses and drops its own database.
 */
import os from 'node:os';
import path from 'node:path';

const worker = process.env.VITEST_POOL_ID ?? '0';
const base = new URL(process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/?replicaSet=rs0');
base.pathname = `/ngo_test_${worker}`;
const scratch = path.join(os.tmpdir(), `ngo-platform-test-${process.pid}-${worker}`);

Object.assign(process.env, {
  DOTENV_CONFIG_PATH: path.join(scratch, 'no-env-file'),
  DOTENV_CONFIG_QUIET: 'true',
  NODE_ENV: 'test',
  MONGODB_URI: base.toString(),
  JWT_ACCESS_SECRET: 'test-access-secret-0123456789-abcdefghij',
  JWT_REFRESH_SECRET: 'test-refresh-secret-0123456789-abcdefghij',
  DATA_ENCRYPTION_KEY: 'test-data-encryption-key-0123456789-abc',
  FRONTEND_URL: 'http://localhost:5173',
  BACKEND_URL: 'http://localhost:5000',
  CORS_ORIGINS: '',
  CLOUDINARY_CLOUD_NAME: '',
  CLOUDINARY_API_KEY: '',
  CLOUDINARY_API_SECRET: '',
  BREVO_API_KEY: '',
  BREVO_SENDER_EMAIL: '',
  ADMIN_SETUP_SECRET: 'test-setup-secret-123456',
  UPLOAD_DIR: path.join(scratch, 'uploads'),
  BACKUP_DIR: path.join(scratch, 'backups'),
});
process.env.RATE_LIMIT_ENABLED ??= 'false';
