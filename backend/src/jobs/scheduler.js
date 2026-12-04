import { env } from '../config/env.js';
import { Backup } from '../models/index.js';
import { runBackup } from '../services/backup.js';
import { logger } from '../utils/logger.js';

/**
 * Runs the daily backup once per UTC day, at or after BACKUP_HOUR_UTC. Checking the database
 * (not an in-memory timer) means a restarted or sleeping server catches up when it wakes.
 */
export async function backupIfDue(now = new Date()) {
  if (now.getUTCHours() < env.BACKUP_HOUR_UTC) return false;
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (await Backup.exists({ trigger: 'scheduled', createdAt: { $gte: since }, status: { $ne: 'failed' } })) return false;
  await runBackup({ trigger: 'scheduled' });
  return true;
}

export function startScheduler() {
  if (!env.BACKUP_ENABLED) return () => {};
  const tick = () => backupIfDue().catch((e) => logger.error('Scheduled backup error', { error: e.message }));
  const timer = setInterval(tick, 15 * 60 * 1000);
  timer.unref();
  tick();
  return () => clearInterval(timer);
}
