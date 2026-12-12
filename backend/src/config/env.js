import 'dotenv/config';
import { z } from 'zod';

const bool = (fallback) =>
  z.enum(['true', 'false', '']).default(fallback ? 'true' : 'false').transform((v) => v === 'true');
const optional = z.string().trim().default('');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  DATA_ENCRYPTION_KEY: z.string().min(32, 'DATA_ENCRYPTION_KEY must be at least 32 characters'),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().regex(/^\d+d$/, 'Use days, for example 7d').default('7d'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  CORS_ORIGINS: optional,
  BACKEND_URL: z.string().url().default('http://localhost:5000'),
  COOKIE_DOMAIN: optional,
  COOKIE_SECURE: z.enum(['true', 'false', '']).default(''),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  CLOUDINARY_FOLDER: z.string().default('ngo-platform'),
  /** Largest image or document the storage plan accepts, in MB. Cloudinary's free plan allows 10; paid plans allow 20 to 40. */
  STORAGE_MAX_FILE_MB: z.coerce.number().positive().max(500).default(10),
  ALLOW_LOCAL_STORAGE: bool(false),
  UPLOAD_DIR: z.string().default('uploads'),
  BREVO_API_KEY: optional,
  BREVO_SENDER_EMAIL: optional,
  BREVO_SENDER_NAME: optional,
  ADMIN_EMAIL: optional,
  ADMIN_SETUP_SECRET: optional,
  RATE_LIMIT_ENABLED: bool(true),
  SLOW_REQUEST_MS: z.coerce.number().int().min(0).default(1500),
  BACKUP_ENABLED: bool(false),
  BACKUP_DIR: z.string().default('backups'),
  BACKUP_HOUR_UTC: z.coerce.number().int().min(0).max(23).default(20),
  BACKUP_RETENTION_DAYS: z.coerce.number().int().min(1).default(30),
});

export function loadEnv(source = process.env) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  const e = parsed.data;
  const isProd = e.NODE_ENV === 'production';
  const cloudinary = Boolean(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET);
  if (isProd && !cloudinary && !e.ALLOW_LOCAL_STORAGE) {
    throw new Error('Cloudinary credentials are required in production (or set ALLOW_LOCAL_STORAGE=true knowingly).');
  }
  const origins = [e.FRONTEND_URL, ...e.CORS_ORIGINS.split(',')]
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return Object.freeze({
    ...e,
    isProd,
    isTest: e.NODE_ENV === 'test',
    origins: [...new Set(origins)],
    cookieSecure: e.COOKIE_SECURE ? e.COOKIE_SECURE === 'true' : isProd,
    storageDriver: cloudinary ? 'cloudinary' : 'local',
    storageMaxBytes: cloudinary ? Math.round(e.STORAGE_MAX_FILE_MB * 1024 * 1024) : Infinity,
    emailLive: Boolean(e.BREVO_API_KEY && e.BREVO_SENDER_EMAIL),
    refreshDays: Number.parseInt(e.REFRESH_TOKEN_EXPIRES_IN, 10),
  });
}

export const env = loadEnv();
