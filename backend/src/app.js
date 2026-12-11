import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { publicCache } from './middleware/publicCache.js';
import compression from 'compression';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { rejectUnsafeInput, checkOrigin, limiter, slowRequests } from './middleware/security.js';
import { logger } from './utils/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { authRoutes, userRoutes, roleRoutes } from './routes/identity.js';
import { campaignRoutes, categoryRoutes, packageRoutes } from './routes/fundraising.js';
import { donationRoutes, receiptRoutes } from './routes/donations.js';
import { volunteerRoutes, applicationRoutes, taskRoutes, attendanceRoutes } from './routes/volunteers.js';
import { eventRoutes, registrationRoutes } from './routes/events.js';
import { organizationRoutes, settingsRoutes, homeRoutes } from './routes/organization.js';
import { newsRoutes, galleryRoutes, libraryRoutes, teamRoutes, pageRoutes, inquiryRoutes, subscriberRoutes } from './routes/content.js';
import { mediaRoutes } from './routes/media.js';
import { staffRecordRoutes, adminRecordRoutes } from './routes/records.js';
import { adminRoutes, reportRoutes, auditRoutes, backupRoutes } from './routes/admin.js';
import { seoRoutes, sitemap, robots } from './routes/seo.js';

export const API_ROUTES = {
  auth: authRoutes, users: userRoutes, roles: roleRoutes, organization: organizationRoutes, home: homeRoutes, campaigns: campaignRoutes,
  categories: categoryRoutes, packages: packageRoutes, donations: donationRoutes, receipts: receiptRoutes, volunteers: volunteerRoutes,
  'volunteer-applications': applicationRoutes, 'volunteer-tasks': taskRoutes, attendance: attendanceRoutes, events: eventRoutes,
  'event-registrations': registrationRoutes, news: newsRoutes, gallery: galleryRoutes, media: mediaRoutes, inquiries: inquiryRoutes,
  library: libraryRoutes, team: teamRoutes, pages: pageRoutes, subscribers: subscriberRoutes, reports: reportRoutes, settings: settingsRoutes,
  'staff-records': staffRecordRoutes, 'admin-records': adminRecordRoutes, 'audit-logs': auditRoutes, backups: backupRoutes, admin: adminRoutes, seo: seoRoutes,
};

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], frameAncestors: ["'self'"], objectSrc: ["'none'"], scriptSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'https:'] } },
    crossOriginResourcePolicy: { policy: 'same-site' },
    hsts: env.isProd,
  }));
  app.use(cors({
    origin: (origin, callback) => callback(null, !origin || env.origins.includes(origin)),
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['Content-Disposition'],
    maxAge: 600,
  }));
  app.use(compression());
  app.use(slowRequests(env.SLOW_REQUEST_MS, logger));
  // Query strings are left out of access logs because some carry signed tokens.
  morgan.token('path', (req) => req.originalUrl.split('?')[0]);
  if (!env.isTest) app.use(morgan(':method :path :status :response-time ms'));

  const health = (_req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ success: up, data: { status: up ? 'ok' : 'degraded', database: up ? 'connected' : 'disconnected', uptime: Math.round(process.uptime()) } });
  };
  app.get(['/health', '/api/v1/health'], health);
  app.get('/health/live', (_req, res) => res.json({ success: true }));

  app.use('/api', limiter({ windowMinutes: 15, limit: 1500 }), checkOrigin);
  app.use(express.json({ limit: '300kb' }));
  app.use(cookieParser());
  app.use(rejectUnsafeInput);
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api/v1', publicCache);

  for (const [path, router] of Object.entries(API_ROUTES)) app.use(`/api/v1/${path}`, router);
  app.get('/sitemap.xml', sitemap);
  app.get('/robots.txt', robots);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
