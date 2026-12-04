import { env } from '../config/env.js';
import { EmailLog, User } from '../models/index.js';
import { renderEmail } from '../templates/emails.js';
import { getOrganization, getSetting } from './settings.js';
import { hasPermission } from '../config/permissions.js';
import { logger } from '../utils/logger.js';

/** Templates whose links grant access; their bodies are not kept in production logs. */
const SENSITIVE = new Set(['verify-email', 'reset-password', 'account-created', 'receipt', 'event-feedback', 'subscribed']);

export const siteUrl = (path = '') => `${env.FRONTEND_URL.replace(/\/$/, '')}${path}`;

async function deliver({ to, subject, html, attachments }, brand) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME || brand.name },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      ...(attachments?.length && { attachment: attachments.map((a) => ({ name: a.name, content: a.content.toString('base64') })) }),
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `Email service responded ${response.status}`);
  return body.messageId;
}

/**
 * Sends one transactional email. Never throws: callers receive { status } of
 * 'sent' (accepted by Brevo), 'logged' (no credentials, preview only) or 'failed'.
 */
export async function sendEmail(template, to, data, attachments) {
  if (!to) return { status: 'failed', error: 'No recipient address' };
  try {
    const org = await getOrganization();
    const brand = { name: org.name, colour: org.colors?.primary || '#174D3C', address: org.address, email: org.email };
    const message = { to, attachments, ...renderEmail(template, data, brand) };
    let result;
    try {
      result = env.emailLive ? { status: 'sent', providerId: await deliver(message, brand) } : { status: 'logged' };
    } catch (error) {
      result = { status: 'failed', error: error.message.slice(0, 400) };
      logger.warn('Email delivery failed', { template, error: result.error });
    }
    const keepBody = !env.isProd || !SENSITIVE.has(template);
    await EmailLog.create({ to, template, subject: message.subject, html: keepBody ? message.html : undefined, ...result });
    return result;
  } catch (error) {
    logger.error('Email could not be prepared', { template, error: error.message });
    return { status: 'failed', error: error.message };
  }
}

/** Alerts the configured addresses, or else staff who hold the permission and want this notice. */
export async function notifyStaff(kind, permission, template, data) {
  const settings = await getSetting('notifications');
  if (!settings[{ donations: 'donationAlerts', volunteers: 'applicationAlerts', inquiries: 'inquiryAlerts' }[kind]]) return;
  let recipients = settings.adminEmails ?? [];
  if (!recipients.length) {
    const staff = await User.find({ userType: 'staff', status: 'active', [`notifications.${kind}`]: true }).populate('role').limit(50);
    recipients = staff.filter((u) => hasPermission(u, permission)).map((u) => u.email);
  }
  await Promise.all(recipients.slice(0, 10).map((to) => sendEmail(template, to, data)));
}
